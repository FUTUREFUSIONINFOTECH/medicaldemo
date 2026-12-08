import React, { useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  CreditCard,
  Layers,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  Store,
  Users,
  LogOut,
  KeyRound,
  ExternalLink,
  PackagePlus,
} from 'lucide-react';
import { formatINR, usePlatform } from '../context/PlatformContext';
import { StatusText } from '../components/StatusText';
import { PortalAuthScreen } from '../components/PortalAuthScreen';
import { AddMedicineModal } from '../components/AddMedicineModal';

type AdminTab = 'overview' | 'stores' | 'distributors' | 'customers' | 'catalogue' | 'payments' | 'audit';

export function SuperAdminPortal() {
  const {
    customers,
    toggleCustomerBlock,
    stores,
    updateStoreStatus,
    distributors,
    updateDistributorStatus,
    categories,
    toggleCategory,
    addCategory,
    medicines,
    getMedicineStock,
    customerOrders,
    initiateOrderRefund,
    purchaseOrders,
    transactions,
    auditLogs,
    storeStaff,
    distributorStaff,
    isAdminLoggedIn,
    logoutAdmin,
    adminCreateStoreWithLogin,
    adminResetStoreOwnerPassword,
    adminCreateDistributorWithLogin,
    adminResetDistributorOwnerPassword,
    setRole,
    logoutStoreStaff,
    logoutDistributorStaff,
  } = usePlatform();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [paymentFlowTab, setPaymentFlowTab] = useState<'flowA' | 'flowB'>('flowA');
  const [newCatName, setNewCatName] = useState('');
  const [addingMedicine, setAddingMedicine] = useState(false);

  // Create Store + Primary Login form
  const [addingStore, setAddingStore] = useState(false);
  const [sName, setSName] = useState('');
  const [sOwner, setSOwner] = useState('');
  const [sPhone, setSPhone] = useState('+91 ');
  const [sCity, setSCity] = useState('Chennai');
  const [sAddr, setSAddr] = useState('');
  const [sGst, setSGst] = useState('');
  const [sDl, setSDl] = useState('');
  const [sLoginEmail, setSLoginEmail] = useState('');
  const [sLoginPw, setSLoginPw] = useState('store123');
  const [lastIssuedCred, setLastIssuedCred] = useState<{
    type: 'store' | 'distributor';
    name: string;
    email: string;
    pw: string;
  } | null>(null);

  // Create Distributor + Primary Login form
  const [addingDist, setAddingDist] = useState(false);
  const [dName, setDName] = useState('');
  const [dOwner, setDOwner] = useState('');
  const [dPhone, setDPhone] = useState('+91 ');
  const [dCity, setDCity] = useState('Chennai');
  const [dAddr, setDAddr] = useState('');
  const [dGst, setDGst] = useState('');
  const [dDl, setDDl] = useState('');
  const [dCredit, setDCredit] = useState('350000');
  const [dLoginEmail, setDLoginEmail] = useState('');
  const [dLoginPw, setDLoginPw] = useState('dist123');

  const stats = useMemo(() => {
    const pendingApprovals =
      stores.filter((s) => s.status === 'Pending Approval').length +
      distributors.filter((d) => d.status === 'Pending Approval').length;

    const flowAOnline = customerOrders
      .filter((o) => o.paymentMethod === 'ONLINE' && o.paymentStatus === 'Payment Successful')
      .reduce((s, o) => s + o.totalAmount, 0);
    const flowACodCollected = customerOrders
      .filter((o) => o.paymentStatus === 'COD Collected')
      .reduce((s, o) => s + o.totalAmount, 0);
    const flowACodPending = customerOrders
      .filter((o) => o.paymentStatus === 'COD Pending')
      .reduce((s, o) => s + o.totalAmount, 0);

    const flowBOnline = purchaseOrders
      .filter((p) => p.paymentStatus === 'Online Payment Successful')
      .reduce((s, p) => s + p.totalAmount, 0);
    const flowBPodCollected = purchaseOrders
      .filter((p) => p.paymentStatus === 'Payment Collected')
      .reduce((s, p) => s + p.totalAmount, 0);
    const flowBOutstanding = purchaseOrders
      .filter((p) => p.status !== 'Rejected' && p.paidAmount < p.totalAmount)
      .reduce((s, p) => s + (p.totalAmount - p.paidAmount), 0);

    return {
      pendingApprovals,
      flowAOnline,
      flowACodCollected,
      flowACodPending,
      flowBOnline,
      flowBPodCollected,
      flowBOutstanding,
      gmv: flowAOnline + flowACodCollected + flowBOnline + flowBPodCollected,
    };
  }, [stores, distributors, customerOrders, purchaseOrders]);

  const navItems: [AdminTab, string, React.ComponentType<{ className?: string }>][] = [
    ['overview', 'Overview', LayoutDashboard],
    ['stores', 'Medical Stores', Store],
    ['distributors', 'Distributors', Building2],
    ['customers', 'Customers', Users],
    ['catalogue', 'Master Catalogue', Layers],
    ['payments', 'Payment Monitoring', CreditCard],
    ['audit', 'Audit Logs', Activity],
  ];

  const maxBar = Math.max(
    stats.flowAOnline,
    stats.flowACodCollected + stats.flowACodPending,
    stats.flowBOnline,
    stats.flowBPodCollected + stats.flowBOutstanding,
    1
  );

  if (!isAdminLoggedIn) {
    return <PortalAuthScreen portal="admin" isMobile={false} />;
  }

  return (
    <div className="relative flex-1 min-h-0 flex bg-[#F7F8FA] text-slate-900">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-white border-r border-slate-200 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-100">
          <p className="text-base font-display font-bold text-brand tracking-tight">MedBridge</p>
          <p className="text-xs font-medium text-slate-900 mt-1">Super Admin Console</p>
          <p className="text-[10px] text-slate-500">Website Only · Central Governance</p>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(([id, label, Icon]) => {
            const active = tab === id;
            const pendingStores = stores.filter((s) => s.status === 'Pending Approval').length;
            const pendingDists = distributors.filter((d) => d.status === 'Pending Approval').length;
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
                {id === 'stores' && pendingStores > 0 && (
                  <span className="text-[11px] font-semibold tabular-nums text-amber-700">{pendingStores}</span>
                )}
                {id === 'distributors' && pendingDists > 0 && (
                  <span className="text-[11px] font-semibold tabular-nums text-amber-700">{pendingDists}</span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="p-3.5 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-brand shrink-0" />
            <span>Immutable payment audit</span>
          </div>
          <button
            type="button"
            onClick={logoutAdmin}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-slate-700 flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        <header className="shrink-0 h-13 px-6 bg-white border-b border-slate-200 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Super Admin <span aria-hidden="true">/</span>{' '}
            <span className="font-semibold text-slate-900 capitalize">
              {navItems.find((n) => n[0] === tab)?.[1]}
            </span>
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            {transactions.length} verified transactions · {stats.pendingApprovals} pending approval(s)
          </span>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto frame-scroll p-6 space-y-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[11px] text-slate-500">Verified Ecosystem Volume</p>
                  <p className="text-2xl font-display font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {formatINR(stats.gmv)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Flow A + Flow B settled</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[11px] text-slate-500">Active Partners</p>
                  <p className="text-2xl font-display font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {stores.filter((s) => s.status === 'Approved').length +
                      distributors.filter((d) => d.status === 'Approved').length}
                  </p>
                  <p className="text-[11px] text-amber-700 mt-0.5 tabular-nums">
                    {stats.pendingApprovals} awaiting licence approval
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[11px] text-slate-500">Customer Orders (Flow A)</p>
                  <p className="text-2xl font-display font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {customerOrders.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {customers.length} registered customers
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-[11px] text-slate-500">Distributor POs (Flow B)</p>
                  <p className="text-2xl font-display font-bold font-mono tabular-nums text-slate-900 mt-1">
                    {purchaseOrders.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    Due: {formatINR(stats.flowBOutstanding)}
                  </p>
                </div>
              </div>

              {/* Dual-Flow Payment Analytics Visual Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Dual-Flow Payment Architecture Comparison
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live distribution across Online Payment, COD, and Pay on Delivery
                    </p>
                  </div>
                  <div className="space-y-3.5 text-xs">
                    {[
                      { label: 'Flow A · Customer Online (UPI/Cards)', value: stats.flowAOnline },
                      { label: 'Flow A · Customer COD (Collected + Pending)', value: stats.flowACodCollected + stats.flowACodPending },
                      { label: 'Flow B · Store → Distributor Online', value: stats.flowBOnline },
                      { label: 'Flow B · Store → Distributor POD / Due', value: stats.flowBPodCollected + stats.flowBOutstanding },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between">
                          <span className="text-slate-700 font-medium">{row.label}</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {formatINR(row.value)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-brand rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(4, Math.round((row.value / maxBar) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Pending Licence Verifications</h2>
                    <span className="text-xs text-slate-500 tabular-nums">{stats.pendingApprovals} open</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {stores
                      .filter((s) => s.status === 'Pending Approval')
                      .map((s) => (
                        <div key={s.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-slate-900">{s.name}</p>
                            <p className="text-[11px] text-slate-500 font-mono">
                              Store · DL: {s.drugLicence}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateStoreStatus(s.id, 'Approved')}
                              className="px-2.5 py-1 rounded-lg bg-brand text-white text-[11px] font-semibold"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStoreStatus(s.id, 'Rejected')}
                              className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-[11px]"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    {distributors
                      .filter((d) => d.status === 'Pending Approval')
                      .map((d) => (
                        <div key={d.id} className="py-3 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-slate-900">{d.companyName}</p>
                            <p className="text-[11px] text-slate-500 font-mono">
                              Distributor · DL: {d.drugLicence}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateDistributorStatus(d.id, 'Approved')}
                              className="px-2.5 py-1 rounded-lg bg-brand text-white text-[11px] font-semibold"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => updateDistributorStatus(d.id, 'Rejected')}
                              className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-[11px]"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    {stats.pendingApprovals === 0 && (
                      <p className="py-6 text-xs text-slate-500 text-center">
                        All partner drug licences and GST registrations are verified.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Medical Store Management */}
          {tab === 'stores' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Medical Store Accounts & Logins ({stores.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Stores cannot self-register. Super Admin issues the single primary owner login; owners create individual staff logins inside their portal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingStore((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addingStore ? 'Close Form' : 'Create Store & Login'}
                </button>
              </div>

              {lastIssuedCred && lastIssuedCred.type === 'store' && (
                <div className="p-3.5 rounded-xl bg-brand-soft border border-brand-border flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-brand-text">
                      Primary Store Login Ready · {lastIssuedCred.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-700 mt-0.5">
                      Email: {lastIssuedCred.email} · Temp Password: {lastIssuedCred.pw}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logoutStoreStaff();
                      setRole('store');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Test Store Login Now
                  </button>
                </div>
              )}

              {addingStore && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-900">
                    Register Medical Store & Issue Primary Login
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={sName}
                      onChange={(e) => setSName(e.target.value)}
                      placeholder="Medical Store Name *"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={sOwner}
                      onChange={(e) => setSOwner(e.target.value)}
                      placeholder="Owner Full Name *"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={sPhone}
                      onChange={(e) => setSPhone(e.target.value)}
                      placeholder="Mobile Number *"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={sAddr}
                      onChange={(e) => setSAddr(e.target.value)}
                      placeholder="Store Address"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg md:col-span-2"
                    />
                    <input
                      type="text"
                      value={sCity}
                      onChange={(e) => setSCity(e.target.value)}
                      placeholder="City"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={sGst}
                      onChange={(e) => setSGst(e.target.value)}
                      placeholder="GSTIN (e.g. 33AABCM1234F1Z2)"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={sDl}
                      onChange={(e) => setSDl(e.target.value)}
                      placeholder="Drug Licence No (20B/21B)"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <div className="hidden md:block" />
                    <input
                      type="email"
                      value={sLoginEmail}
                      onChange={(e) => setSLoginEmail(e.target.value)}
                      placeholder="Login Email * (e.g. owner@newmed.in)"
                      className="h-9 px-3 text-xs font-mono border border-brand-border bg-brand-soft/40 rounded-lg md:col-span-2"
                    />
                    <input
                      type="text"
                      value={sLoginPw}
                      onChange={(e) => setSLoginPw(e.target.value)}
                      placeholder="Initial Password *"
                      className="h-9 px-3 text-xs font-mono border border-brand-border bg-brand-soft/40 rounded-lg"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!sName.trim() || !sOwner.trim() || !sLoginEmail.trim() || !sLoginPw.trim()) return;
                        const created = adminCreateStoreWithLogin({
                          name: sName,
                          ownerName: sOwner,
                          phone: sPhone,
                          email: sLoginEmail,
                          loginEmail: sLoginEmail,
                          loginPassword: sLoginPw,
                          address: sAddr || `${sCity}, Tamil Nadu`,
                          city: sCity,
                          gstNumber: sGst || '33NEWST1092F1Z4',
                          drugLicence: sDl || 'TN/CHN/20B-21B/2026/10422',
                        });
                        setLastIssuedCred({
                          type: 'store',
                          name: created.name,
                          email: created.loginEmail,
                          pw: created.loginPassword,
                        });
                        setSName('');
                        setSOwner('');
                        setSPhone('+91 ');
                        setSAddr('');
                        setSGst('');
                        setSDl('');
                        setSLoginEmail('');
                        setSLoginPw('store123');
                        setAddingStore(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold"
                    >
                      Create Store & Issue Login
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs min-w-[820px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-4 py-3">Medical Store</th>
                      <th className="text-left font-medium px-4 py-3">Primary Login & Staff</th>
                      <th className="text-left font-medium px-4 py-3">GST & Drug Licence</th>
                      <th className="text-left font-medium px-4 py-3">Status</th>
                      <th className="text-right font-medium px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stores.map((s) => {
                      const staffCount = storeStaff.filter((st) => st.storeId === s.id).length;
                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{s.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {s.ownerName} · {s.city}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                            <p>{s.loginEmail}</p>
                            <p className="text-slate-400">
                              Pass: {s.loginPassword} · <span className="font-sans">{staffCount} login(s)</span>
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                            <p>{s.gstNumber}</p>
                            <p className="text-slate-400">{s.drugLicence}</p>
                          </td>
                          <td className="px-4 py-3">
                            <StatusText label={s.status} compact />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adminResetStoreOwnerPassword(s.id, 'store@2026')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-100"
                                title="Reset primary login password to store@2026"
                              >
                                <KeyRound className="w-3 h-3" />
                                Reset PW
                              </button>
                              {s.status === 'Pending Approval' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateStoreStatus(s.id, 'Approved')}
                                    className="px-2.5 py-1 rounded bg-brand text-white text-[11px] font-semibold"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateStoreStatus(s.id, 'Rejected')}
                                    className="px-2.5 py-1 rounded border border-red-200 text-red-700 text-[11px]"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateStoreStatus(s.id, s.status === 'Approved' ? 'Suspended' : 'Approved')
                                  }
                                  className="px-2.5 py-1 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                                >
                                  {s.status === 'Approved' ? 'Suspend' : 'Activate'}
                                </button>
                              )}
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

          {/* Distributor Management */}
          {tab === 'distributors' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Medicine Distributor Logins ({distributors.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Distributors cannot self-register. Super Admin registers each distributor and issues their login credentials.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingDist((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addingDist ? 'Close Form' : 'Create Distributor & Login'}
                </button>
              </div>

              {lastIssuedCred && lastIssuedCred.type === 'distributor' && (
                <div className="p-3.5 rounded-xl bg-brand-soft border border-brand-border flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-brand-text">
                      Distributor Login Ready · {lastIssuedCred.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-700 mt-0.5">
                      Email: {lastIssuedCred.email} · Temp Password: {lastIssuedCred.pw}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logoutDistributorStaff();
                      setRole('distributor');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Test Distributor Login
                  </button>
                </div>
              )}

              {addingDist && (
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-900">
                    Register Distributor & Issue Login
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={dName}
                      onChange={(e) => setDName(e.target.value)}
                      placeholder="Company Name *"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={dOwner}
                      onChange={(e) => setDOwner(e.target.value)}
                      placeholder="Owner / Admin Name *"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={dPhone}
                      onChange={(e) => setDPhone(e.target.value)}
                      placeholder="Mobile Number *"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={dAddr}
                      onChange={(e) => setDAddr(e.target.value)}
                      placeholder="Warehouse Address"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg md:col-span-2"
                    />
                    <input
                      type="text"
                      value={dCity}
                      onChange={(e) => setDCity(e.target.value)}
                      placeholder="City"
                      className="h-9 px-3 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={dGst}
                      onChange={(e) => setDGst(e.target.value)}
                      placeholder="GSTIN"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={dDl}
                      onChange={(e) => setDDl(e.target.value)}
                      placeholder="Wholesale Drug Licence"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="number"
                      value={dCredit}
                      onChange={(e) => setDCredit(e.target.value)}
                      placeholder="Credit Limit (INR)"
                      className="h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <input
                      type="email"
                      value={dLoginEmail}
                      onChange={(e) => setDLoginEmail(e.target.value)}
                      placeholder="Login Email * (e.g. admin@newdist.in)"
                      className="h-9 px-3 text-xs font-mono border border-brand-border bg-brand-soft/40 rounded-lg md:col-span-2"
                    />
                    <input
                      type="text"
                      value={dLoginPw}
                      onChange={(e) => setDLoginPw(e.target.value)}
                      placeholder="Initial Password *"
                      className="h-9 px-3 text-xs font-mono border border-brand-border bg-brand-soft/40 rounded-lg"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!dName.trim() || !dOwner.trim() || !dLoginEmail.trim() || !dLoginPw.trim()) return;
                        const created = adminCreateDistributorWithLogin({
                          companyName: dName,
                          ownerName: dOwner,
                          contactPerson: dOwner,
                          phone: dPhone,
                          email: dLoginEmail,
                          loginEmail: dLoginEmail,
                          loginPassword: dLoginPw,
                          address: dAddr || `${dCity} Pharma Hub`,
                          city: dCity,
                          gstNumber: dGst || '33NEWDT9901K1Z5',
                          drugLicence: dDl || 'TN/WH/20B-21B/2026/08812',
                          creditLimit: Number(dCredit) || 350000,
                        });
                        setLastIssuedCred({
                          type: 'distributor',
                          name: created.companyName,
                          email: created.loginEmail,
                          pw: created.loginPassword,
                        });
                        setDName('');
                        setDOwner('');
                        setDPhone('+91 ');
                        setDAddr('');
                        setDGst('');
                        setDDl('');
                        setDLoginEmail('');
                        setDLoginPw('dist123');
                        setAddingDist(false);
                      }}
                      className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold"
                    >
                      Create Distributor & Issue Login
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs min-w-[820px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="text-left font-medium px-4 py-3">Distributor Company</th>
                      <th className="text-left font-medium px-4 py-3">Issued Login & Staff</th>
                      <th className="text-left font-medium px-4 py-3">GST & Wholesale Licence</th>
                      <th className="text-right font-medium px-4 py-3">Credit Limit</th>
                      <th className="text-left font-medium px-4 py-3">Status</th>
                      <th className="text-right font-medium px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {distributors.map((d) => {
                      const dStaffCount = distributorStaff.filter((ds) => ds.distributorId === d.id).length;
                      return (
                        <tr key={d.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{d.companyName}</p>
                            <p className="text-[11px] text-slate-500">
                              {d.ownerName} · {d.city}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
                            <p>{d.loginEmail}</p>
                            <p className="text-slate-400">
                              Pass: {d.loginPassword} · <span className="font-sans">{dStaffCount} login(s)</span>
                            </p>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                            <p>{d.gstNumber}</p>
                            <p className="text-slate-400">{d.drugLicence}</p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">
                            {formatINR(d.creditLimit)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusText label={d.status} compact />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adminResetDistributorOwnerPassword(d.id, 'dist@2026')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-100"
                                title="Reset password to dist@2026"
                              >
                                <KeyRound className="w-3 h-3" />
                                Reset PW
                              </button>
                              {d.status === 'Pending Approval' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateDistributorStatus(d.id, 'Approved')}
                                    className="px-2.5 py-1 rounded bg-brand text-white text-[11px] font-semibold"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateDistributorStatus(d.id, 'Rejected')}
                                    className="px-2.5 py-1 rounded border border-red-200 text-red-700 text-[11px]"
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDistributorStatus(d.id, d.status === 'Approved' ? 'Inactive' : 'Approved')
                                  }
                                  className="px-2.5 py-1 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                                >
                                  {d.status === 'Approved' ? 'Deactivate' : 'Activate'}
                                </button>
                              )}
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

          {/* Customer Management */}
          {tab === 'customers' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs min-w-[640px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Customer</th>
                    <th className="text-left font-medium px-4 py-3">Phone / OTP</th>
                    <th className="text-left font-medium px-4 py-3">City</th>
                    <th className="text-right font-medium px-4 py-3">Orders</th>
                    <th className="text-left font-medium px-4 py-3">Status</th>
                    <th className="text-right font-medium px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => {
                    const ordCount = customerOrders.filter((o) => o.customerId === c.id).length;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{c.name}</p>
                          <p className="text-[11px] text-slate-500">{c.email}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600">{c.phone}</td>
                        <td className="px-4 py-3 text-slate-600">{c.city}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{ordCount}</td>
                        <td className="px-4 py-3">
                          <StatusText label={c.status} compact />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleCustomerBlock(c.id)}
                            className="px-2.5 py-1 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {c.status === 'Active' ? 'Block' : 'Unblock'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Master Catalogue (Medicines + 28 Configurable Categories) */}
          {tab === 'catalogue' && (
            <div className="space-y-6">
              {/* Master Medicine Products */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-display font-bold text-slate-900">
                      Master Medicine Products ({medicines.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Products added by Super Admin, Medical Stores, or Distributors stay synced across the entire platform.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingMedicine(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Add New Medicine
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs min-w-[760px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="text-left font-medium px-3.5 py-2.5">Medicine / Composition</th>
                        <th className="text-left font-medium px-3.5 py-2.5">Category</th>
                        <th className="text-right font-medium px-3.5 py-2.5">Wholesale / Sell / MRP</th>
                        <th className="text-right font-medium px-3.5 py-2.5">Store Stock</th>
                        <th className="text-right font-medium px-3.5 py-2.5">Dist. Stock</th>
                        <th className="text-left font-medium px-3.5 py-2.5">Added By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medicines.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={m.image}
                                alt={m.name}
                                className="w-8 h-8 rounded object-cover bg-slate-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-slate-900 truncate">
                                  {m.name}
                                  {m.rxRequired && (
                                    <span className="text-[10px] text-amber-700 font-medium"> · Rx</span>
                                  )}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {m.genericName} · {m.packSize} · GST {m.gstPercent}%
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700">{m.category}</td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {formatINR(m.wholesalePrice)} / {formatINR(m.sellingPrice)} / {formatINR(m.mrp)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {getMedicineStock(m.id)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700">
                            {m.distributorStock}
                          </td>
                          <td className="px-3.5 py-2.5 text-[11px] text-slate-600 whitespace-nowrap">
                            {m.addedByName || 'Super Admin (Master)'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 28 Configurable Categories */}
              <div className="space-y-4 pt-2 border-t border-slate-200/80">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-900">
                    Configurable Medicine Categories ({categories.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Toggling any category updates the Customer App & Website immediately.
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Add new category..."
                    className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCatName.trim()) return;
                      addCategory(newCatName);
                      setNewCatName('');
                    }}
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className={cat.active ? 'font-medium text-slate-900' : 'text-slate-400 line-through'}>
                      {cat.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${
                        cat.active ? 'bg-brand' : 'bg-slate-200'
                      }`}
                      aria-label={`Toggle ${cat.name}`}
                    >
                      <span
                        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                          cat.active ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
              </div>
            </div>
          )}

          {/* Centralized Payment Monitoring (Flow A & Flow B) */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-lg bg-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setPaymentFlowTab('flowA')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      paymentFlowTab === 'flowA' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Flow A · Customer → Store
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentFlowTab('flowB')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      paymentFlowTab === 'flowB' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Flow B · Store → Distributor
                  </button>
                </div>
                <span className="text-[11px] text-slate-500">
                  Read-only completed ledger · Role-based refund authorization
                </span>
              </div>

              {paymentFlowTab === 'flowA' ? (
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs min-w-[740px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="text-left font-medium px-4 py-3">Order ID</th>
                        <th className="text-left font-medium px-4 py-3">Customer / Store</th>
                        <th className="text-left font-medium px-4 py-3">Method & Txn ID</th>
                        <th className="text-right font-medium px-4 py-3">Amount</th>
                        <th className="text-left font-medium px-4 py-3">Status</th>
                        <th className="text-right font-medium px-4 py-3">Refund</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {customerOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3 font-mono font-medium text-slate-900">{o.id}</td>
                          <td className="px-4 py-3">
                            <p className="text-slate-900">{o.customerName}</p>
                            <p className="text-[11px] text-slate-500">{o.storeName}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-slate-700">
                              {o.paymentMethod === 'ONLINE' ? `Online (${o.paymentChannel})` : 'COD'}
                            </p>
                            <p className="text-[10px] font-mono text-slate-400">
                              {o.transactionId || 'Pending collection'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold">
                            {formatINR(o.totalAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <StatusText label={o.paymentStatus} compact />
                          </td>
                          <td className="px-4 py-3 text-right">
                            {o.paymentStatus === 'Payment Successful' ? (
                              <button
                                type="button"
                                onClick={() => initiateOrderRefund(o.id)}
                                className="px-2.5 py-1 rounded border border-slate-200 text-[11px] text-slate-700 hover:bg-slate-100"
                              >
                                Refund
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">{o.refundStatus || '—'}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs min-w-[740px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="text-left font-medium px-4 py-3">PO ID</th>
                        <th className="text-left font-medium px-4 py-3">Store → Distributor</th>
                        <th className="text-left font-medium px-4 py-3">Method & Txn ID</th>
                        <th className="text-right font-medium px-4 py-3">Total / Paid</th>
                        <th className="text-right font-medium px-4 py-3">Outstanding</th>
                        <th className="text-left font-medium px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchaseOrders.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 font-mono font-medium text-slate-900">{p.id}</td>
                          <td className="px-4 py-3">
                            <p className="text-slate-900">{p.storeName}</p>
                            <p className="text-[11px] text-slate-500">{p.distributorName}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-slate-700">
                              {p.paymentMethod === 'UNSELECTED'
                                ? 'Unselected'
                                : `${p.paymentMethod} (${p.paymentChannel || '—'})`}
                            </p>
                            <p className="text-[10px] font-mono text-slate-400">
                              {p.transactionId || p.collectionDate || 'Awaiting settlement'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {formatINR(p.totalAmount)} / {formatINR(p.paidAmount)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-amber-700">
                            {formatINR(Math.max(0, p.totalAmount - p.paidAmount))}
                          </td>
                          <td className="px-4 py-3">
                            <StatusText label={p.paymentStatus} compact />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Live Platform Audit Logs */}
          {tab === 'audit' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs min-w-[680px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="text-left font-medium px-4 py-3">Timestamp</th>
                    <th className="text-left font-medium px-4 py-3">Actor</th>
                    <th className="text-left font-medium px-4 py-3">Action</th>
                    <th className="text-left font-medium px-4 py-3">Entity</th>
                    <th className="text-left font-medium px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 whitespace-nowrap">
                        {log.actorName}{' '}
                        <span className="text-[10px] text-slate-400 capitalize">({log.actorRole})</span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                        {log.entity}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {addingMedicine && (
        <AddMedicineModal sourceRole="admin" onClose={() => setAddingMedicine(false)} />
      )}
    </div>
  );
}
