export type LockerIncidentType =
  | 'HARDWARE_FAILURE'
  | 'DOOR_JAM'
  | 'SENSOR_FAULT'
  | 'CAPACITY_BLOCKED'
  | 'SECURITY_CONCERN'
  | 'OTHER';

export type LockerIncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type LockerIncidentStatus = 'OPEN' | 'RESOLVED';

export interface LockerIncidentResponse {
  id: number;
  lockerId: number;
  lockerName: string;
  compartmentId: number | null;
  compartmentCode: string | null;
  type: LockerIncidentType;
  severity: LockerIncidentSeverity;
  status: LockerIncidentStatus;
  note: string;
  resolutionNote: string | null;
  resolvedByUsername: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LockerIncidentPage {
  content: LockerIncidentResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

export interface CreateLockerIncidentRequest {
  lockerId: number;
  compartmentId?: number;
  type: LockerIncidentType;
  severity: LockerIncidentSeverity;
  note: string;
}

export interface ResolveLockerIncidentRequest {
  resolutionNote: string;
}
