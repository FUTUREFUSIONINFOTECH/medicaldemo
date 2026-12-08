import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Boxes,
  Truck,
  Wallet,
  Bell,
  FileText,
  Plus,
  X,
  Check,
  AlertTriangle,
  Users,
  LogOut,
  KeyRound,
  UserCheck,
  PackagePlus,
  Receipt,
  Eye,
} from 'lucide-react';
import { formatINR, usePlatform } from '../context/PlatformContext';
import {
  CustomerOrder,
  DistributorPurchaseOrder,
  PodChannel,
  StoreStaffRole,
} from '../types/pharmacy';
import { StatusText } from '../components/StatusText';
import { PaymentGatewayModal } from '../components/PaymentGatewayModal';
import { InvoiceModal } from '../components/InvoiceModal';
import { PortalAuthScreen } from '../components/PortalAuthScreen';
import { AddMedicineModal } from '../components/AddMedicineModal';
import { CounterSalePOS } from '../components/CounterSalePOS';
import { PrescriptionPreviewModal } from '../components/PrescriptionPreviewModal';

type StoreTab = 'dashboard' | 'billing' | 'orders' | 'inventory' | 'purchase' | 'payments' | 'staff';

interface MedicalStorePortalProps {
  isMobile: boolean;
}

export function MedicalStorePortal({ isMobile }: MedicalStorePortalProps) {
  const {
    medicines,
    batches,
    distributors,
    customerOrders,
    reviewPrescription,
    updateCustomerOrderStatus,
    collectCodPayment,
    purchaseOrders,
    createPurchaseOrder,
    storeSelectPOPayment,
    storeReceivePOStock,
    adjustBatchStock,
    addBatch,
    notifications,
    markNotificationsRead,
    activeStoreStaff,
    logoutStoreStaff,
    storeStaff,
    addStoreStaff,
    toggleStoreStaffStatus,
    resetStoreStaffPassword,
  } = usePlatform();

  const [tab, setTab] = useState<StoreTab>('dashboard');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StoreStaffRole>('Billing Staff');
  const [newStaffPhone, setNewStaffPhone] = useState('+91 ');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPw, setNewStaffPw] = useState('staff123');
  const [addingStaff, setAddingStaff] = useState(false);
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [invFilter, setInvFilter] = useState<'All' | 'Low Stock' | 'Near Expiry'>('All');
  const [showNotifs, setShowNotifs] = useState(false);

  // Flow B: Online Payment Gateway for PO
  const [payingPO, setPayingPO] = useState<DistributorPurchaseOrder | null>(null);
  const [podChannelMap, setPodChannelMap] = useState<Record<string, PodChannel>>({});

  // Invoices & Rx preview
  const [invoiceCO, setInvoiceCO] = useState<CustomerOrder | null>(null);
  const [invoicePO, setInvoicePO] = useState<DistributorPurchaseOrder | null>(null);
  const [previewRxOrder, setPreviewRxOrder] = useState<CustomerOrder | null>(null);

  // Create New PO drawer/modal
  const [creatingPO, setCreatingPO] = useState(false);
  const [poDistId, setPoDistId] = useState('DST-301');
  const [poQtyMap, setPoQtyMap] = useState<Record<string, number>>({ 'MED-02': 30, 'MED-05': 25 });

  // Add Batch & Add Medicine modals
  const [addingMedicine, setAddingMedicine] = useState(false);
  const [addingBatch, setAddingBatch] = useState(false);
  const [newBatchMedId, setNewBatchMedId] = useState('MED-01');
  const [newBatchNo, setNewBatchNo] = useState('');
  const [newBatchQty, setNewBatchQty] = useState('50');
  const [newBatchExp, setNewBatchExp] = useState('2028-12-31');

  const storeOrders = customerOrders;
  const storePOs = useMemo(
    () => purchaseOrders.filter((p) => p.storeId === 'STR-201'),
    [purchaseOrders]
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'All') return storeOrders;
    if (orderFilter === 'Rx Review') return storeOrders.filter((o) => o.rxStatus === 'Pending Review');
    if (orderFilter === 'COD Pending') return storeOrders.filter((o) => o.paymentStatus === 'COD Pending');
    return storeOrders.filter((o) => o.orderStatus === orderFilter);
  }, [storeOrders, orderFilter]);

  const filteredBatches = useMemo(() => {
    if (invFilter === 'All') return batches;
    return batches.filter((b) => b.status === invFilter);
  }, [batches, invFilter]);

  const metrics = useMemo(() => {
    const newOrders = storeOrders.filter((o) => o.orderStatus === 'Pending Verification').length;
    const lowStock = batches.filter((b) => b.status === 'Low Stock').length;
    const nearExpiry = batches.filter((b) => b.status === 'Near Expiry').length;
    const onlineCollected = storeOrders
      .filter((o) => o.paymentMethod === 'ONLINE' && o.paymentStatus === 'Payment Successful')
      .reduce((s, o) => s + o.totalAmount, 0);
    const codCollected = storeOrders
      .filter((o) => o.paymentStatus === 'COD Collected')
      .reduce((s, o) => s + o.totalAmount, 0);
    const codPending = storeOrders
      .filter((o) => o.paymentStatus === 'COD Pending')
      .reduce((s, o) => s + o.totalAmount, 0);
    const distPaidOnline = storePOs
      .filter((p) => p.paymentStatus === 'Online Payment Successful')
      .reduce((s, p) => s + p.totalAmount, 0);
    const distPaidPod = storePOs
      .filter((p) => p.paymentStatus === 'Payment Collected')
      .reduce((s, p) => s + p.totalAmount, 0);
    const distOutstanding = storePOs
      .filter((p) => p.status !== 'Rejected' && p.paidAmount < p.totalAmount)
      .reduce((s, p) => s + (p.totalAmount - p.paidAmount), 0);
    const totalStock = batches.reduce((s, b) => s + b.currentStock, 0);
    return {
      newOrders,
      lowStock,
      nearExpiry,
      onlineCollected,
      codCollected,
      codPending,
      distPaidOnline,
      distPaidPod,
      distOutstanding,
      totalStock,
    };
  }, [storeOrders, batches, storePOs]);

  const unreadNotifs = notifications.filter((n) => n.role === 'store' && !n.read);
  const roleNotifs = notifications.filter((n) => n.role === 'store');
  const approvedDistributors = distributors.filter((d) => d.status === 'Approved');

  const navItems: [StoreTab, string, React.ComponentType<{ className?: string }>][] = [
    ['dashboard', 'Overview', LayoutDashboard],
    ['billing', 'Counter Bill', Receipt],
    ['orders', 'Orders', ClipboardList],
    ['inventory', 'Inventory', Boxes],
    ['purchase', 'Suppliers', Truck],
    ['payments', 'Payments', Wallet],
    ['staff', 'Staff', Users],
  ];

  const myStoreStaff = useMemo(
    () =>
      storeStaff.filter(
        (s) => s.storeId === (activeStoreStaff?.storeId || 'STR-201')
      ),
    [storeStaff, activeStoreStaff]
  );

  if (!activeStoreStaff) {
    return <PortalAuthScreen portal="store" isMobile={isMobile} />;
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col md:flex-row bg-[#F7F8FA] text-slate-900">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <aside className="w-56 shrink-0 bg-white border-r border-slate-200 flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100">
            <p className="text-base font-display font-bold text-brand tracking-tight">MedBridge</p>
            <p className="text-xs font-medium text-slate-900 mt-1 truncate">
              {activeStoreStaff.storeName}
            </p>
            <p className="text-[10px] text-slate-500 font-mono truncate">DL: TN/CHN/20B/08412</p>
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {navItems.map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                    active ? 'bg-brand-soft text-brand-text' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-brand' : 'text-slate-400'}`} />
                    {label}
                  </span>
                  {id === 'orders' && metrics.newOrders > 0 && (
                    <span className="text-[11px] font-semibold tabular-nums text-brand">
                      {metrics.newOrders}
                    </span>
                  )}
                  {id === 'inventory' && metrics.lowStock + metrics.nearExpiry > 0 && (
                    <span className="text-[11px] font-semibold tabular-nums text-amber-700">
                      {metrics.lowStock + metrics.nearExpiry}
                    </span>
                  )}
                  {id === 'staff' && (
                    <span className="text-[11px] tabular-nums text-slate-400">
                      {myStoreStaff.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="p-3.5 border-t border-slate-100 space-y-2">
            <div className="text-[11px]">
              <p className="font-semibold text-slate-900 truncate">{activeStoreStaff.name}</p>
              <p className="text-slate-500 truncate">{activeStoreStaff.role}</p>
            </div>
            <button
              type="button"
              onClick={logoutStoreStaff}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Staff / Logout
            </button>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        {/* Header */}
        <header className="shrink-0 h-13 px-4 md:px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {isMobile ? (
              <>
                <p className="text-sm font-display font-bold text-slate-900 truncate">
                  {activeStoreStaff.storeName}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {activeStoreStaff.name} · {activeStoreStaff.role}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Store Portal <span aria-hidden="true">/</span>{' '}
                <span className="font-semibold text-slate-900 capitalize">
                  {tab === 'billing' ? 'Counter Bill (POS)' : tab}
                </span>
                <span className="ml-3 text-[11px] text-slate-400">
                  Signed in as <span className="text-slate-700 font-medium">{activeStoreStaff.name}</span> ({activeStoreStaff.role})
                </span>
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!isMobile && (
              <button
                type="button"
                onClick={() => setCreatingPO(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                New Purchase Order
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowNotifs((v) => !v);
                markNotificationsRead('store');
              }}
              className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100"
              aria-label="Store notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifs.length}
                </span>
              )}
            </button>
            {isMobile && (
              <button
                type="button"
                onClick={logoutStoreStaff}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100"
                title="Switch Staff / Logout"
                aria-label="Switch Staff or Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Notifications popover */}
        {showNotifs && (
          <div className="absolute top-14 right-3 z-40 w-80 max-w-[calc(100%-24px)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">Store Alerts</span>
              <button type="button" onClick={() => setShowNotifs(false)} className="text-slate-400">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
              {roleNotifs.map((n) => (
                <div key={n.id} className="px-3.5 py-2.5 text-xs">
                  <p className="font-medium text-slate-900">{n.title}</p>
                  <p className="text-slate-500 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-slate-400 tabular-nums mt-1">{n.timestamp}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Content */}
        <main className={`flex-1 min-h-0 overflow-y-auto frame-scroll ${isMobile ? 'p-3.5 space-y-4' : 'p-6 space-y-6'}`}>
          {tab === 'dashboard' && (
            <>
              <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Customer Sales</p>
                  <p className="text-xl font-display font-bold text-slate-900 tabular-nums font-mono mt-1">
                    {formatINR(metrics.onlineCollected + metrics.codCollected)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {storeOrders.length} total · {metrics.newOrders} new
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Available Stock</p>
                  <p className="text-xl font-display font-bold text-slate-900 tabular-nums font-mono mt-1">
                    {metrics.totalStock}
                  </p>
                  <p className="text-[11px] text-amber-700 mt-0.5 tabular-nums">
                    {metrics.lowStock} low · {metrics.nearExpiry} near expiry
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">COD Pending</p>
                  <p className="text-xl font-display font-bold text-slate-900 tabular-nums font-mono mt-1">
                    {formatINR(metrics.codPending)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">To collect on delivery</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Distributor Due</p>
                  <p className="text-xl font-display font-bold text-slate-900 tabular-nums font-mono mt-1">
                    {formatINR(metrics.distOutstanding)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {storePOs.length} purchase orders
                  </p>
                </div>
              </div>

              {/* Actionable Alert Rows */}
              <div className={`grid gap-4 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Pending Customer Actions</h2>
                    <button
                      type="button"
                      onClick={() => setTab('orders')}
                      className="text-xs font-medium text-brand hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {storeOrders.slice(0, 3).map((ord) => (
                      <div key={ord.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 font-mono truncate">
                            {ord.id} · <span className="font-sans">{ord.customerName}</span>
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {ord.paymentMethod} · {formatINR(ord.totalAmount)}
                          </p>
                        </div>
                        <StatusText label={ord.orderStatus} compact />
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Low Stock & Near Expiry</h2>
                    <button
                      type="button"
                      onClick={() => setCreatingPO(true)}
                      className="text-xs font-medium text-brand hover:underline"
                    >
                      Reorder PO
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {batches
                      .filter((b) => b.status === 'Low Stock' || b.status === 'Near Expiry')
                      .map((b) => {
                        const med = medicines.find((m) => m.id === b.medicineId);
                        return (
                          <div key={b.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{med?.name}</p>
                              <p className="text-[11px] text-slate-500 font-mono">
                                {b.batchNumber} · Qty {b.currentStock} · Exp {b.expiryDate}
                              </p>
                            </div>
                            <StatusText label={b.status} compact />
                          </div>
                        );
                      })}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Customer Orders Management (Flow A) */}
          {tab === 'orders' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {['All', 'Rx Review', 'Pending Verification', 'Accepted', 'Packed', 'Out for Delivery', 'COD Pending', 'Delivered'].map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setOrderFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        orderFilter === f
                          ? 'bg-brand text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f}
                    </button>
                  )
                )}
              </div>

              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div key={ord.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          <span className="font-mono">{ord.id}</span> · {ord.customerName}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {ord.customerPhone} · {ord.deliveryAddress}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                          {formatINR(ord.totalAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ord.paymentMethod === 'ONLINE' ? `Online (${ord.paymentChannel})` : 'COD'}
                        </p>
                        <StatusText label={ord.paymentStatus} compact />
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 pt-2 border-t border-slate-100 space-y-0.5">
                      {ord.items.map((it) => (
                        <div key={`${it.medicineId}-${it.batchNumber}`} className="flex justify-between">
                          <span>
                            {it.qty} × {it.name}{' '}
                            <span className="text-[11px] font-mono text-slate-400">({it.batchNumber})</span>
                          </span>
                          <span className="font-mono tabular-nums">{formatINR(it.unitPrice * it.qty)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Prescription Verification Block */}
                    {(ord.rxRequired || ord.rxFileName || ord.rxFileUrl) && (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {ord.rxFileUrl?.startsWith('data:image/') && (
                            <img
                              src={ord.rxFileUrl}
                              alt={ord.rxFileName || 'Prescription'}
                              onClick={() => setPreviewRxOrder(ord)}
                              className="w-11 h-11 rounded object-cover border border-slate-300 bg-white shrink-0 cursor-pointer"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              Rx Attachment: <span className="font-mono">{ord.rxFileName}</span>
                            </p>
                            <div className="flex items-center gap-2.5 mt-0.5">
                              <StatusText label={ord.rxStatus} compact />
                              <button
                                type="button"
                                onClick={() => setPreviewRxOrder(ord)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                View Rx Image
                              </button>
                            </div>
                          </div>
                        </div>
                        {ord.rxStatus === 'Pending Review' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => reviewPrescription(ord.id, 'Approved', 'Verified by pharmacist.')}
                              className="px-2.5 py-1.5 rounded-lg bg-brand text-white text-[11px] font-semibold"
                            >
                              Approve Rx
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reviewPrescription(ord.id, 'Clarification Needed', 'Doctor signature unclear. Please re-upload.')
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-medium"
                            >
                              Clarify
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewPrescription(ord.id, 'Rejected', 'Expired prescription.')}
                              className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-[11px] font-medium"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Staff Attribution Line */}
                    {(ord.rxVerifiedBy || ord.billedBy || ord.packedBy || ord.codCollectedBy) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                        <UserCheck className="w-3.5 h-3.5 text-brand shrink-0" />
                        {ord.rxVerifiedBy && (
                          <span>
                            Rx: <span className="text-slate-800 font-medium">{ord.rxVerifiedBy}</span>
                          </span>
                        )}
                        {ord.billedBy && (
                          <span>
                            Billed: <span className="text-slate-800 font-medium">{ord.billedBy}</span>
                          </span>
                        )}
                        {ord.packedBy && (
                          <span>
                            Packed: <span className="text-slate-800 font-medium">{ord.packedBy}</span>
                          </span>
                        )}
                        {ord.codCollectedBy && (
                          <span>
                            COD: <span className="text-slate-800 font-medium">{ord.codCollectedBy}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Workflow Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <StatusText label={ord.orderStatus} />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {ord.orderStatus === 'Pending Verification' && (
                          <>
                            <button
                              type="button"
                              disabled={ord.rxRequired && ord.rxStatus !== 'Approved'}
                              onClick={() => updateCustomerOrderStatus(ord.id, 'Accepted')}
                              className="px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold disabled:opacity-40"
                              title={
                                ord.rxRequired && ord.rxStatus !== 'Approved'
                                  ? 'Approve prescription first'
                                  : 'Accept order'
                              }
                            >
                              Accept Order
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateCustomerOrderStatus(ord.id, 'Rejected', { reason: 'Item temporarily unavailable' })
                              }
                              className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {ord.orderStatus === 'Accepted' && (
                          <button
                            type="button"
                            onClick={() => updateCustomerOrderStatus(ord.id, 'Packed')}
                            className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                          >
                            Mark Packed
                          </button>
                        )}
                        {ord.orderStatus === 'Packed' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCustomerOrderStatus(ord.id, 'Out for Delivery', {
                                deliveryPerson: 'Murugan S (+91 98405 11022)',
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                          >
                            Assign Delivery
                          </button>
                        )}
                        {ord.orderStatus === 'Out for Delivery' && ord.paymentMethod === 'COD' && ord.paymentStatus === 'COD Pending' && (
                          <button
                            type="button"
                            onClick={() => collectCodPayment(ord.id)}
                            className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                          >
                            Mark COD Collected & Delivered
                          </button>
                        )}
                        {ord.orderStatus === 'Out for Delivery' && ord.paymentMethod === 'ONLINE' && (
                          <button
                            type="button"
                            onClick={() => updateCustomerOrderStatus(ord.id, 'Delivered')}
                            className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                          >
                            Mark Delivered
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInvoiceCO(ord)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Invoice
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Multi-Batch Inventory */}
          {tab === 'inventory' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['All', 'Low Stock', 'Near Expiry'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setInvFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                        invFilter === f
                          ? 'bg-brand text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingMedicine(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Add Medicine
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingBatch(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-brand text-brand hover:bg-brand-soft bg-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Batch
                  </button>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs min-w-[680px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-3.5 py-2.5">Medicine</th>
                      <th className="text-left font-medium px-3.5 py-2.5">Batch / Rack</th>
                      <th className="text-left font-medium px-3.5 py-2.5">Expiry</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Stock</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Buy / Sell</th>
                      <th className="text-left font-medium px-3.5 py-2.5">Status</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Adjust</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBatches.map((b) => {
                      const med = medicines.find((m) => m.id === b.medicineId);
                      return (
                        <tr key={b.id} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-2.5">
                            <p className="font-medium text-slate-900">{med?.name}</p>
                            <p className="text-[11px] text-slate-500">{b.distributorName}</p>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-slate-700">
                            {b.batchNumber}
                            <p className="font-sans text-[10px] text-slate-400">{b.location}</p>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-600">
                            {b.expiryDate}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {b.currentStock}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-600">
                            {formatINR(b.purchasePrice)} / {formatINR(b.sellingPrice)}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <StatusText label={b.status} compact />
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => adjustBatchStock(b.id, 10, 'Manual restock')}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px]"
                              >
                                +10
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustBatchStock(b.id, -1, 'Damaged stock write-off')}
                                className="px-2 py-1 rounded border border-slate-200 hover:bg-red-50 hover:text-red-700 text-[11px]"
                              >
                                -1
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Distributor Purchase Orders (Flow B) */}
          {tab === 'purchase' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Distributor Purchase Orders
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pay Online or select Pay on Delivery after distributor accepts
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreatingPO(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create PO
                </button>
              </div>

              <div className="space-y-3">
                {storePOs.map((po) => (
                  <div key={po.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          <span className="font-mono">{po.id}</span> · {po.distributorName}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {po.createdAt} · {po.items.length} line(s)
                          {po.deliveryStaff && ` · ${po.deliveryMode}: ${po.deliveryStaff}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                          {formatINR(po.totalAmount)}
                        </p>
                        <StatusText label={po.paymentStatus} compact />
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 pt-2 border-t border-slate-100 space-y-0.5">
                      {po.items.map((it) => (
                        <div key={it.batchNumber} className="flex justify-between">
                          <span>
                            {it.qty} × {it.name}{' '}
                            {it.freeQty > 0 && <span className="text-emerald-700">(+{it.freeQty} free)</span>}
                          </span>
                          <span className="font-mono tabular-nums">{formatINR(it.qty * it.unitPrice)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Flow B Payment Selection when Distributor Accepted */}
                    {po.status === 'Accepted' &&
                      (po.paymentMethod === 'UNSELECTED' || po.paymentStatus === 'Payment Failed') && (
                        <div className="p-3 rounded-lg bg-brand-soft border border-brand-border flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs text-brand-text font-medium">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <span>Distributor confirmed amount. Choose payment option:</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPayingPO(po)}
                              className="px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold"
                            >
                              Pay Online
                            </button>
                            <select
                              value={podChannelMap[po.id] || 'UPI'}
                              onChange={(e) =>
                                setPodChannelMap((m) => ({ ...m, [po.id]: e.target.value as PodChannel }))
                              }
                              className="h-8 px-2 text-xs bg-white border border-slate-300 rounded-lg"
                            >
                              <option value="UPI">POD via UPI</option>
                              <option value="Cash">POD via Cash</option>
                              <option value="Bank Transfer">POD via Bank</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                storeSelectPOPayment({
                                  poId: po.id,
                                  method: 'POD',
                                  channel: podChannelMap[po.id] || 'UPI',
                                })
                              }
                              className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 text-xs font-semibold"
                            >
                              Select Pay on Delivery
                            </button>
                          </div>
                        </div>
                      )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <StatusText label={po.status} />
                      <div className="flex items-center gap-2">
                        {po.status === 'Delivered' && (
                          <button
                            type="button"
                            onClick={() => storeReceivePOStock(po.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Verify & Add Stock to Batches
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInvoicePO(po)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PO Invoice
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dual Payment Dashboard (Flow A Collections + Flow B Distributor Accounts) */}
          {tab === 'payments' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 mb-2.5">
                  A. Customer Payment Collections (Flow A)
                </h2>
                <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-500">Online Collections (UPI / Cards)</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-1">
                      {formatINR(metrics.onlineCollected)}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-500">COD Collected (Cash)</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {formatINR(metrics.codCollected)}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-500">Pending COD</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-1">
                      {formatINR(metrics.codPending)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-slate-900 mb-2.5">
                  B. Distributor Accounts & Payments (Flow B)
                </h2>
                <div className={`grid gap-3 mb-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-500">Online Paid to Distributors</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-1">
                      {formatINR(metrics.distPaidOnline)}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-500">Pay on Delivery Settled</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {formatINR(metrics.distPaidPod)}
                    </p>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-500">Outstanding Balance</p>
                    <p className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-1">
                      {formatINR(metrics.distOutstanding)}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {approvedDistributors.map((d) => {
                    const pos = storePOs.filter((p) => p.distributorId === d.id && p.status !== 'Rejected');
                    const total = pos.reduce((s, p) => s + p.totalAmount, 0);
                    const paid = pos.reduce((s, p) => s + p.paidAmount, 0);
                    return (
                      <div key={d.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{d.companyName}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            GST: {d.gstNumber} · Credit Limit {formatINR(d.creditLimit)}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <p className="text-slate-900 font-semibold">Purchases: {formatINR(total)}</p>
                          <p className="text-[11px] text-slate-500">
                            Paid {formatINR(paid)} · Due{' '}
                            <span className={total - paid > 0 ? 'text-amber-700 font-semibold' : 'text-emerald-700'}>
                              {formatINR(total - paid)}
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Staff Logins & Accountability */}
          {tab === 'staff' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Store Staff Logins ({myStoreStaff.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Each employee gets an individual login so every order, bill, and COD collection records who handled it.
                  </p>
                </div>
                {activeStoreStaff.role === 'Store Owner' && (
                  <button
                    type="button"
                    onClick={() => setAddingStaff((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {addingStaff ? 'Close' : 'Add Staff Login'}
                  </button>
                )}
              </div>

              {addingStaff && activeStoreStaff.role === 'Store Owner' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-900">Create Individual Staff Account</p>
                  <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                    <input
                      type="text"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      placeholder="Staff Full Name"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <select
                      value={newStaffRole}
                      onChange={(e) => setNewStaffRole(e.target.value as StoreStaffRole)}
                      className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="Senior Pharmacist">Senior Pharmacist</option>
                      <option value="Billing Staff">Billing Staff</option>
                      <option value="Packing & Dispatch">Packing & Dispatch</option>
                    </select>
                    <input
                      type="text"
                      value={newStaffPhone}
                      onChange={(e) => setNewStaffPhone(e.target.value)}
                      placeholder="Mobile Number"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="email"
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      placeholder="Login Email (e.g. meena@arogyaplus.in)"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={newStaffPw}
                      onChange={(e) => setNewStaffPw(e.target.value)}
                      placeholder="Initial Password"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!newStaffName.trim() || !newStaffEmail.trim() || !newStaffPw.trim()) return;
                        addStoreStaff({
                          storeId: activeStoreStaff.storeId,
                          name: newStaffName,
                          role: newStaffRole,
                          phone: newStaffPhone,
                          email: newStaffEmail,
                          password: newStaffPw,
                        });
                        setNewStaffName('');
                        setNewStaffEmail('');
                        setNewStaffPhone('+91 ');
                        setNewStaffPw('staff123');
                        setAddingStaff(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-brand text-white text-xs font-semibold"
                    >
                      Create Login
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {myStoreStaff.map((st) => {
                  const isCurrent = st.id === activeStoreStaff.id;
                  const handledCount = customerOrders.filter(
                    (o) =>
                      o.billedBy?.startsWith(st.name) ||
                      o.rxVerifiedBy?.startsWith(st.name) ||
                      o.packedBy?.startsWith(st.name) ||
                      o.codCollectedBy?.startsWith(st.name)
                  ).length;
                  return (
                    <div
                      key={st.id}
                      className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">
                          {st.name}{' '}
                          <span className="font-normal text-slate-500">· {st.role}</span>
                          {isCurrent && (
                            <span className="ml-1.5 text-[11px] font-medium text-brand">(You)</span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {st.email} · {st.phone} · Pass: {st.password}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Issued by {st.createdBy} · {handledCount} order(s) handled
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusText label={st.status} compact />
                        {activeStoreStaff.role === 'Store Owner' && st.role !== 'Store Owner' && (
                          <>
                            <button
                              type="button"
                              onClick={() => resetStoreStaffPassword(st.email, 'reset123')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-50"
                              title="Reset password to reset123"
                            >
                              <KeyRound className="w-3 h-3" />
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleStoreStaffStatus(st.id)}
                              className="px-2 py-1 rounded border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-50"
                            >
                              {st.status === 'Active' ? 'Disable' : 'Enable'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={logoutStoreStaff}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out & Test Another Staff Login
                </button>
              </div>
            </div>
          )}
          {/* Counter Sale / Walk-in POS Billing */}
          {tab === 'billing' && (
            <CounterSalePOS
              isMobile={isMobile}
              onPrintInvoice={(ord) => setInvoiceCO(ord)}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar */}
        {isMobile && (
          <nav className="shrink-0 h-15 bg-white border-t border-slate-200 grid grid-cols-7 items-center px-0.5">
            {navItems.map(([id, label, Icon]) => {
              const active = tab === id;
              const shortLabel =
                id === 'billing'
                  ? 'POS'
                  : id === 'dashboard'
                    ? 'Home'
                    : id === 'inventory'
                      ? 'Stock'
                      : id === 'purchase'
                        ? 'POs'
                        : id === 'payments'
                          ? 'Pay'
                          : label;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex flex-col items-center justify-center min-h-[44px] ${
                    active ? 'text-brand' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[9px] font-medium mt-0.5 leading-none">{shortLabel}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Create Purchase Order Modal */}
      {creatingPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg max-h-[85vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Create Distributor Purchase Order</h3>
              <button type="button" onClick={() => setCreatingPO(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Select Distributor</label>
                <select
                  value={poDistId}
                  onChange={(e) => setPoDistId(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {approvedDistributors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.companyName} ({d.city})
                    </option>
                  ))}
                </select>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {medicines.slice(0, 8).map((med) => (
                  <div key={med.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{med.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Wholesale {formatINR(med.wholesalePrice)} · MOQ {med.moq} · Avail {med.distributorStock}
                      </p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={poQtyMap[med.id] ?? 0}
                      onChange={(e) =>
                        setPoQtyMap((m) => ({ ...m, [med.id]: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="w-18 h-8 px-2 text-right font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between bg-slate-50">
              <span className="text-xs text-slate-600">
                Payment option selected after distributor acceptance.
              </span>
              <button
                type="button"
                onClick={() => {
                  const items = Object.entries(poQtyMap)
                    .filter(([, q]) => q > 0)
                    .map(([medicineId, qty]) => ({ medicineId, qty }));
                  if (items.length === 0) return;
                  createPurchaseOrder({ distributorId: poDistId, items });
                  setCreatingPO(false);
                  setTab('purchase');
                }}
                className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold whitespace-nowrap"
              >
                Send PO Online
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Batch Modal */}
      {addingBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Manual Batch Stock Entry</h3>
              <button type="button" onClick={() => setAddingBatch(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              value={newBatchMedId}
              onChange={(e) => setNewBatchMedId(e.target.value)}
              className="w-full h-10 px-3 text-xs bg-white border border-slate-200 rounded-lg"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newBatchNo}
              onChange={(e) => setNewBatchNo(e.target.value)}
              placeholder="Batch Number (e.g. DL2612X)"
              className="w-full h-10 px-3 text-xs font-mono border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={newBatchQty}
                onChange={(e) => setNewBatchQty(e.target.value)}
                placeholder="Quantity"
                className="h-10 px-3 text-xs font-mono border border-slate-200 rounded-lg"
              />
              <input
                type="date"
                value={newBatchExp}
                onChange={(e) => setNewBatchExp(e.target.value)}
                className="h-10 px-3 text-xs font-mono border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const med = medicines.find((m) => m.id === newBatchMedId);
                if (!med || !newBatchNo.trim()) return;
                const qty = Math.max(1, Number(newBatchQty) || 1);
                addBatch({
                  medicineId: med.id,
                  batchNumber: newBatchNo.trim().toUpperCase(),
                  distributorId: 'DST-301',
                  distributorName: 'Apex Pharma Distributors Pvt Ltd',
                  purchaseInvoice: `PINV-MAN-${Date.now().toString().slice(-4)}`,
                  purchaseDate: '2026-12-07',
                  mfgDate: '2026-10-01',
                  expiryDate: newBatchExp,
                  purchaseQty: qty,
                  freeQty: 0,
                  currentStock: qty,
                  purchasePrice: med.purchasePrice,
                  mrp: med.mrp,
                  sellingPrice: med.sellingPrice,
                  gstPercent: med.gstPercent,
                  location: 'Rack A1 · New Stock',
                });
                setNewBatchNo('');
                setAddingBatch(false);
              }}
              className="w-full h-10 rounded-xl bg-brand text-white text-xs font-semibold"
            >
              Save Batch Entry
            </button>
          </div>
        </div>
      )}

      {/* Flow B: Online Payment Gateway to Distributor */}
      <PaymentGatewayModal
        open={Boolean(payingPO)}
        title={payingPO?.distributorName || ''}
        subtitle={`Purchase Order ${payingPO?.id || ''} · Flow B Online Payment`}
        amount={payingPO?.totalAmount || 0}
        onClose={() => setPayingPO(null)}
        onComplete={(channel, succeeded) => {
          if (payingPO) {
            storeSelectPOPayment({
              poId: payingPO.id,
              method: 'ONLINE',
              channel,
              paymentSucceeded: succeeded,
            });
          }
          setPayingPO(null);
        }}
      />

      <InvoiceModal
        customerOrder={invoiceCO}
        purchaseOrder={invoicePO}
        onClose={() => {
          setInvoiceCO(null);
          setInvoicePO(null);
        }}
      />

      {addingMedicine && (
        <AddMedicineModal sourceRole="store" onClose={() => setAddingMedicine(false)} />
      )}

      <PrescriptionPreviewModal
        fileName={previewRxOrder?.rxFileName}
        fileUrl={previewRxOrder?.rxFileUrl}
        orderId={previewRxOrder?.id}
        customerName={previewRxOrder?.customerName}
        rxStatus={previewRxOrder?.rxStatus}
        onClose={() => setPreviewRxOrder(null)}
      />
    </div>
  );
}
