/**
 * API Response wrapper
 */
export function apiResponse(data: any, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });
}

/**
 * API Error response
 */
export function apiError(message: string, status = 400, code?: string) {
  return apiResponse(
    {
      error: true,
      message,
      code: code || `ERROR_${status}`,
    },
    status
  );
}

/**
 * Validate required fields in request body
 */
export async function validateRequest(
  req: Request,
  requiredFields: string[]
) {
  try {
    const body = await req.json();

    const missing = requiredFields.filter(
      (field) => !(field in body) || body[field] === null
    );

    if (missing.length > 0) {
      return {
        valid: false,
        error: `Missing required fields: ${missing.join(", ")}`,
        body: null,
      };
    }

    return { valid: true, error: null, body };
  } catch (error) {
    return {
      valid: false,
      error: "Invalid JSON in request body",
      body: null,
    };
  }
}

/**
 * Check CORS and request method
 */
export function checkMethod(req: Request, allowedMethods: string[]) {
  if (!allowedMethods.includes(req.method)) {
    return apiError(
      `Method ${req.method} not allowed`,
      405,
      "METHOD_NOT_ALLOWED"
    );
  }
  return null;
}

/**
 * Rate limiter helper
 */
const rateLimitStore = new Map<string, number[]>();

export function getRateLimitKey(req: Request, userId?: string) {
  const ip = req.headers.get("x-forwarded-for") || "unknown";
  return userId ? `${userId}:${ip}` : ip;
}

export function checkRateLimit(
  key: string,
  maxRequests = 100,
  windowMs = 60000
): boolean {
  const now = Date.now();
  const timestamps = rateLimitStore.get(key) || [];

  // Remove old timestamps outside the window
  const recent = timestamps.filter((ts) => now - ts < windowMs);

  if (recent.length >= maxRequests) {
    return false; // Rate limit exceeded
  }

  recent.push(now);
  rateLimitStore.set(key, recent);
  return true; // OK
}

/**
 * Generate webhook signature (for Stripe, etc.)
 */
export function generateWebhookSignature(
  payload: string,
  secret: string
): string {
  const crypto = require("crypto");
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * Verify webhook signature
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const expected = generateWebhookSignature(payload, secret);
  return signature === expected;
}
