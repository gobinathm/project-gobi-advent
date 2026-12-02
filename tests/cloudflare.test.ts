import test from "node:test";
import assert from "node:assert/strict";
import { checkCloudflareAccess } from "../scripts/check-cloudflare.mjs";
const env = {
  CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
  CLOUDFLARE_API_TOKEN: "test-token-do-not-log",
  CLOUDFLARE_DATABASE_ID: "11111111-1111-1111-1111-111111111111",
};
test("CI preflight rejects malformed settings before making a request", async () => {
  let called = false;
  await assert.rejects(
    checkCloudflareAccess(
      { ...env, CLOUDFLARE_ACCOUNT_ID: "wrong-account" },
      async () => {
        called = true;
      },
    ),
    /32-character/,
  );
  assert.equal(called, false);
  await assert.rejects(
    checkCloudflareAccess({ ...env, CLOUDFLARE_API_TOKEN: " pasted-token " }),
    /surrounding/,
  );
});
test("CI preflight recognizes D1 permission failure without echoing credentials", async () => {
  await assert.rejects(
    checkCloudflareAccess(
      env,
      async () =>
        new Response(
          JSON.stringify({
            success: false,
            errors: [{ code: 7403, message: "not authorized" }],
          }),
          { status: 403 },
        ),
    ),
    (error: Error) => {
      assert.match(error.message, /7403/);
      assert.match(error.message, /D1 > Edit/);
      assert.equal(error.message.includes(env.CLOUDFLARE_API_TOKEN), false);
      assert.equal(error.message.includes(env.CLOUDFLARE_ACCOUNT_ID), false);
      return true;
    },
  );
});
test("CI preflight succeeds only after D1 access is confirmed", async () => {
  assert.equal(
    await checkCloudflareAccess(
      env,
      async (url: string, options: RequestInit) => {
        assert.ok(url.endsWith(`/d1/database/${env.CLOUDFLARE_DATABASE_ID}`));
        assert.equal(
          options.headers.Authorization,
          `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
        );
        return new Response(
          JSON.stringify({
            success: true,
            result: { uuid: env.CLOUDFLARE_DATABASE_ID },
          }),
        );
      },
    ),
    true,
  );
});
