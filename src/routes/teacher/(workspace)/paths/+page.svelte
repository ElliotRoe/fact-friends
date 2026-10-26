<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import ImportButton from "$lib/ImportButton.svelte";
  import ImportDropTarget from "$lib/ImportDropTarget.svelte";
  import IconPicker from "$lib/IconPicker.svelte";
  import { shadeClass, type ShadeId } from "$lib/shades";
  import { account, findQuiz } from "$lib/account";
  import { setPathAppearance } from "$lib/library";
  import { release } from "$lib/progress";
  import type { LearningPath } from "$lib/types";

  const base = "/teacher/paths";
  $: data = {
    progressions: $account.paths.map((path) => {
      const enrollments = $account.enrollments.filter((enrollment) => enrollment.pathId === path.id);
      const waiting = enrollments.filter((enrollment) => enrollment.status === "active" && !enrollment.released);
      return { ...path, studentCount: enrollments.length, waiting: waiting.map((enrollment) => enrollment.id) };
    }),
  };
  let message = "";
  let importOpen = false;
  // Step titles in path order, read left to right on a single line.
  function stepTitles(path: LearningPath) {
    return path.steps.map((step) => findQuiz($account, step.quizId)?.title || "Quiz");
  }

  // The icon on a card is editable in place, without touching the rest of the path.
  function setAppearance(path: LearningPath, next: { name: string | null; shade: ShadeId | null }) {
    setPathAppearance(path.id, next.name ?? "", next.shade ?? "");
  }

  function releaseProgression(progression: LearningPath & { waiting: string[] }) {
    const count = progression.waiting.length;
    const students = `${count} ${count === 1 ? "student" : "students"}`;
    if (!confirm(`Release the next attempt in ${progression.name} for ${students}?\n\nThey will be able to start the quiz right away.`)) return;
    release(progression.waiting);
    message = `${students} ${count === 1 ? "is" : "are"} ready for their next attempt in ${progression.name}.`;
  }
</script>

<ImportDropTarget bind:open={importOpen}>
<section class="workspace-page"><header class="workspace-heading"><div><p class="eyebrow">LEARNING PATHS</p><h1>Learning paths</h1><p>Sequences of quizzes your students work through, from any of your classes. Students retry each step until they reach its passing score.</p></div><div class="workspace-heading-actions"><ImportButton bind:open={importOpen} /><a class="primary-action" href={`${base}/new`}><Icon name="plus" size={15} /> New learning path</a></div></header>
  {#if message}<p class="message success">{message}</p>{/if}
  <section class="progression-list">{#if data.progressions.length}{#each data.progressions as progression (progression.id)}{@const titles = stepTitles(progression)}<article class={`progression-card ${shadeClass(progression.shade)}`}>
      <IconPicker compact name={progression.icon || null} shade={progression.shade || null} fallback="route" title={`Icon and colour for ${progression.name}`} defaultShadeLabel="House purple" onChange={(next) => setAppearance(progression, next)} />
      <a class="progression-card-link" href={`${base}/${progression.id}`}>
        <div class="progression-card-body">
          <h2>{progression.name}</h2>
          <p>{progression.passPercentage}% to pass · {titles.length} step{titles.length === 1 ? "" : "s"} · {progression.studentCount} student{progression.studentCount === 1 ? "" : "s"}</p>
          {#if progression.description}<p class="progression-description">{progression.description}</p>{/if}
        </div>
      </a>
      <div class="progression-release">
        <div class="progression-card-actions">
          <a class="progression-card-edit" href={`${base}/${progression.id}/edit`} aria-label={`Edit ${progression.name}`} title={`Edit ${progression.name}`}><Icon name="pencil" size={15} /></a>
          <button type="button" disabled={!progression.waiting.length} on:click={() => releaseProgression(progression)}>
            <Icon name={progression.waiting.length ? "unlock" : "check"} size={14} />
            {progression.waiting.length ? `Release ${progression.waiting.length}` : "All ready"}
          </button>
        </div>
      </div>
    </article>{/each}{:else}<a class="empty-workspace empty-link" href={`${base}/new`}><span><Icon name="route" size={22} /></span><h2>No learning paths yet</h2><p>Create a sequence of quizzes. Students will retry a step until they meet the learning path's passing score.</p></a>{/if}</section>
</section>
</ImportDropTarget>
