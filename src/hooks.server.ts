import { env } from "$env/dynamic/private";

// Cloudflare's visitor counter, switched on only when CF_BEACON_TOKEN is set.
// Tokens are plain letters, digits, dashes and underscores; anything else is
// ignored rather than written into the page.
function beaconTag() {
  const token = (env.CF_BEACON_TOKEN ?? "").trim();
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return "";
  return `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`;
}

export async function handle({ event, resolve }) {
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace("%cfBeacon%", beaconTag()),
  });
}
