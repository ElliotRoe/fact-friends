<script lang="ts">
  import { browser } from "$app/environment";
  import { page } from "$app/stores";
  import { saveLocalCopy } from "$lib/teacherBackup";

  export let data: { signedInTeacherId: string | null };

  // As soon as a teacher is signed in, keep a copy of their data in this browser.
  $: if (browser && data.signedInTeacherId) saveLocalCopy(data.signedInTeacherId);
</script>

<!-- Accounts are removed on January 10, when Fact Friends moves to keeping data on teachers' own computers. -->
<p class="move-banner" role="status">
  <strong>Fact Friends accounts will be deleted on January 10th.</strong>
  Save a copy of your classes and students' progress before then.
  {#if data.signedInTeacherId}{#if $page.url.pathname !== "/teacher/home"}<a href="/teacher/home">Export my data</a>{/if}{:else}Sign in below to export it.{/if}
</p>

<slot />
