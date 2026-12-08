import React, { useMemo, useState } from 'react';
import {
  Bell,
  Boxes,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Truck,
  Wallet,
  X,
  Users,
  LogOut,
  Plus,
  KeyRound,
  UserCheck,
  PackagePlus,
} from 'lucide-react';
import { formatINR, usePlatform } from '../context/PlatformContext';
import {
  DeliveryMode,
  DistributorPurchaseOrder,
  DistributorStaffRole,
  PodChannel,
} from '../types/pharmacy';
import { StatusText } from '../components/StatusText';
import { InvoiceModal } from '../components/InvoiceModal';
import { PortalAuthScreen } from '../components/PortalAuthScreen';
import { AddMedicineModal } from '../components/AddMedicineModal';

type DistTab = 'dashboard' | 'orders' | 'catalogue' | 'payments' | 'delivery' | 'staff';

interface DistributorPortalProps {
  isMobile: boolean;
}

export function DistributorPortal({ isMobile }: DistributorPortalProps) {
  const {
    medicines,
    stores,
    purchaseOrders,
    distributorReviewPO,
    distributorUpdatePOStatus,
    distributorConfirmPodCollection,
    addDistributorStock,
    notifications,
    markNotificationsRead,
    activeDistributorStaff,
    logoutDistributorStaff,
    distributorStaff,
    addDistributorStaff,
    toggleDistributorStaffStatus,
    resetDistributorStaffPassword,
  } = usePlatform();

  const [tab, setTab] = useState<DistTab>('dashboard');
  const [addingMedicine, setAddingMedicine] = useState(false);
  const [addingStaff, setAddingStaff] = useState(false);
  const [stName, setStName] = useState('');
  const [stRole, setStRole] = useState<DistributorStaffRole>('Dispatch Manager');
  const [stPhone, setStPhone] = useState('+91 ');
  const [stEmail, setStEmail] = useState('');
  const [stPw, setStPw] = useState('staff123');
  const [filter, setFilter] = useState<string>('All');
  const [showNotifs, setShowNotifs] = useState(false);
  const [invoicePO, setInvoicePO] = useState<DistributorPurchaseOrder | null>(null);
  const [dispatchMode, setDispatchMode] = useState<Record<string, DeliveryMode>>({});
  const [podMethod, setPodMethod] = useState<Record<string, PodChannel>>({});

  const distPOs = purchaseOrders;

  const filteredPOs = useMemo(() => {
    if (filter === 'All') return distPOs;
    return distPOs.filter((p) => p.status === filter);
  }, [distPOs, filter]);

  const metrics = useMemo(() => {
    const newPOs = distPOs.filter((p) => p.status === 'New Order').length;
    const onlineReceived = distPOs
      .filter((p) => p.paymentStatus === 'Online Payment Successful')
      .reduce((s, p) => s + p.totalAmount, 0);
    const podCollected = distPOs
      .filter((p) => p.paymentStatus === 'Payment Collected')
      .reduce((s, p) => s + p.totalAmount, 0);
    const pendingPod = distPOs
      .filter((p) => p.paymentStatus === 'Pay on Delivery')
      .reduce((s, p) => s + p.totalAmount, 0);
    const outstanding = distPOs
      .filter((p) => p.status !== 'Rejected' && p.paidAmount < p.totalAmount)
      .reduce((s, p) => s + (p.totalAmount - p.paidAmount), 0);
    const totalStock = medicines.reduce((s, m) => s + m.distributorStock, 0);
    const lowStock = medicines.filter((m) => m.distributorStock < 150).length;
    return { newPOs, onlineReceived, podCollected, pendingPod, outstanding, totalStock, lowStock };
  }, [distPOs, medicines]);

  const unreadNotifs = notifications.filter((n) => n.role === 'distributor' && !n.read);
  const roleNotifs = notifications.filter((n) => n.role === 'distributor');

  const navItems: [DistTab, string, React.ComponentType<{ className?: string }>][] = [
    ['dashboard', 'Overview', LayoutDashboard],
    ['orders', 'Orders', ClipboardList],
    ['catalogue', 'Stock', Boxes],
    ['delivery', 'Dispatch', Truck],
    ['payments', 'Payments', Wallet],
    ['staff', 'Staff', Users],
  ];

  const myDistStaff = useMemo(
    () =>
      distributorStaff.filter(
        (d) => d.distributorId === (activeDistributorStaff?.distributorId || 'DST-301')
      ),
    [distributorStaff, activeDistributorStaff]
  );

  if (!activeDistributorStaff) {
    return <PortalAuthScreen portal="distributor" isMobile={isMobile} />;
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col md:flex-row bg-[#F7F8FA] text-slate-900">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <aside className="w-56 shrink-0 bg-white border-r border-slate-200 flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100">
            <p className="text-base font-display font-bold text-brand tracking-tight">MedBridge</p>
            <p className="text-xs font-medium text-slate-900 mt-1 truncate">
              {activeDistributorStaff.distributorName}
            </p>
            <p className="text-[10px] text-slate-500 font-mono truncate">WH: TN/WH/20B/00451</p>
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
                  {id === 'orders' && metrics.newPOs > 0 && (
                    <span className="text-[11px] font-semibold tabular-nums text-brand">
                      {metrics.newPOs}
                    </span>
                  )}
                  {id === 'staff' && (
                    <span className="text-[11px] tabular-nums text-slate-400">
                      {myDistStaff.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
          <div className="p-3.5 border-t border-slate-100 space-y-2">
            <div className="text-[11px]">
              <p className="font-semibold text-slate-900 truncate">{activeDistributorStaff.name}</p>
              <p className="text-slate-500 truncate">{activeDistributorStaff.role}</p>
            </div>
            <button
              type="button"
              onClick={logoutDistributorStaff}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch / Logout
            </button>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        <header className="shrink-0 h-13 px-4 md:px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {isMobile ? (
              <>
                <p className="text-sm font-display font-bold text-slate-900 truncate">
                  {activeDistributorStaff.distributorName}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {activeDistributorStaff.name} · {activeDistributorStaff.role}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Distributor Portal <span aria-hidden="true">/</span>{' '}
                <span className="font-semibold text-slate-900 capitalize">{tab}</span>
                <span className="ml-3 text-[11px] text-slate-400">
                  Signed in as <span className="text-slate-700 font-medium">{activeDistributorStaff.name}</span> ({activeDistributorStaff.role})
                </span>
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowNotifs((v) => !v);
                markNotificationsRead('distributor');
              }}
              className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100"
              aria-label="Distributor notifications"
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
                onClick={logoutDistributorStaff}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {showNotifs && (
          <div className="absolute top-14 right-3 z-40 w-80 max-w-[calc(100%-24px)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">Dispatch & Payment Alerts</span>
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

        <main className={`flex-1 min-h-0 overflow-y-auto frame-scroll ${isMobile ? 'p-3.5 space-y-4' : 'p-6 space-y-6'}`}>
          {tab === 'dashboard' && (
            <>
              <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-4'}`}>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Medical Stores</p>
                  <p className="text-xl font-display font-bold text-slate-900 tabular-nums font-mono mt-1">
                    {stores.filter((s) => s.status === 'Approved').length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{metrics.newPOs} new PO(s)</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Online Received</p>
                  <p className="text-xl font-display font-bold text-emerald-700 tabular-nums font-mono mt-1">
                    {formatINR(metrics.onlineReceived)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Gateway verified</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">POD Pending</p>
                  <p className="text-xl font-display font-bold text-amber-700 tabular-nums font-mono mt-1">
                    {formatINR(metrics.pendingPod)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Collected: {formatINR(metrics.podCollected)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Warehouse Stock</p>
                  <p className="text-xl font-display font-bold text-slate-900 tabular-nums font-mono mt-1">
                    {metrics.totalStock.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{metrics.lowStock} low SKUs</p>
                </div>
              </div>

              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">Recent Store Purchase Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Manage all
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {distPOs.map((po) => (
                    <div key={po.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">
                          <span className="font-mono">{po.id}</span> · {po.storeName}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                          {formatINR(po.totalAmount)} · {po.paymentMethod === 'UNSELECTED' ? 'Awaiting Payment Choice' : po.paymentMethod}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusText label={po.paymentStatus} compact />
                        <StatusText label={po.status} compact />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* Store Purchase Orders Workflow */}
          {tab === 'orders' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {['All', 'New Order', 'Accepted', 'Preparing', 'Dispatched', 'Delivered', 'Stock Received'].map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                        filter === f
                          ? 'bg-brand text-white'
                          : 'bg-white border border-slate-200 text-slate-600'
                      }`}
                    >
                      {f}
                    </button>
                  )
                )}
              </div>

              <div className="space-y-3">
                {filteredPOs.map((po) => {
                  const readyToPrepare =
                    po.status === 'Accepted' &&
                    (po.paymentStatus === 'Online Payment Successful' || po.paymentStatus === 'Pay on Delivery');

                  return (
                    <div key={po.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            <span className="font-mono">{po.id}</span> · {po.storeName}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{po.storeAddress}</p>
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
                              {it.qty} × {it.name} (+{it.freeQty} free) ·{' '}
                              <span className="font-mono text-[11px] text-slate-400">Batch {it.batchNumber}</span>
                            </span>
                            <span className="font-mono tabular-nums">{formatINR(it.qty * it.unitPrice)}</span>
                          </div>
                        ))}
                      </div>

                      {po.status === 'Accepted' && po.paymentMethod === 'UNSELECTED' && (
                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          Waiting for {po.storeName} to select Online Payment or Pay on Delivery in the Medical Store portal.
                        </p>
                      )}

                      {(po.createdByStaff || po.handledByStaff || po.dispatchedByStaff || po.podCollectedByStaff) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                          <UserCheck className="w-3.5 h-3.5 text-brand shrink-0" />
                          {po.createdByStaff && (
                            <span>
                              Requested by: <span className="text-slate-800 font-medium">{po.createdByStaff}</span>
                            </span>
                          )}
                          {po.handledByStaff && (
                            <span>
                              Handled: <span className="text-slate-800 font-medium">{po.handledByStaff}</span>
                            </span>
                          )}
                          {po.dispatchedByStaff && (
                            <span>
                              Dispatched: <span className="text-slate-800 font-medium">{po.dispatchedByStaff}</span>
                            </span>
                          )}
                          {po.podCollectedByStaff && (
                            <span>
                              POD: <span className="text-slate-800 font-medium">{po.podCollectedByStaff}</span>
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <StatusText label={po.status} />
                        <div className="flex flex-wrap items-center gap-1.5">
                          {po.status === 'New Order' && (
                            <>
                              <button
                                type="button"
                                onClick={() => distributorReviewPO(po.id, true)}
                                className="px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold"
                              >
                                Accept & Confirm Amount
                              </button>
                              <button
                                type="button"
                                onClick={() => distributorReviewPO(po.id, false, 'Batch out of stock')}
                                className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {readyToPrepare && (
                            <button
                              type="button"
                              onClick={() => distributorUpdatePOStatus(po.id, 'Preparing')}
                              className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                            >
                              Prepare Medicines
                            </button>
                          )}

                          {po.status === 'Preparing' && (
                            <>
                              <select
                                value={dispatchMode[po.id] || 'Delivery Staff'}
                                onChange={(e) =>
                                  setDispatchMode((m) => ({
                                    ...m,
                                    [po.id]: e.target.value as DeliveryMode,
                                  }))
                                }
                                className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-lg"
                              >
                                <option value="Self-Delivery">Self-Delivery</option>
                                <option value="Delivery Staff">Delivery Staff</option>
                                <option value="Third-Party Courier">Third-Party Courier</option>
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  distributorUpdatePOStatus(po.id, 'Dispatched', {
                                    deliveryMode: dispatchMode[po.id] || 'Delivery Staff',
                                    deliveryStaff: 'Selvam V (TN-09-CZ-4412)',
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                              >
                                Dispatch Order
                              </button>
                            </>
                          )}

                          {(po.status === 'Dispatched' || po.status === 'Delivered') &&
                            po.paymentMethod === 'POD' &&
                            po.paymentStatus === 'Pay on Delivery' && (
                              <>
                                <select
                                  value={podMethod[po.id] || 'UPI'}
                                  onChange={(e) =>
                                    setPodMethod((m) => ({ ...m, [po.id]: e.target.value as PodChannel }))
                                  }
                                  className="h-8 px-2 text-xs bg-white border border-slate-200 rounded-lg"
                                >
                                  <option value="UPI">UPI</option>
                                  <option value="Cash">Cash</option>
                                  <option value="Bank Transfer">Bank Transfer</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() =>
                                    distributorConfirmPodCollection(po.id, podMethod[po.id] || 'UPI')
                                  }
                                  className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                                >
                                  Confirm POD Collected
                                </button>
                              </>
                            )}

                          {po.status === 'Dispatched' && po.paymentMethod === 'ONLINE' && (
                            <button
                              type="button"
                              onClick={() => distributorUpdatePOStatus(po.id, 'Delivered')}
                              className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                            >
                              Mark Delivered
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setInvoicePO(po)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Invoice
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Wholesale Catalogue & Warehouse Stock */}
          {tab === 'catalogue' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-display font-bold text-slate-900">
                    Wholesale Medicine Catalogue ({medicines.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Add newly arrived wholesale products — immediately orderable by Medical Stores.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingMedicine(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <PackagePlus className="w-3.5 h-3.5" />
                  Add Medicine
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs min-w-[660px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-3.5 py-2.5">Medicine / Manufacturer</th>
                      <th className="text-left font-medium px-3.5 py-2.5">SKU / HSN</th>
                      <th className="text-right font-medium px-3.5 py-2.5">MOQ</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Wholesale / MRP</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Available</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {medicines.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5">
                          <p className="font-medium text-slate-900">
                            {m.name}
                            {m.rxRequired && (
                              <span className="text-[10px] text-amber-700 font-medium"> · Rx</span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {m.manufacturer}
                            {m.addedByName && (
                              <span className="text-slate-400"> · Added by {m.addedByName}</span>
                            )}
                          </p>
                        </td>
                      <td className="px-3.5 py-2.5 font-mono text-slate-600">
                        {m.sku} · {m.hsnCode}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">{m.moq}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                        {formatINR(m.wholesalePrice)} / {formatINR(m.mrp)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                        <span className={m.distributorStock < 150 ? 'text-amber-700' : 'text-slate-900'}>
                          {m.distributorStock}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => addDistributorStock(m.id, 100)}
                          className="px-2.5 py-1 rounded border border-slate-200 hover:bg-brand-soft hover:border-brand text-[11px] font-medium"
                        >
                          +100 Stock
                        </button>
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Delivery Tracking */}
          {tab === 'delivery' && (
            <div className="space-y-3">
              <h2 className="text-base font-display font-bold text-slate-900">Dispatch & Proof of Delivery</h2>
              <div className="space-y-3">
                {distPOs
                  .filter((p) => ['Dispatched', 'Delivered', 'Stock Received'].includes(p.status))
                  .map((po) => (
                    <div key={po.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">
                          <span className="font-mono">{po.id}</span> · {po.storeName}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          Mode: {po.deliveryMode || 'Delivery Staff'} · Staff: {po.deliveryStaff || 'Unassigned'}
                        </p>
                        {po.proofOfDelivery && (
                          <p className="text-emerald-700 mt-1">POD: {po.proofOfDelivery}</p>
                        )}
                      </div>
                      <div className="text-right space-y-1">
                        <StatusText label={po.status} />
                        <p className="text-[11px] text-slate-500 font-mono">
                          Dispatched: {po.dispatchDate || '—'}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Distributor Payment Dashboard */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Total Online Payments</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-1">
                    {formatINR(metrics.onlineReceived)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">POD Collected</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {formatINR(metrics.podCollected)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500">Outstanding Receivables</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-1">
                    {formatINR(metrics.outstanding)}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs min-w-[620px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-3.5 py-2.5">PO / Invoice</th>
                      <th className="text-left font-medium px-3.5 py-2.5">Medical Store</th>
                      <th className="text-left font-medium px-3.5 py-2.5">Method</th>
                      <th className="text-right font-medium px-3.5 py-2.5">Amount</th>
                      <th className="text-left font-medium px-3.5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {distPOs.map((po) => (
                      <tr key={po.id}>
                        <td className="px-3.5 py-2.5 font-mono text-slate-900">
                          {po.id}
                          <p className="text-[10px] text-slate-400">{po.transactionId || po.invoiceNo}</p>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-700">{po.storeName}</td>
                        <td className="px-3.5 py-2.5 text-slate-600">
                          {po.paymentMethod === 'UNSELECTED'
                            ? 'Pending'
                            : `${po.paymentMethod}${po.paymentChannel ? ` (${po.paymentChannel})` : ''}`}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold">
                          {formatINR(po.totalAmount)}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <StatusText label={po.paymentStatus} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Distributor Staff Logins */}
          {tab === 'staff' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Distributor Staff Logins ({myDistStaff.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Primary login issued by Super Admin · Dispatch & billing team logins managed here.
                  </p>
                </div>
                {activeDistributorStaff.role === 'Distributor Admin' && (
                  <button
                    type="button"
                    onClick={() => setAddingStaff((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {addingStaff ? 'Close' : 'Add Staff'}
                  </button>
                )}
              </div>

              {addingStaff && activeDistributorStaff.role === 'Distributor Admin' && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-1' : 'grid-cols-3'}`}>
                    <input
                      type="text"
                      value={stName}
                      onChange={(e) => setStName(e.target.value)}
                      placeholder="Full Name"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <select
                      value={stRole}
                      onChange={(e) => setStRole(e.target.value as DistributorStaffRole)}
                      className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="Dispatch Manager">Dispatch Manager</option>
                      <option value="Billing Executive">Billing Executive</option>
                    </select>
                    <input
                      type="text"
                      value={stPhone}
                      onChange={(e) => setStPhone(e.target.value)}
                      placeholder="Phone"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="email"
                      value={stEmail}
                      onChange={(e) => setStEmail(e.target.value)}
                      placeholder="Login Email"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={stPw}
                      onChange={(e) => setStPw(e.target.value)}
                      placeholder="Initial Password"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!stName.trim() || !stEmail.trim() || !stPw.trim()) return;
                        addDistributorStaff({
                          distributorId: activeDistributorStaff.distributorId,
                          name: stName,
                          role: stRole,
                          phone: stPhone,
                          email: stEmail,
                          password: stPw,
                        });
                        setStName('');
                        setStEmail('');
                        setStPhone('+91 ');
                        setStPw('staff123');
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
                {myDistStaff.map((ds) => (
                  <div key={ds.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {ds.name} <span className="font-normal text-slate-500">· {ds.role}</span>
                        {ds.id === activeDistributorStaff.id && (
                          <span className="ml-1.5 text-[11px] font-medium text-brand">(You)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {ds.email} · Pass: {ds.password}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusText label={ds.status} compact />
                      {activeDistributorStaff.role === 'Distributor Admin' &&
                        ds.role !== 'Distributor Admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() => resetDistributorStaffPassword(ds.email, 'reset123')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-[11px]"
                            >
                              <KeyRound className="w-3 h-3" />
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleDistributorStaffStatus(ds.id)}
                              className="px-2 py-1 rounded border border-slate-200 text-[11px]"
                            >
                              {ds.status === 'Active' ? 'Disable' : 'Enable'}
                            </button>
                          </>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* Mobile Bottom Tab Bar */}
        {isMobile && (
          <nav className="shrink-0 h-15 bg-white border-t border-slate-200 grid grid-cols-6 items-center px-0.5">
            {navItems.map(([id, label, Icon]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex flex-col items-center justify-center min-h-[44px] ${
                    active ? 'text-brand' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                  <span className="text-[9px] font-medium mt-0.5 leading-none">{label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <InvoiceModal purchaseOrder={invoicePO} onClose={() => setInvoicePO(null)} />

      {addingMedicine && (
        <AddMedicineModal sourceRole="distributor" onClose={() => setAddingMedicine(false)} />
      )}
    </div>
  );
}
