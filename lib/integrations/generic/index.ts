/**
 * Generic Integrations - Index
 * Exports REST and Webhook adapters
 */

export { GenericRestAdapter } from "./GenericRestAdapter";
export type { RestAdapterResponse, RestRequestConfig, GenericRestAdapterConfig } from "../types";
export type { IGenericRestAdapter } from "../types";

export { GenericWebhookAdapter } from "./GenericWebhookAdapter";
export type {
  WebhookPayload,
  WebhookVerificationResult,
  GenericWebhookAdapterConfig,
} from "../types";
export type { IGenericWebhookAdapter } from "../types";
