<script lang="ts">
  import { browser } from "$app/environment";
  import { page } from "$app/stores";
  import { saveLocalCopy } from "$lib/teacherBackup";

  export let data: { signedInTeacherId: string | null };

  // As soon as a teacher is signed in, keep a copy of their data in this browser.
  $: if (browser && data.signedInTeacherId) saveLocalCopy(data.signedInTeacherId);

  // On the home page the export steps are already there, so glide to them
  // rather than reloading or adding a #fragment to the address.
  function showSteps(event: MouseEvent) {
    const steps = document.querySelector(".keep-data");
    if ($page.url.pathname !== "/teacher/home" || !steps) return;
    event.preventDefault();
    steps.scrollIntoView({ behavior: "smooth", block: "center" });
  }
</script>

<!-- Accounts are removed on January 10, when Fact Friends moves to keeping data on teachers' own computers. -->
<div class="banner-page">
<p class="move-banner" role="status">
  <strong>Fact Friends accounts will be deleted on January 10th.</strong>
  Save a copy of your classes and students' progress before then.
  {#if data.signedInTeacherId}<a href="/teacher/home" on:click={showSteps}>Export my data</a>{:else}Sign in below to export it.{/if}
</p>

<slot />
</div>
