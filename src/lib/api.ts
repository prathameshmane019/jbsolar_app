import { create, isAxiosError, type AxiosError } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { useAuthStore } from '@/store/auth-store';
import { normalizeApiError } from '@/lib/api-error';
import type {
  AgentProfile,
  ApiPage,
  Farmer,
  FarmerRequest,
  FileMetadata,
  Invoice,
  LoginResponse,
  PaymentStatusInvoiceResponse,
  PhonePeOrder,
  Policy,
  PolicyFilePurpose,
  PolicyPlan,
  UploadUrlResponse,
} from '@/types';

function getExpoHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) return null;

  try {
    const host = new URL(hostUri.includes('://') ? hostUri : `http://${hostUri}`).hostname;
    if (
      host === 'localhost' ||
      host.endsWith('.exp.direct') ||
      host === '10.0.2.2' ||
      !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)
    ) {
      return null;
    }

    return host;
  } catch {
    return null;
  }
}

function getDefaultApiBaseUrl(): string {
  // if (Platform.OS === 'web') return 'http://localhost:8080/api/v1';

  const expoHost = getExpoHost();
  if (expoHost) return `http://${expoHost}:8080/api/v1`;

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:8080/api/v1'
    : 'http://localhost:8080/api/v1';
}

const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || null;

class ApiConfigurationError extends Error {
  constructor() {
    super('A secure server connection is not configured for this app. Contact your administrator.');
    this.name = 'ApiConfigurationError';
  }
}

function getApiBaseUrl(): string | null {
  if (!envUrl) {
    return __DEV__ ? getDefaultApiBaseUrl().replace(/\/+$/, '') : null;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(envUrl);
  } catch {
    return null;
  }

  if (
    parsedUrl.username ||
    parsedUrl.password ||
    !['http:', 'https:'].includes(parsedUrl.protocol) ||
    (!__DEV__ && parsedUrl.protocol !== 'https:')
  ) {
    return null;
  }

  const localUrl = envUrl.match(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/i);
  if (__DEV__ && Platform.OS !== 'web' && localUrl) {
    const host = getExpoHost() ?? (Platform.OS === 'android' ? '10.0.2.2' : null);
    if (host) {
      return envUrl.replace(localUrl[0], `${localUrl[1]}${host}`).replace(/\/+$/, '');
    }
  }

  return envUrl.replace(/\/+$/, '');
}

export const apiBaseUrl = getApiBaseUrl();

export const api = create({
  ...(apiBaseUrl ? { baseURL: apiBaseUrl } : {}),
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (!apiBaseUrl) {
    return Promise.reject(new ApiConfigurationError());
  }

  const token = useAuthStore.getState().token;
 
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    if (error.response?.status === 401 && useAuthStore.getState().isAuthenticated) {
      try {
        await useAuthStore.getState().logout();

      } catch (storageError) {
        console.error('Could not remove the expired agent session.', storageError);
      }
    }
    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown): string {
  const normalized = normalizeApiError(error);
  if (normalized.code === 'NETWORK') {
    return 'Unable to connect to JB Solar. Check your internet connection and try again.';
  }
  if (normalized.code === 'TIMEOUT') {
    return 'The request took too long. Check your connection and try again.';
  }

  if (error instanceof ApiConfigurationError) return error.message;

  if (isAxiosError(error)) {
    if (error.code === 'ERR_NETWORK') {
      return 'Unable to connect to JB Solar. Check your internet connection and try again.';
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return 'The request took too long. Check your connection and try again.';
    }

    switch (error.response?.status) {
      case 401:
        return 'Your session has expired. Sign in again.';
      case 403:
        return 'You do not have permission to do this.';
      case 404:
        return 'This record could not be found.';
      case 409:
        return 'A record with these details already exists.';
      case 422:
        return 'Please check the entered details and try again.';
      case 500:
      case 502:
      case 503:
      case 504:
        return 'JB Solar is temporarily unavailable. Please try again.';
      default:
        return 'We could not complete this request. Please try again.';
    }
  }

  return 'We could not complete this request. Please try again.';
}

export async function loginAgent(credentials: {
  mobile: string;
  password: string;
}): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/agent/login', credentials);
  return data;
}

export async function getAgentProfile(userId: string, mobile: string): Promise<AgentProfile> {
  const { data } = await api.get<ApiPage<AgentProfile>>('/agents', {
    params: { page: 0, size: 100, search: mobile },
  });

  const profile = data.content.find(
    (agent) => agent.userId === userId || agent.mobile === mobile,
  );
  if (!profile) {
    throw new Error('Your vendor-agent profile was not found. Contact your company administrator.');
  }
  return profile;
}

export async function searchFarmers(search: string): Promise<Farmer[]> {
  const { data } = await api.get<ApiPage<Farmer>>('/farmers', {
    params: { page: 0, size: 20, search },
  });
  return data.content;
}

export async function getFarmersRegisteredByAgent(agentId: string): Promise<Farmer[]> {
  if (!agentId) {
    throw new Error('Your agent profile is unavailable. Refresh your profile and try again.');
  }

  const pageSize = 50;
  const farmers: Farmer[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const { data } = await api.get<ApiPage<Farmer>>('/farmers', {
      params: { page, size: pageSize, createdByAgentId: agentId },
    });
    totalPages = data.totalPages;
    farmers.push(...data.content.filter((farmer) => farmer.createdByAgentId === agentId));
    page += 1;
  }

  return farmers;
}

export async function createFarmer(payload: FarmerRequest): Promise<Farmer> {
  const { data } = await api.post<Farmer>('/farmers', payload);
  return data;
}

export async function getPolicyPlans(): Promise<PolicyPlan[]> {
  const { data } = await api.get<ApiPage<PolicyPlan>>('/policy-plans', {
    params: { page: 0, size: 100, activeOnly: true },
  });
  return data.content;
}

export async function createPolicy(payload: {
  farmerId: string;
  policyPlanId: string;
  startDate: string;
  vendorId?: string;
  pumpPowerHp: number;
  motorHeadMeters: number;
  agentId?: string;
}): Promise<Policy> {
  const { data } = await api.post<Policy>('/policies', payload);
 
  return data;
}

export async function getPolicy(policyId: string): Promise<Policy> {
  const { data } = await api.get<Policy>(`/policies/${encodeURIComponent(policyId)}`);
  return data;
}

export async function getPolicyFiles(policyId: string): Promise<FileMetadata[]> {
  const { data } = await api.get<FileMetadata[]>(
    '/mobile/files',
    { params: { resourceType: 'POLICY', resourceId: policyId } },
  );
  return data;
}

export type UpdatePolicyRequest = {
  id: string;
  farmerId: string;
  policyPlanId: string;
  startDate: string;
  vendorId?: string;
  agentId: string;
  pumpPowerHp: number;
  motorHeadMeters: number;
};

export async function updatePolicy({ id, ...body }: UpdatePolicyRequest): Promise<Policy> {
  const response = await api.put<Policy>(`/policies/${id}`, body); // put, not patch
  return response.data;
}

export async function getPolicies(): Promise<Policy[]> {
  const pageSize = 50;
  const { data: firstPage } = await api.get<ApiPage<Policy>>('/policies', {
    params: { page: 0, size: pageSize },
  });
  const policies = [...firstPage.content];
  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const { data } = await api.get<ApiPage<Policy>>('/policies', {
      params: { page, size: pageSize },
    });
    policies.push(...data.content);
  }
  return policies;
}

export async function createPhonePeOrder(policyId: string): Promise<PhonePeOrder> {
  const { data } = await api.post<PhonePeOrder>(
    `/policies/${encodeURIComponent(policyId)}/payments/phonepe-order`,
  );
  return data;
}

export async function getPaymentStatus(
  paymentNumber: string,
): Promise<PaymentStatusInvoiceResponse> {
  const { data } = await api.get<PaymentStatusInvoiceResponse>(
    `/payments/${encodeURIComponent(paymentNumber)}/status-with-invoice`,
  );
  return data;
}

export async function getInvoice(policyId: string): Promise<Invoice> {
  const { data } = await api.get<Invoice>(
    `/policies/${encodeURIComponent(policyId)}/invoice`,
  );
  return data;
}

export async function createFileUploadUrl(payload: {
  resourceType: 'FARMER' | 'POLICY';
  resourceId: string;
  purpose?: 'FARMER_DOCUMENT' | PolicyFilePurpose;
  originalFilename: string;
  contentType: string;
  fileSize: number;
}): Promise<UploadUrlResponse> {
  const { data } = await api.post<UploadUrlResponse>('/mobile/files/upload-url', payload);
  return data;
}

export async function completeFileUpload(fileId: string): Promise<FileMetadata> {
  const { data } = await api.post<FileMetadata>(
    `/mobile/files/${encodeURIComponent(fileId)}/complete`,
  );
  return data;
}
