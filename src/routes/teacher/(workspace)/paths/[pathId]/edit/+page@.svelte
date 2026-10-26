<script lang="ts">
  import { page } from "$app/state";
  import { get } from "svelte/store";
  import { account, findPath } from "$lib/account";
  import ProgressionEditor from "$lib/ProgressionEditor.svelte";

  // Read once: the editor works on its own copy until it saves.
  const progression = findPath(get(account), page.params.pathId);
</script>

<svelte:head><title>Edit learning path · Fact Friends</title></svelte:head>

{#if progression}
  <ProgressionEditor {progression} />
{:else}
  <p class="message error">This learning path no longer exists. <a href="/teacher/paths">Back to learning paths</a></p>
{/if}
