export interface OrderMessageResponse {
  id: number;
  body: string;
  clientMessageId: string;
  sentByMe: boolean;
  createdAt: string;
  readAt: string | null;
}

export interface CreateOrderMessagePayload {
  body: string;
  clientMessageId: string;
}
