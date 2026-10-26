<script lang="ts">
  // The light in the bottom of the sidebar. While a class is live it says
  // whether students can reach this computer; otherwise it says whether this
  // network is good for live classes, so nobody finds out in front of a class.
  // Pressing it shows the live class and each step of the network check, with
  // a report to copy into an email when something's wrong.
  import { onMount } from "svelte";
  import Icon from "$lib/Icon.svelte";
  import { account, findClass } from "$lib/account";
  import { live, stopLive } from "$lib/live/host";
  import { checkConnection, connection, watchConnection } from "./check.svelte";

  let dialog: HTMLDialogElement;
  let copied = $state(false);

  onMount(watchConnection);

  const liveClass = $derived(findClass($account, $live.classId ?? ""));
  const network = $derived(connection.running || !connection.verdict ? "checking" : connection.verdict.level);
  const level = $derived(
    !liveClass ? network : $live.status === "open" ? "good" : $live.status === "starting" || $live.status === "trouble" ? "checking" : "bad",
  );
  const label = $derived.by(() => {
    if (liveClass) {
      if ($live.status === "open") return `${liveClass.name} is live`;
      if ($live.status === "starting") return `Opening ${liveClass.name}…`;
      if ($live.status === "trouble") return `Reconnecting ${liveClass.name}…`;
      return `${liveClass.name} couldn't go live`;
    }
    return { checking: "Checking network…", good: "Ready for live classes", partial: "Live classes limited", bad: "Live classes blocked" }[network];
  });

  export function open() {
    dialog.showModal();
  }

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

<button type="button" class="connection-status" aria-haspopup="dialog" onclick={open}>
  <span class="light {level}" aria-hidden="true"></span>
  <span class="connection-label"><strong>{label}</strong>{#if liveClass && $live.status === "open"}<small>{$live.connected} {$live.connected === 1 ? "student" : "students"} connected</small>{:else if !liveClass}<small>Network check</small>{/if}</span>
</button>

<dialog class="connection-dialog" bind:this={dialog} aria-labelledby="connection-title" onclick={(event) => event.target === dialog && dialog.close()}>
  <div class="connection-body">
    <header>
      <h2 id="connection-title">Live classes</h2>
      <button type="button" class="connection-close" onclick={() => dialog.close()} aria-label="Close"><Icon name="x" size={18} /></button>
    </header>

    {#if liveClass}
      <section class="connection-live">
        <p class="connection-headline"><span class="light {level}" aria-hidden="true"></span>{label}{$live.status === "open" ? ` · ${$live.connected} connected` : ""}</p>
        {#if $live.status === "open"}
          <p>Students join with class code <b>{liveClass.classCode}</b>. Keep this tab open: their quizzes come to this computer.</p>
        {:else if $live.status === "taken"}
          <p>Class code {liveClass.classCode} is already live somewhere else: another Fact Friends tab on this computer, or another teacher's class. Close other Fact Friends tabs and try again, or give this class a new code from its roster.</p>
        {:else if $live.status === "trouble"}
          <p>This computer lost touch with the matchmaking server. It keeps trying; students already connected may carry on.</p>
        {/if}
        <button type="button" class="ghost-btn" onclick={stopLive}>Stop live class</button>
      </section>
    {/if}

    <h3>This network</h3>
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
</dialog>
