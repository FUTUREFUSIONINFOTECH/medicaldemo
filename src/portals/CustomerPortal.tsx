import React, { useMemo, useState } from 'react';
import {
  Bell,
  FileText,
  Heart,
  Home,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Upload,
  User,
  ClipboardList,
  Check,
  X,
  ChevronRight,
  CreditCard,
  Banknote,
  LogOut,
  Eye,
} from 'lucide-react';
import { formatINR, usePlatform } from '../context/PlatformContext';
import { ASSETS } from '../data/seedData';
import { CustomerOrder, Medicine } from '../types/pharmacy';
import { StatusText } from '../components/StatusText';
import { PaymentGatewayModal } from '../components/PaymentGatewayModal';
import { InvoiceModal } from '../components/InvoiceModal';
import { PortalAuthScreen } from '../components/PortalAuthScreen';
import { PrescriptionPreviewModal } from '../components/PrescriptionPreviewModal';

type CustomerTab = 'home' | 'categories' | 'cart' | 'orders' | 'account';

interface CustomerPortalProps {
  isMobile: boolean;
}

const ORDER_STEPS: CustomerOrder['orderStatus'][] = [
  'Pending Verification',
  'Accepted',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

export function CustomerPortal({ isMobile }: CustomerPortalProps) {
  const {
    categories,
    medicines,
    stores,
    getMedicineStock,
    cart,
    favourites,
    addToCart,
    updateCartQty,
    toggleFavourite,
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    addAddress,
    customerOrders,
    placeCustomerOrder,
    notifications,
    markNotificationsRead,
    pushToast,
    activeCustomer,
    logoutCustomer,
  } = usePlatform();

  const [tab, setTab] = useState<CustomerTab>('home');
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedMed, setSelectedMed] = useState<Medicine | null>(null);
  const [rxFileName, setRxFileName] = useState<string>('');
  const [rxFileUrl, setRxFileUrl] = useState<string>('');
  const [previewRx, setPreviewRx] = useState<{
    fileName?: string;
    fileUrl?: string;
    orderId?: string;
    rxStatus?: string;
  } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'COD'>('ONLINE');
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<CustomerOrder | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);

  const handleRxFileSelect = (file: File | undefined, redirectToCart = false) => {
    if (!file) return;
    setRxFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRxFileUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    if (redirectToCart) {
      pushToast(`Prescription "${file.name}" attached for checkout.`);
      setTab('cart');
    } else {
      pushToast(`Prescription "${file.name}" uploaded.`);
    }
  };

  // OTP Login Demo state in Account tab
  const [otpPhone, setOtpPhone] = useState(activeCustomer?.phone || '+91 98401 44210');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(true);

  // Add Address form
  const [addingAddr, setAddingAddr] = useState(false);
  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [newAddrLine, setNewAddrLine] = useState('');
  const [newAddrArea, setNewAddrArea] = useState('');
  const [newAddrPin, setNewAddrPin] = useState('');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active),
    [categories]
  );

  const filteredMedicines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicines.filter((m) => {
      const catMatch =
        activeCategory === 'All' ||
        m.category === activeCategory ||
        m.subcategory === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.composition.toLowerCase().includes(q)
      );
    });
  }, [medicines, search, activeCategory]);

  const cartDetails = useMemo(() => {
    const lines = cart
      .map((ci) => {
        const med = medicines.find((m) => m.id === ci.medicineId);
        return med ? { ...ci, med } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const subtotal = lines.reduce((s, l) => s + l.med.sellingPrice * l.qty, 0);
    const discount = couponApplied ? Math.round(subtotal * 0.1) : 0;
    const taxable = Math.max(0, subtotal - discount);
    const tax = Number(
      lines
        .reduce(
          (s, l) =>
            s + (l.med.sellingPrice * l.qty * (couponApplied ? 0.9 : 1) * l.med.gstPercent) / 100,
          0
        )
        .toFixed(2)
    );
    const delivery = taxable === 0 || taxable >= 400 ? 0 : 25;
    const total = Number((taxable + tax + delivery).toFixed(2));
    const rxRequired = lines.some((l) => l.med.rxRequired);
    const itemCount = lines.reduce((s, l) => s + l.qty, 0);
    return { lines, subtotal, discount, tax, delivery, total, rxRequired, itemCount };
  }, [cart, medicines, couponApplied]);

  const myOrders = useMemo(
    () =>
      customerOrders.filter(
        (o) =>
          o.customerId === (activeCustomer?.id || 'CUS-101') ||
          o.customerName === activeCustomer?.name
      ),
    [customerOrders, activeCustomer]
  );

  const unreadNotifs = notifications.filter((n) => n.role === 'customer' && !n.read);
  const roleNotifs = notifications.filter((n) => n.role === 'customer');
  const currentAddr = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
  const approvedStores = stores.filter((s) => s.status === 'Approved');

  const handleCheckout = () => {
    if (cartDetails.lines.length === 0) return;
    if (cartDetails.rxRequired && !rxFileName) {
      pushToast('Please upload a doctor prescription for Rx medicines before checkout.', 'warning');
      return;
    }
    if (paymentMethod === 'ONLINE') {
      setGatewayOpen(true);
    } else {
      placeCustomerOrder({
        paymentMethod: 'COD',
        rxFileName: rxFileName || undefined,
        rxFileUrl: rxFileUrl || undefined,
        couponApplied,
      });
      setRxFileName('');
      setRxFileUrl('');
      setCouponApplied(false);
      setTab('orders');
    }
  };

  const renderMedicineCard = (med: Medicine) => {
    const stock = getMedicineStock(med.id);
    const inCart = cart.find((c) => c.medicineId === med.id);
    const isFav = favourites.includes(med.id);
    const discountPct = Math.round(((med.mrp - med.sellingPrice) / med.mrp) * 100);

    return (
      <div
        key={med.id}
        className="bg-white border border-slate-200/90 rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300"
      >
        <div>
          <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
            <img
              src={med.image}
              alt={med.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover cursor-pointer"
              onClick={() => setSelectedMed(med)}
            />
            <button
              type="button"
              onClick={() => toggleFavourite(med.id)}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center text-slate-600 hover:text-red-600 transition-colors"
              aria-label={`Toggle favourite ${med.name}`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-red-600 text-red-600' : ''}`} />
            </button>
          </div>
          <div className={isMobile ? 'p-2.5' : 'p-3.5'}>
            <p className="text-[11px] text-slate-500 truncate">
              {med.category}
              {med.rxRequired && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="text-amber-700 font-medium">Rx Required</span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setSelectedMed(med)}
              className="text-left font-semibold text-slate-900 text-sm leading-snug mt-0.5 line-clamp-1 hover:text-brand transition-colors"
            >
              {med.name}
            </button>
            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
              {med.genericName} <span aria-hidden="true">·</span> {med.packSize}
            </p>
          </div>
        </div>

        <div className={`${isMobile ? 'px-2.5 pb-2.5' : 'px-3.5 pb-3.5'} pt-1 flex items-center justify-between gap-2`}>
          <div>
            <p className="text-sm font-bold text-slate-900 tabular-nums leading-none">
              {formatINR(med.sellingPrice)}
            </p>
            <p className="text-[10px] text-slate-400 tabular-nums mt-0.5">
              <span className="line-through">{formatINR(med.mrp)}</span>
              {discountPct > 0 && <span className="text-emerald-700 ml-1">{discountPct}% off</span>}
            </p>
          </div>

          {stock === 0 ? (
            <span className="text-[11px] font-medium text-red-700">Out of stock</span>
          ) : inCart ? (
            <div className="inline-flex items-center border border-brand rounded-lg overflow-hidden bg-brand-soft">
              <button
                type="button"
                onClick={() => updateCartQty(med.id, inCart.qty - 1)}
                className="w-7 h-7 flex items-center justify-center text-brand hover:bg-brand-soft-2"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-1.5 text-xs font-semibold tabular-nums text-brand-text">
                {inCart.qty}
              </span>
              <button
                type="button"
                onClick={() => updateCartQty(med.id, inCart.qty + 1)}
                className="w-7 h-7 flex items-center justify-center text-brand hover:bg-brand-soft-2"
                aria-label="Increase quantity"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(med.id, 1)}
              className="px-3 h-8 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Add
            </button>
          )}
        </div>
      </div>
    );
  };

  if (!activeCustomer) {
    return <PortalAuthScreen portal="customer" isMobile={isMobile} />;
  }

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#F7F8FA] text-slate-900">
      {/* Top Bar */}
      {isMobile ? (
        <header className="shrink-0 h-13 px-4 bg-white border-b border-slate-200/80 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-display font-bold text-brand tracking-tight leading-none">
              MedBridge
            </p>
            <button
              type="button"
              onClick={() => setTab('account')}
              className="flex items-center gap-1 text-[11px] text-slate-500 truncate mt-0.5"
            >
              <MapPin className="w-3 h-3 text-brand shrink-0" />
              <span className="truncate">
                {currentAddr.label} · {currentAddr.area}
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowNotifs((v) => !v);
              markNotificationsRead('customer');
            }}
            className="relative w-10 h-10 rounded-full flex items-center justify-center text-slate-600 hover:bg-slate-100"
            aria-label="Notifications"
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadNotifs.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifs.length}
              </span>
            )}
          </button>
        </header>
      ) : (
        <header className="shrink-0 h-15 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="text-lg font-display font-bold tracking-tight text-brand whitespace-nowrap shrink-0"
          >
            MedBridge
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            {(
              [
                ['home', 'Medicines'],
                ['categories', 'Categories'],
                ['orders', 'Orders'],
                ['account', 'Account'],
              ] as [CustomerTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  tab === id
                    ? 'text-slate-900 border-brand'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowNotifs((v) => !v);
                markNotificationsRead('customer');
              }}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifs.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('cart')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Cart ({cartDetails.itemCount})</span>
            </button>
            <button
              type="button"
              onClick={logoutCustomer}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              title="Sign out to view Customer login screen"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Sign Out</span>
            </button>
          </div>
        </header>
      )}

      {/* Notifications Popover */}
      {showNotifs && (
        <div className="absolute top-14 right-3 z-40 w-80 max-w-[calc(100%-24px)] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900">Notifications</span>
            <button
              type="button"
              onClick={() => setShowNotifs(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {roleNotifs.length === 0 ? (
              <p className="p-4 text-xs text-slate-500">No notifications yet.</p>
            ) : (
              roleNotifs.map((n) => (
                <div key={n.id} className="px-3.5 py-2.5 text-xs">
                  <p className="font-medium text-slate-900">{n.title}</p>
                  <p className="text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-slate-400 tabular-nums mt-1">{n.timestamp}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Main Scroll Area */}
      <main className={`flex-1 min-h-0 overflow-y-auto frame-scroll ${isMobile ? 'p-3.5 pb-6 space-y-4' : 'p-6 space-y-6'}`}>
        {tab === 'home' && (
          <div className={isMobile ? 'space-y-4' : 'max-w-6xl mx-auto space-y-6'}>
            {/* Search input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by medicine name, brand, generic, or composition..."
                className="w-full h-11 pl-10 pr-4 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Hero Banner */}
            {!search && activeCategory === 'All' && (
              <section
                className={`relative rounded-2xl overflow-hidden bg-slate-900 ${
                  isMobile ? 'h-44' : 'h-60'
                }`}
              >
                <img
                  src={ASSETS.hero}
                  alt="Modern pharmacy counter with verified medicines"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-transparent" />
                <div className={`absolute inset-0 flex flex-col justify-end ${isMobile ? 'p-4' : 'p-7 max-w-xl justify-center'}`}>
                  <p className="text-[11px] font-medium text-white/80">
                    Delivering to {currentAddr.area}, {currentAddr.city} · {approvedStores.length} verified stores nearby
                  </p>
                  <h1 className={`${isMobile ? 'text-xl' : 'text-3xl'} font-display font-bold text-white leading-tight mt-1 text-balance`}>
                    Genuine medicines delivered from licensed pharmacies
                  </h1>
                  <div className="flex items-center gap-3 mt-3">
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Prescription</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          handleRxFileSelect(e.target.files?.[0], true);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {!isMobile && (
                      <button
                        type="button"
                        onClick={() => setTab('categories')}
                        className="px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        Browse {activeCategories.length} Categories
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Quick Category Filter Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {['All', ...activeCategories.slice(0, 10).map((c) => c.name)].map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-brand text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setTab('categories')}
                className="px-3 py-1.5 text-xs font-medium text-brand hover:underline whitespace-nowrap shrink-0"
              >
                All {activeCategories.length}
              </button>
            </div>

            {/* Medicine Grid */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-display font-semibold text-slate-900">
                  {activeCategory === 'All' ? 'Popular Medicines' : activeCategory}
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {filteredMedicines.length} item{filteredMedicines.length === 1 ? '' : 's'}
                </span>
              </div>

              {filteredMedicines.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-sm font-medium text-slate-900">No medicines found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Try searching by generic name (e.g. Paracetamol, Telmisartan) or switch category.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setActiveCategory('All');
                    }}
                    className="mt-3 px-3.5 py-2 text-xs font-medium rounded-lg bg-brand text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className={`grid gap-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'}`}>
                  {filteredMedicines.map(renderMedicineCard)}
                </div>
              )}
            </section>

            {/* Featured Medical Stores */}
            {!search && activeCategory === 'All' && (
              <section className="space-y-2.5 pt-2 border-t border-slate-200/80">
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Featured Medical Stores
                </h2>
                <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  {approvedStores.map((st) => (
                    <div
                      key={st.id}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{st.name}</p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{st.address}</p>
                        <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                          Rating {st.rating} <span aria-hidden="true">·</span> ETA {st.deliveryEta}{' '}
                          <span aria-hidden="true">·</span> DL Verified
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* All 28 Configurable Categories */}
        {tab === 'categories' && (
          <div className={isMobile ? 'space-y-3' : 'max-w-5xl mx-auto space-y-4'}>
            <div>
              <h1 className="text-lg font-display font-bold text-slate-900">Medicine Categories</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeCategories.length} active categories configured by Super Admin
              </p>
            </div>
            <div className={`grid gap-2.5 ${isMobile ? 'grid-cols-2' : 'grid-cols-3 lg:grid-cols-4'}`}>
              {activeCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.name);
                    setTab('home');
                  }}
                  className="bg-white border border-slate-200 hover:border-brand rounded-xl p-3.5 text-left transition-colors flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-slate-800 leading-snug">{cat.name}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Cart & Checkout (Flow A: Online Payment or COD) */}
        {tab === 'cart' && (
          <div className={isMobile ? 'space-y-4' : 'max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6'}>
            <div className={isMobile ? 'space-y-3' : 'lg:col-span-2 space-y-4'}>
              <h1 className="text-lg font-display font-bold text-slate-900">
                Cart & Checkout ({cartDetails.itemCount})
              </h1>

              {cartDetails.lines.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-sm font-semibold text-slate-900">Your cart is empty</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Search medicines by name, brand, or generic composition to add them here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('home')}
                    className="mt-4 px-4 py-2 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    Browse Medicines
                  </button>
                </div>
              ) : (
                <>
                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {cartDetails.lines.map(({ med, qty }) => (
                      <div key={med.id} className="p-3.5 flex items-center justify-between gap-3">
                        <img
                          src={med.image}
                          alt={med.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{med.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {med.packSize} · GST {med.gstPercent}%
                            {med.rxRequired && (
                              <span className="text-amber-700 font-medium"> · Rx Required</span>
                            )}
                          </p>
                          <p className="text-xs font-semibold text-slate-900 tabular-nums mt-0.5">
                            {formatINR(med.sellingPrice * qty)}
                          </p>
                        </div>
                        <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(med.id, qty - 1)}
                            className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 text-xs font-semibold tabular-nums">{qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(med.id, qty + 1)}
                            className="w-8 h-8 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Delivery Address Selector */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-900">Delivery Address</p>
                    <div className="space-y-2">
                      {addresses.map((addr) => {
                        const selected = addr.id === selectedAddressId;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => setSelectedAddressId(addr.id)}
                            className={`w-full text-left p-3 rounded-lg border transition-colors ${
                              selected ? 'border-brand bg-brand-soft' : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-900">
                              {addr.label} <span aria-hidden="true">·</span> {addr.recipient}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              {addr.line1}, {addr.area}, {addr.city} {addr.pincode}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Prescription Upload */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-900">
                        Prescription Upload {cartDetails.rxRequired ? '(Required)' : '(Optional)'}
                      </p>
                      {rxFileName && (
                        <button
                          type="button"
                          onClick={() => {
                            setRxFileName('');
                            setRxFileUrl('');
                          }}
                          className="text-[11px] text-red-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {rxFileName ? (
                      <div className="flex items-center justify-between gap-2.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {rxFileUrl.startsWith('data:image/') ? (
                            <img
                              src={rxFileUrl}
                              alt={rxFileName}
                              onClick={() => setPreviewRx({ fileName: rxFileName, fileUrl: rxFileUrl })}
                              className="w-11 h-11 rounded object-cover border border-emerald-300 bg-white shrink-0 cursor-pointer"
                            />
                          ) : (
                            <Check className="w-4 h-4 shrink-0" />
                          )}
                          <span className="truncate font-mono">{rxFileName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewRx({ fileName: rxFileName, fileUrl: rxFileUrl })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-emerald-300 text-emerald-800 text-[11px] font-medium hover:bg-emerald-100 shrink-0 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:border-brand text-xs font-medium text-slate-700 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-brand" />
                          <span>Choose Image / PDF</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              handleRxFileSelect(e.target.files?.[0], false);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setRxFileName('Dr_Ramesh_Clinic_Rx.pdf');
                            setRxFileUrl('');
                          }}
                          className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                        >
                          Attach Sample Rx
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Payment & Bill Summary */}
            {cartDetails.lines.length > 0 && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-900">Select Payment Method</p>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('ONLINE')}
                      className={`w-full p-3 rounded-lg border text-left flex items-start gap-2.5 transition-colors ${
                        paymentMethod === 'ONLINE'
                          ? 'border-brand bg-brand-soft'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <CreditCard className={`w-4 h-4 mt-0.5 shrink-0 ${paymentMethod === 'ONLINE' ? 'text-brand' : 'text-slate-400'}`} />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">Online Payment</p>
                        <p className="text-[11px] text-slate-500">UPI, Debit/Credit Card, Net Banking, Wallets</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className={`w-full p-3 rounded-lg border text-left flex items-start gap-2.5 transition-colors ${
                        paymentMethod === 'COD'
                          ? 'border-brand bg-brand-soft'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Banknote className={`w-4 h-4 mt-0.5 shrink-0 ${paymentMethod === 'COD' ? 'text-brand' : 'text-slate-400'}`} />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">Cash on Delivery (COD)</p>
                        <p className="text-[11px] text-slate-500">Pay cash when medicines arrive</p>
                      </div>
                    </button>
                  </div>

                  {/* Coupon */}
                  <div className="pt-2 border-t border-slate-100 flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      placeholder="Promo code (CARE10)"
                      className="flex-1 h-9 px-2.5 text-xs border border-slate-200 rounded-lg font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCouponApplied(true);
                        setCouponCode('CARE10');
                        pushToast('10% discount applied.');
                      }}
                      className="px-3 h-9 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Apply
                    </button>
                  </div>

                  {/* Totals */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="tabular-nums font-mono">{formatINR(cartDetails.subtotal)}</span>
                    </div>
                    {cartDetails.discount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount (10%)</span>
                        <span className="tabular-nums font-mono">-{formatINR(cartDetails.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>Delivery Fee</span>
                      <span className="tabular-nums font-mono">
                        {cartDetails.delivery === 0 ? 'Free' : formatINR(cartDetails.delivery)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>GST (Tax)</span>
                      <span className="tabular-nums font-mono">{formatINR(cartDetails.tax)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                      <span>Final Payable</span>
                      <span className="tabular-nums font-mono">{formatINR(cartDetails.total)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition-colors"
                  >
                    {paymentMethod === 'ONLINE'
                      ? `Proceed to Pay ${formatINR(cartDetails.total)}`
                      : `Place COD Order (${formatINR(cartDetails.total)})`}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Orders & Payment History */}
        {tab === 'orders' && (
          <div className={isMobile ? 'space-y-3' : 'max-w-5xl mx-auto space-y-4'}>
            <div className="flex items-baseline justify-between">
              <h1 className="text-lg font-display font-bold text-slate-900">Orders & Payments</h1>
              <span className="text-xs text-slate-500 tabular-nums">{myOrders.length} orders</span>
            </div>

            <div className="space-y-3">
              {myOrders.map((ord) => {
                const activeIdx = ORDER_STEPS.indexOf(ord.orderStatus);
                return (
                  <div key={ord.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 font-mono">
                          {ord.id}{' '}
                          <span className="font-sans font-normal text-xs text-slate-500">
                            · {ord.storeName}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {ord.createdAt} · {ord.items.length} item(s) ·{' '}
                          {ord.paymentMethod === 'ONLINE'
                            ? `Online (${ord.paymentChannel})`
                            : 'Cash on Delivery'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-slate-900 tabular-nums font-mono">
                          {formatINR(ord.totalAmount)}
                        </p>
                        <StatusText label={ord.paymentStatus} compact />
                      </div>
                    </div>

                    {/* Items summary */}
                    <div className="text-xs text-slate-600 space-y-0.5 pt-2 border-t border-slate-100">
                      {ord.items.map((it) => (
                        <div key={`${it.medicineId}-${it.batchNumber}`} className="flex justify-between">
                          <span>
                            {it.qty} × {it.name}
                          </span>
                          <span className="tabular-nums font-mono">{formatINR(it.unitPrice * it.qty)}</span>
                        </div>
                      ))}
                    </div>

                    {(ord.rxRequired || ord.rxFileName || ord.rxFileUrl) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-2 min-w-0">
                          {ord.rxFileUrl?.startsWith('data:image/') && (
                            <img
                              src={ord.rxFileUrl}
                              alt={ord.rxFileName || 'Prescription'}
                              onClick={() =>
                                setPreviewRx({
                                  fileName: ord.rxFileName,
                                  fileUrl: ord.rxFileUrl,
                                  orderId: ord.id,
                                  rxStatus: ord.rxStatus,
                                })
                              }
                              className="w-9 h-9 rounded object-cover border border-slate-200 shrink-0 cursor-pointer"
                            />
                          )}
                          <span className="text-slate-600 truncate">
                            Prescription:{' '}
                            <span className="font-mono text-slate-800">{ord.rxFileName}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewRx({
                                fileName: ord.rxFileName,
                                fileUrl: ord.rxFileUrl,
                                orderId: ord.id,
                                rxStatus: ord.rxStatus,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View Rx
                          </button>
                          <StatusText label={ord.rxStatus} compact />
                        </div>
                      </div>
                    )}

                    {/* Workflow progress bar */}
                    {ord.orderStatus !== 'Rejected' && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1.5">
                          <StatusText label={ord.orderStatus} compact />
                          {ord.deliveryPerson && <span className="truncate ml-2">{ord.deliveryPerson}</span>}
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {ORDER_STEPS.map((step, i) => (
                            <div
                              key={step}
                              className={`h-1.5 rounded-full ${
                                activeIdx >= i ? 'bg-brand' : 'bg-slate-200'
                              }`}
                              title={step}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {ord.rejectionReason && (
                      <p className="text-xs text-red-700 pt-1">Reason: {ord.rejectionReason}</p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                      <span className="text-[11px] text-slate-500 font-mono">
                        {ord.transactionId ? `Txn: ${ord.transactionId}` : 'Pay on delivery'}
                        {ord.billedBy && (
                          <span className="font-sans text-slate-400"> · Billed by {ord.billedBy}</span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(ord)}
                        className="inline-flex items-center gap-1.5 text-brand font-medium hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Invoice / Receipt
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Account, OTP Verification, Favourites & Addresses */}
        {tab === 'account' && (
          <div className={isMobile ? 'space-y-4' : 'max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6'}>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-display font-bold text-slate-900 truncate">
                    {activeCustomer.name}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono truncate">{activeCustomer.phone}</p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{activeCustomer.email}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <StatusText label={otpVerified ? 'Approved' : 'Pending'} compact />
                  <button
                    type="button"
                    onClick={logoutCustomer}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-red-600 transition-colors"
                  >
                    <LogOut className="w-3 h-3" />
                    Sign Out
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-900">Mobile OTP Verification</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={otpPhone}
                    onChange={(e) => {
                      setOtpPhone(e.target.value);
                      setOtpVerified(false);
                    }}
                    className="flex-1 h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(true);
                      pushToast('Demo OTP sent: 482910', 'info');
                    }}
                    className="px-3 h-9 rounded-lg bg-brand text-white text-xs font-medium whitespace-nowrap"
                  >
                    Send OTP
                  </button>
                </div>
                {otpSent && !otpVerified && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="Enter OTP (482910)"
                      className="flex-1 h-9 px-3 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setOtpVerified(true);
                        setOtpSent(false);
                        setOtpInput('');
                        pushToast('Mobile number verified via OTP.');
                      }}
                      className="px-3 h-9 rounded-lg border border-brand text-brand text-xs font-medium"
                    >
                      Verify
                    </button>
                  </div>
                )}
              </div>

              {/* Saved Favourites */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-900">
                  Favourite Medicines ({favourites.length})
                </p>
                {favourites.length === 0 ? (
                  <p className="text-xs text-slate-500">Tap the heart icon on any medicine to save it.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {favourites.map((fid) => {
                      const med = medicines.find((m) => m.id === fid);
                      if (!med) return null;
                      return (
                        <div key={fid} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-800 truncate">{med.name}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(med.id, 1)}
                            className="text-brand font-medium hover:underline shrink-0"
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Addresses */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-900">Saved Delivery Addresses</p>
                <button
                  type="button"
                  onClick={() => setAddingAddr((v) => !v)}
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {addingAddr ? 'Cancel' : '+ New Address'}
                </button>
              </div>

              {addingAddr && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                  <input
                    type="text"
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    placeholder="Label (e.g. Clinic, Sister's Home)"
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newAddrLine}
                    onChange={(e) => setNewAddrLine(e.target.value)}
                    placeholder="Door No & Street"
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newAddrArea}
                      onChange={(e) => setNewAddrArea(e.target.value)}
                      placeholder="Area"
                      className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newAddrPin}
                      onChange={(e) => setNewAddrPin(e.target.value)}
                      placeholder="Pincode"
                      className="h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newAddrLabel || !newAddrLine) return;
                      addAddress({
                        label: newAddrLabel,
                        recipient: 'Karthik Sundaram',
                        phone: otpPhone,
                        line1: newAddrLine,
                        area: newAddrArea || 'Adyar',
                        city: 'Chennai',
                        pincode: newAddrPin || '600020',
                      });
                      setNewAddrLabel('');
                      setNewAddrLine('');
                      setNewAddrArea('');
                      setNewAddrPin('');
                      setAddingAddr(false);
                    }}
                    className="w-full h-9 rounded-lg bg-brand text-white text-xs font-semibold"
                  >
                    Save Address
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      selectedAddressId === addr.id
                        ? 'border-brand bg-brand-soft'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {addr.label} · {addr.recipient}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {addr.line1}, {addr.area}, {addr.city} {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      {isMobile && (
        <nav className="shrink-0 h-15 bg-white border-t border-slate-200 grid grid-cols-5 items-center px-1">
          {(
            [
              ['home', 'Home', Home],
              ['categories', 'Catalog', Search],
              ['cart', 'Cart', ShoppingCart],
              ['orders', 'Orders', ClipboardList],
              ['account', 'Profile', User],
            ] as [CustomerTab, string, React.ComponentType<{ className?: string }>][]
          ).map(([id, label, Icon]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active ? 'text-brand' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5 leading-none">{label}</span>
                {id === 'cart' && cartDetails.itemCount > 0 && (
                  <span className="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {cartDetails.itemCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      )}

      {/* Medicine Detail Modal */}
      {selectedMed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="relative h-48 bg-slate-100">
              <img
                src={selectedMed.image}
                alt={selectedMed.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedMed(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedMed.category} · {selectedMed.manufacturer}
                </p>
                <h3 className="text-lg font-display font-bold text-slate-900 mt-0.5">
                  {selectedMed.name}
                </h3>
                <p className="text-xs text-slate-600 mt-1">{selectedMed.description}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                <div>
                  <span className="text-slate-500">Composition</span>
                  <p className="font-medium text-slate-900">{selectedMed.composition}</p>
                </div>
                <div>
                  <span className="text-slate-500">Pack / Form</span>
                  <p className="font-medium text-slate-900">{selectedMed.packSize}</p>
                </div>
                <div>
                  <span className="text-slate-500">HSN / SKU</span>
                  <p className="font-mono text-slate-800">{selectedMed.hsnCode} · {selectedMed.sku}</p>
                </div>
                <div>
                  <span className="text-slate-500">Store Availability</span>
                  <p className="font-medium text-emerald-700 tabular-nums">
                    {getMedicineStock(selectedMed.id)} packs in stock
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <div>
                  <p className="text-lg font-bold text-slate-900 tabular-nums font-mono">
                    {formatINR(selectedMed.sellingPrice)}
                  </p>
                  <p className="text-[11px] text-slate-500 line-through tabular-nums">
                    MRP {formatINR(selectedMed.mrp)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addToCart(selectedMed.id, 1);
                    setSelectedMed(null);
                  }}
                  className="px-5 h-10 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Online Payment Gateway Modal (Flow A) */}
      <PaymentGatewayModal
        open={gatewayOpen}
        title="Arogya Plus Medicals"
        subtitle="Customer Order · Flow A Online Payment"
        amount={cartDetails.total}
        onClose={() => setGatewayOpen(false)}
        onComplete={(channel, succeeded) => {
          setGatewayOpen(false);
          placeCustomerOrder({
            paymentMethod: 'ONLINE',
            channel,
            paymentSucceeded: succeeded,
            rxFileName: rxFileName || undefined,
            rxFileUrl: rxFileUrl || undefined,
            couponApplied,
          });
          if (succeeded) {
            setRxFileName('');
            setRxFileUrl('');
            setCouponApplied(false);
            setTab('orders');
          }
        }}
      />

      <InvoiceModal customerOrder={invoiceOrder} onClose={() => setInvoiceOrder(null)} />

      <PrescriptionPreviewModal
        fileName={previewRx?.fileName}
        fileUrl={previewRx?.fileUrl}
        orderId={previewRx?.orderId}
        customerName={activeCustomer.name}
        rxStatus={previewRx?.rxStatus}
        onClose={() => setPreviewRx(null)}
      />
    </div>
  );
}
