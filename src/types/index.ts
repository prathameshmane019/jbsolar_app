export type AgentRole = 'VENDOR_AGENT';

export type LoginResponse = {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  userId: string;
  mobile: string;
  role: 'ADMIN' | AgentRole;
};

export type AgentProfile = {
  id: string;
  agentCode: string;
  userId: string;
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  fullName: string;
  mobile: string;
  status: 'ACTIVE' | 'INACTIVE';
};

export type Farmer = {
  id: string;
  customerCode: string;
  fullName: string;
  mobile: string;
  aadhaarNumber?: string;
  address: string;
  district: string;
  taluka: string;
  village: string;
  createdByAgentId: string;
  createdAt: string;
};

export type FarmerRequest = {
  fullName: string;
  mobile: string;
  aadhaarNumber?: string;
  address: string;
  district: string;
  taluka: string;
  village: string;
};

export type PolicyPlan = {
  id: string;
  planCode: string;
  name: string;
  description: string;
  durationMonths: number;
  price: number;
  gstPercentage: number;
  termsAndConditions: string;
  status: string;
};

export type Policy = {
  planId: string;
  id: string;
  customerCode: string;
  policyNumber: string;
  farmerId: string;
  farmerName: string;
  policyPlanId: string;
  planName: string;
  vendorId: string;
  startDate: string;
  endDate: string;
  amount: number;
  gstAmount: number;
  agentId:string;
  totalAmount: number;
  status: 'PENDING' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  pumpPowerHp: number;
  motorHeadMeters: number;
};

export type Payment = {
  id: string;
  paymentNumber: string;
  policyId: string;
  gateway: string;
  gatewayOrderId: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  invoiceId?: string;
};

export type PhonePeOrder = {
  paymentNumber: string;
  merchantId: string;
  orderId: string;
  token: string;
};

export type Invoice = {
  id?: string;
  documentType?: 'TAX_INVOICE' | 'CREDIT_NOTE';
  invoiceNumber: string;
  policyId?: string;
  policyNumber: string;
  paymentId?: string;
  originalInvoiceNumber?: string;
  originalInvoiceDate?: string;
  creditNoteReason?: string;
  invoiceDate: string;
  amount: number;
  gstAmount: number;
  totalAmount: number;
  createdAt: string;
  lineItems?: {
    description: string;
    subText?: string;
    sacCode?: string;
    quantity?: number;
    unit?: string;
    rate: number | string;
    taxableValue?: number | string;
  }[];
  customerGstin?: string;
  placeOfSupplyState?: string;
  placeOfSupplyStateCode?: string;
  supplierLegalName?: string;
  supplierGstin?: string;
  supplierPan?: string;
  supplierAddress?: string;
  supplierMobile?: string;
  supplierEmail?: string;
  reverseCharge?: boolean;
  sacCode?: string;
  supportContact?: string;
  authorizedSignatory?: string;
  terms?: string[];
  irn?: string;
  ackNo?: string;
  ackDate?: string;
  eInvoiceSignedQr?: string;
  verificationUrl?: string;
  policyStartDate?: string;
  policyEndDate?: string;
  startDate?: string;
  endDate?: string;
  pumpPowerHp?: number;
  motorHeadMeters?: number;
  planName?: string;
  planCode?: string;
  durationMonths?: number;
  gstPercentage?: number;
  farmerName?: string;
  farmerCode?: string;
  customerCode?: string;
  farmerMobile?: string | null;
  farmerAddress?: string;
  vendorName?: string;
  vendorCode?: string;
  vendorMobile?: string | null;
  vendorEmail?: string | null;
  paymentNumber?: string | null;
  paymentStatus: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  paymentMethod?: string | null;
  gateway?: string | null;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  paidAt?: string | null;
};

export type PaymentStatusInvoiceResponse = {
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  invoice: Invoice | null;
};

export type PolicyFilePurpose = 'CUSTOMER_SIGNATURE' | 'PUMP_SET_IMAGE';

export type UploadUrlResponse = {
  fileId: string;
  uploadUrl: string;
  expiresAt: string;
};

export type FileMetadata = {
  id: string;
  resourceType: 'FARMER' | 'POLICY';
  resourceId: string;
  purpose?: 'FARMER_DOCUMENT' | PolicyFilePurpose;
  originalFilename: string;
  contentType: string;
  fileSize: number;
  uploadedAt: string;
  viewUrl?: string;
  viewUrlExpiresAt?: string;
};

export type ApiPage<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};
