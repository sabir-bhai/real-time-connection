import { EventEmitter } from "events";

class ProductEventEmitter extends EventEmitter {}

export const productEventEmitter = new ProductEventEmitter();

// Event types
export const EVENTS = {
  PRODUCT_CREATED: "product:created",
  PRODUCT_UPDATED: "product:updated",
  PRODUCT_DELETED: "product:deleted",
} as const;
