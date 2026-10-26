<script lang="ts">
  import "../app.css";
  import Toast from "$lib/Toast.svelte";

  // Cloudflare Web Analytics, only when the build has a token (production).
  const token = import.meta.env.VITE_CF_BEACON_TOKEN as string | undefined;
  if (token && /^[A-Za-z0-9_-]+$/.test(token) && !document.querySelector("script[data-cf-beacon]")) {
    const script = document.createElement("script");
    script.defer = true;
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.dataset.cfBeacon = JSON.stringify({ token });
    document.head.append(script);
  }
</script>

<svelte:head><title>Fact Friends</title><meta name="description" content="Friendly math fact practice" /><link rel="icon" href="/favicon.svg" /></svelte:head>
<slot />
<Toast />
