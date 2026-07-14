/**
 * NightOps Integration Adapter Types & Contracts
 * Foundational types for generic REST and Webhook adapters
 */

// ============================================================================
// AUTHENTICATION TYPES
// ============================================================================

export type AuthType = "oauth" | "api_key" | "bearer" | "basic" | "none";

export interface OAuthConfig {
  type: "oauth";
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
  scopes?: string[];
  grantType?: "client_credentials" | "authorization_code";
}

export interface ApiKeyConfig {
  type: "api_key";
  headerName: string;
  apiKey: string;
}

export interface BearerConfig {
  type: "bearer";
  token: string;
}

export interface BasicAuthConfig {
  type: "basic";
  username: string;
  password: string;
}

export interface NoAuthConfig {
  type: "none";
}

export type AuthConfig =
  | OAuthConfig
  | ApiKeyConfig
  | BearerConfig
  | BasicAuthConfig
  | NoAuthConfig;

// ============================================================================
// RATE LIMITING & RETRY
// ============================================================================

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number; // milliseconds
  backoffMultiplier?: number; // exponential backoff
}

export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs?: number;
  backoffMultiplier?: number; // default: 2
}

// ============================================================================
// TEST RESULT TYPE
// ============================================================================

export interface TestResult {
  success: boolean;
  statusCode?: number;
  message: string;
  details?: Record<string, unknown>;
  responseTime?: number; // milliseconds
  dataReceived?: unknown;
  error?: string;
  errorCode?: string;
  rawResponse?: string;
  timestamp: string; // ISO 8601
}

// ============================================================================
// REST ADAPTER TYPES
// ============================================================================

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RestRequestConfig {
  method: HttpMethod;
  headers?: Record<string, string>;
  body?: Record<string, unknown> | string;
  query?: Record<string, string | number | boolean>;
  timeout?: number; // milliseconds
}

export interface GenericRestAdapterConfig {
  baseUrl: string;
  endpoint: string;
  auth?: AuthConfig;
  rateLimit?: RateLimitConfig;
  retry?: RetryConfig;
  demoMode?: boolean; // returns success without actual call
}

export interface RestAdapterResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  rawBody: string;
}

// ============================================================================
// WEBHOOK ADAPTER TYPES
// ============================================================================

export interface WebhookPayload {
  [key: string]: unknown;
}

export interface GenericWebhookAdapterConfig {
  secret: string; // for HMAC signature verification
  signatureHeader?: string; // default: "X-Signature"
  demoMode?: boolean; // returns success without actual processing
}

export interface WebhookVerificationResult {
  isValid: boolean;
  signature?: string;
  expected?: string;
  message: string;
}

export interface NightOpsEvent {
  id: string; // UUID
  type: string; // event type that maps to NightOps domain
  venueId: string;
  source: string; // adapter name
  timestamp: string; // ISO 8601
  data: Record<string, unknown>;
  metadata: {
    webhookId?: string;
    isVerified: boolean;
    sourceIp?: string;
    receivedAt: string;
  };
}

// ============================================================================
// INTEGRATION ADAPTER BASE CONTRACT
// ============================================================================

export interface IntegrationAdapter {
  /**
   * Test the connection/configuration
   * @returns Promise<TestResult> with comprehensive test details
   */
  test(): Promise<TestResult>;

  /**
   * Get adapter configuration
   */
  getConfig(): Record<string, unknown>;

  /**
   * Validate that configuration is correct
   */
  validate(): Promise<TestResult>;

  /**
   * Check health status
   */
  health(): Promise<TestResult>;
}

/**
 * REST Adapter Contract
 */
export interface IGenericRestAdapter extends IntegrationAdapter {
  /**
   * Execute a REST API request
   */
  request(
    config: RestRequestConfig,
    endpoint?: string
  ): Promise<RestAdapterResponse>;

  /**
   * Transform external API response to NightOps event
   */
  transformToEvent(
    response: RestAdapterResponse,
    venueId: string
  ): Promise<NightOpsEvent>;
}

/**
 * Webhook Adapter Contract
 */
export interface IGenericWebhookAdapter extends IntegrationAdapter {
  /**
   * Verify webhook signature using X-Signature header
   */
  verifySignature(
    payload: string,
    signature: string
  ): WebhookVerificationResult;

  /**
   * Process webhook payload and transform to NightOps event
   */
  processWebhook(
    payload: WebhookPayload,
    headers: Record<string, string>,
    sourceIp?: string
  ): Promise<NightOpsEvent>;

  /**
   * Transform webhook payload to NightOps event
   */
  transformToEvent(
    payload: WebhookPayload,
    isVerified: boolean,
    venueId: string
  ): Promise<NightOpsEvent>;
}
