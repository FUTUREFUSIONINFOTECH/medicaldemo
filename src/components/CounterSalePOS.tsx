import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Barcode,
  Clock,
  CreditCard,
  FileText,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Smartphone,
  Split,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { formatINR, usePlatform } from '../context/PlatformContext';
import { CustomerOrder } from '../types/pharmacy';
import { ThermalReceiptModal } from './ThermalReceiptModal';

interface CounterSalePOSProps {
  isMobile: boolean;
  onPrintInvoice: (order: CustomerOrder) => void;
}

type PosPaymentMode = 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Split';

interface BillLine {
  medicineId: string;
  qty: number;
  batchId?: string;
}

interface HeldBill {
  id: string;
  savedAt: string;
  customerName: string;
  customerPhone: string;
  doctorName: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  roundOff: boolean;
  items: BillLine[];
}

export function CounterSalePOS({ isMobile, onPrintInvoice }: CounterSalePOSProps) {
  const {
    categories,
    medicines,
    batches,
    customers,
    getMedicineStock,
    customerOrders,
    createCounterSaleBill,
    refundCounterSaleBill,
    activeStoreStaff,
    pushToast,
  } = usePlatform();

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [mobileSection, setMobileSection] = useState<'new' | 'held' | 'history'>('new');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [billLines, setBillLines] = useState<BillLine[]>([]);
  const [heldBills, setHeldBills] = useState<HeldBill[]>([]);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [showCustSuggest, setShowCustSuggest] = useState(false);

  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('percent');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [roundOff, setRoundOff] = useState<boolean>(true);
  const [paymentMode, setPaymentMode] = useState<PosPaymentMode>('Cash');
  const [cashTendered, setCashTendered] = useState('');
  const [splitCashInput, setSplitCashInput] = useState('');
  const [defaultPrintFormat, setDefaultPrintFormat] = useState<'thermal' | 'a4'>('thermal');

  const [historySearch, setHistorySearch] = useState('');
  const [thermalOrder, setThermalOrder] = useState<CustomerOrder | null>(null);
  const [confirmRefundId, setConfirmRefundId] = useState<string | null>(null);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).slice(0, 10),
    [categories]
  );

  const counterBills = useMemo(
    () => customerOrders.filter((o) => o.orderType === 'COUNTER'),
    [customerOrders]
  );

  const filteredCounterBills = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return counterBills;
    return counterBills.filter(
      (b) =>
        b.invoiceNo.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        (b.billedBy || '').toLowerCase().includes(q)
    );
  }, [counterBills, historySearch]);

  // Shift KPI Summary (excludes refunded bills from net sales)
  const shiftStats = useMemo(() => {
    const valid = counterBills.filter((b) => b.refundStatus !== 'Completed');
    const netSales = valid.reduce((s, b) => s + b.totalAmount, 0);
    const cashDrawer = valid
      .filter((b) => b.paymentChannel === 'Cash')
      .reduce((s, b) => s + b.totalAmount, 0);
    const digitalTotal = valid
      .filter((b) => b.paymentChannel !== 'Cash')
      .reduce((s, b) => s + b.totalAmount, 0);
    return {
      count: valid.length,
      netSales,
      cashDrawer,
      digitalTotal,
      refundedCount: counterBills.length - valid.length,
    };
  }, [counterBills]);

  // Repeat customer lookup list (registered customers + prior walk-in bills with phone)
  const knownCustomers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string }>();
    for (const c of customers) {
      map.set(c.phone, { name: c.name, phone: c.phone });
    }
    for (const b of counterBills) {
      if (b.customerPhone && b.customerPhone !== 'Counter Sale' && !map.has(b.customerPhone)) {
        map.set(b.customerPhone, { name: b.customerName, phone: b.customerPhone });
      }
    }
    const q = (customerPhone || customerName).trim().toLowerCase();
    const list = Array.from(map.values());
    if (!q) return list.slice(0, 4);
    return list
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q))
      .slice(0, 4);
  }, [customers, counterBills, customerName, customerPhone]);

  const getActiveBatches = (medId: string) =>
    batches
      .filter((b) => b.medicineId === medId && b.status !== 'Expired' && b.currentStock > 0)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const filteredMeds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((m) => {
      const catOk =
        selectedCategory === 'All' ||
        m.category === selectedCategory ||
        m.subcategory === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.composition.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.barcode.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q)
      );
    });
  }, [medicines, search, selectedCategory]);

  const addLine = (medId: string) => {
    const avail = getMedicineStock(medId);
    if (avail <= 0) {
      pushToast('This medicine is currently out of stock.', 'warning');
      return;
    }
    const defaultBatchId = getActiveBatches(medId)[0]?.id;
    setBillLines((prev) => {
      const existing = prev.find((l) => l.medicineId === medId);
      if (existing) {
        if (existing.qty >= avail) {
          pushToast(`Only ${avail} unit(s) available in stock.`, 'warning');
          return prev;
        }
        return prev.map((l) => (l.medicineId === medId ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { medicineId: medId, qty: 1, batchId: defaultBatchId }];
    });
  };

  const updateLineQty = (medId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setBillLines((prev) => prev.filter((l) => l.medicineId !== medId));
      return;
    }
    const avail = getMedicineStock(medId);
    const clamped = Math.min(nextQty, Math.max(1, avail));
    setBillLines((prev) =>
      prev.map((l) => (l.medicineId === medId ? { ...l, qty: clamped } : l))
    );
  };

  const updateLineBatch = (medId: string, batchId: string) => {
    setBillLines((prev) =>
      prev.map((l) => (l.medicineId === medId ? { ...l, batchId } : l))
    );
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search.trim()) {
      e.preventDefault();
      const q = search.trim().toLowerCase();
      const exact = filteredMeds.find(
        (m) => m.barcode.toLowerCase() === q || m.sku.toLowerCase() === q
      );
      const target = exact || filteredMeds.find((m) => getMedicineStock(m.id) > 0);
      if (target) {
        addLine(target.id);
        setSearch('');
      } else {
        pushToast('No in-stock medicine matched your scan/search.', 'warning');
      }
    }
  };

  const totals = useMemo(() => {
    const detailed = billLines
      .map((l) => {
        const med = medicines.find((m) => m.id === l.medicineId);
        if (!med) return null;
        const medBatches = getActiveBatches(med.id);
        const chosenBatch = medBatches.find((b) => b.id === l.batchId) || medBatches[0];
        return { ...l, med, medBatches, chosenBatch };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const mrpTotal = detailed.reduce((s, l) => s + l.med.mrp * l.qty, 0);
    const subtotal = detailed.reduce((s, l) => s + l.med.sellingPrice * l.qty, 0);
    const discount =
      discountType === 'flat'
        ? Number(Math.min(subtotal, Math.max(0, discountValue)).toFixed(2))
        : Number(((subtotal * Math.min(50, Math.max(0, discountValue))) / 100).toFixed(2));
    const discFactor = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
    const tax = Number(
      detailed
        .reduce((s, l) => s + (l.med.sellingPrice * l.qty * discFactor * l.med.gstPercent) / 100, 0)
        .toFixed(2)
    );
    const rawTotal = subtotal - discount + tax;
    const total = roundOff ? Math.round(rawTotal) : Number(rawTotal.toFixed(2));
    const roundDiff = Number((total - rawTotal).toFixed(2));
    const savings = Math.max(0, Number((mrpTotal - subtotal + discount).toFixed(2)));
    const itemCount = detailed.reduce((s, l) => s + l.qty, 0);
    const hasRx = detailed.some((l) => l.med.rxRequired);

    const tenderedNum = Number(cashTendered) || 0;
    const changeDue =
      paymentMode === 'Cash' && tenderedNum > 0
        ? Number((tenderedNum - total).toFixed(2))
        : 0;

    const splitCash = Math.min(total, Math.max(0, Number(splitCashInput) || 0));
    const splitUpi = Number(Math.max(0, total - splitCash).toFixed(2));

    return {
      detailed,
      mrpTotal,
      subtotal,
      discount,
      tax,
      rawTotal,
      roundDiff,
      total,
      savings,
      itemCount,
      hasRx,
      tenderedNum,
      changeDue,
      splitCash,
      splitUpi,
    };
  }, [billLines, medicines, batches, discountType, discountValue, roundOff, cashTendered, paymentMode, splitCashInput]);

  const handleHoldBill = () => {
    if (billLines.length === 0) {
      pushToast('Add at least one medicine before holding a bill.', 'warning');
      return;
    }
    const now = new Date();
    const savedAt = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const held: HeldBill = {
      id: `HOLD-${Date.now().toString().slice(-3)}`,
      savedAt,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      doctorName: doctorName.trim(),
      discountType,
      discountValue,
      roundOff,
      items: billLines,
    };
    setHeldBills((prev) => [held, ...prev]);
    setBillLines([]);
    setCustomerName('');
    setCustomerPhone('');
    setDoctorName('');
    setDiscountValue(0);
    setCashTendered('');
    setSplitCashInput('');
    pushToast(`Bill parked for ${held.customerName}. Ready for next customer.`, 'info');
  };

  const handleResumeBill = (held: HeldBill) => {
    if (billLines.length > 0) {
      // Automatically park current active cart so nothing is lost
      handleHoldBill();
    }
    setBillLines(held.items);
    setCustomerName(held.customerName === 'Walk-in Customer' ? '' : held.customerName);
    setCustomerPhone(held.customerPhone);
    setDoctorName(held.doctorName);
    setDiscountType(held.discountType);
    setDiscountValue(held.discountValue);
    setRoundOff(held.roundOff);
    setHeldBills((prev) => prev.filter((h) => h.id !== held.id));
    if (isMobile) setMobileSection('new');
    pushToast(`Resumed held bill for ${held.customerName}.`);
  };

  const submitBill = () => {
    if (totals.detailed.length === 0) {
      pushToast('Add at least one medicine to generate a counter bill.', 'warning');
      return;
    }
    const created = createCounterSaleBill({
      customerName,
      customerPhone,
      doctorName,
      items: billLines,
      discountType,
      discountValue,
      roundOff,
      paymentMode,
      splitCashAmount: paymentMode === 'Split' ? totals.splitCash : undefined,
    });
    if (created) {
      setBillLines([]);
      setCustomerName('');
      setCustomerPhone('');
      setDoctorName('');
      setDiscountValue(0);
      setCashTendered('');
      setSplitCashInput('');
      if (defaultPrintFormat === 'thermal') {
        setThermalOrder(created);
      } else {
        onPrintInvoice(created);
      }
    }
  };

  const handleGenerateBill = (e: React.FormEvent) => {
    e.preventDefault();
    submitBill();
  };

  // Keyboard shortcuts for desktop counter speed (F2 Search, F4 Hold, F9 Print/Bill)
  useEffect(() => {
    if (isMobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleHoldBill();
      } else if (e.key === 'F9') {
        e.preventDefault();
        submitBill();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const paymentOptions: {
    id: PosPaymentMode;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'Cash', label: 'Cash', Icon: Banknote },
    { id: 'UPI', label: 'UPI', Icon: Smartphone },
    { id: 'Debit Card', label: 'Debit', Icon: CreditCard },
    { id: 'Credit Card', label: 'Credit', Icon: CreditCard },
    { id: 'Split', label: 'Split', Icon: Split },
  ];

  const renderHeldQueue = () => (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
        <h3 className="text-xs font-display font-bold text-slate-900 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>Held / Parked Bills ({heldBills.length})</span>
        </h3>
        <span className="text-[10px] text-slate-400">Resume anytime</span>
      </div>
      {heldBills.length === 0 ? (
        <p className="p-4 text-xs text-slate-500 text-center">
          No parked bills. Use <span className="font-medium text-slate-700">Hold Bill</span> when a customer steps aside.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {heldBills.map((h) => {
            const count = h.items.reduce((s, it) => s + it.qty, 0);
            const approx = h.items.reduce((s, it) => {
              const m = medicines.find((x) => x.id === it.medicineId);
              return s + (m ? m.sellingPrice * it.qty : 0);
            }, 0);
            return (
              <div
                key={h.id}
                className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    {h.customerName}{' '}
                    <span className="font-mono font-normal text-[10px] text-slate-400">
                      · {h.savedAt}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {count} item(s) · ~{formatINR(approx)}
                    {h.customerPhone ? ` · ${h.customerPhone}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResumeBill(h)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand text-white text-[11px] font-medium cursor-pointer"
                  >
                    <PlayCircle className="w-3 h-3" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeldBills((prev) => prev.filter((x) => x.id !== h.id))}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="Discard held bill"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderHistory = () => (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-display font-bold text-slate-900">
            Counter Bills History ({counterBills.length})
          </h3>
          <p className="text-[11px] text-slate-500 tabular-nums">
            Net {formatINR(shiftStats.netSales)}
            {shiftStats.refundedCount > 0 && (
              <span className="text-amber-700"> · {shiftStats.refundedCount} refunded</span>
            )}
          </p>
        </div>
        {counterBills.length > 0 && (
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search bill / customer..."
              className="h-7 pl-7 pr-2.5 text-[11px] bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-brand w-44"
            />
          </div>
        )}
      </div>

      {filteredCounterBills.length === 0 ? (
        <p className="p-5 text-xs text-slate-500 text-center">
          {counterBills.length === 0
            ? 'No walk-in counter bills yet. Scan or add medicines to generate your first GST bill.'
            : 'No counter bills matched your search.'}
        </p>
      ) : (
        <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto frame-scroll">
          {filteredCounterBills.map((bill) => {
            const isRefunded = bill.refundStatus === 'Completed';
            return (
              <div
                key={bill.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="font-mono font-semibold text-slate-900">
                    {bill.invoiceNo}{' '}
                    <span className="font-sans font-normal text-slate-600">
                      · {bill.customerName}
                    </span>
                    {isRefunded && (
                      <span className="font-sans text-[10px] font-semibold text-red-700">
                        {' '}· Refunded
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                    {bill.createdAt} · {bill.items.length} item(s) ·{' '}
                    {bill.deliveryAddress.includes('Split') ? 'Split' : bill.paymentChannel}
                    {bill.billedBy && (
                      <span className="text-slate-600"> · Billed by {bill.billedBy}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      isRefunded ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {formatINR(bill.totalAmount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setThermalOrder(bill)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline cursor-pointer"
                    title="Print 80mm thermal slip"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    80mm
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintInvoice(bill)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
                    title="Print A4 GST Invoice"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    A4
                  </button>
                  {!isRefunded &&
                    (confirmRefundId === bill.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          refundCounterSaleBill(bill.id);
                          setConfirmRefundId(null);
                        }}
                        className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-semibold cursor-pointer"
                      >
                        Confirm Return
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRefundId(bill.id)}
                        className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 hover:text-red-600 cursor-pointer"
                        title="Return items & restock inventory"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Return
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-brand" />
            <span>Counter Sale POS Billing</span>
          </h2>
          <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
            <UserCheck className="w-3.5 h-3.5 text-brand shrink-0" />
            <span>
              Cashier:{' '}
              <span className="font-medium text-slate-800">
                {activeStoreStaff?.name} ({activeStoreStaff?.role})
              </span>
            </span>
            {!isMobile && (
              <span className="text-slate-400 font-mono text-[10px]">
                · F2 Search · Enter Quick-Add · F4 Hold · F9 Bill
              </span>
            )}
          </p>
        </div>

        {/* Print Format Preference Toggle */}
        {!isMobile && (
          <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
            <span>Auto-print:</span>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80">
              <button
                type="button"
                onClick={() => setDefaultPrintFormat('thermal')}
                className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                  defaultPrintFormat === 'thermal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                80mm Slip
              </button>
              <button
                type="button"
                onClick={() => setDefaultPrintFormat('a4')}
                className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                  defaultPrintFormat === 'a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                A4 GST
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Shift Counter KPI Strip */}
      <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
          <p className="text-[10px] text-slate-500">Counter Sales</p>
          <p className="text-base font-display font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatINR(shiftStats.netSales)}
          </p>
          <p className="text-[10px] text-slate-400 tabular-nums">{shiftStats.count} active bill(s)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
          <p className="text-[10px] text-slate-500">Cash in Drawer</p>
          <p className="text-base font-display font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatINR(shiftStats.cashDrawer)}
          </p>
          <p className="text-[10px] text-slate-400">Walk-in cash</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
          <p className="text-[10px] text-slate-500">UPI / Card / Split</p>
          <p className="text-base font-display font-bold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatINR(shiftStats.digitalTotal)}
          </p>
          <p className="text-[10px] text-slate-400">Digital counter</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5">
          <p className="text-[10px] text-slate-500">Held Bills Queue</p>
          <p className="text-base font-display font-bold font-mono tabular-nums text-amber-700 mt-0.5">
            {heldBills.length}
          </p>
          <p className="text-[10px] text-slate-400">Parked carts</p>
        </div>
      </div>

      {/* Mobile View Switcher */}
      {isMobile && (
        <div className="grid grid-cols-3 p-1 bg-slate-200/70 rounded-lg text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setMobileSection('new')}
            className={`py-1.5 rounded-md transition-colors cursor-pointer ${
              mobileSection === 'new' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            New ({totals.itemCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileSection('held')}
            className={`py-1.5 rounded-md transition-colors cursor-pointer ${
              mobileSection === 'held' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Held ({heldBills.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileSection('history')}
            className={`py-1.5 rounded-md transition-colors cursor-pointer ${
              mobileSection === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Bills ({counterBills.length})
          </button>
        </div>
      )}

      {isMobile && mobileSection === 'held' ? (
        renderHeldQueue()
      ) : isMobile && mobileSection === 'history' ? (
        renderHistory()
      ) : (
        <div
          className={
            isMobile ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-12 gap-4 items-start'
          }
        >
          {/* Left: Fast Barcode/Medicine Picker + Held Queue + History */}
          <div className={isMobile ? 'space-y-3' : 'lg:col-span-7 space-y-4'}>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="relative">
                <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Scan barcode / SKU or search medicine name, generic (Enter to quick-add)..."
                  className="w-full h-10 pl-9 pr-8 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-brand"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Quick Category Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {['All', ...activeCategories.map((c) => c.name)].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-brand text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Medicine Picker Rows */}
              <div className="divide-y divide-slate-100 max-h-[330px] overflow-y-auto frame-scroll pr-0.5">
                {filteredMeds.length === 0 ? (
                  <p className="py-6 text-xs text-slate-500 text-center">
                    No matching medicines in this category.
                  </p>
                ) : (
                  filteredMeds.map((med) => {
                    const stock = getMedicineStock(med.id);
                    const medBatches = getActiveBatches(med.id);
                    const firstBatch = medBatches[0];
                    const inBill = billLines.find((l) => l.medicineId === med.id);
                    return (
                      <div
                        key={med.id}
                        className="py-2 flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 truncate">
                            {med.name}
                            {med.rxRequired && (
                              <span className="text-[10px] text-amber-700 font-medium"> · Rx</span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {med.genericName} · {med.packSize} · GST {med.gstPercent}%
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono tabular-nums mt-0.5">
                            {firstBatch
                              ? `${firstBatch.batchNumber} (Exp ${firstBatch.expiryDate})${
                                  medBatches.length > 1 ? ` +${medBatches.length - 1} batch` : ''
                                }`
                              : 'No active batch'}{' '}
                            ·{' '}
                            <span
                              className={
                                stock === 0
                                  ? 'text-red-600 font-medium'
                                  : stock <= 15
                                    ? 'text-amber-700 font-medium'
                                    : 'text-slate-600'
                              }
                            >
                              Qty: {stock}
                            </span>
                          </p>
                        </div>

                        <div className="text-right shrink-0 mr-1">
                          <p className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatINR(med.sellingPrice)}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400 line-through tabular-nums">
                            {formatINR(med.mrp)}
                          </p>
                        </div>

                        {stock === 0 ? (
                          <span className="text-[11px] font-medium text-red-600 shrink-0 px-2">
                            Out
                          </span>
                        ) : inBill ? (
                          <div className="inline-flex items-center border border-brand rounded-lg overflow-hidden bg-brand-soft shrink-0">
                            <button
                              type="button"
                              onClick={() => updateLineQty(med.id, inBill.qty - 1)}
                              className="w-7 h-7 flex items-center justify-center text-brand hover:bg-brand-soft-2 cursor-pointer"
                              aria-label="Decrease qty"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-1.5 text-xs font-mono font-semibold tabular-nums text-brand-text">
                              {inBill.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateLineQty(med.id, inBill.qty + 1)}
                              className="w-7 h-7 flex items-center justify-center text-brand hover:bg-brand-soft-2 cursor-pointer"
                              aria-label="Increase qty"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addLine(med.id)}
                            className="px-3 h-8 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {!isMobile && heldBills.length > 0 && renderHeldQueue()}
            {!isMobile && renderHistory()}
          </div>

          {/* Right: Live Counter Bill Cart & Checkout */}
          <form
            onSubmit={handleGenerateBill}
            className={`${
              isMobile ? '' : 'lg:col-span-5'
            } bg-white border border-slate-200 rounded-xl p-4 space-y-3`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-display font-bold text-slate-900">
                Active Bill ({totals.itemCount} unit{totals.itemCount === 1 ? '' : 's'})
              </h3>
              <div className="flex items-center gap-2">
                {billLines.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleHoldBill}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 hover:underline cursor-pointer"
                      title="Park this bill and serve next customer (F4)"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      Hold
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillLines([])}
                      className="text-[11px] text-red-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Walk-in Customer Auto-Fill */}
            <div className="relative space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onFocus={() => setShowCustSuggest(true)}
                    onBlur={() => setTimeout(() => setShowCustSuggest(false), 160)}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in Customer"
                    className="w-full h-8 px-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={customerPhone}
                    onFocus={() => setShowCustSuggest(true)}
                    onBlur={() => setTimeout(() => setShowCustSuggest(false), 160)}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              {showCustSuggest && knownCustomers.length > 0 && (
                <div className="absolute left-0 right-0 top-[54px] z-20 bg-white border border-slate-200 rounded-lg shadow-lg divide-y divide-slate-100 overflow-hidden">
                  {knownCustomers.map((c) => (
                    <button
                      key={c.phone}
                      type="button"
                      onMouseDown={() => {
                        setCustomerName(c.name);
                        setCustomerPhone(c.phone);
                        setShowCustSuggest(false);
                      }}
                      className="w-full px-3 py-1.5 text-left text-[11px] hover:bg-brand-soft flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-medium text-slate-900 truncate">{c.name}</span>
                      <span className="font-mono text-slate-500 shrink-0">{c.phone}</span>
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Doctor / Rx Note {totals.hasRx ? '(Rx Item Present)' : '(Optional)'}
                </label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder={
                    totals.hasRx ? 'e.g. Dr. Ramesh (Rx checked)' : 'e.g. Dr. Anitha'
                  }
                  className={`w-full h-8 px-2.5 text-xs bg-white border rounded-lg focus:outline-none focus:border-brand ${
                    totals.hasRx ? 'border-amber-400 bg-amber-50/40' : 'border-slate-300'
                  }`}
                />
              </div>
            </div>

            {/* Line Items with Manual Batch Selector */}
            <div className="border-t border-b border-slate-100 py-1.5">
              {totals.detailed.length === 0 ? (
                <p className="py-5 text-xs text-slate-400 text-center">
                  Scan barcode or tap <span className="font-semibold text-slate-600">+ Add</span> to start billing.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto frame-scroll pr-0.5">
                  {totals.detailed.map(({ med, qty, medBatches, chosenBatch }) => (
                    <div key={med.id} className="py-2 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-slate-900 truncate flex-1">
                          {med.name}
                          {med.rxRequired && (
                            <span className="text-[10px] text-amber-700"> · Rx</span>
                          )}
                        </p>
                        <div className="inline-flex items-center border border-slate-200 rounded overflow-hidden shrink-0">
                          <button
                            type="button"
                            onClick={() => updateLineQty(med.id, qty - 1)}
                            className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                            aria-label="Decrease line qty"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="px-1.5 text-[11px] font-mono tabular-nums font-semibold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateLineQty(med.id, qty + 1)}
                            className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer"
                            aria-label="Increase line qty"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums w-16 text-right shrink-0">
                          {formatINR(med.sellingPrice * qty)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateLineQty(med.id, 0)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                          aria-label={`Remove ${med.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                        {medBatches.length > 1 ? (
                          <select
                            value={chosenBatch?.id || ''}
                            onChange={(e) => updateLineBatch(med.id, e.target.value)}
                            className="h-5 px-1 text-[10px] font-mono bg-slate-50 border border-slate-200 rounded text-slate-700"
                            aria-label={`Select batch for ${med.name}`}
                          >
                            {medBatches.map((b) => (
                              <option key={b.id} value={b.id}>
                                B:{b.batchNumber} · Exp {b.expiryDate} ({b.currentStock})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-mono text-slate-400">
                            {chosenBatch
                              ? `B:${chosenBatch.batchNumber} · Exp ${chosenBatch.expiryDate}`
                              : 'FEFO'}
                          </span>
                        )}
                        <span className="font-mono tabular-nums text-slate-400">
                          {formatINR(med.sellingPrice)} × {qty} · GST {med.gstPercent}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Discount (% or Flat ₹) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1">
                <span className="text-[11px] font-medium text-slate-600">Discount</span>
                <div className="inline-flex p-0.5 rounded bg-slate-100 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType('percent');
                      setDiscountValue(0);
                    }}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${
                      discountType === 'percent' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500'
                    }`}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType('flat');
                      setDiscountValue(0);
                    }}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${
                      discountType === 'flat' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500'
                    }`}
                  >
                    ₹
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {discountType === 'percent' &&
                  [0, 5, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountValue(pct)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono cursor-pointer transition-colors ${
                        discountValue === pct
                          ? 'bg-brand text-white font-semibold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                <input
                  type="number"
                  min="0"
                  max={discountType === 'percent' ? 50 : Math.max(0, totals.subtotal)}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value) || 0))}
                  className="w-14 h-7 px-1.5 text-[11px] font-mono tabular-nums text-right border border-slate-300 rounded"
                  aria-label="Discount amount"
                />
              </div>
            </div>

            {/* Totals + CGST/SGST + Round-off + Savings */}
            <div className="space-y-1 text-xs pt-1 border-t border-slate-100">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(totals.subtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount ({discountType === 'percent' ? `${discountValue}%` : 'Flat'})
                  </span>
                  <span className="font-mono tabular-nums">-{formatINR(totals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>GST (CGST + SGST)</span>
                <span className="font-mono tabular-nums">{formatINR(totals.tax)}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={roundOff}
                    onChange={(e) => setRoundOff(e.target.checked)}
                    className="w-3.5 h-3.5 accent-emerald-600 rounded"
                  />
                  <span>Auto Round-Off</span>
                </label>
                <span className="font-mono tabular-nums">
                  {totals.roundDiff === 0
                    ? '₹0.00'
                    : `${totals.roundDiff > 0 ? '+' : ''}${totals.roundDiff.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                <span>Net Payable</span>
                <span className="font-mono tabular-nums text-base">{formatINR(totals.total)}</span>
              </div>
              {totals.savings > 0 && (
                <p className="text-[10px] text-emerald-700 text-right font-medium tabular-nums">
                  Customer saves {formatINR(totals.savings)} vs MRP
                </p>
              )}
            </div>

            {/* Payment Mode (Cash, UPI, Debit, Credit, Split) */}
            <div className="space-y-2 pt-1.5 border-t border-slate-100">
              <div className="grid grid-cols-5 gap-1">
                {paymentOptions.map(({ id, label, Icon }) => {
                  const active = paymentMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setPaymentMode(id);
                        if (id === 'Split' && totals.total > 0 && !splitCashInput) {
                          setSplitCashInput(String(Math.floor(totals.total / 2)));
                        }
                      }}
                      className={`py-1.5 px-0.5 rounded-lg border text-[10px] font-medium flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-brand bg-brand-soft text-brand-text'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Cash Quick Denominations */}
              {paymentMode === 'Cash' && totals.total > 0 && (
                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setCashTendered(String(totals.total))}
                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-medium text-slate-700 shrink-0 cursor-pointer"
                    >
                      Exact
                    </button>
                    {[100, 200, 500, 1000, 2000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setCashTendered(String(amt))}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-mono text-slate-700 shrink-0 cursor-pointer"
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label className="text-[11px] text-slate-600 shrink-0">Received (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder={String(Math.ceil(totals.total))}
                      className="w-24 h-7 px-2 text-xs font-mono tabular-nums text-right border border-slate-300 rounded-md"
                    />
                    <span
                      className={`text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                        totals.tenderedNum > 0 && totals.changeDue < 0
                          ? 'text-red-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {totals.tenderedNum > 0
                        ? totals.changeDue >= 0
                          ? `Bal: ${formatINR(totals.changeDue)}`
                          : `Due: ${formatINR(Math.abs(totals.changeDue))}`
                        : 'Exact'}
                    </span>
                  </div>
                </div>
              )}

              {/* Split Payment (Cash + UPI) */}
              {paymentMode === 'Split' && totals.total > 0 && (
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <label className="block text-[10px] text-slate-600 mb-0.5">Cash Part (₹)</label>
                    <input
                      type="number"
                      min="0"
                      max={totals.total}
                      value={splitCashInput}
                      onChange={(e) => setSplitCashInput(e.target.value)}
                      className="w-full h-7 px-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-600 mb-0.5">UPI Balance (₹)</label>
                    <div className="h-7 px-2 rounded bg-white border border-slate-200 flex items-center justify-end font-mono font-semibold tabular-nums text-slate-900">
                      {formatINR(totals.splitUpi)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={totals.detailed.length === 0}
              className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>
                {totals.total > 0
                  ? `Collect ${formatINR(totals.total)} & Print ${
                      defaultPrintFormat === 'thermal' ? '80mm' : 'A4'
                    }`
                  : 'Generate & Print Bill'}
              </span>
            </button>
          </form>
        </div>
      )}

      {/* 80mm Thermal Receipt Modal */}
      <ThermalReceiptModal order={thermalOrder} onClose={() => setThermalOrder(null)} />
    </div>
  );
}
