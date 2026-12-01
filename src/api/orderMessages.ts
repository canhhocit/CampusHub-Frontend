import { axiosInstance } from './axios.ts';
import type { CreateOrderMessagePayload, OrderMessageResponse } from '../types/orderMessage';

export async function getOrderMessages(orderId: number | string, before?: number): Promise<OrderMessageResponse[]> {
  const response = await axiosInstance.get(`/api/v1/orders/${orderId}/messages`, {
    params: { ...(before !== undefined ? { before } : {}), size: 30 },
  });
  return response.data;
}

export async function createOrderMessage(
  orderId: number | string,
  payload: CreateOrderMessagePayload,
): Promise<OrderMessageResponse> {
  const response = await axiosInstance.post(`/api/v1/orders/${orderId}/messages`, payload);
  return response.data;
}

export async function markOrderMessagesRead(orderId: number | string, throughMessageId: number): Promise<void> {
  await axiosInstance.patch(`/api/v1/orders/${orderId}/messages/read`, { throughMessageId });
}
