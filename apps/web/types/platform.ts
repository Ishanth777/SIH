export type Role =
  | 'CUSTOMER'
  | 'WORKER'
  | 'SOCIETY_ADMIN'
  | 'FEDERATION_ADMIN'
  | 'SUPER_ADMIN';

export type ServiceCategoryCode =
  | 'ELECTRICIAN'
  | 'PLUMBER'
  | 'CLEANER'
  | 'CAREGIVER';

export type RequestType = 'SCHEDULED' | 'EMERGENCY';

export type JobStatus =
  | 'PENDING'
  | 'MATCHED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED';

export type VerificationStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED';

export type DisputeStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'RESOLVED'
  | 'ESCALATED';

export type DisputeType = 'RATING' | 'PAYMENT' | 'SERVICE_QUALITY';

export type DisputeResolutionAction =
  | 'REFUND_CUSTOMER'
  | 'RE_SERVICE'
  | 'DISMISS'
  | 'ESCALATE';

export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REFUNDED';

export type PaymentMethod = 'UPI' | 'CASH' | 'CARD';

export type WelfareEnrollmentStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED';

export interface ServiceCategoryItem {
  id: string;
  name: string;
  code: ServiceCategoryCode;
  description: string;
  baseRateMin: number;
  baseRateMax: number;
  unit: string;
  typicalDuration: string;
  activeWorkers: number;
}

export interface WorkerProfile {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  category: string;
  categoryCode: ServiceCategoryCode;
  nsqfLevel: string;
  cooperativeId: string;
  cooperativeName: string;
  federationId: string;
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  isAvailable: boolean;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  monthlyEarnings: number;
  welfareEnrolled: boolean;
  kycDocUrl?: string;
  aadhaarConsentId?: string;
  joinedDate: string;
}

export interface SocietyRecord {
  id: string;
  name: string;
  registrationNumber: string;
  district: string;
  state: string;
  federationId: string;
  federationName: string;
  totalWorkers: number;
  activeWorkers: number;
  activeBookings: number;
  monthlyRevenue: number;
  openDisputes: number;
  verifiedRate: number;
  reserveBalance: number;
}

export type CooperativeSociety = SocietyRecord;

export interface FederationSummary {
  id: string;
  name: string;
  state: string;
  totalSocieties: number;
  totalWorkers: number;
  totalJobs: number;
  totalDisbursement: number;
  complianceScore: number;
}

export type Federation = FederationSummary;

export interface BookingRecord {
  id: string;
  requestId?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  workerId?: string;
  workerName?: string;
  serviceId: string;
  serviceName: string;
  category: ServiceCategoryCode;
  categoryLabel: string;
  cooperativeId: string;
  cooperativeName: string;
  status: JobStatus;
  urgency: RequestType;
  address: string;
  latitude?: number;
  longitude?: number;
  scheduledDate: string;
  scheduledTime: string;
  estimatedHours?: number;
  amount: number;
  platformFee: number;
  welfareReserveAmount: number;
  isPaid: boolean;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  paymentId?: string;
  paidAt?: string;
  rating?: number;
  feedback?: string;
  ratedAt?: string;
  notes?: string;
  createdAt: string;
}

export type Booking = BookingRecord;

export interface DisputeRecord {
  id: string;
  jobId: string;
  type: DisputeType;
  customerId?: string;
  customerName: string;
  workerId?: string;
  workerName: string;
  serviceName: string;
  cooperativeId: string;
  cooperativeName: string;
  reason: string;
  amountInDispute: number;
  status: DisputeStatus;
  filedDate: string;
  resolutionAction?: DisputeResolutionAction;
  resolutionNotes?: string;
  resolvedAt?: string;
}

export interface WelfareScheme {
  id: string;
  name: string;
  category: string;
  coverage: string;
  premium: string;
  govtContribution: string;
  eligibility: string;
  enrolledWorkers: number;
  isActive: boolean;
}

export interface WelfareEnrollmentRecord {
  id: string;
  workerId: string;
  schemeId: string;
  status: WelfareEnrollmentStatus;
  enrolledAt: string;
  certificateId: string;
}

export interface AuthSession {
  userId: string;
  role: Role;
  name: string;
  phone: string;
  subtitle: string;
  customerId?: string;
  workerId?: string;
  cooperativeId?: string;
  cooperativeName?: string;
  federationId?: string;
  accessToken?: string;
  dpdpaConsentAccepted?: boolean;
  loggedInAt: string;
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string;
  errorCode: string;
  correlationId?: string;
}
