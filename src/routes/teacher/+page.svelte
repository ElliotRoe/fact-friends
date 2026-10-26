<script lang="ts">
  import { goto } from "$app/navigation";
  import { account } from "$lib/account";

  // The teacher's front door: first-time setup for someone new, then their
  // first class, or making one if they have none.
  $effect(() => {
    const first = $account.classes[0];
    const next = !$account.settings.setupDone ? "/teacher/setup" : first ? `/teacher/classes/${first.id}` : "/teacher/classes/new";
    goto(next, { replaceState: true });
  });
</script>
