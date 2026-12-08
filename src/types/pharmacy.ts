export type ThemeKey =
  | 'green'
  | 'teal'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'red'
  | 'orange'
  | 'slate';
export type UserRole = 'customer' | 'store' | 'distributor' | 'admin';
export type DeviceMode = 'mobile' | 'desktop';

export type OnlineChannel = 'UPI' | 'Debit Card' | 'Credit Card' | 'Net Banking' | 'Wallet';
export type PodChannel = 'Cash' | 'UPI' | 'Bank Transfer';

export type CustomerPaymentMethod = 'ONLINE' | 'COD';
export type CustomerPaymentStatus =
  | 'Payment Pending'
  | 'Payment Processing'
  | 'Payment Successful'
  | 'Payment Failed'
  | 'COD Pending'
  | 'COD Collected'
  | 'Partially Refunded'
  | 'Refund Initiated'
  | 'Refunded';

export type CustomerOrderStatus =
  | 'Pending Verification'
  | 'Clarification Requested'
  | 'Accepted'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Rejected';

export type PrescriptionStatus =
  | 'Not Required'
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'
  | 'Clarification Needed';

export type DistributorPaymentMethod = 'UNSELECTED' | 'ONLINE' | 'POD';
export type DistributorPaymentStatus =
  | 'Payment Pending'
  | 'Online Payment Processing'
  | 'Online Payment Successful'
  | 'Payment Failed'
  | 'Pay on Delivery'
  | 'Payment Collected'
  | 'Partially Paid'
  | 'Outstanding'
  | 'Refunded';

export type PurchaseOrderStatus =
  | 'New Order'
  | 'Accepted'
  | 'Preparing'
  | 'Dispatched'
  | 'Delivered'
  | 'Stock Received'
  | 'Rejected';

export type DeliveryMode = 'Self-Delivery' | 'Delivery Staff' | 'Third-Party Courier';

export interface MedicineCategory {
  id: string;
  name: string;
  active: boolean;
  count: number;
}

export interface MedicineBatch {
  id: string;
  medicineId: string;
  batchNumber: string;
  distributorId: string;
  distributorName: string;
  purchaseInvoice: string;
  purchaseDate: string;
  mfgDate: string;
  expiryDate: string;
  purchaseQty: number;
  freeQty: number;
  currentStock: number;
  purchasePrice: number;
  mrp: number;
  sellingPrice: number;
  gstPercent: number;
  location: string;
  status: 'Active' | 'Near Expiry' | 'Low Stock' | 'Expired';
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  brand: string;
  composition: string;
  category: string;
  subcategory: string;
  strength: string;
  dosageForm: string;
  manufacturer: string;
  hsnCode: string;
  sku: string;
  barcode: string;
  packSize: string;
  purchasePrice: number;
  wholesalePrice: number;
  sellingPrice: number;
  mrp: number;
  gstPercent: number;
  rxRequired: boolean;
  minStock: number;
  reorderLevel: number;
  moq: number;
  distributorStock: number;
  image: string;
  popular?: boolean;
  storeId: string;
  storeName: string;
  description: string;
  addedByRole?: 'admin' | 'store' | 'distributor';
  addedByName?: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  area: string;
  city: string;
  pincode: string;
  isDefault?: boolean;
}

export type StoreStaffRole =
  | 'Store Owner'
  | 'Senior Pharmacist'
  | 'Billing Staff'
  | 'Packing & Dispatch';

export type DistributorStaffRole =
  | 'Distributor Admin'
  | 'Dispatch Manager'
  | 'Billing Executive';

export interface StoreStaff {
  id: string;
  storeId: string;
  storeName: string;
  name: string;
  role: StoreStaffRole;
  phone: string;
  email: string;
  password: string;
  status: 'Active' | 'Inactive';
  createdBy: string;
  createdAt: string;
}

export interface DistributorStaff {
  id: string;
  distributorId: string;
  distributorName: string;
  name: string;
  role: DistributorStaffRole;
  phone: string;
  email: string;
  password: string;
  status: 'Active' | 'Inactive';
  createdBy: string;
  createdAt: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  password: string;
  city: string;
  joinedDate: string;
  status: 'Active' | 'Blocked';
  verifiedOtp: boolean;
}

export interface MedicalStoreAccount {
  id: string;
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
  bankAccount: string;
  rating: number;
  deliveryEta: string;
  status: 'Approved' | 'Pending Approval' | 'Rejected' | 'Suspended';
  featured?: boolean;
  joinedDate: string;
  createdByAdmin?: boolean;
}

export interface DistributorAccount {
  id: string;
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
  bankAccount: string;
  creditLimit: number;
  status: 'Approved' | 'Pending Approval' | 'Rejected' | 'Inactive';
  joinedDate: string;
  createdByAdmin?: boolean;
}

export interface CartItem {
  medicineId: string;
  qty: number;
}

export interface OrderItem {
  medicineId: string;
  name: string;
  packSize: string;
  hsnCode: string;
  batchNumber: string;
  qty: number;
  unitPrice: number;
  mrp: number;
  gstPercent: number;
  rxRequired: boolean;
}

export interface CustomerOrder {
  id: string;
  invoiceNo: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  storeId: string;
  storeName: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  taxAmount: number;
  totalAmount: number;
  rxRequired: boolean;
  rxFileName?: string;
  rxFileUrl?: string;
  rxStatus: PrescriptionStatus;
  rxNote?: string;
  orderStatus: CustomerOrderStatus;
  rejectionReason?: string;
  deliveryPerson?: string;
  paymentMethod: CustomerPaymentMethod;
  paymentChannel?: OnlineChannel | 'Cash';
  paymentStatus: CustomerPaymentStatus;
  transactionId?: string;
  paymentDate?: string;
  refundStatus?: 'None' | 'Initiated' | 'Completed';
  rxVerifiedBy?: string;
  billedBy?: string;
  packedBy?: string;
  codCollectedBy?: string;
  lastHandledBy?: string;
  lastHandledRole?: string;
  orderType?: 'ONLINE' | 'COUNTER';
  doctorName?: string;
}

export interface PurchaseOrderItem {
  medicineId: string;
  name: string;
  brand: string;
  packSize: string;
  hsnCode: string;
  qty: number;
  freeQty: number;
  unitPrice: number;
  mrp: number;
  gstPercent: number;
  batchNumber: string;
  mfgDate: string;
  expiryDate: string;
}

export interface DistributorPurchaseOrder {
  id: string;
  invoiceNo: string;
  createdAt: string;
  storeId: string;
  storeName: string;
  storeAddress: string;
  distributorId: string;
  distributorName: string;
  items: PurchaseOrderItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: PurchaseOrderStatus;
  rejectionReason?: string;
  paymentMethod: DistributorPaymentMethod;
  paymentChannel?: OnlineChannel | PodChannel;
  paymentStatus: DistributorPaymentStatus;
  transactionId?: string;
  paymentDate?: string;
  collectionDate?: string;
  paidAmount: number;
  deliveryMode?: DeliveryMode;
  deliveryStaff?: string;
  dispatchDate?: string;
  proofOfDelivery?: string;
  createdByStaff?: string;
  handledByStaff?: string;
  dispatchedByStaff?: string;
  podCollectedByStaff?: string;
}

export interface PaymentTransaction {
  id: string;
  flow: 'CUSTOMER_TO_STORE' | 'STORE_TO_DISTRIBUTOR';
  referenceOrderId: string;
  payerName: string;
  payeeName: string;
  method: string;
  channel: string;
  amount: number;
  currency: 'INR';
  gatewayRef: string;
  status: string;
  date: string;
  collectionDate?: string;
  refundInfo?: string;
}

export interface AppNotification {
  id: string;
  role: UserRole;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'order' | 'payment' | 'alert' | 'approval';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorRole: UserRole;
  actorName: string;
  action: string;
  entity: string;
  details: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
