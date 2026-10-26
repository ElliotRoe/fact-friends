<script lang="ts">
  // Whether this network is good for sessions, step by step, so nobody finds
  // out in front of a class. When something's wrong there's a report to copy
  // into an email.
  import Icon from "$lib/Icon.svelte";
  import { checkConnection, connection } from "./check.svelte";

  let copied = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(connection.report);
      copied = true;
      setTimeout(() => (copied = false), 1800);
    } catch {
      // The report is on screen to copy by hand.
    }
  }

  const mailto = (subject: string, body: string) =>
    `mailto:support@teacher.dev?subject=${encodeURIComponent(`Fact Friends: ${subject}`)}&body=${encodeURIComponent(body)}`;
</script>

{#snippet step(ok: boolean | null, title: string, detail: string)}
  <li>
    <span class="step-mark {ok === true ? 'ok' : ok === false ? 'fail' : 'warn'}"><Icon name={ok === true ? "check" : ok === false ? "x" : "circle-dot"} size={13} /></span>
    <div><strong>{title}</strong><span>{detail}</span></div>
  </li>
{/snippet}

<div class="connection-body network-check">
  {#if !connection.findings || !connection.verdict}
    <p class="connection-headline">Checking this network…</p>
  {:else}
    {@const f = connection.findings}
    {@const v = connection.verdict}
    <p class="connection-headline"><span class="light {v.level}" aria-hidden="true"></span>{v.headline}</p>
    <ul class="connection-steps">
      {@render step(f.online, "Internet", f.online ? "This computer is online." : "This computer is offline.")}
      {#each f.servers as s (s.host)}
        {@render step(
          s.live === "ok",
          `Matchmaking: ${s.host}`,
          s.live === "ok"
            ? "Reachable, and the live connection opens."
            : s.answer === "ok"
              ? `Answers, but the live connection doesn't open: ${s.live}.`
              : s.answer === "filtered"
                ? "Something else answered in its place, probably a web filter."
                : `Can't reach it: ${s.answer}.`,
        )}
      {/each}
      {@render step(
        typeof f.relayLogins === "number" && f.relayLogins > 0 ? true : null,
        "Relay logins",
        typeof f.relayLogins === "number" ? `Got ${f.relayLogins} relay addresses.` : `Didn't get any: ${f.relayLogins.replace(/^none \(|\)$/g, "")}.`,
      )}
      {@render step(
        f.routes.relay > 0 ? true : null,
        "Relay",
        f.routes.relay > 0 ? "Reachable, for students whose network blocks a direct connection." : "Not reachable from here. Students on the same network usually connect directly anyway.",
      )}
    </ul>
    {#if v.advice}<p class="connection-advice">{v.advice}</p>{/if}
    {#if v.level !== "good"}
      <div class="connection-report">
        <div class="connection-report-head">
          <strong>Connection report</strong>
          <button type="button" class="ghost-btn" onclick={copy}><Icon name={copied ? "check" : "copy"} size={14} /> {copied ? "Copied" : "Copy"}</button>
        </div>
        <pre>{connection.report}</pre>
        <p class="connection-hint">Send this to support@teacher.dev or your IT team. It has no student data or network addresses.</p>
        <a href={mailto(`Connection report (${v.code})`, connection.report)}>Email it to us</a>
      </div>
    {/if}
  {/if}
  <button type="button" class="ghost-btn connection-again" disabled={connection.running} onclick={() => void checkConnection()}>
    <Icon name="rotate-cw" size={15} /> {connection.running ? "Checking…" : "Check again"}
  </button>
</div>
