<script lang="ts">
  import { goto } from "$app/navigation";
  import { account } from "$lib/account";

  // The teacher's front door: their first class if they have one, otherwise
  // setting up the first one.
  $effect(() => {
    const first = $account.classes[0];
    goto(first ? `/teacher/classes/${first.id}` : "/teacher/classes/new", { replaceState: true });
  });
</script>
