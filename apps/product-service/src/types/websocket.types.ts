export interface WebSocketMessage {
  type: 'PRODUCT_CREATED' | 'PRODUCT_UPDATED' | 'PRODUCT_DELETED';
  data: any;
  timestamp: Date;
}

export interface ProductEvent {
  type: 'create' | 'update' | 'delete';
  product: any;
}
