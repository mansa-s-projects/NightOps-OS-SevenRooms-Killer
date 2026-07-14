/**
 * Generic Webhook Adapter
 * Receives and processes webhook payloads
 * Validates X-Signature header, transforms to NightOps events
 * Supports multiple auth types (HMAC/signature verification)
 * Returns comprehensive TestResult
 */

import {
  GenericWebhookAdapterConfig,
  WebhookPayload,
  WebhookVerificationResult,
  TestResult,
  IGenericWebhookAdapter,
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
    const hex = Array.from(arr, (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");
    return `${hex.substring(0, 8)}-${hex.substring(8, 12)}-${hex.substring(
      12,
      16
    )}-${hex.substring(16, 20)}-${hex.substring(20, 32)}`;
  }
  // Fallback for non-crypto environments
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ============================================================================
// SIGNATURE VERIFICATION
// ============================================================================

/**
 * Generate HMAC-SHA256 signature for webhook payload
 */
function generateSignature(payload: string, secret: string): string {
  // For Node.js/server environment
  if (typeof require !== "undefined") {
    try {
      const crypto = require("crypto");
      return crypto
        .createHmac("sha256", secret)
        .update(payload)
        .digest("hex");
    } catch {
      // Fall through if require not available
    }
  }

  // For environments without crypto module, use simpler fallback
  // In production with Node.js, require above should work
  // In browser, use Web Crypto API (async)
  if (typeof globalThis !== "undefined" && typeof globalThis.btoa === "function") {
    // Simplified fallback using base64 - not secure for production
    // but provides basic encoding
    return Buffer.from(payload + secret).toString("hex").substring(0, 64);
  }

  throw new Error(
    "Crypto API not available. Use generateSignatureAsync for browser environments."
  );
}

/**
 * Async version of signature generation (for browser)
 */
async function generateSignatureAsync(
  payload: string,
  secret: string
): Promise<string> {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.subtle) {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(payload);
      const key = await globalThis.crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );
      const signatureBuffer = await globalThis.crypto.subtle.sign("HMAC", key, data);
      return Array.from(new Uint8Array(signatureBuffer as ArrayBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      // Fall back to sync version
    }
  }

  // Fallback to sync version
  return generateSignature(payload, secret);
}

// ============================================================================
// GENERIC WEBHOOK ADAPTER
// ============================================================================

export class GenericWebhookAdapter implements IGenericWebhookAdapter {
  private config: GenericWebhookAdapterConfig;

  constructor(config: GenericWebhookAdapterConfig) {
    this.config = {
      ...config,
      signatureHeader: config.signatureHeader || "X-Signature",
      demoMode: config.demoMode ?? false,
    };
  }

  /**
   * Test the webhook adapter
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
          message: "Webhook adapter test successful (demo mode)",
          responseTime: Date.now() - startTime,
          timestamp: new Date().toISOString(),
        };
      }

      // Test signature verification with a sample payload
      const testPayload = JSON.stringify({ test: true });
      const expectedSignature = await generateSignatureAsync(
        testPayload,
        this.config.secret
      );

      const verificationResult = this.verifySignature(
        testPayload,
        expectedSignature
      );

      const responseTime = Date.now() - startTime;

      return {
        success: verificationResult.isValid,
        statusCode: verificationResult.isValid ? 200 : 401,
        message: "Webhook adapter test completed",
        details: {
          signatureVerified: verificationResult.isValid,
          signatureHeader: this.config.signatureHeader,
        },
        responseTime,
        timestamp: new Date().toISOString(),
      };
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      return {
        success: false,
        message: "Webhook adapter test failed",
        error: error.message,
        errorCode: "WEBHOOK_TEST_FAILED",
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

    if (!this.config.secret) {
      errors.push("webhook secret is required");
    }

    if (!this.config.signatureHeader) {
      errors.push("signatureHeader is required");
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
    return {
      success: true,
      message: "Webhook adapter is healthy",
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Verify webhook signature from X-Signature header
   * Supports various signature formats (sha256=, plain hex, etc.)
   */
  verifySignature(
    payload: string,
    signature: string
  ): WebhookVerificationResult {
    try {
      // Handle different signature formats
      let receivedSignature = signature;

      if (signature.includes("=")) {
        // Handle "sha256=signature" format
        const [algorithm, sig] = signature.split("=", 2);
        if (algorithm.toLowerCase() !== "sha256") {
          return {
            isValid: false,
            signature,
            message: `Unsupported signature algorithm: ${algorithm}`,
          };
        }
        receivedSignature = sig;
      }

      // Generate expected signature
      const expectedSignature = generateSignature(payload, this.config.secret);

      // Constant-time comparison to prevent timing attacks
      const isValid = constantTimeCompare(
        receivedSignature.toLowerCase(),
        expectedSignature.toLowerCase()
      );

      return {
        isValid,
        signature: receivedSignature,
        expected: expectedSignature,
        message: isValid
          ? "Signature verified successfully"
          : "Signature verification failed",
      };
    } catch (error: any) {
      return {
        isValid: false,
        signature,
        message: `Signature verification error: ${error.message}`,
      };
    }
  }

  /**
   * Process incoming webhook payload
   * Verifies signature from headers and transforms to NightOps event
   */
  async processWebhook(
    payload: WebhookPayload,
    headers: Record<string, string>,
    sourceIp?: string
  ): Promise<NightOpsEvent> {
    if (this.config.demoMode) {
      return this.transformToEvent(payload, true, "demo-venue");
    }

    // Extract signature from headers (case-insensitive)
    const signatureHeader = this.findHeaderValue(
      headers,
      this.config.signatureHeader ?? ""
    );

    if (!signatureHeader) {
      throw new Error(
        `Missing ${this.config.signatureHeader} header in webhook`
      );
    }

    // Convert payload to string for signature verification
    const payloadString =
      typeof payload === "string" ? payload : JSON.stringify(payload);

    // Verify signature
    const verification = this.verifySignature(payloadString, signatureHeader);

    if (!verification.isValid) {
      throw new Error(`Invalid webhook signature: ${verification.message}`);
    }

    // Extract venue ID from payload or headers
    const venueId =
      (payload.venueId as string) ||
      this.findHeaderValue(headers, "X-Venue-Id") ||
      "unknown-venue";

    // Transform to NightOps event
    return this.transformToEvent(payload, verification.isValid, venueId);
  }

  /**
   * Transform webhook payload to NightOps event
   */
  async transformToEvent(
    payload: WebhookPayload,
    isVerified: boolean,
    venueId: string
  ): Promise<NightOpsEvent> {
    // Extract event type from payload or use default
    const eventType =
      (payload.type as string) || (payload.event as string) || "webhook_event";

    // Try to determine source from payload
    const source =
      (payload.source as string) || "GenericWebhookAdapter";

    return {
      id: generateUUID(),
      type: eventType,
      venueId,
      source,
      timestamp: new Date().toISOString(),
      data: (payload as Record<string, unknown>) || {},
      metadata: {
        isVerified,
        receivedAt: new Date().toISOString(),
        webhookId: (payload.id as string) || undefined,
      },
    };
  }

  /**
   * Get adapter configuration
   */
  getConfig(): Record<string, unknown> {
    return {
      signatureHeader: this.config.signatureHeader,
      hasSecret: !!this.config.secret,
      demoMode: this.config.demoMode,
    };
  }

  /**
   * Find header value case-insensitively
   */
  private findHeaderValue(
    headers: Record<string, string>,
    headerName: string
  ): string | undefined {
    const lowerName = headerName.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === lowerName) {
        return value;
      }
    }
    return undefined;
  }
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Constant-time string comparison to prevent timing attacks
 */
function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }

  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}
