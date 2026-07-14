/**
 * NightOps Generic Integration Adapters - Examples & Demo
 * 
 * This file demonstrates how to use:
 * - GenericRestAdapter for consuming external REST APIs
 * - GenericWebhookAdapter for receiving and processing webhook payloads
 * 
 * Both adapters support:
 * - Multiple authentication methods (OAuth, API key, bearer, basic)
 * - Rate limiting and retry logic
 * - Comprehensive test results
 * - Demo mode for testing without external calls
 */

import {
  GenericRestAdapter,
  GenericWebhookAdapter,
  type GenericRestAdapterConfig,
  type GenericWebhookAdapterConfig,
  type RestRequestConfig,
} from "./index";

// ============================================================================
// EXAMPLE 1: REST Adapter with Bearer Token Authentication
// ============================================================================

export async function exampleRestAdapterBearer() {
  const config: GenericRestAdapterConfig = {
    baseUrl: "https://api.example.com",
    endpoint: "/v1/events",
    auth: {
      type: "bearer",
      token: "your-bearer-token-here",
    },
    rateLimit: {
      maxRequests: 100,
      windowMs: 60000, // 1 minute
    },
    retry: {
      maxRetries: 3,
      initialDelayMs: 100,
      backoffMultiplier: 2,
    },
  };

  const adapter = new GenericRestAdapter(config);

  // Test the connection
  const testResult = await adapter.test();
  console.log("REST Bearer Test:", testResult);

  if (testResult.success) {
    // Make a GET request
    const response = await adapter.request({
      method: "GET",
      query: { limit: 10, page: 1 },
    });

    // Transform to NightOps event
    const venueId = "venue-123";
    const event = await adapter.transformToEvent(response, venueId);
    console.log("Transformed Event:", event);
  }
}

// ============================================================================
// EXAMPLE 2: REST Adapter with API Key Authentication
// ============================================================================

export async function exampleRestAdapterApiKey() {
  const config: GenericRestAdapterConfig = {
    baseUrl: "https://api.sevenrooms.com",
    endpoint: "/v1/reservations",
    auth: {
      type: "api_key",
      headerName: "X-API-Key",
      apiKey: "your-api-key-here",
    },
    demoMode: true, // For testing without actual API calls
  };

  const adapter = new GenericRestAdapter(config);

  // Get configuration
  console.log("Adapter config:", adapter.getConfig());

  // Make a POST request with retry logic
  const response = await adapter.request({
    method: "POST",
    body: {
      guestName: "John Doe",
      partySize: 4,
      reservationTime: "19:00",
    },
  });

  console.log("POST Response:", response);
}

// ============================================================================
// EXAMPLE 3: REST Adapter with OAuth Authentication
// ============================================================================

export async function exampleRestAdapterOAuth() {
  const config: GenericRestAdapterConfig = {
    baseUrl: "https://api.example.com",
    endpoint: "/v1/staff",
    auth: {
      type: "oauth",
      clientId: "your-client-id",
      clientSecret: "your-client-secret",
      tokenUrl: "https://auth.example.com/oauth/token",
      scopes: ["read:staff", "write:staff"],
      grantType: "client_credentials",
    },
  };

  const adapter = new GenericRestAdapter(config);

  // Validate configuration
  const validation = await adapter.validate();
  console.log("Configuration valid:", validation.success);

  // Health check
  const health = await adapter.health();
  console.log("Health status:", health);
}

// ============================================================================
// EXAMPLE 4: REST Adapter with Basic Authentication
// ============================================================================

export async function exampleRestAdapterBasicAuth() {
  const config: GenericRestAdapterConfig = {
    baseUrl: "https://api.example.com",
    endpoint: "/v1/incidents",
    auth: {
      type: "basic",
      username: "api-user",
      password: "api-password",
    },
  };

  const adapter = new GenericRestAdapter(config);

  // Make a PUT request to update an incident
  const response = await adapter.request(
    {
      method: "PUT",
      body: {
        status: "RESOLVED",
        resolvedAt: new Date().toISOString(),
      },
    },
    "/v1/incidents/incident-456" // override endpoint for this request
  );

  console.log("PUT Response:", response);
}

// ============================================================================
// EXAMPLE 5: Webhook Adapter for Processing Incoming Webhooks
// ============================================================================

export async function exampleWebhookAdapterBasic() {
  const config: GenericWebhookAdapterConfig = {
    secret: "your-webhook-secret-key",
    signatureHeader: "X-Signature",
  };

  const adapter = new GenericWebhookAdapter(config);

  // Test the webhook adapter
  const testResult = await adapter.test();
  console.log("Webhook Test:", testResult);

  // Simulate incoming webhook payload and headers
  const payload = {
    type: "reservation_created",
    id: "event-789",
    venueId: "venue-123",
    data: {
      guestName: "Jane Smith",
      partySize: 6,
      reservationTime: "20:00",
    },
  };

  const payloadString = JSON.stringify(payload);

  // In a real scenario, you would verify the signature from headers
  // For demo purposes, we'll create a valid signature
  // const expectedSignature = generateSignature(payloadString, config.secret);

  const headers = {
    "X-Signature": "sha256=e1f5cf7de73d4d3b8e0f1c9a8b7d6c5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9",
    "Content-Type": "application/json",
    "X-Venue-Id": "venue-123",
  };

  try {
    // Process the webhook
    const event = await adapter.processWebhook(payload, headers, "192.168.1.1");
    console.log("Processed Event:", event);
  } catch (error: any) {
    console.error("Webhook processing error:", error.message);
  }
}

// ============================================================================
// EXAMPLE 6: Webhook Adapter in Demo Mode
// ============================================================================

export async function exampleWebhookAdapterDemo() {
  const config: GenericWebhookAdapterConfig = {
    secret: "webhook-secret",
    signatureHeader: "X-Signature",
    demoMode: true, // Returns success without actual verification
  };

  const adapter = new GenericWebhookAdapter(config);

  // Get configuration
  console.log("Webhook config:", adapter.getConfig());

  // Health check
  const health = await adapter.health();
  console.log("Webhook health:", health);

  // Process webhook (will succeed in demo mode)
  const payload = {
    type: "incident_reported",
    severity: "HIGH",
    venueId: "venue-456",
    description: "Security incident detected",
  };

  const event = await adapter.transformToEvent(payload, true, "venue-456");
  console.log("Demo event:", event);
}

// ============================================================================
// EXAMPLE 7: Webhook Verification & Signature Validation
// ============================================================================

export async function exampleWebhookSignatureVerification() {
  const config: GenericWebhookAdapterConfig = {
    secret: "my-webhook-secret",
  };

  const adapter = new GenericWebhookAdapter(config);

  // Simulate payload and signature
  const payload = JSON.stringify({ event: "test", timestamp: Date.now() });

  // In production, this signature would come from the webhook provider
  // For testing, you would generate it server-side with the same secret
  const receivedSignature =
    "sha256=abc123def456ghi789jkl012mno345pqr678stu901vwx234yz";

  // Verify the signature
  const verification = adapter.verifySignature(payload, receivedSignature);
  console.log("Signature verification:", verification);

  if (!verification.isValid) {
    console.warn("⚠️  Webhook signature verification failed!");
  } else {
    console.log("✓ Webhook signature verified");
  }
}

// ============================================================================
// EXAMPLE 8: Comprehensive Integration Test Suite
// ============================================================================

export async function runComprehensiveIntegrationTests() {
  console.log("\n========== Integration Test Suite ==========\n");

  // Test 1: REST Adapter
  console.log("1️⃣  Testing REST Adapter (Demo Mode)...");
  const restConfig: GenericRestAdapterConfig = {
    baseUrl: "https://api.nightops.local",
    endpoint: "/v1/events",
    auth: { type: "bearer", token: "demo-token" },
    demoMode: true,
  };
  const restAdapter = new GenericRestAdapter(restConfig);
  const restTest = await restAdapter.test();
  console.log(`✓ REST Adapter: ${restTest.success ? "PASS" : "FAIL"}`);
  console.log(`  Response time: ${restTest.responseTime}ms`);

  // Test 2: Webhook Adapter
  console.log("\n2️⃣  Testing Webhook Adapter (Demo Mode)...");
  const webhookConfig: GenericWebhookAdapterConfig = {
    secret: "test-secret",
    demoMode: true,
  };
  const webhookAdapter = new GenericWebhookAdapter(webhookConfig);
  const webhookTest = await webhookAdapter.test();
  console.log(`✓ Webhook Adapter: ${webhookTest.success ? "PASS" : "FAIL"}`);
  console.log(`  Response time: ${webhookTest.responseTime}ms`);

  // Test 3: Configuration Validation
  console.log("\n3️⃣  Testing Configuration Validation...");
  const invalidConfig: GenericRestAdapterConfig = {
    baseUrl: "not-a-url",
    endpoint: "",
  };
  const invalidAdapter = new GenericRestAdapter(invalidConfig);
  const validation = await invalidAdapter.validate();
  console.log(`✓ Invalid config detected: ${!validation.success ? "PASS" : "FAIL"}`);
  if (!validation.success) {
    console.log(`  Errors: ${JSON.stringify(validation.details)}`);
  }

  // Test 4: REST Request Transformation
  console.log("\n4️⃣  Testing REST Response Transformation...");
  const mockResponse = {
    statusCode: 200,
    headers: { "content-type": "application/json" },
    body: { success: true, data: { count: 42 } },
    rawBody: '{"success": true, "data": {"count": 42}}',
  };
  const transformedEvent = await restAdapter.transformToEvent(
    mockResponse,
    "test-venue-123"
  );
  console.log(`✓ Event transformed: ${transformedEvent.type}`);
  console.log(`  Event ID: ${transformedEvent.id}`);
  console.log(`  Venue: ${transformedEvent.venueId}`);

  // Test 5: Webhook Signature Verification
  console.log("\n5️⃣  Testing Webhook Signature Verification...");
  const sigPayload = JSON.stringify({ test: "data" });
  const sigResult = webhookAdapter.verifySignature(
    sigPayload,
    "invalid-signature"
  );
  console.log(
    `✓ Signature validation result: ${sigResult.isValid ? "VALID" : "INVALID"}`
  );

  console.log("\n========== All Tests Complete ==========\n");
}

// ============================================================================
// EXAMPLE 9: Real-world Usage - Restaurant Reservation Event
// ============================================================================

export async function realWorldRestaurantExample() {
  // Configure REST adapter to fetch upcoming reservations
  const restAdapter = new GenericRestAdapter({
    baseUrl: "https://api.restaurant-system.com",
    endpoint: "/v2/reservations/upcoming",
    auth: {
      type: "api_key",
      headerName: "Authorization",
      apiKey: "Bearer restaurant-api-key-xxx",
    },
    rateLimit: {
      maxRequests: 500,
      windowMs: 60000,
    },
    retry: {
      maxRetries: 3,
      initialDelayMs: 100,
    },
  });

  // Fetch upcoming reservations
  const reservations = await restAdapter.request({
    method: "GET",
    query: { venue: "main-dining", limit: 50, status: "confirmed" },
  });

  // Transform each reservation to NightOps event
  const venueId = "venue-main-dining";
  const reservationEvents = await Promise.all([
    restAdapter.transformToEvent(reservations, venueId),
  ]);

  console.log("Fetched reservation events:", reservationEvents);

  // Configure webhook adapter to receive incident reports
  const webhookAdapter = new GenericWebhookAdapter({
    secret: process.env.INCIDENT_WEBHOOK_SECRET || "local-dev-secret",
    signatureHeader: "X-Webhook-Signature",
  });

  // Test webhook health
  const webhookHealth = await webhookAdapter.health();
  console.log("Webhook adapter ready:", webhookHealth.success);
}

// ============================================================================
// EXPORT ALL EXAMPLES
// ============================================================================

export const integrationExamples = {
  restAdapterBearer: exampleRestAdapterBearer,
  restAdapterApiKey: exampleRestAdapterApiKey,
  restAdapterOAuth: exampleRestAdapterOAuth,
  restAdapterBasicAuth: exampleRestAdapterBasicAuth,
  webhookAdapterBasic: exampleWebhookAdapterBasic,
  webhookAdapterDemo: exampleWebhookAdapterDemo,
  webhookSignatureVerification: exampleWebhookSignatureVerification,
  comprehensiveTests: runComprehensiveIntegrationTests,
  restaurantExample: realWorldRestaurantExample,
};
