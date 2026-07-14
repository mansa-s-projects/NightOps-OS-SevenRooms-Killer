/**
 * Generic REST Adapter
 * Accepts any REST endpoint (POST/GET/PUT/PATCH/DELETE)
 * Supports multiple auth methods (OAuth, API key, bearer, basic)
 * Includes retry logic, rate limiting, and comprehensive test results
 */

import {
  GenericRestAdapterConfig,
  RestRequestConfig,
  RestAdapterResponse,
  TestResult,
  AuthConfig,
  HttpMethod,
  RateLimitConfig,
  RetryConfig,
  IGenericRestAdapter,
  NightOpsEvent,
} from "../types";

// ============================================================================
// UTILITY: Generate UUID
// ============================================================================

function generateUUID(): string {
  // Use crypto API to generate UUID v4
  if (typeof globalThis !== "undefined" && globalThis.crypto) {
    const arr = new Uint8Array(16);
    globalThis.crypto.getRandomValues(arr);
    arr[6] = (arr[6] & 0x0f) | 0x40;
    arr[8] = (arr[8] & 0x3f) | 0x80;
    return Array.from(arr, (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");
  }
  // Fallback for non-crypto environments
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ============================================================================
// RATE LIMITER CLASS
// ============================================================================

class RateLimiter {
  private timestamps: number[] = [];

  constructor(private config: RateLimitConfig) {}

  canMakeRequest(): boolean {
    const now = Date.now();
    const windowStart = now - this.config.windowMs;

    // Remove timestamps outside the window
    this.timestamps = this.timestamps.filter((ts) => ts > windowStart);

    if (this.timestamps.length >= this.config.maxRequests) {
      return false;
    }

    return true;
  }

  recordRequest(): void {
    this.timestamps.push(Date.now());
  }

  getRetryAfterMs(): number {
    if (this.timestamps.length === 0) return 0;
    const oldestTs = this.timestamps[0];
    const retryAfter = oldestTs + this.config.windowMs - Date.now();
    return Math.max(0, retryAfter);
  }
}

// ============================================================================
// RETRY LOGIC CLASS
// ============================================================================

class RetryHandler {
  constructor(private config: RetryConfig) {}

  async executeWithRetry<T>(
    fn: () => Promise<T>,
    attempt = 1
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= this.config.maxRetries) {
        throw error;
      }

      const backoffMultiplier = this.config.backoffMultiplier || 2;
      const delay = Math.min(
        this.config.initialDelayMs * Math.pow(backoffMultiplier, attempt - 1),
        this.config.maxDelayMs || 60000
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
      return this.executeWithRetry(fn, attempt + 1);
    }
  }
}

// ============================================================================
// GENERIC REST ADAPTER
// ============================================================================

export class GenericRestAdapter implements IGenericRestAdapter {
  private config: GenericRestAdapterConfig;
  private rateLimiter?: RateLimiter;
  private retryHandler?: RetryHandler;
  private oauthTokenCache: {
    token?: string;
    expiresAt?: number;
  } = {};

  constructor(config: GenericRestAdapterConfig) {
    this.config = {
      ...config,
      demoMode: config.demoMode ?? false,
      retry: config.retry || { maxRetries: 3, initialDelayMs: 100 },
    };

    if (config.rateLimit) {
      this.rateLimiter = new RateLimiter(config.rateLimit);
    }

    if (this.config.retry) {
      this.retryHandler = new RetryHandler(this.config.retry);
    }
  }

  /**
   * Test the REST adapter connection
   */
  async test(): Promise<TestResult> {
    const startTime = Date.now();

    try {
      // Validation check
      const validationResult = await this.validate();
      if (!validationResult.success) {
        return validationResult;
      }

      if (this.config.demoMode) {
        return {
          success: true,
          statusCode: 200,
          message: "REST adapter test successful (demo mode)",
          responseTime: Date.now() - startTime,
          timestamp: new Date().toISOString(),
        };
      }

      // Attempt a GET request to the base endpoint
      const response = await this.request({
        method: "GET",
        timeout: 5000,
      });

      const responseTime = Date.now() - startTime;

      return {
        success: response.statusCode >= 200 && response.statusCode < 300,
        statusCode: response.statusCode,
        message: `REST adapter test completed (${response.statusCode})`,
        responseTime,
        dataReceived: response.body,
        timestamp: new Date().toISOString(),
      };
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        message: "REST adapter test failed",
        error: error.message,
        errorCode: "REST_TEST_FAILED",
        responseTime,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Validate configuration
   */
  async validate(): Promise<TestResult> {
    const errors: string[] = [];

    if (!this.config.baseUrl) {
      errors.push("baseUrl is required");
    } else {
      try {
        new URL(this.config.baseUrl);
      } catch {
        errors.push("baseUrl must be a valid URL");
      }
    }

    if (!this.config.endpoint) {
      errors.push("endpoint is required");
    }

    if (this.config.auth) {
      const authErrors = validateAuthConfig(this.config.auth);
      errors.push(...authErrors);
    }

    if (errors.length > 0) {
      return {
        success: false,
        message: `Configuration validation failed: ${errors.join(", ")}`,
        details: { errors },
        timestamp: new Date().toISOString(),
      };
    }

    return {
      success: true,
      message: "Configuration is valid",
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Check health status
   */
  async health(): Promise<TestResult> {
    try {
      const response = await this.request({
        method: "GET",
        timeout: 3000,
      });

      return {
        success: response.statusCode >= 200 && response.statusCode < 300,
        statusCode: response.statusCode,
        message: `Health check completed (${response.statusCode})`,
        timestamp: new Date().toISOString(),
      };
    } catch (error: any) {
      return {
        success: false,
        message: "Health check failed",
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Execute a REST API request
   */
  async request(
    config: RestRequestConfig,
    endpoint?: string
  ): Promise<RestAdapterResponse> {
    // Check rate limit
    if (this.rateLimiter && !this.rateLimiter.canMakeRequest()) {
      const retryAfter = this.rateLimiter.getRetryAfterMs();
      throw new Error(
        `Rate limit exceeded. Retry after ${retryAfter}ms`
      );
    }

    if (this.config.demoMode) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: { success: true, mode: "demo" },
        rawBody: '{"success": true, "mode": "demo"}',
      };
    }

    // Use retry handler if available
    if (this.retryHandler) {
      return await this.retryHandler.executeWithRetry(() =>
        this.executeRequest(config, endpoint)
      );
    }

    return this.executeRequest(config, endpoint);
  }

  /**
   * Internal method to execute the actual HTTP request
   */
  private async executeRequest(
    config: RestRequestConfig,
    endpoint?: string
  ): Promise<RestAdapterResponse> {
    const url = new URL(
      endpoint || this.config.endpoint,
      this.config.baseUrl
    );

    // Add query parameters
    if (config.query) {
      Object.entries(config.query).forEach(([key, value]) => {
        url.searchParams.append(key, String(value));
      });
    }

    const headers = new Headers(config.headers || {});

    // Add authentication
    if (this.config.auth) {
      await this.applyAuth(headers);
    }

    // Set default content type if not specified
    if (
      !headers.has("Content-Type") &&
      (config.method === "POST" ||
        config.method === "PUT" ||
        config.method === "PATCH")
    ) {
      headers.set("Content-Type", "application/json");
    }

    const fetchConfig: RequestInit = {
      method: config.method,
      headers,
    };

    // Add body if present
    if (config.body) {
      if (typeof config.body === "string") {
        fetchConfig.body = config.body;
      } else {
        fetchConfig.body = JSON.stringify(config.body);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      config.timeout || 30000
    );

    try {
      const response = await fetch(url.toString(), {
        ...fetchConfig,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const rawBody = await response.text();

      // Record successful request for rate limiting
      if (this.rateLimiter) {
        this.rateLimiter.recordRequest();
      }

      let body: unknown;
      try {
        body = rawBody ? JSON.parse(rawBody) : null;
      } catch {
        body = rawBody;
      }

      const recordHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        recordHeaders[key] = value;
      });

      return {
        statusCode: response.status,
        headers: recordHeaders,
        body,
        rawBody,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Apply authentication headers based on auth type
   */
  private async applyAuth(headers: Headers): Promise<void> {
    if (!this.config.auth) return;

    const auth = this.config.auth;

    switch (auth.type) {
      case "api_key":
        headers.set(auth.headerName, auth.apiKey);
        break;

      case "bearer":
        headers.set("Authorization", `Bearer ${auth.token}`);
        break;

      case "basic":
        const credentials = btoa(`${auth.username}:${auth.password}`);
        headers.set("Authorization", `Basic ${credentials}`);
        break;

      case "oauth":
        const token = await this.getOAuthToken(auth);
        headers.set("Authorization", `Bearer ${token}`);
        break;

      case "none":
        // No auth needed
        break;
    }
  }

  /**
   * Get OAuth token (with caching)
   */
  private async getOAuthToken(config: any): Promise<string> {
    // Return cached token if still valid
    if (
      this.oauthTokenCache.token &&
      this.oauthTokenCache.expiresAt &&
      this.oauthTokenCache.expiresAt > Date.now()
    ) {
      return this.oauthTokenCache.token;
    }

    // Request new token
    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: config.grantType || "client_credentials",
        client_id: config.clientId,
        client_secret: config.clientSecret,
        scope: config.scopes?.join(" ") || "",
      }).toString(),
    });

    const data = (await response.json()) as any;

    if (!data.access_token) {
      throw new Error("Failed to obtain OAuth token");
    }

    // Cache the token
    this.oauthTokenCache.token = data.access_token;
    this.oauthTokenCache.expiresAt = Date.now() + (data.expires_in ?? 3600) * 1000;

    return data.access_token;
  }

  /**
   * Transform external API response to NightOps event
   */
  async transformToEvent(
    response: RestAdapterResponse,
    venueId: string
  ): Promise<NightOpsEvent> {
    return {
      id: generateUUID(),
      type: "external_api",
      venueId,
      source: "GenericRestAdapter",
      timestamp: new Date().toISOString(),
      data: (response.body as Record<string, unknown>) || {},
      metadata: {
        isVerified: true,
        receivedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * Get adapter configuration
   */
  getConfig(): Record<string, unknown> {
    return {
      baseUrl: this.config.baseUrl,
      endpoint: this.config.endpoint,
      auth: this.config.auth?.type,
      hasRateLimit: !!this.config.rateLimit,
      hasRetry: !!this.config.retry,
      demoMode: this.config.demoMode,
    };
  }
}

// ============================================================================
// HELPERS
// ============================================================================

function validateAuthConfig(auth: AuthConfig): string[] {
  const errors: string[] = [];

  switch (auth.type) {
    case "api_key":
      if (!auth.headerName) errors.push("API key headerName is required");
      if (!auth.apiKey) errors.push("API key value is required");
      break;

    case "bearer":
      if (!auth.token) errors.push("Bearer token is required");
      break;

    case "basic":
      if (!auth.username) errors.push("Basic auth username is required");
      if (!auth.password) errors.push("Basic auth password is required");
      break;

    case "oauth":
      if (!auth.clientId) errors.push("OAuth clientId is required");
      if (!auth.clientSecret) errors.push("OAuth clientSecret is required");
      if (!auth.tokenUrl) errors.push("OAuth tokenUrl is required");
      break;
  }

  return errors;
}
