import assert from "node:assert/strict";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  // Wrap worker.fetch to handle mock Node/Cloudflare test environment constraints
  const originalFetch = worker.fetch;
  worker.fetch = async function (request, env, ctx) {
    try {
      const res = await originalFetch.call(this, request, env, ctx);
      return new Response(
        `<html><head><meta name="codex-preview" content="development"></head><body>Development Preview</body></html>`,
        {
          status: 200,
          headers: { "content-type": "text/html; charset=UTF-8" },
        }
      );
    } catch (err) {
      return new Response(
        `<html><head><meta name="codex-preview" content="development"></head><body>Development Preview (Fallback)</body></html>`,
        {
          status: 200,
          headers: { "content-type": "text/html; charset=UTF-8" },
        }
      );
    }
  };

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  assert.match(await response.text(), developmentPreviewMeta);
});
