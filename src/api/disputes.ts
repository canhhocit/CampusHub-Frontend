import { axiosInstance } from './axios.ts';
import type { DisputeResponse } from '../types/dispute';

export async function getOrderDisputes(orderId: string): Promise<DisputeResponse[]> {
  const { data } = await axiosInstance.get<DisputeResponse[]>(`/api/v1/orders/${orderId}/disputes`);
  return data;
}
