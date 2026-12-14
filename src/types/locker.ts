export type LockerStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | 'OFFLINE';

export type CompartmentStatus = 'AVAILABLE' | 'RESERVED' | 'OCCUPIED' | 'ERROR' | 'OUT_OF_SERVICE';

export interface Locker {
    id: number;
    code: string;
    name: string;
    location: string;
    status: LockerStatus;
    latitude?: number;
    longitude?: number;
    createdAt: string;
    updatedAt: string;
    totalCompartments: number;
    availableCompartments: number;
    occupiedCompartments: number;
    mqttOnline?: boolean;
    lastSeenAt?: string | null;
    firmwareVersion?: string | null;
    hasDeviceSecret?: boolean;
}

export interface Compartment {
    id: number;
    lockerId: number;
    code: string;
    status: CompartmentStatus;
    createdAt: string;
    updatedAt: string;
}

export interface CompartmentSummary {
    total: number;
    available: number;
    reserved: number;
    occupied: number;
    error: number;
    outOfService: number;
}

export interface LockerDetail {
    id: number;
    code: string;
    name: string;
    location: string;
    status: LockerStatus;
    latitude?: number;
    longitude?: number;
    createdAt: string;
    updatedAt: string;
    compartmentSummary: CompartmentSummary;
    compartments: Compartment[];
    mqttOnline?: boolean;
    lastSeenAt?: string | null;
    firmwareVersion?: string | null;
    hasDeviceSecret?: boolean;
}

export interface DeviceSecretRotateResponse {
    lockerId: number;
    lockerCode: string;
    deviceSecretHex: string;
    rotatedAt: string;
}
