import { pathToFileURL } from "node:url";

export async function checkCloudflareAccess(
  env = process.env,
  fetcher = fetch,
) {
  const account = env.CLOUDFLARE_ACCOUNT_ID || "";
  const token = env.CLOUDFLARE_API_TOKEN || "";
  const database = env.CLOUDFLARE_DATABASE_ID || "";
  if (!/^[a-f0-9]{32}$/i.test(account))
    throw new Error(
      "Set CLOUDFLARE_ACCOUNT_ID to the 32-character account ID from Wrangler whoami, without spaces or quotes.",
    );
  if (!token || token.trim() !== token)
    throw new Error(
      "Set CLOUDFLARE_API_TOKEN to an API token without surrounding spaces or quotes.",
    );
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(database))
    throw new Error("Set CLOUDFLARE_DATABASE_ID to the D1 database UUID.");
  const response = await fetcher(
    `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15000),
    },
  );
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(
      `Cloudflare returned HTTP ${response.status} instead of a D1 API response. Retry the job; if it persists, check Cloudflare service status.`,
    );
  }
  if (!response.ok || !result.success) {
    const codes =
      (result.errors || [])
        .map((e) => Number(e.code))
        .filter(Number.isFinite)
        .join(", ") || response.status;
    throw new Error(
      `Cloudflare D1 authorization failed (code ${codes}). Confirm that the account ID owns this database and the API token has Account > D1 > Edit for that account. The Workers-only token template does not include D1 access. Update the GitHub production/repository secrets, then rerun the job.`,
    );
  }
  return true;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await checkCloudflareAccess();
    console.log("Cloudflare D1 authorization verified.");
  } catch (error) {
    console.error(
      error instanceof Error
        ? error.message
        : "Cloudflare authorization check failed.",
    );
    process.exitCode = 1;
  }
}
