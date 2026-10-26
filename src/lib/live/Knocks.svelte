<script lang="ts">
  import { account, classNameOf } from "$lib/account";
  import { answerKnock, knocks } from "$lib/live/host";

  // A student typed a name that isn't on any class list. The teacher decides
  // while they wait: add them to New students, say who they really are, or
  // turn them away. Catching it here stops a duplicate student being made by
  // a typo.
  const everyone = $derived(
    $account.students
      .map((student) => ({ id: student.id, label: `${student.name} (${classNameOf($account, student.classId)})` }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  );
  let sameAs = $state<Record<string, string>>({});
</script>

{#if $knocks.length}
  <div class="knock-stack" role="region" aria-label="Students waiting to join">
    {#each $knocks as knock (knock.id)}
      <article class="knock-card" aria-live="polite">
        <p>Someone typed <b>"{knock.name}"</b> to join your session. That name isn't on any of your class lists.</p>
        <div class="knock-actions">
          <button type="button" class="primary-action" onclick={() => answerKnock(knock.id, { kind: "add" })}>Add to New students</button>
          <button type="button" class="ghost-btn" onclick={() => answerKnock(knock.id, { kind: "away" })}>Turn away</button>
        </div>
        {#if everyone.length}
          <div class="knock-actions">
            <select bind:value={sameAs[knock.id]} aria-label={`Who "${knock.name}" really is`}>
              <option value="">It's someone already on the list…</option>
              {#each everyone as student (student.id)}<option value={student.id}>{student.label}</option>{/each}
            </select>
            <button type="button" class="ghost-btn" disabled={!sameAs[knock.id]} onclick={() => answerKnock(knock.id, { kind: "same", studentId: sameAs[knock.id] })}>Let them in</button>
          </div>
        {/if}
      </article>
    {/each}
  </div>
{/if}
