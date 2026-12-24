export type CompartmentSize = 'S' | 'M' | 'L';

export type SimCompartmentStatus =
  | 'AVAILABLE'
  | 'RESERVED'
  | 'OCCUPIED'
  | 'MAINTENANCE'
  | 'OUT_OF_SERVICE'
  | 'ERROR';

export interface SimCompartment {
  id: number;
  code: string;
  size: CompartmentSize;
  status: SimCompartmentStatus;
  itemLabel?: string;
  weightGrams?: number;
}
