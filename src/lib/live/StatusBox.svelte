<script lang="ts">
  // The status box at the top of the sidebar: the session at a glance, on
  // every page. Clicking it goes to Home, where the session is run from.
  import { onMount } from "svelte";
  import Icon from "$lib/Icon.svelte";
  import { account } from "$lib/account";
  import { connection, watchConnection } from "$lib/connection/check.svelte";
  import { copySessionLink } from "$lib/live/sessionLink";
  import { live } from "$lib/live/host";

  let copied = $state(false);

  onMount(watchConnection);

  const running = $derived($live.status !== "off");
  const title = $derived(
    { off: "No session", starting: "Starting session…", open: "Session is live", taken: "Session couldn't start", trouble: "Reconnecting…" }[$live.status],
  );
  const level = $derived({ off: "", starting: "checking", open: "good", taken: "bad", trouble: "checking" }[$live.status]);
  // The network check found a problem, or the session itself has one.
  const somethingWrong = $derived($live.status === "taken" || $live.status === "trouble" || connection.verdict?.level === "bad");

  async function copy() {
    copied = await copySessionLink($account.settings.sessionCode);
    if (copied) setTimeout(() => (copied = false), 1800);
  }
</script>

<div class="status-box" class:running>
  <a class="status-box-main" href="/teacher">
    <strong><span class="light {level}" aria-hidden="true"></span>{title}</strong>
    <span class="status-line"><Icon name="users" size={14} />{running ? `${$live.connected} ${$live.connected === 1 ? "student" : "students"} here` : "Start one from Home"}</span>
    <span class="status-line"><Icon name="link" size={14} />Code <b>{$account.settings.sessionCode}</b></span>
  </a>
  <div class="status-box-foot">
    <button type="button" class="status-copy" onclick={copy}><Icon name={copied ? "check" : "copy"} size={14} />{copied ? "Link copied" : "Copy link"}</button>
    {#if somethingWrong}<a class="status-trouble" href="/teacher/settings#network">Is something wrong?</a>{/if}
  </div>
</div>
