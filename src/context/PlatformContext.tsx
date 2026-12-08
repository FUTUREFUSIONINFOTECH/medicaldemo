import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  AppNotification,
  AuditLog,
  CartItem,
  CustomerAccount,
  CustomerAddress,
  CustomerOrder,
  CustomerPaymentMethod,
  DeliveryMode,
  DeviceMode,
  DistributorAccount,
  DistributorPurchaseOrder,
  DistributorStaff,
  DistributorStaffRole,
  MedicalStoreAccount,
  Medicine,
  MedicineBatch,
  MedicineCategory,
  OnlineChannel,
  OrderItem,
  PaymentTransaction,
  PodChannel,
  PrescriptionStatus,
  StoreStaff,
  StoreStaffRole,
  ThemeKey,
  ToastMessage,
  UserRole,
} from '../types/pharmacy';
import {
  INITIAL_ADDRESSES,
  INITIAL_AUDIT_LOGS,
  INITIAL_BATCHES,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMER_ORDERS,
  INITIAL_CUSTOMERS,
  INITIAL_DISTRIBUTOR_STAFF,
  INITIAL_DISTRIBUTORS,
  INITIAL_MEDICINES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_STORE_STAFF,
  INITIAL_STORES,
  INITIAL_TRANSACTIONS,
} from '../data/seedData';

const nowStamp = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const randomDigits = (len: number) =>
  Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join('');

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface PlatformContextValue {
  theme: ThemeKey;
  setTheme: (t: ThemeKey) => void;
  role: UserRole;
  setRole: (r: UserRole) => void;
  device: DeviceMode;
  setDevice: (d: DeviceMode) => void;

  // Auth Sessions
  activeCustomer: CustomerAccount | null;
  activeStoreStaff: StoreStaff | null;
  activeDistributorStaff: DistributorStaff | null;
  isAdminLoggedIn: boolean;
  adminPassword: string;

  loginCustomer: (identifier: string, password: string) => AuthResult;
  registerCustomer: (params: {
    name: string;
    phone: string;
    email: string;
    password: string;
    city: string;
  }) => AuthResult;
  resetCustomerPassword: (identifier: string, newPassword: string) => AuthResult;
  logoutCustomer: () => void;

  loginStoreStaff: (identifier: string, password: string) => AuthResult;
  resetStoreStaffPassword: (identifier: string, newPassword: string) => AuthResult;
  logoutStoreStaff: () => void;

  loginDistributorStaff: (identifier: string, password: string) => AuthResult;
  resetDistributorStaffPassword: (identifier: string, newPassword: string) => AuthResult;
  logoutDistributorStaff: () => void;

  loginAdmin: (email: string, password: string) => AuthResult;
  resetAdminPassword: (newPassword: string) => void;
  logoutAdmin: () => void;

  // Staff Lists & Provisioning
  storeStaff: StoreStaff[];
  addStoreStaff: (params: {
    storeId: string;
    name: string;
    role: StoreStaffRole;
    phone: string;
    email: string;
    password: string;
  }) => StoreStaff | null;
  toggleStoreStaffStatus: (staffId: string) => void;

  distributorStaff: DistributorStaff[];
  addDistributorStaff: (params: {
    distributorId: string;
    name: string;
    role: DistributorStaffRole;
    phone: string;
    email: string;
    password: string;
  }) => DistributorStaff | null;
  toggleDistributorStaffStatus: (staffId: string) => void;

  // Super Admin Partner Account Creation (NO self-signup for Store or Distributor)
  adminCreateStoreWithLogin: (params: {
    name: string;
    ownerName: string;
    phone: string;
    email: string;
    loginEmail: string;
    loginPassword: string;
    address: string;
    city: string;
    gstNumber: string;
    drugLicence: string;
  }) => MedicalStoreAccount;
  adminResetStoreOwnerPassword: (storeId: string, newPassword: string) => void;

  adminCreateDistributorWithLogin: (params: {
    companyName: string;
    ownerName: string;
    contactPerson: string;
    phone: string;
    email: string;
    loginEmail: string;
    loginPassword: string;
    address: string;
    city: string;
    gstNumber: string;
    drugLicence: string;
    creditLimit: number;
  }) => DistributorAccount;
  adminResetDistributorOwnerPassword: (distributorId: string, newPassword: string) => void;

  categories: MedicineCategory[];
  toggleCategory: (id: string) => void;
  addCategory: (name: string) => void;

  medicines: Medicine[];
  addMedicine: (input: {
    sourceRole: 'admin' | 'store' | 'distributor';
    name: string;
    genericName: string;
    brand: string;
    composition: string;
    category: string;
    strength: string;
    dosageForm: string;
    manufacturer: string;
    hsnCode: string;
    sku: string;
    packSize: string;
    wholesalePrice: number;
    sellingPrice: number;
    mrp: number;
    gstPercent: number;
    rxRequired: boolean;
    moq: number;
    distributorStock: number;
    image: string;
    description: string;
    openingStock?: number;
    openingBatchNumber?: string;
    expiryDate?: string;
    rackLocation?: string;
  }) => Medicine;
  batches: MedicineBatch[];
  getMedicineStock: (medicineId: string) => number;
  addBatch: (batch: Omit<MedicineBatch, 'id' | 'status'>) => void;
  adjustBatchStock: (batchId: string, delta: number, reason: string) => void;
  addDistributorStock: (medicineId: string, delta: number) => void;

  customers: CustomerAccount[];
  toggleCustomerBlock: (id: string) => void;
  addresses: CustomerAddress[];
  selectedAddressId: string;
  setSelectedAddressId: (id: string) => void;
  addAddress: (addr: Omit<CustomerAddress, 'id'>) => void;

  stores: MedicalStoreAccount[];
  updateStoreStatus: (id: string, status: MedicalStoreAccount['status']) => void;

  distributors: DistributorAccount[];
  updateDistributorStatus: (id: string, status: DistributorAccount['status']) => void;

  cart: CartItem[];
  favourites: string[];
  addToCart: (medicineId: string, qty?: number) => void;
  updateCartQty: (medicineId: string, qty: number) => void;
  clearCart: () => void;
  toggleFavourite: (medicineId: string) => void;

  customerOrders: CustomerOrder[];
  placeCustomerOrder: (params: {
    paymentMethod: CustomerPaymentMethod;
    channel?: OnlineChannel;
    paymentSucceeded?: boolean;
    rxFileName?: string;
    rxFileUrl?: string;
    couponApplied?: boolean;
  }) => CustomerOrder | null;
  createCounterSaleBill: (params: {
    customerName: string;
    customerPhone: string;
    doctorName?: string;
    items: { medicineId: string; qty: number; batchId?: string }[];
    discountPercent?: number;
    discountType?: 'percent' | 'flat';
    discountValue?: number;
    roundOff?: boolean;
    paymentMode: 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Split';
    splitCashAmount?: number;
  }) => CustomerOrder | null;
  refundCounterSaleBill: (orderId: string) => void;
  reviewPrescription: (orderId: string, status: PrescriptionStatus, note?: string) => void;
  updateCustomerOrderStatus: (
    orderId: string,
    status: CustomerOrder['orderStatus'],
    meta?: { reason?: string; deliveryPerson?: string }
  ) => void;
  collectCodPayment: (orderId: string) => void;
  initiateOrderRefund: (orderId: string) => void;

  purchaseOrders: DistributorPurchaseOrder[];
  createPurchaseOrder: (params: {
    distributorId: string;
    items: { medicineId: string; qty: number }[];
  }) => DistributorPurchaseOrder | null;
  distributorReviewPO: (poId: string, accept: boolean, reason?: string) => void;
  storeSelectPOPayment: (params: {
    poId: string;
    method: 'ONLINE' | 'POD';
    channel: OnlineChannel | PodChannel;
    paymentSucceeded?: boolean;
  }) => void;
  distributorUpdatePOStatus: (
    poId: string,
    status: 'Preparing' | 'Dispatched' | 'Delivered',
    meta?: { deliveryMode?: DeliveryMode; deliveryStaff?: string }
  ) => void;
  distributorConfirmPodCollection: (poId: string, channel: PodChannel) => void;
  storeReceivePOStock: (poId: string) => void;

  transactions: PaymentTransaction[];
  notifications: AppNotification[];
  markNotificationsRead: (role: UserRole) => void;
  auditLogs: AuditLog[];

  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const normalizeId = (v: string) => v.trim().toLowerCase().replace(/\s+/g, '');

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeKey>('green');
  const [role, setRoleState] = useState<UserRole>('customer');
  const [device, setDeviceState] = useState<DeviceMode>('mobile');

  const [categories, setCategories] = useState<MedicineCategory[]>(INITIAL_CATEGORIES);
  const [medicines, setMedicines] = useState<Medicine[]>(INITIAL_MEDICINES);
  const [batches, setBatches] = useState<MedicineBatch[]>(INITIAL_BATCHES);
  const [customers, setCustomers] = useState<CustomerAccount[]>(INITIAL_CUSTOMERS);
  const [addresses, setAddresses] = useState<CustomerAddress[]>(INITIAL_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(INITIAL_ADDRESSES[0].id);
  const [stores, setStores] = useState<MedicalStoreAccount[]>(INITIAL_STORES);
  const [storeStaff, setStoreStaff] = useState<StoreStaff[]>(INITIAL_STORE_STAFF);
  const [distributors, setDistributors] = useState<DistributorAccount[]>(INITIAL_DISTRIBUTORS);
  const [distributorStaff, setDistributorStaff] = useState<DistributorStaff[]>(INITIAL_DISTRIBUTOR_STAFF);

  // Active portal auth sessions
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(INITIAL_CUSTOMERS[0].id);
  const [activeStoreStaffId, setActiveStoreStaffId] = useState<string | null>(INITIAL_STORE_STAFF[0].id);
  const [activeDistributorStaffId, setActiveDistributorStaffId] = useState<string | null>(
    INITIAL_DISTRIBUTOR_STAFF[0].id
  );
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(true);
  const [adminPassword, setAdminPassword] = useState<string>('admin123');

  const [cart, setCart] = useState<CartItem[]>([
    { medicineId: 'MED-01', qty: 2 },
    { medicineId: 'MED-04', qty: 1 },
  ]);
  const [favourites, setFavourites] = useState<string[]>(['MED-01', 'MED-07']);

  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>(INITIAL_CUSTOMER_ORDERS);
  const [purchaseOrders, setPurchaseOrders] = useState<DistributorPurchaseOrder[]>(INITIAL_PURCHASE_ORDERS);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(INITIAL_TRANSACTIONS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeCustomer = customers.find((c) => c.id === activeCustomerId) || null;
  const activeStoreStaff = storeStaff.find((s) => s.id === activeStoreStaffId) || null;
  const activeDistributorStaff =
    distributorStaff.find((d) => d.id === activeDistributorStaffId) || null;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setRole = useCallback((nextRole: UserRole) => {
    setRoleState(nextRole);
    if (nextRole === 'admin') {
      setDeviceState('desktop');
    }
  }, []);

  const setDevice = useCallback(
    (nextDevice: DeviceMode) => {
      if (role === 'admin' && nextDevice === 'mobile') {
        pushToast('Super Admin is Website Only per platform specification.', 'info');
        return;
      }
      setDeviceState(nextDevice);
    },
    [role, pushToast]
  );

  const addNotification = useCallback(
    (targetRole: UserRole, title: string, message: string, type: AppNotification['type']) => {
      setNotifications((prev) => [
        {
          id: `NTF-${Date.now()}-${randomDigits(2)}`,
          role: targetRole,
          title,
          message,
          timestamp: nowStamp(),
          read: false,
          type,
        },
        ...prev,
      ]);
    },
    []
  );

  const addAudit = useCallback(
    (actorRole: UserRole, actorName: string, action: string, entity: string, details: string) => {
      setAuditLogs((prev) => [
        {
          id: `AUD-${Date.now()}-${randomDigits(2)}`,
          timestamp: nowStamp(),
          actorRole,
          actorName,
          action,
          entity,
          details,
        },
        ...prev,
      ]);
    },
    []
  );

  // ---------------- AUTHENTICATION ----------------

  const loginCustomer = useCallback(
    (identifier: string, password: string): AuthResult => {
      const q = normalizeId(identifier);
      const found = customers.find(
        (c) => normalizeId(c.email) === q || normalizeId(c.phone) === q || normalizeId(c.phone).endsWith(q)
      );
      if (!found) return { ok: false, error: 'Account not found. Please Sign Up first.' };
      if (found.status === 'Blocked') return { ok: false, error: 'This account is blocked by Super Admin.' };
      if (found.password !== password) return { ok: false, error: 'Incorrect password.' };
      setActiveCustomerId(found.id);
      pushToast(`Signed in as ${found.name}.`);
      return { ok: true };
    },
    [customers, pushToast]
  );

  const registerCustomer = useCallback(
    ({
      name,
      phone,
      email,
      password,
      city,
    }: {
      name: string;
      phone: string;
      email: string;
      password: string;
      city: string;
    }): AuthResult => {
      const trimmedEmail = email.trim().toLowerCase();
      if (!name.trim() || !phone.trim() || !trimmedEmail || !password.trim()) {
        return { ok: false, error: 'Please fill all required fields.' };
      }
      const exists = customers.some(
        (c) => normalizeId(c.email) === normalizeId(trimmedEmail) || normalizeId(c.phone) === normalizeId(phone)
      );
      if (exists) return { ok: false, error: 'An account with this phone or email already exists.' };
      const newCust: CustomerAccount = {
        id: `CUS-${randomDigits(3)}`,
        name: name.trim(),
        phone: phone.trim(),
        email: trimmedEmail,
        password: password.trim(),
        city: city.trim() || 'Chennai',
        joinedDate: nowStamp().slice(0, 10),
        status: 'Active',
        verifiedOtp: true,
      };
      setCustomers((prev) => [newCust, ...prev]);
      setActiveCustomerId(newCust.id);
      addAudit('customer', newCust.name, 'Customer Self-Registered', newCust.id, `Verified via OTP (${newCust.phone}).`);
      pushToast(`Welcome ${newCust.name}! Account registered & signed in.`);
      return { ok: true };
    },
    [customers, addAudit, pushToast]
  );

  const resetCustomerPassword = useCallback(
    (identifier: string, newPassword: string): AuthResult => {
      const q = normalizeId(identifier);
      const found = customers.find(
        (c) => normalizeId(c.email) === q || normalizeId(c.phone) === q || normalizeId(c.phone).endsWith(q)
      );
      if (!found) return { ok: false, error: 'No customer found with that email or mobile.' };
      setCustomers((prev) => prev.map((c) => (c.id === found.id ? { ...c, password: newPassword } : c)));
      addAudit('customer', found.name, 'Password Reset', found.id, 'Customer reset password via Forgot Password.');
      pushToast('Password updated. You can sign in now.');
      return { ok: true };
    },
    [customers, addAudit, pushToast]
  );

  const logoutCustomer = useCallback(() => {
    setActiveCustomerId(null);
    pushToast('Signed out from Customer portal.', 'info');
  }, [pushToast]);

  const loginStoreStaff = useCallback(
    (identifier: string, password: string): AuthResult => {
      const q = normalizeId(identifier);
      const found = storeStaff.find(
        (s) => normalizeId(s.email) === q || normalizeId(s.phone) === q || normalizeId(s.phone).endsWith(q)
      );
      if (!found) {
        return {
          ok: false,
          error: 'No store/staff login found. Logins are issued by Super Admin or Store Owner.',
        };
      }
      if (found.status !== 'Active') {
        return { ok: false, error: 'This staff login is deactivated by the Store Owner.' };
      }
      const parentStore = stores.find((st) => st.id === found.storeId);
      if (parentStore && (parentStore.status === 'Suspended' || parentStore.status === 'Rejected')) {
        return { ok: false, error: `Store account is ${parentStore.status}. Contact Super Admin.` };
      }
      if (found.password !== password) return { ok: false, error: 'Incorrect password.' };
      setActiveStoreStaffId(found.id);
      addAudit('store', `${found.name} (${found.role})`, 'Staff Signed In', found.storeId, `Logged into ${found.storeName}.`);
      pushToast(`Signed in as ${found.name} · ${found.role}`);
      return { ok: true };
    },
    [storeStaff, stores, addAudit, pushToast]
  );

  const resetStoreStaffPassword = useCallback(
    (identifier: string, newPassword: string): AuthResult => {
      const q = normalizeId(identifier);
      const found = storeStaff.find(
        (s) => normalizeId(s.email) === q || normalizeId(s.phone) === q || normalizeId(s.phone).endsWith(q)
      );
      if (!found) return { ok: false, error: 'No store login found for this email or phone.' };
      setStoreStaff((prev) => prev.map((s) => (s.id === found.id ? { ...s, password: newPassword } : s)));
      if (found.role === 'Store Owner') {
        setStores((prev) =>
          prev.map((st) => (st.id === found.storeId ? { ...st, loginPassword: newPassword } : st))
        );
      }
      addAudit('store', found.name, 'Password Reset', found.id, `Reset password for ${found.storeName}.`);
      pushToast(`Password updated for ${found.name}.`);
      return { ok: true };
    },
    [storeStaff, addAudit, pushToast]
  );

  const logoutStoreStaff = useCallback(() => {
    setActiveStoreStaffId(null);
    pushToast('Signed out from Medical Store portal.', 'info');
  }, [pushToast]);

  const loginDistributorStaff = useCallback(
    (identifier: string, password: string): AuthResult => {
      const q = normalizeId(identifier);
      const found = distributorStaff.find(
        (d) => normalizeId(d.email) === q || normalizeId(d.phone) === q || normalizeId(d.phone).endsWith(q)
      );
      if (!found) {
        return { ok: false, error: 'No distributor login found. Logins are issued by Super Admin.' };
      }
      if (found.status !== 'Active') return { ok: false, error: 'This distributor staff account is inactive.' };
      const parentDist = distributors.find((d) => d.id === found.distributorId);
      if (parentDist && (parentDist.status === 'Inactive' || parentDist.status === 'Rejected')) {
        return { ok: false, error: `Distributor account is ${parentDist.status}. Contact Super Admin.` };
      }
      if (found.password !== password) return { ok: false, error: 'Incorrect password.' };
      setActiveDistributorStaffId(found.id);
      addAudit(
        'distributor',
        `${found.name} (${found.role})`,
        'Distributor Signed In',
        found.distributorId,
        `Logged into ${found.distributorName}.`
      );
      pushToast(`Signed in as ${found.name} · ${found.role}`);
      return { ok: true };
    },
    [distributorStaff, distributors, addAudit, pushToast]
  );

  const resetDistributorStaffPassword = useCallback(
    (identifier: string, newPassword: string): AuthResult => {
      const q = normalizeId(identifier);
      const found = distributorStaff.find(
        (d) => normalizeId(d.email) === q || normalizeId(d.phone) === q || normalizeId(d.phone).endsWith(q)
      );
      if (!found) return { ok: false, error: 'No distributor login found for this email or phone.' };
      setDistributorStaff((prev) =>
        prev.map((d) => (d.id === found.id ? { ...d, password: newPassword } : d))
      );
      if (found.role === 'Distributor Admin') {
        setDistributors((prev) =>
          prev.map((dist) =>
            dist.id === found.distributorId ? { ...dist, loginPassword: newPassword } : dist
          )
        );
      }
      addAudit('distributor', found.name, 'Password Reset', found.id, `Reset password for ${found.distributorName}.`);
      pushToast(`Password updated for ${found.name}.`);
      return { ok: true };
    },
    [distributorStaff, addAudit, pushToast]
  );

  const logoutDistributorStaff = useCallback(() => {
    setActiveDistributorStaffId(null);
    pushToast('Signed out from Distributor portal.', 'info');
  }, [pushToast]);

  const loginAdmin = useCallback(
    (email: string, password: string): AuthResult => {
      if (email.trim().toLowerCase() !== 'admin@medbridge.in') {
        return { ok: false, error: 'Use admin@medbridge.in for Super Admin access.' };
      }
      if (password !== adminPassword) return { ok: false, error: 'Incorrect admin password.' };
      setIsAdminLoggedIn(true);
      pushToast('Signed in to Super Admin Console.');
      return { ok: true };
    },
    [adminPassword, pushToast]
  );

  const resetAdminPassword = useCallback(
    (newPassword: string) => {
      setAdminPassword(newPassword);
      pushToast('Super Admin password updated.');
    },
    [pushToast]
  );

  const logoutAdmin = useCallback(() => {
    setIsAdminLoggedIn(false);
    pushToast('Signed out from Super Admin Console.', 'info');
  }, [pushToast]);

  // ---------------- STAFF & SUPER ADMIN LOGIN PROVISIONING ----------------

  const addStoreStaff = useCallback(
    ({
      storeId,
      name,
      role: staffRole,
      phone,
      email,
      password,
    }: {
      storeId: string;
      name: string;
      role: StoreStaffRole;
      phone: string;
      email: string;
      password: string;
    }): StoreStaff | null => {
      const store = stores.find((s) => s.id === storeId) || stores[0];
      if (!name.trim() || !email.trim() || !password.trim()) return null;
      const newStaff: StoreStaff = {
        id: `STF-${randomDigits(3)}`,
        storeId: store.id,
        storeName: store.name,
        name: name.trim(),
        role: staffRole,
        phone: phone.trim() || '+91 98400 00000',
        email: email.trim().toLowerCase(),
        password: password.trim(),
        status: 'Active',
        createdBy: activeStoreStaff ? `${activeStoreStaff.name} (${activeStoreStaff.role})` : 'Store Owner',
        createdAt: nowStamp().slice(0, 10),
      };
      setStoreStaff((prev) => [...prev, newStaff]);
      addAudit(
        'store',
        activeStoreStaff?.name || store.ownerName,
        'Staff Login Created',
        newStaff.id,
        `Created ${newStaff.role} login (${newStaff.email}) for ${newStaff.name}.`
      );
      pushToast(`Staff login created for ${newStaff.name} (${newStaff.role}).`);
      return newStaff;
    },
    [stores, activeStoreStaff, addAudit, pushToast]
  );

  const toggleStoreStaffStatus = useCallback(
    (staffId: string) => {
      setStoreStaff((prev) =>
        prev.map((s) => {
          if (s.id !== staffId) return s;
          const next = s.status === 'Active' ? 'Inactive' : 'Active';
          addAudit(
            'store',
            activeStoreStaff?.name || 'Store Owner',
            `Staff ${next}`,
            s.id,
            `${s.name} login marked ${next}.`
          );
          pushToast(`${s.name} login is now ${next}.`, next === 'Inactive' ? 'warning' : 'success');
          return { ...s, status: next };
        })
      );
    },
    [activeStoreStaff, addAudit, pushToast]
  );

  const addDistributorStaff = useCallback(
    ({
      distributorId,
      name,
      role: staffRole,
      phone,
      email,
      password,
    }: {
      distributorId: string;
      name: string;
      role: DistributorStaffRole;
      phone: string;
      email: string;
      password: string;
    }): DistributorStaff | null => {
      const dist = distributors.find((d) => d.id === distributorId) || distributors[0];
      if (!name.trim() || !email.trim() || !password.trim()) return null;
      const newStaff: DistributorStaff = {
        id: `DSTF-${randomDigits(3)}`,
        distributorId: dist.id,
        distributorName: dist.companyName,
        name: name.trim(),
        role: staffRole,
        phone: phone.trim() || '+91 98400 00000',
        email: email.trim().toLowerCase(),
        password: password.trim(),
        status: 'Active',
        createdBy: activeDistributorStaff?.name || dist.ownerName,
        createdAt: nowStamp().slice(0, 10),
      };
      setDistributorStaff((prev) => [...prev, newStaff]);
      addAudit(
        'distributor',
        activeDistributorStaff?.name || dist.ownerName,
        'Distributor Staff Created',
        newStaff.id,
        `Created ${newStaff.role} login (${newStaff.email}) for ${newStaff.name}.`
      );
      pushToast(`Staff login created for ${newStaff.name} (${newStaff.role}).`);
      return newStaff;
    },
    [distributors, activeDistributorStaff, addAudit, pushToast]
  );

  const toggleDistributorStaffStatus = useCallback(
    (staffId: string) => {
      setDistributorStaff((prev) =>
        prev.map((s) => {
          if (s.id !== staffId) return s;
          const next = s.status === 'Active' ? 'Inactive' : 'Active';
          pushToast(`${s.name} login is now ${next}.`, next === 'Inactive' ? 'warning' : 'success');
          return { ...s, status: next };
        })
      );
    },
    [pushToast]
  );

  const adminCreateStoreWithLogin = useCallback(
    (params: {
      name: string;
      ownerName: string;
      phone: string;
      email: string;
      loginEmail: string;
      loginPassword: string;
      address: string;
      city: string;
      gstNumber: string;
      drugLicence: string;
    }): MedicalStoreAccount => {
      const storeId = `STR-${randomDigits(3)}`;
      const loginEmail = params.loginEmail.trim().toLowerCase();
      const newStore: MedicalStoreAccount = {
        id: storeId,
        name: params.name.trim(),
        ownerName: params.ownerName.trim(),
        phone: params.phone.trim(),
        email: params.email.trim() || loginEmail,
        loginEmail,
        loginPassword: params.loginPassword.trim(),
        address: params.address.trim(),
        city: params.city.trim() || 'Chennai',
        gstNumber: params.gstNumber.trim().toUpperCase(),
        drugLicence: params.drugLicence.trim().toUpperCase(),
        bankAccount: 'Pending KYC Settlement',
        rating: 5.0,
        deliveryEta: '30 mins',
        status: 'Approved',
        joinedDate: nowStamp().slice(0, 10),
        createdByAdmin: true,
      };
      const ownerStaff: StoreStaff = {
        id: `STF-${randomDigits(3)}`,
        storeId,
        storeName: newStore.name,
        name: newStore.ownerName,
        role: 'Store Owner',
        phone: newStore.phone,
        email: loginEmail,
        password: newStore.loginPassword,
        status: 'Active',
        createdBy: 'Super Admin',
        createdAt: newStore.joinedDate,
      };
      setStores((prev) => [newStore, ...prev]);
      setStoreStaff((prev) => [...prev, ownerStaff]);
      addAudit(
        'admin',
        'Super Admin',
        'Store & Primary Login Created',
        storeId,
        `Issued primary login (${loginEmail}) for ${newStore.name}. Owner can now add staff logins.`
      );
      pushToast(`Medical Store "${newStore.name}" & primary login created.`);
      return newStore;
    },
    [addAudit, pushToast]
  );

  const adminResetStoreOwnerPassword = useCallback(
    (storeId: string, newPassword: string) => {
      setStores((prev) =>
        prev.map((s) => (s.id === storeId ? { ...s, loginPassword: newPassword } : s))
      );
      setStoreStaff((prev) =>
        prev.map((st) =>
          st.storeId === storeId && st.role === 'Store Owner'
            ? { ...st, password: newPassword }
            : st
        )
      );
      addAudit('admin', 'Super Admin', 'Store Password Reset', storeId, 'Issued temporary password reset.');
      pushToast('Store owner password updated.');
    },
    [addAudit, pushToast]
  );

  const adminCreateDistributorWithLogin = useCallback(
    (params: {
      companyName: string;
      ownerName: string;
      contactPerson: string;
      phone: string;
      email: string;
      loginEmail: string;
      loginPassword: string;
      address: string;
      city: string;
      gstNumber: string;
      drugLicence: string;
      creditLimit: number;
    }): DistributorAccount => {
      const distId = `DST-${randomDigits(3)}`;
      const loginEmail = params.loginEmail.trim().toLowerCase();
      const newDist: DistributorAccount = {
        id: distId,
        companyName: params.companyName.trim(),
        ownerName: params.ownerName.trim(),
        contactPerson: params.contactPerson.trim() || params.ownerName.trim(),
        phone: params.phone.trim(),
        email: params.email.trim() || loginEmail,
        loginEmail,
        loginPassword: params.loginPassword.trim(),
        address: params.address.trim(),
        city: params.city.trim() || 'Chennai',
        gstNumber: params.gstNumber.trim().toUpperCase(),
        drugLicence: params.drugLicence.trim().toUpperCase(),
        bankAccount: 'Pending Bank Verification',
        creditLimit: params.creditLimit || 300000,
        status: 'Approved',
        joinedDate: nowStamp().slice(0, 10),
        createdByAdmin: true,
      };
      const primaryStaff: DistributorStaff = {
        id: `DSTF-${randomDigits(3)}`,
        distributorId: distId,
        distributorName: newDist.companyName,
        name: newDist.ownerName,
        role: 'Distributor Admin',
        phone: newDist.phone,
        email: loginEmail,
        password: newDist.loginPassword,
        status: 'Active',
        createdBy: 'Super Admin',
        createdAt: newDist.joinedDate,
      };
      setDistributors((prev) => [newDist, ...prev]);
      setDistributorStaff((prev) => [...prev, primaryStaff]);
      addAudit(
        'admin',
        'Super Admin',
        'Distributor & Login Created',
        distId,
        `Issued primary login (${loginEmail}) for ${newDist.companyName}.`
      );
      pushToast(`Distributor "${newDist.companyName}" & login created.`);
      return newDist;
    },
    [addAudit, pushToast]
  );

  const adminResetDistributorOwnerPassword = useCallback(
    (distributorId: string, newPassword: string) => {
      setDistributors((prev) =>
        prev.map((d) => (d.id === distributorId ? { ...d, loginPassword: newPassword } : d))
      );
      setDistributorStaff((prev) =>
        prev.map((ds) =>
          ds.distributorId === distributorId && ds.role === 'Distributor Admin'
            ? { ...ds, password: newPassword }
            : ds
        )
      );
      addAudit('admin', 'Super Admin', 'Distributor Password Reset', distributorId, 'Issued temporary password reset.');
      pushToast('Distributor password updated.');
    },
    [addAudit, pushToast]
  );

  // ---------------- CATALOGUE & INVENTORY ----------------

  const getMedicineStock = useCallback(
    (medicineId: string) =>
      batches
        .filter((b) => b.medicineId === medicineId && b.status !== 'Expired')
        .reduce((sum, b) => sum + b.currentStock, 0),
    [batches]
  );

  const toggleCategory = useCallback(
    (id: string) => {
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c))
      );
      pushToast('Category visibility updated across customer storefront.', 'info');
    },
    [pushToast]
  );

  const addCategory = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setCategories((prev) => [
        ...prev,
        { id: `cat-${Date.now()}`, name: trimmed, active: true, count: 0 },
      ]);
      addAudit('admin', 'Super Admin', 'Category Added', trimmed, 'Added to Master Catalogue.');
      pushToast(`Category "${trimmed}" added to Master Catalogue.`);
    },
    [addAudit, pushToast]
  );

  const addMedicine = useCallback(
    (input: {
      sourceRole: 'admin' | 'store' | 'distributor';
      name: string;
      genericName: string;
      brand: string;
      composition: string;
      category: string;
      strength: string;
      dosageForm: string;
      manufacturer: string;
      hsnCode: string;
      sku: string;
      packSize: string;
      wholesalePrice: number;
      sellingPrice: number;
      mrp: number;
      gstPercent: number;
      rxRequired: boolean;
      moq: number;
      distributorStock: number;
      image: string;
      description: string;
      openingStock?: number;
      openingBatchNumber?: string;
      expiryDate?: string;
      rackLocation?: string;
    }): Medicine => {
      const id = `MED-${Date.now().toString().slice(-5)}`;
      const actor =
        input.sourceRole === 'store'
          ? activeStoreStaff
            ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
            : 'Medical Store'
          : input.sourceRole === 'distributor'
            ? activeDistributorStaff
              ? `${activeDistributorStaff.name} (${activeDistributorStaff.role})`
              : 'Distributor'
            : 'Super Admin';

      const storeId = activeStoreStaff?.storeId || 'STR-01';
      const storeName = activeStoreStaff?.storeName || 'Arogya Plus Medicals';
      const distId = activeDistributorStaff?.distributorId || 'DST-01';
      const distName = activeDistributorStaff?.distributorName || 'Apex Pharma Distributors';

      const newMed: Medicine = {
        id,
        name: input.name.trim(),
        genericName: input.genericName.trim() || input.name.trim(),
        brand: input.brand.trim() || input.manufacturer.trim() || 'Generic',
        composition: input.composition.trim() || input.genericName.trim() || input.name.trim(),
        category: input.category,
        subcategory: input.dosageForm || input.category,
        strength: input.strength.trim() || 'Standard',
        dosageForm: input.dosageForm.trim() || 'Tablet',
        manufacturer: input.manufacturer.trim() || input.brand.trim() || 'Verified Pharma',
        hsnCode: input.hsnCode.trim() || '30049099',
        sku: input.sku.trim() || `SKU-${Date.now().toString().slice(-4)}`,
        barcode: `890${Date.now().toString().slice(-10)}`,
        packSize: input.packSize.trim() || '10 Units',
        purchasePrice: Number(input.wholesalePrice) || Number(input.sellingPrice),
        wholesalePrice: Number(input.wholesalePrice) || Math.round(Number(input.mrp) * 0.72),
        sellingPrice: Number(input.sellingPrice) || Number(input.mrp),
        mrp: Number(input.mrp) || Number(input.sellingPrice),
        gstPercent: Number(input.gstPercent) || 12,
        rxRequired: input.rxRequired,
        minStock: 15,
        reorderLevel: 30,
        moq: Math.max(1, Number(input.moq) || 10),
        distributorStock: Math.max(0, Number(input.distributorStock) || 0),
        image: input.image,
        popular: true,
        storeId,
        storeName,
        description:
          input.description.trim() ||
          `${input.name.trim()} (${input.packSize.trim() || 'Standard pack'}) manufactured by ${input.manufacturer.trim() || 'licensed pharma'}.`,
        addedByRole: input.sourceRole,
        addedByName: actor,
      };

      setMedicines((prev) => [newMed, ...prev]);

      setCategories((prev) =>
        prev.map((c) => (c.name === input.category ? { ...c, count: c.count + 1 } : c))
      );

      const openingQty = Math.max(0, Number(input.openingStock) || 0);
      if (openingQty > 0) {
        const batchNumber =
          input.openingBatchNumber?.trim() || `BT-${Date.now().toString().slice(-5)}`;
        const today = new Date().toISOString().slice(0, 10);
        const expDate = input.expiryDate?.trim() || '2028-06-30';
        const newBatch: MedicineBatch = {
          id: `BAT-${Date.now()}`,
          medicineId: id,
          batchNumber,
          distributorId: distId,
          distributorName: distName,
          purchaseInvoice: `INV-${Date.now().toString().slice(-4)}`,
          purchaseDate: today,
          mfgDate: today,
          expiryDate: expDate,
          purchaseQty: openingQty,
          freeQty: 0,
          currentStock: openingQty,
          purchasePrice: newMed.purchasePrice,
          mrp: newMed.mrp,
          sellingPrice: newMed.sellingPrice,
          gstPercent: newMed.gstPercent,
          location: input.rackLocation?.trim() || 'Rack A-1',
          status: openingQty <= 15 ? 'Low Stock' : 'Active',
        };
        setBatches((prev) => [newBatch, ...prev]);
      }

      const roleLabel =
        input.sourceRole === 'store'
          ? 'Medical Store'
          : input.sourceRole === 'distributor'
            ? 'Distributor'
            : 'Super Admin';

      addAudit(
        input.sourceRole,
        actor,
        'New Medicine Added',
        newMed.id,
        `"${newMed.name}" (${newMed.category}) added via ${roleLabel}. MRP ₹${newMed.mrp}, Wholesale ₹${newMed.wholesalePrice}${openingQty > 0 ? `, Opening Store Stock: ${openingQty}` : ''}${newMed.distributorStock > 0 ? `, Warehouse Stock: ${newMed.distributorStock}` : ''}.`
      );
      pushToast(`"${newMed.name}" added by ${actor}.`);
      return newMed;
    },
    [activeStoreStaff, activeDistributorStaff, addAudit, pushToast]
  );

  const addBatch = useCallback(
    (batch: Omit<MedicineBatch, 'id' | 'status'>) => {
      const status: MedicineBatch['status'] =
        batch.currentStock <= 15 ? 'Low Stock' : 'Active';
      const newBatch: MedicineBatch = {
        ...batch,
        id: `BAT-${Date.now()}`,
        status,
      };
      const actor = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : 'Arogya Plus Medicals';
      setBatches((prev) => [newBatch, ...prev]);
      addAudit(
        'store',
        actor,
        'Batch Stock Added',
        newBatch.batchNumber,
        `Added ${newBatch.currentStock} units (Exp: ${newBatch.expiryDate}).`
      );
      pushToast(`Batch ${newBatch.batchNumber} added by ${activeStoreStaff?.name || 'Store'}.`);
    },
    [activeStoreStaff, addAudit, pushToast]
  );

  const adjustBatchStock = useCallback(
    (batchId: string, delta: number, reason: string) => {
      setBatches((prev) =>
        prev.map((b) => {
          if (b.id !== batchId) return b;
          const next = Math.max(0, b.currentStock + delta);
          return {
            ...b,
            currentStock: next,
            status: next <= 15 ? 'Low Stock' : b.status === 'Near Expiry' ? 'Near Expiry' : 'Active',
          };
        })
      );
      const actor = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : 'Arogya Plus Medicals';
      addAudit('store', actor, 'Stock Adjusted', batchId, `${delta > 0 ? '+' : ''}${delta} units (${reason}).`);
      pushToast(`Inventory updated by ${activeStoreStaff?.name || 'Store'} (${reason}).`, 'info');
    },
    [activeStoreStaff, addAudit, pushToast]
  );

  const addDistributorStock = useCallback(
    (medicineId: string, delta: number) => {
      setMedicines((prev) =>
        prev.map((m) =>
          m.id === medicineId ? { ...m, distributorStock: Math.max(0, m.distributorStock + delta) } : m
        )
      );
      const actor = activeDistributorStaff
        ? `${activeDistributorStaff.name} (${activeDistributorStaff.role})`
        : 'Apex Pharma Distributors';
      addAudit('distributor', actor, 'Warehouse Stock Added', medicineId, `+${delta} packs added.`);
      pushToast('Distributor warehouse stock updated.');
    },
    [activeDistributorStaff, addAudit, pushToast]
  );

  const toggleCustomerBlock = useCallback(
    (id: string) => {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const next = c.status === 'Active' ? 'Blocked' : 'Active';
          addAudit('admin', 'Super Admin', `Customer ${next}`, c.id, `${c.name} account marked ${next}.`);
          pushToast(`${c.name} is now ${next}.`, next === 'Blocked' ? 'warning' : 'success');
          return { ...c, status: next };
        })
      );
    },
    [addAudit, pushToast]
  );

  const addAddress = useCallback(
    (addr: Omit<CustomerAddress, 'id'>) => {
      const id = `ADDR-${Date.now()}`;
      setAddresses((prev) => [...prev, { ...addr, id }]);
      setSelectedAddressId(id);
      pushToast(`Saved "${addr.label}" delivery address.`);
    },
    [pushToast]
  );

  const updateStoreStatus = useCallback(
    (id: string, status: MedicalStoreAccount['status']) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          addAudit('admin', 'Super Admin', `Store ${status}`, s.id, `${s.name} drug licence reviewed → ${status}.`);
          pushToast(`${s.name} marked as ${status}.`, status === 'Approved' ? 'success' : 'warning');
          return { ...s, status };
        })
      );
    },
    [addAudit, pushToast]
  );

  const updateDistributorStatus = useCallback(
    (id: string, status: DistributorAccount['status']) => {
      setDistributors((prev) =>
        prev.map((d) => {
          if (d.id !== id) return d;
          addAudit('admin', 'Super Admin', `Distributor ${status}`, d.id, `${d.companyName} verification → ${status}.`);
          pushToast(`${d.companyName} marked as ${status}.`, status === 'Approved' ? 'success' : 'warning');
          return { ...d, status };
        })
      );
    },
    [addAudit, pushToast]
  );

  const addToCart = useCallback(
    (medicineId: string, qty = 1) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.medicineId === medicineId);
        if (existing) {
          return prev.map((i) =>
            i.medicineId === medicineId ? { ...i, qty: i.qty + qty } : i
          );
        }
        return [...prev, { medicineId, qty }];
      });
      const med = medicines.find((m) => m.id === medicineId);
      if (med) pushToast(`Added ${med.name} to cart.`);
    },
    [medicines, pushToast]
  );

  const updateCartQty = useCallback((medicineId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.medicineId !== medicineId));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.medicineId === medicineId ? { ...i, qty } : i))
      );
    }
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleFavourite = useCallback((medicineId: string) => {
    setFavourites((prev) =>
      prev.includes(medicineId)
        ? prev.filter((id) => id !== medicineId)
        : [...prev, medicineId]
    );
  }, []);

  // ---------------- FLOW A: CUSTOMER → MEDICAL STORE ----------------

  const placeCustomerOrder = useCallback(
    ({
      paymentMethod,
      channel,
      paymentSucceeded = true,
      rxFileName,
      rxFileUrl,
      couponApplied = false,
    }: {
      paymentMethod: CustomerPaymentMethod;
      channel?: OnlineChannel;
      paymentSucceeded?: boolean;
      rxFileName?: string;
      rxFileUrl?: string;
      couponApplied?: boolean;
    }): CustomerOrder | null => {
      if (cart.length === 0) return null;
      const addr = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
      const custName = activeCustomer?.name || addr.recipient;
      const custId = activeCustomer?.id || 'CUS-101';
      const custPhone = activeCustomer?.phone || addr.phone;
      const orderNum = `84${randomDigits(2)}`;
      const orderId = `ORD-${orderNum}`;
      const items = cart
        .map((ci) => {
          const med = medicines.find((m) => m.id === ci.medicineId);
          if (!med) return null;
          const batch = batches.find((b) => b.medicineId === med.id && b.currentStock > 0);
          return {
            medicineId: med.id,
            name: med.name,
            packSize: med.packSize,
            hsnCode: med.hsnCode,
            batchNumber: batch?.batchNumber ?? 'STD26',
            qty: ci.qty,
            unitPrice: med.sellingPrice,
            mrp: med.mrp,
            gstPercent: med.gstPercent,
            rxRequired: med.rxRequired,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0);
      const discount = couponApplied ? Math.round(subtotal * 0.1) : 0;
      const taxable = Math.max(0, subtotal - discount);
      const taxAmount = Number(
        items
          .reduce(
            (s, i) => s + ((i.unitPrice * i.qty * (couponApplied ? 0.9 : 1)) * i.gstPercent) / 100,
            0
          )
          .toFixed(2)
      );
      const deliveryFee = taxable >= 400 ? 0 : 25;
      const totalAmount = Number((taxable + taxAmount + deliveryFee).toFixed(2));
      const rxRequired = items.some((i) => i.rxRequired);
      const txnId =
        paymentMethod === 'ONLINE'
          ? `TXN-${(channel || 'UPI').slice(0, 3).toUpperCase()}-${randomDigits(8)}`
          : undefined;

      const paymentStatus =
        paymentMethod === 'COD'
          ? 'COD Pending'
          : paymentSucceeded
            ? 'Payment Successful'
            : 'Payment Failed';

      const newOrder: CustomerOrder = {
        id: orderId,
        invoiceNo: `SINV-2026-${orderNum}`,
        createdAt: nowStamp(),
        customerId: custId,
        customerName: custName,
        customerPhone: custPhone,
        deliveryAddress: `${addr.line1}, ${addr.area}, ${addr.city} ${addr.pincode}`,
        storeId: 'STR-201',
        storeName: 'Arogya Plus Medicals',
        items,
        subtotal,
        discount,
        deliveryFee,
        taxAmount,
        totalAmount,
        rxRequired,
        rxFileName: rxRequired ? rxFileName || 'Uploaded_Prescription.jpg' : rxFileName,
        rxFileUrl: rxFileUrl || undefined,
        rxStatus: rxRequired || rxFileName ? 'Pending Review' : 'Not Required',
        orderStatus: 'Pending Verification',
        paymentMethod,
        paymentChannel: paymentMethod === 'ONLINE' ? channel || 'UPI' : 'Cash',
        paymentStatus,
        transactionId: txnId,
        paymentDate: paymentMethod === 'ONLINE' && paymentSucceeded ? nowStamp() : undefined,
        refundStatus: 'None',
      };

      setCustomerOrders((prev) => [newOrder, ...prev]);

      if (paymentMethod === 'ONLINE' && txnId) {
        setTransactions((prev) => [
          {
            id: txnId,
            flow: 'CUSTOMER_TO_STORE',
            referenceOrderId: orderId,
            payerName: custName,
            payeeName: 'Arogya Plus Medicals',
            method: 'Online Payment',
            channel: channel || 'UPI',
            amount: totalAmount,
            currency: 'INR',
            gatewayRef: `rzp_live_${randomDigits(8)}`,
            status: paymentStatus,
            date: nowStamp(),
          },
          ...prev,
        ]);
      }

      if (paymentMethod === 'COD' || paymentSucceeded) {
        setCart([]);
        addNotification(
          'store',
          `New ${paymentMethod} order ${orderId}`,
          `${custName} ordered ${items.length} item(s) worth ${formatINR(totalAmount)}.`,
          'order'
        );
        addNotification(
          'customer',
          `Order ${orderId} placed`,
          paymentMethod === 'ONLINE'
            ? `Online payment of ${formatINR(totalAmount)} verified.`
            : `Cash on Delivery selected (${formatINR(totalAmount)} payable on delivery).`,
          'order'
        );
        addAudit(
          'customer',
          custName,
          paymentMethod === 'ONLINE' ? 'Order Placed & Paid Online' : 'Order Placed (COD)',
          orderId,
          `Total ${formatINR(totalAmount)} via ${paymentMethod === 'ONLINE' ? channel : 'Cash on Delivery'}.`
        );
        pushToast(`Order ${orderId} placed and sent to Arogya Plus Medicals.`);
      } else {
        addNotification(
          'customer',
          `Payment failed for ${orderId}`,
          `Your ${channel} transaction of ${formatINR(totalAmount)} failed. Please retry.`,
          'payment'
        );
        addAudit('customer', custName, 'Payment Failed', orderId, `Gateway declined ${channel} payment.`);
        pushToast(`Payment failed for ${orderId}. Recorded in payment logs.`, 'error');
      }

      return newOrder;
    },
    [cart, addresses, selectedAddressId, activeCustomer, medicines, batches, addNotification, addAudit, pushToast]
  );

  const createCounterSaleBill = useCallback(
    (params: {
      customerName: string;
      customerPhone: string;
      doctorName?: string;
      items: { medicineId: string; qty: number; batchId?: string }[];
      discountPercent?: number;
      discountType?: 'percent' | 'flat';
      discountValue?: number;
      roundOff?: boolean;
      paymentMode: 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Split';
      splitCashAmount?: number;
    }): CustomerOrder | null => {
      if (params.items.length === 0) return null;

      const actor = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : 'Store Billing Staff';
      const storeId = activeStoreStaff?.storeId || 'STR-201';
      const storeName = activeStoreStaff?.storeName || 'Arogya Plus Medicals';

      const orderItems: OrderItem[] = [];
      const deductions: Record<string, number> = {};

      for (const req of params.items) {
        const med = medicines.find((m) => m.id === req.medicineId);
        if (!med || req.qty <= 0) continue;
        const activeBatches = batches
          .filter((b) => b.medicineId === med.id && b.status !== 'Expired' && b.currentStock > 0)
          .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

        const preferredBatch = req.batchId
          ? activeBatches.find((b) => b.id === req.batchId)
          : undefined;
        const orderedBatches = preferredBatch
          ? [preferredBatch, ...activeBatches.filter((b) => b.id !== preferredBatch.id)]
          : activeBatches;

        const primaryBatch = orderedBatches[0]?.batchNumber || 'COUNTER-STK';

        let remaining = req.qty;
        for (const b of orderedBatches) {
          if (remaining <= 0) break;
          const take = Math.min(b.currentStock, remaining);
          deductions[b.id] = (deductions[b.id] || 0) + take;
          remaining -= take;
        }

        orderItems.push({
          medicineId: med.id,
          name: med.name,
          packSize: med.packSize,
          hsnCode: med.hsnCode,
          batchNumber: primaryBatch,
          qty: req.qty,
          unitPrice: med.sellingPrice,
          mrp: med.mrp,
          gstPercent: med.gstPercent,
          rxRequired: med.rxRequired,
        });
      }

      if (orderItems.length === 0) return null;

      const subtotal = Number(
        orderItems.reduce((s, it) => s + it.unitPrice * it.qty, 0).toFixed(2)
      );

      let discount = 0;
      if (params.discountType === 'flat') {
        discount = Number(
          Math.min(subtotal, Math.max(0, Number(params.discountValue) || 0)).toFixed(2)
        );
      } else {
        const pct = Math.min(
          50,
          Math.max(0, Number(params.discountValue ?? params.discountPercent) || 0)
        );
        discount = Number(((subtotal * pct) / 100).toFixed(2));
      }

      const discFactor = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
      const taxAmount = Number(
        orderItems
          .reduce((s, it) => s + (it.unitPrice * it.qty * discFactor * it.gstPercent) / 100, 0)
          .toFixed(2)
      );
      const rawTotal = subtotal - discount + taxAmount;
      const totalAmount = params.roundOff ? Math.round(rawTotal) : Number(rawTotal.toFixed(2));
      const rxRequired = orderItems.some((it) => it.rxRequired);

      const billDigits = randomDigits(4);
      const orderId = `POS-${billDigits}`;
      const invoiceNo = `INV-POS-2026-${billDigits}`;
      const txnId = `TXN-POS-${randomDigits(5)}`;
      const isCash = params.paymentMode === 'Cash';
      const isSplit = params.paymentMode === 'Split';
      const splitCash = isSplit
        ? Math.min(totalAmount, Math.max(0, Number(params.splitCashAmount) || 0))
        : 0;
      const splitUpi = isSplit ? Number((totalAmount - splitCash).toFixed(2)) : 0;

      const custName = params.customerName.trim() || 'Walk-in Customer';
      const custPhone = params.customerPhone.trim() || 'Counter Sale';
      const stamp = nowStamp();

      const newBill: CustomerOrder = {
        id: orderId,
        invoiceNo,
        createdAt: stamp,
        customerId: 'WALK-IN',
        customerName: custName,
        customerPhone: custPhone,
        deliveryAddress: isSplit
          ? `Counter Sale · Split (Cash ${formatINR(splitCash)} + UPI ${formatINR(splitUpi)})`
          : 'Counter Sale — Walk-in Billing',
        storeId,
        storeName,
        items: orderItems,
        subtotal,
        discount,
        deliveryFee: 0,
        taxAmount,
        totalAmount,
        rxRequired,
        rxStatus: rxRequired ? 'Approved' : 'Not Required',
        rxNote: params.doctorName?.trim()
          ? `Prescribed by ${params.doctorName.trim()} (Verified at counter)`
          : rxRequired
            ? 'Physical Rx verified at counter'
            : undefined,
        orderStatus: 'Delivered',
        paymentMethod: isCash ? 'COD' : 'ONLINE',
        paymentChannel: params.paymentMode === 'Split' ? 'UPI' : params.paymentMode,
        paymentStatus: isCash ? 'COD Collected' : 'Payment Successful',
        transactionId: txnId,
        paymentDate: stamp,
        refundStatus: 'None',
        billedBy: actor,
        rxVerifiedBy: rxRequired ? actor : undefined,
        codCollectedBy: isCash || isSplit ? actor : undefined,
        lastHandledBy: activeStoreStaff?.name || 'Store Staff',
        lastHandledRole: activeStoreStaff?.role || 'Billing Staff',
        orderType: 'COUNTER',
        doctorName: params.doctorName?.trim() || undefined,
      };

      setBatches((prev) =>
        prev.map((b) => {
          const take = deductions[b.id];
          if (!take) return b;
          const next = Math.max(0, b.currentStock - take);
          return {
            ...b,
            currentStock: next,
            status: next <= 15 ? 'Low Stock' : b.status === 'Near Expiry' ? 'Near Expiry' : 'Active',
          };
        })
      );

      setCustomerOrders((prev) => [newBill, ...prev]);

      setTransactions((prev) => [
        {
          id: txnId,
          flow: 'CUSTOMER_TO_STORE',
          referenceOrderId: orderId,
          payerName: custName,
          payeeName: storeName,
          method: isCash ? 'Cash on Delivery' : 'Online Payment',
          channel: isSplit ? 'UPI' : params.paymentMode,
          amount: totalAmount,
          currency: 'INR',
          gatewayRef: isCash
            ? `pos_cash_${billDigits}`
            : isSplit
              ? `pos_split_${Math.round(splitCash)}c_${Math.round(splitUpi)}u`
              : `pos_${params.paymentMode.toLowerCase().replace(/\s+/g, '')}_${billDigits}`,
          status: isCash ? 'COD Collected' : 'Payment Successful',
          date: stamp,
        },
        ...prev,
      ]);

      addAudit(
        'store',
        actor,
        'Counter Sale Billed',
        orderId,
        `Walk-in bill ${invoiceNo} for ${custName} (${orderItems.length} item(s), ${formatINR(totalAmount)} via ${
          isSplit ? `Split Cash ${formatINR(splitCash)} + UPI ${formatINR(splitUpi)}` : params.paymentMode
        }).`
      );
      pushToast(
        `Counter bill ${invoiceNo} generated (${formatINR(totalAmount)}) by ${activeStoreStaff?.name || 'Staff'}.`
      );
      return newBill;
    },
    [activeStoreStaff, medicines, batches, addAudit, pushToast]
  );

  const refundCounterSaleBill = useCallback(
    (orderId: string) => {
      const target = customerOrders.find((o) => o.id === orderId && o.orderType === 'COUNTER');
      if (!target || target.refundStatus === 'Completed') return;

      const actor = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : 'Store Billing Staff';

      // Restock returned items into matching batch or earliest active batch
      setBatches((prev) => {
        const next = prev.map((b) => ({ ...b }));
        for (const it of target.items) {
          const match =
            next.find((b) => b.medicineId === it.medicineId && b.batchNumber === it.batchNumber) ||
            next.find((b) => b.medicineId === it.medicineId && b.status !== 'Expired');
          if (match) {
            match.currentStock += it.qty;
            match.status =
              match.currentStock <= 15
                ? 'Low Stock'
                : match.status === 'Near Expiry'
                  ? 'Near Expiry'
                  : 'Active';
          }
        }
        return next;
      });

      setCustomerOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: 'Refunded',
                refundStatus: 'Completed',
                lastHandledBy: activeStoreStaff?.name || 'Store Staff',
                lastHandledRole: activeStoreStaff?.role || 'Billing Staff',
              }
            : o
        )
      );

      setTransactions((prev) =>
        prev.map((t) =>
          t.referenceOrderId === orderId ? { ...t, status: 'Refunded' } : t
        )
      );

      addAudit(
        'store',
        actor,
        'Counter Bill Returned & Refunded',
        orderId,
        `Restocked ${target.items.length} line item(s) and refunded ${formatINR(target.totalAmount)} for ${target.invoiceNo}.`
      );
      pushToast(`Bill ${target.invoiceNo} returned, stock restored & refunded.`, 'info');
    },
    [customerOrders, activeStoreStaff, addAudit, pushToast]
  );

  const reviewPrescription = useCallback(
    (orderId: string, status: PrescriptionStatus, note?: string) => {
      const staffLabel = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : 'Pharmacist';
      setCustomerOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                rxStatus: status,
                rxNote: note,
                rxVerifiedBy: staffLabel,
                lastHandledBy: activeStoreStaff?.name || 'Pharmacist',
                lastHandledRole: activeStoreStaff?.role || 'Senior Pharmacist',
                orderStatus:
                  status === 'Clarification Needed'
                    ? 'Clarification Requested'
                    : status === 'Rejected'
                      ? 'Rejected'
                      : o.orderStatus,
                rejectionReason: status === 'Rejected' ? note || 'Invalid prescription' : o.rejectionReason,
              }
            : o
        )
      );
      addNotification(
        'customer',
        `Prescription ${status} · ${orderId}`,
        note || `Verified by ${staffLabel}.`,
        'order'
      );
      addAudit('store', staffLabel, `Prescription ${status}`, orderId, note || 'Pharmacist verification logged.');
      pushToast(`Prescription ${status} · logged under ${activeStoreStaff?.name || 'Staff'}.`);
    },
    [activeStoreStaff, addNotification, addAudit, pushToast]
  );

  const updateCustomerOrderStatus = useCallback(
    (
      orderId: string,
      status: CustomerOrder['orderStatus'],
      meta?: { reason?: string; deliveryPerson?: string }
    ) => {
      const staffName = activeStoreStaff?.name || 'Store Staff';
      const staffRole = activeStoreStaff?.role || 'Billing Staff';
      const staffTag = `${staffName} (${staffRole})`;

      setCustomerOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          if (status === 'Accepted' && o.orderStatus !== 'Accepted') {
            setBatches((bPrev) =>
              bPrev.map((b) => {
                const line = o.items.find(
                  (it) => it.medicineId === b.medicineId && it.batchNumber === b.batchNumber
                );
                if (!line) return b;
                const next = Math.max(0, b.currentStock - line.qty);
                return { ...b, currentStock: next, status: next <= 15 ? 'Low Stock' : b.status };
              })
            );
          }
          return {
            ...o,
            orderStatus: status,
            rejectionReason: meta?.reason ?? o.rejectionReason,
            deliveryPerson: meta?.deliveryPerson ?? o.deliveryPerson,
            billedBy: status === 'Accepted' ? staffTag : o.billedBy,
            packedBy: status === 'Packed' ? staffTag : o.packedBy,
            lastHandledBy: staffName,
            lastHandledRole: staffRole,
          };
        })
      );
      addNotification(
        'customer',
        `Order ${orderId} · ${status}`,
        meta?.reason || meta?.deliveryPerson
          ? `${status}: ${meta.reason || `Assigned to ${meta.deliveryPerson}`}`
          : `Updated to ${status} by ${staffName}.`,
        'order'
      );
      addAudit(
        'store',
        staffTag,
        `Order ${status}`,
        orderId,
        meta?.reason || meta?.deliveryPerson || `Handled by ${staffTag}.`
      );
      pushToast(`Order ${orderId} → ${status} (by ${staffName}).`);
    },
    [activeStoreStaff, addNotification, addAudit, pushToast]
  );

  const collectCodPayment = useCallback(
    (orderId: string) => {
      const target = customerOrders.find((o) => o.id === orderId);
      if (!target) return;
      const staffName = activeStoreStaff?.name || 'Store Staff';
      const staffRole = activeStoreStaff?.role || 'Billing Staff';
      const staffTag = `${staffName} (${staffRole})`;
      const recId = `COD-REC-${orderId.replace('ORD-', '')}`;

      setCustomerOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                paymentStatus: 'COD Collected',
                orderStatus: 'Delivered',
                transactionId: recId,
                paymentDate: nowStamp(),
                codCollectedBy: staffTag,
                lastHandledBy: staffName,
                lastHandledRole: staffRole,
              }
            : o
        )
      );
      setTransactions((prev) => [
        {
          id: recId,
          flow: 'CUSTOMER_TO_STORE',
          referenceOrderId: orderId,
          payerName: target.customerName,
          payeeName: target.storeName,
          method: 'Cash on Delivery',
          channel: 'Cash',
          amount: target.totalAmount,
          currency: 'INR',
          gatewayRef: `COD-DESK-${orderId.replace('ORD-', '')}`,
          status: 'COD Collected',
          date: target.createdAt,
          collectionDate: nowStamp(),
        },
        ...prev,
      ]);
      addNotification(
        'customer',
        `COD Receipt · ${orderId}`,
        `Cash payment of ${formatINR(target.totalAmount)} confirmed by ${staffName}.`,
        'payment'
      );
      addAudit(
        'store',
        staffTag,
        'COD Payment Collected',
        orderId,
        `Collected ${formatINR(target.totalAmount)} in cash.`
      );
      pushToast(`COD ${formatINR(target.totalAmount)} recorded by ${staffName}.`);
    },
    [customerOrders, activeStoreStaff, addNotification, addAudit, pushToast]
  );

  const initiateOrderRefund = useCallback(
    (orderId: string) => {
      const target = customerOrders.find((o) => o.id === orderId);
      if (!target) return;
      setCustomerOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, paymentStatus: 'Refunded', refundStatus: 'Completed' }
            : o
        )
      );
      setTransactions((prev) =>
        prev.map((t) =>
          t.referenceOrderId === orderId
            ? { ...t, status: 'Refunded', refundInfo: `Refunded ${formatINR(t.amount)} on ${nowStamp()}` }
            : t
        )
      );
      addNotification(
        'customer',
        `Refund processed · ${orderId}`,
        `${formatINR(target.totalAmount)} refunded to original method.`,
        'payment'
      );
      addAudit('admin', 'Super Admin', 'Refund Processed', orderId, `Refunded ${formatINR(target.totalAmount)}.`);
      pushToast(`Refund processed for ${orderId}.`, 'info');
    },
    [customerOrders, addNotification, addAudit, pushToast]
  );

  // ---------------- FLOW B: MEDICAL STORE → DISTRIBUTOR ----------------

  const createPurchaseOrder = useCallback(
    ({
      distributorId,
      items,
    }: {
      distributorId: string;
      items: { medicineId: string; qty: number }[];
    }): DistributorPurchaseOrder | null => {
      const valid = items.filter((i) => i.qty > 0);
      if (valid.length === 0) return null;
      const dist = distributors.find((d) => d.id === distributorId) || distributors[0];
      const staffTag = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : 'Senthil Kumar (Store Owner)';
      const poNum = `51${randomDigits(2)}`;
      const poId = `PO-${poNum}`;

      const poItems = valid
        .map((line) => {
          const med = medicines.find((m) => m.id === line.medicineId);
          if (!med) return null;
          return {
            medicineId: med.id,
            name: med.name,
            brand: med.brand,
            packSize: med.packSize,
            hsnCode: med.hsnCode,
            qty: line.qty,
            freeQty: Math.floor(line.qty / 10),
            unitPrice: med.wholesalePrice,
            mrp: med.mrp,
            gstPercent: med.gstPercent,
            batchNumber: `${med.brand.slice(0, 2).toUpperCase()}2612${randomDigits(2)}`,
            mfgDate: '2026-11-15',
            expiryDate: '2028-11-14',
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const subtotal = poItems.reduce((s, i) => s + i.unitPrice * i.qty, 0);
      const taxAmount = Number(
        poItems.reduce((s, i) => s + (i.unitPrice * i.qty * i.gstPercent) / 100, 0).toFixed(2)
      );
      const totalAmount = Number((subtotal + taxAmount).toFixed(2));

      const newPO: DistributorPurchaseOrder = {
        id: poId,
        invoiceNo: `DINV-2026-${poNum}`,
        createdAt: nowStamp(),
        storeId: activeStoreStaff?.storeId || 'STR-201',
        storeName: activeStoreStaff?.storeName || 'Arogya Plus Medicals',
        storeAddress: '42, LB Road, Adyar, Chennai 600020',
        distributorId: dist.id,
        distributorName: dist.companyName,
        items: poItems,
        subtotal,
        taxAmount,
        totalAmount,
        status: 'New Order',
        paymentMethod: 'UNSELECTED',
        paymentStatus: 'Payment Pending',
        paidAmount: 0,
        createdByStaff: staffTag,
      };

      setPurchaseOrders((prev) => [newPO, ...prev]);
      addNotification(
        'distributor',
        `New purchase order ${poId}`,
        `${newPO.storeName} (${activeStoreStaff?.name || 'Staff'}) ordered ${poItems.length} medicine(s) (${formatINR(totalAmount)}).`,
        'order'
      );
      addAudit(
        'store',
        staffTag,
        'Purchase Order Created',
        poId,
        `Sent to ${dist.companyName} for ${formatINR(totalAmount)}.`
      );
      pushToast(`Purchase Order ${poId} sent by ${activeStoreStaff?.name || 'Staff'}.`);
      return newPO;
    },
    [distributors, medicines, activeStoreStaff, addNotification, addAudit, pushToast]
  );

  const distributorReviewPO = useCallback(
    (poId: string, accept: boolean, reason?: string) => {
      const distStaffTag = activeDistributorStaff
        ? `${activeDistributorStaff.name} (${activeDistributorStaff.role})`
        : 'Ramesh Natarajan (Distributor Admin)';
      setPurchaseOrders((prev) =>
        prev.map((po) =>
          po.id === poId
            ? {
                ...po,
                status: accept ? 'Accepted' : 'Rejected',
                rejectionReason: accept ? undefined : reason || 'Insufficient wholesale stock',
                handledByStaff: distStaffTag,
              }
            : po
        )
      );
      addNotification(
        'store',
        `${poId} ${accept ? 'accepted' : 'rejected'} by distributor`,
        accept
          ? `Confirmed by ${activeDistributorStaff?.name || 'Distributor'}. Select Online Payment or Pay on Delivery.`
          : reason || 'Distributor could not fulfil this order.',
        'order'
      );
      addAudit(
        'distributor',
        distStaffTag,
        accept ? 'Purchase Order Accepted' : 'Purchase Order Rejected',
        poId,
        accept ? 'Awaiting store payment option selection.' : reason || 'Rejected.'
      );
      pushToast(`${poId} ${accept ? 'accepted' : 'rejected'} (by ${activeDistributorStaff?.name || 'Staff'}).`, accept ? 'success' : 'warning');
    },
    [activeDistributorStaff, addNotification, addAudit, pushToast]
  );

  const storeSelectPOPayment = useCallback(
    ({
      poId,
      method,
      channel,
      paymentSucceeded = true,
    }: {
      poId: string;
      method: 'ONLINE' | 'POD';
      channel: OnlineChannel | PodChannel;
      paymentSucceeded?: boolean;
    }) => {
      const target = purchaseOrders.find((p) => p.id === poId);
      if (!target) return;
      const staffTag = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : target.storeName;

      if (method === 'ONLINE') {
        const txnId = `B2B-${channel.slice(0, 2).toUpperCase()}-${randomDigits(8)}`;
        const status = paymentSucceeded ? 'Online Payment Successful' : 'Payment Failed';
        setPurchaseOrders((prev) =>
          prev.map((po) =>
            po.id === poId
              ? {
                  ...po,
                  paymentMethod: 'ONLINE',
                  paymentChannel: channel,
                  paymentStatus: status,
                  transactionId: txnId,
                  paymentDate: paymentSucceeded ? nowStamp() : undefined,
                  collectionDate: paymentSucceeded ? nowStamp() : undefined,
                  paidAmount: paymentSucceeded ? po.totalAmount : 0,
                }
              : po
          )
        );
        setTransactions((prev) => [
          {
            id: txnId,
            flow: 'STORE_TO_DISTRIBUTOR',
            referenceOrderId: poId,
            payerName: target.storeName,
            payeeName: target.distributorName,
            method: 'Online Payment',
            channel,
            amount: target.totalAmount,
            currency: 'INR',
            gatewayRef: `rzp_b2b_${randomDigits(8)}`,
            status,
            date: nowStamp(),
            collectionDate: paymentSucceeded ? nowStamp() : undefined,
          },
          ...prev,
        ]);
        if (paymentSucceeded) {
          addNotification(
            'distributor',
            `Online payment received · ${poId}`,
            `${target.storeName} paid ${formatINR(target.totalAmount)} via ${channel}. Ready to dispatch.`,
            'payment'
          );
          addAudit('store', staffTag, 'Distributor Online Payment', poId, `Paid ${formatINR(target.totalAmount)} via ${channel} (${txnId}).`);
          pushToast(`Online payment ${formatINR(target.totalAmount)} verified for ${poId}.`);
        } else {
          pushToast(`Online payment failed for ${poId}. Retry or switch to Pay on Delivery.`, 'error');
        }
      } else {
        setPurchaseOrders((prev) =>
          prev.map((po) =>
            po.id === poId
              ? {
                  ...po,
                  paymentMethod: 'POD',
                  paymentChannel: channel,
                  paymentStatus: 'Pay on Delivery',
                }
              : po
          )
        );
        addNotification(
          'distributor',
          `Pay on Delivery selected · ${poId}`,
          `${target.storeName} chose Pay on Delivery (${channel}) for ${formatINR(target.totalAmount)}.`,
          'payment'
        );
        addAudit('store', staffTag, 'Selected Pay on Delivery', poId, `Will pay ${formatINR(target.totalAmount)} via ${channel} on delivery.`);
        pushToast(`Pay on Delivery (${channel}) confirmed for ${poId}.`);
      }
    },
    [purchaseOrders, activeStoreStaff, addNotification, addAudit, pushToast]
  );

  const distributorUpdatePOStatus = useCallback(
    (
      poId: string,
      status: 'Preparing' | 'Dispatched' | 'Delivered',
      meta?: { deliveryMode?: DeliveryMode; deliveryStaff?: string }
    ) => {
      const distStaffTag = activeDistributorStaff
        ? `${activeDistributorStaff.name} (${activeDistributorStaff.role})`
        : 'Deepak Venkat (Dispatch Manager)';
      setPurchaseOrders((prev) =>
        prev.map((po) => {
          if (po.id !== poId) return po;
          if (status === 'Dispatched' && po.status !== 'Dispatched') {
            setMedicines((mPrev) =>
              mPrev.map((m) => {
                const line = po.items.find((it) => it.medicineId === m.id);
                if (!line) return m;
                return { ...m, distributorStock: Math.max(0, m.distributorStock - (line.qty + line.freeQty)) };
              })
            );
          }
          return {
            ...po,
            status,
            deliveryMode: meta?.deliveryMode ?? po.deliveryMode,
            deliveryStaff: meta?.deliveryStaff ?? po.deliveryStaff,
            dispatchDate: status === 'Dispatched' ? nowStamp() : po.dispatchDate,
            dispatchedByStaff: status === 'Dispatched' ? distStaffTag : po.dispatchedByStaff,
            handledByStaff: distStaffTag,
            proofOfDelivery:
              status === 'Delivered'
                ? `Delivered to ${po.storeName} (${nowStamp()})`
                : po.proofOfDelivery,
          };
        })
      );
      addNotification(
        'store',
        `${poId} · ${status}`,
        meta?.deliveryStaff
          ? `Dispatched via ${meta.deliveryMode} (${meta.deliveryStaff}) by ${activeDistributorStaff?.name || 'Distributor'}.`
          : `Distributor updated ${poId} status to ${status}.`,
        'order'
      );
      addAudit('distributor', distStaffTag, `PO ${status}`, poId, meta?.deliveryStaff || 'Status updated.');
      pushToast(`${poId} marked as ${status} (by ${activeDistributorStaff?.name || 'Staff'}).`);
    },
    [activeDistributorStaff, addNotification, addAudit, pushToast]
  );

  const distributorConfirmPodCollection = useCallback(
    (poId: string, channel: PodChannel) => {
      const target = purchaseOrders.find((p) => p.id === poId);
      if (!target) return;
      const distStaffTag = activeDistributorStaff
        ? `${activeDistributorStaff.name} (${activeDistributorStaff.role})`
        : 'Distributor Staff';
      const recId = `POD-COL-${poId.replace('PO-', '')}`;
      setPurchaseOrders((prev) =>
        prev.map((po) =>
          po.id === poId
            ? {
                ...po,
                paymentStatus: 'Payment Collected',
                paymentChannel: channel,
                transactionId: recId,
                collectionDate: nowStamp(),
                paymentDate: nowStamp(),
                paidAmount: po.totalAmount,
                podCollectedByStaff: distStaffTag,
                status: po.status === 'Dispatched' ? 'Delivered' : po.status,
                proofOfDelivery: po.proofOfDelivery || `POD Collected via ${channel} (${nowStamp()})`,
              }
            : po
        )
      );
      setTransactions((prev) => [
        {
          id: recId,
          flow: 'STORE_TO_DISTRIBUTOR',
          referenceOrderId: poId,
          payerName: target.storeName,
          payeeName: target.distributorName,
          method: 'Pay on Delivery',
          channel,
          amount: target.totalAmount,
          currency: 'INR',
          gatewayRef: `POD-RCPT-${poId.replace('PO-', '')}`,
          status: 'Payment Collected',
          date: target.createdAt,
          collectionDate: nowStamp(),
        },
        ...prev,
      ]);
      addNotification(
        'store',
        `POD payment confirmed · ${poId}`,
        `${activeDistributorStaff?.name || 'Distributor'} confirmed receipt of ${formatINR(target.totalAmount)} via ${channel}.`,
        'payment'
      );
      addAudit('distributor', distStaffTag, 'POD Payment Collected', poId, `Collected ${formatINR(target.totalAmount)} via ${channel}.`);
      pushToast(`POD payment ${formatINR(target.totalAmount)} confirmed by ${activeDistributorStaff?.name || 'Staff'}.`);
    },
    [purchaseOrders, activeDistributorStaff, addNotification, addAudit, pushToast]
  );

  const storeReceivePOStock = useCallback(
    (poId: string) => {
      const target = purchaseOrders.find((p) => p.id === poId);
      if (!target || target.status === 'Stock Received') return;
      const staffTag = activeStoreStaff
        ? `${activeStoreStaff.name} (${activeStoreStaff.role})`
        : target.storeName;

      const newBatches: MedicineBatch[] = target.items.map((item, idx) => ({
        id: `BAT-${Date.now()}-${idx}`,
        medicineId: item.medicineId,
        batchNumber: item.batchNumber,
        distributorId: target.distributorId,
        distributorName: target.distributorName,
        purchaseInvoice: target.invoiceNo,
        purchaseDate: nowStamp().slice(0, 10),
        mfgDate: item.mfgDate,
        expiryDate: item.expiryDate,
        purchaseQty: item.qty,
        freeQty: item.freeQty,
        currentStock: item.qty + item.freeQty,
        purchasePrice: item.unitPrice,
        mrp: item.mrp,
        sellingPrice: Number((item.mrp * 0.89).toFixed(2)),
        gstPercent: item.gstPercent,
        location: 'Receiving Bay · Verified',
        status: 'Active',
      }));

      setBatches((prev) => [...newBatches, ...prev]);
      setPurchaseOrders((prev) =>
        prev.map((po) => (po.id === poId ? { ...po, status: 'Stock Received' } : po))
      );
      addNotification(
        'distributor',
        `Receiving verified · ${poId}`,
        `${target.storeName} (${activeStoreStaff?.name || 'Staff'}) verified batches and updated inventory.`,
        'order'
      );
      addAudit(
        'store',
        staffTag,
        'Batch Stock Received',
        poId,
        `Added ${newBatches.length} new batch(es) from ${target.invoiceNo} into store inventory.`
      );
      pushToast(`${poId} verified by ${activeStoreStaff?.name || 'Staff'} — batches added.`);
    },
    [purchaseOrders, activeStoreStaff, addNotification, addAudit, pushToast]
  );

  const markNotificationsRead = useCallback((targetRole: UserRole) => {
    setNotifications((prev) =>
      prev.map((n) => (n.role === targetRole ? { ...n, read: true } : n))
    );
  }, []);

  const resetDemo = useCallback(() => {
    setCategories(INITIAL_CATEGORIES);
    setMedicines(INITIAL_MEDICINES);
    setBatches(INITIAL_BATCHES);
    setCustomers(INITIAL_CUSTOMERS);
    setAddresses(INITIAL_ADDRESSES);
    setSelectedAddressId(INITIAL_ADDRESSES[0].id);
    setStores(INITIAL_STORES);
    setStoreStaff(INITIAL_STORE_STAFF);
    setDistributors(INITIAL_DISTRIBUTORS);
    setDistributorStaff(INITIAL_DISTRIBUTOR_STAFF);
    setActiveCustomerId(INITIAL_CUSTOMERS[0].id);
    setActiveStoreStaffId(INITIAL_STORE_STAFF[0].id);
    setActiveDistributorStaffId(INITIAL_DISTRIBUTOR_STAFF[0].id);
    setIsAdminLoggedIn(true);
    setAdminPassword('admin123');
    setCart([
      { medicineId: 'MED-01', qty: 2 },
      { medicineId: 'MED-04', qty: 1 },
    ]);
    setFavourites(['MED-01', 'MED-07']);
    setCustomerOrders(INITIAL_CUSTOMER_ORDERS);
    setPurchaseOrders(INITIAL_PURCHASE_ORDERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    pushToast('Demo data reset to initial state.', 'info');
  }, [pushToast]);

  return (
    <PlatformContext.Provider
      value={{
        theme,
        setTheme,
        role,
        setRole,
        device,
        setDevice,
        activeCustomer,
        activeStoreStaff,
        activeDistributorStaff,
        isAdminLoggedIn,
        adminPassword,
        loginCustomer,
        registerCustomer,
        resetCustomerPassword,
        logoutCustomer,
        loginStoreStaff,
        resetStoreStaffPassword,
        logoutStoreStaff,
        loginDistributorStaff,
        resetDistributorStaffPassword,
        logoutDistributorStaff,
        loginAdmin,
        resetAdminPassword,
        logoutAdmin,
        storeStaff,
        addStoreStaff,
        toggleStoreStaffStatus,
        distributorStaff,
        addDistributorStaff,
        toggleDistributorStaffStatus,
        adminCreateStoreWithLogin,
        adminResetStoreOwnerPassword,
        adminCreateDistributorWithLogin,
        adminResetDistributorOwnerPassword,
        categories,
        toggleCategory,
        addCategory,
        medicines,
        addMedicine,
        batches,
        getMedicineStock,
        addBatch,
        adjustBatchStock,
        addDistributorStock,
        customers,
        toggleCustomerBlock,
        addresses,
        selectedAddressId,
        setSelectedAddressId,
        addAddress,
        stores,
        updateStoreStatus,
        distributors,
        updateDistributorStatus,
        cart,
        favourites,
        addToCart,
        updateCartQty,
        clearCart,
        toggleFavourite,
        customerOrders,
        placeCustomerOrder,
        createCounterSaleBill,
        refundCounterSaleBill,
        reviewPrescription,
        updateCustomerOrderStatus,
        collectCodPayment,
        initiateOrderRefund,
        purchaseOrders,
        createPurchaseOrder,
        distributorReviewPO,
        storeSelectPOPayment,
        distributorUpdatePOStatus,
        distributorConfirmPodCollection,
        storeReceivePOStock,
        transactions,
        notifications,
        markNotificationsRead,
        auditLogs,
        toasts,
        pushToast,
        dismissToast,
        resetDemo,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
