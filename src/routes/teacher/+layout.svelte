<script lang="ts">
  import { browser } from "$app/environment";
  import { afterNavigate } from "$app/navigation";
  import { saveLocalCopy } from "$lib/teacherBackup";

  export let data: { signedInTeacherId: string | null };

  // As soon as a teacher is signed in, quietly keep a copy of their data in
  // this browser. Every page asks, so a save that failed gets tried again;
  // once one works, the rest of the visit skips it.
  afterNavigate(() => {
    if (browser && data.signedInTeacherId) saveLocalCopy(data.signedInTeacherId);
  });
</script>

<slot />
