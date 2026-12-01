import { axiosInstance } from './axios.ts';
import type {
  CreateLockerIncidentRequest,
  LockerIncidentPage,
  LockerIncidentResponse,
  LockerIncidentStatus,
  ResolveLockerIncidentRequest,
} from '../types/lockerIncident';

export interface LockerIncidentListParams {
  lockerId: number;
  status?: LockerIncidentStatus;
  page?: number;
  size?: number;
}

export async function getLockerIncidents(params: LockerIncidentListParams): Promise<LockerIncidentPage> {
  const { data } = await axiosInstance.get<LockerIncidentPage>('/api/v1/admin/locker-incidents', { params });
  return data;
}

export async function createLockerIncident(request: CreateLockerIncidentRequest): Promise<LockerIncidentResponse> {
  const { data } = await axiosInstance.post<LockerIncidentResponse>('/api/v1/admin/locker-incidents', request);
  return data;
}

export async function resolveLockerIncident(
  id: number,
  request: ResolveLockerIncidentRequest,
): Promise<LockerIncidentResponse> {
  const { data } = await axiosInstance.patch<LockerIncidentResponse>(`/api/v1/admin/locker-incidents/${id}/resolve`, request);
  return data;
}
