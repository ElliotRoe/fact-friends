<script lang="ts">
  import { browser } from "$app/environment";
  import { saveLocalCopy } from "$lib/teacherBackup";

  export let data: { signedInTeacherId: string | null };

  // As soon as a teacher is signed in, keep a copy of their data in this browser.
  $: if (browser && data.signedInTeacherId) saveLocalCopy(data.signedInTeacherId);
</script>

<!-- Accounts are removed on January 10, when Fact Friends moves to keeping data on teachers' own computers. -->
<p class="move-banner" role="status">
  <strong>Export your data to the new system by January 10th.</strong>
  {#if data.signedInTeacherId}Click “Export my data” on your home page and save the file.{:else}Sign in, then click “Export my data” and save the file.{/if}
</p>

<slot />
