import type {
  JobStatus,
  RequestType,
  ServiceCategoryCode,
} from './platform';

export type { JobStatus, RequestType, ServiceCategoryCode };
export type ServiceCategory = ServiceCategoryCode;

export interface ServiceCatalogItem {
  id: string;
  category: ServiceCategoryCode;
  name: string;
  description: string | null;
  baseRateMin: number;
  baseRateMax: number;
  unit: string;
  typicalDuration?: string;
}

export interface CreateServiceRequestPayload {
  cooperativeId: string;
  serviceCatalogId: string;
  type: RequestType;
  description?: string;
  address: string;
  latitude: number;
  longitude: number;
  scheduledAt?: string;
  estimatedHours?: number;
}

export interface ServiceRequestResponse {
  id: string;
  customerId: string;
  cooperativeId: string;
  serviceCatalogId: string;
  type: RequestType;
  description?: string;
  address: string;
  latitude: number;
  longitude: number;
  scheduledAt?: string;
  estimatedHours?: number;
  createdAt: string;
  serviceCatalog?: ServiceCatalogItem;
  job?: {
    id: string;
    status: JobStatus;
    workerId?: string;
    workerName?: string;
  };
}

export interface SocketJobStatusPayload {
  jobId: string;
  status: JobStatus;
  workerId?: string;
  workerName?: string;
}

export interface SocketBookingStatusPayload {
  jobId: string;
  status: JobStatus;
}

export interface CandidateWorker {
  id: string;
  name: string;
  avatar: string;
  trade: string;
  categoryCode: ServiceCategoryCode;
  society: string;
  cooperativeId: string;
  experienceYears: number;
  rating: number;
  totalJobs: number;
  distanceKm: number;
  etaMinutes: number;
  nsqfLevel: string;
  hourlyRate: number;
  proximityScore: number;
  ratingScore: number;
  skillScore: number;
  rotationBiasScore: number;
  totalScore: number;
  rationale: string;
}
