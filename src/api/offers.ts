import { axiosInstance } from './axios';
import type { PageResponse } from '../types/marketplace';

export type ProductOfferStatus =
  | 'PENDING'
  | 'COUNTERED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface ProductOfferResponse {
  id: number;
  productId: number;
  productTitle: string;
  buyerId: number;
  buyerUsername: string;
  sellerId: number;
  sellerUsername: string;
  amount: number;
  status: ProductOfferStatus;
  counterCount: number;
  expiresAt: string;
  acceptedOrderId: number | null;
  createdAt: string;
  updatedAt: string;
}

export async function createProductOffer(productId: number, amount: number): Promise<ProductOfferResponse> {
  const response = await axiosInstance.post(`/api/v1/offers/products/${productId}`, { amount });
  return response.data;
}

export async function counterProductOffer(offerId: number, amount: number): Promise<ProductOfferResponse> {
  const response = await axiosInstance.post(`/api/v1/offers/${offerId}/counter`, { amount });
  return response.data;
}

export async function acceptProductOffer(offerId: number): Promise<ProductOfferResponse> {
  const response = await axiosInstance.post(`/api/v1/offers/${offerId}/accept`);
  return response.data;
}

export async function rejectProductOffer(offerId: number): Promise<ProductOfferResponse> {
  const response = await axiosInstance.post(`/api/v1/offers/${offerId}/reject`);
  return response.data;
}

export async function cancelProductOffer(offerId: number): Promise<ProductOfferResponse> {
  const response = await axiosInstance.post(`/api/v1/offers/${offerId}/cancel`);
  return response.data;
}

export async function getMyOffers(page = 0, size = 20): Promise<PageResponse<ProductOfferResponse>> {
  const response = await axiosInstance.get('/api/v1/offers/mine', { params: { page, size } });
  return response.data;
}

export async function getReceivedOffers(page = 0, size = 20): Promise<PageResponse<ProductOfferResponse>> {
  const response = await axiosInstance.get('/api/v1/offers/received', { params: { page, size } });
  return response.data;
}
