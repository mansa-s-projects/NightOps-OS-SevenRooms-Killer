/**
 * NightOps Integration Adapters
 * Exports common types and generic adapters
 */

export type {
  IntegrationAdapter,
  IGenericRestAdapter,
  IGenericWebhookAdapter,
  AuthConfig,
  AuthType,
  OAuthConfig,
  ApiKeyConfig,
  BearerConfig,
  BasicAuthConfig,
  NoAuthConfig,
  RateLimitConfig,
  RetryConfig,
  TestResult,
  HttpMethod,
  RestRequestConfig,
  RestAdapterResponse,
  GenericRestAdapterConfig,
  WebhookPayload,
  WebhookVerificationResult,
  NightOpsEvent,
  GenericWebhookAdapterConfig,
} from "./types";

export * from "./generic";
