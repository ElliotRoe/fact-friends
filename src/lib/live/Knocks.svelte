<script lang="ts">
  import { account, findClass, studentsIn } from "$lib/account";
  import { answerKnock, knocks, live } from "$lib/live/host";

  // A student typed a name that isn't on the live class's roster. The teacher
  // decides while they wait: add them, say who they really are, or turn them
  // away. Catching it here stops a duplicate student being made by a typo.
  const classRoom = $derived(findClass($account, $live.classId ?? ""));
  const roster = $derived(classRoom ? studentsIn($account, classRoom.id) : []);
  let sameAs = $state<Record<string, string>>({});
</script>

{#if $knocks.length && classRoom}
  <div class="knock-stack" role="region" aria-label="Students waiting to join">
    {#each $knocks as knock (knock.id)}
      <article class="knock-card" aria-live="polite">
        <p>Someone typed <b>"{knock.name}"</b> to join {classRoom.name}. That name isn't on your class list.</p>
        <div class="knock-actions">
          <button type="button" class="primary-action" onclick={() => answerKnock(knock.id, { kind: "add" })}>Add to class</button>
          <button type="button" class="ghost-btn" onclick={() => answerKnock(knock.id, { kind: "away" })}>Turn away</button>
        </div>
        {#if roster.length}
          <div class="knock-actions">
            <select bind:value={sameAs[knock.id]} aria-label={`Who "${knock.name}" really is`}>
              <option value="">It's someone already on the list…</option>
              {#each roster as student (student.id)}<option value={student.id}>{student.name}</option>{/each}
            </select>
            <button type="button" class="ghost-btn" disabled={!sameAs[knock.id]} onclick={() => answerKnock(knock.id, { kind: "same", studentId: sameAs[knock.id] })}>Let them in</button>
          </div>
        {/if}
      </article>
    {/each}
  </div>
{/if}
