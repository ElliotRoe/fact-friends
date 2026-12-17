<script lang="ts">
  import { browser } from "$app/environment";
  import { saveLocalCopy } from "$lib/teacherBackup";

  export let data: { signedInTeacherId: string | null };

  // As soon as a teacher is signed in, quietly keep a copy of their data in this browser.
  $: if (browser && data.signedInTeacherId) saveLocalCopy(data.signedInTeacherId);
</script>

<slot />
