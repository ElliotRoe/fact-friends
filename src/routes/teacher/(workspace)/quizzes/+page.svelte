<script lang="ts">
  import Icon from "$lib/Icon.svelte";
  import IconGlyph from "$lib/IconGlyph.svelte";
  import ImportButton from "$lib/ImportButton.svelte";
  import ImportDropTarget from "$lib/ImportDropTarget.svelte";
  import { shadeClass } from "$lib/shades";
  import { formatTimeLimit } from "$lib/timeLimit";
  import { account } from "$lib/account";
  import { classesOnPaths, deleteQuiz as removeQuiz } from "$lib/library";
  import { downloadQuizPdf } from "$lib/downloads";
  import PracticeLinkDialog from "$lib/PracticeLinkDialog.svelte";
  import type { Quiz as QuizRecord } from "$lib/types";

  type Membership = { id: string; name: string; icon: string; shade: string; classNames: string[] };
  type Quiz = QuizRecord & { progressions: Membership[] };

  const base = "/teacher/quizzes";
  let importOpen = false;
  let message = "";

  // Every quiz tagged with the learning paths it belongs to, ordered by that
  // membership: quizzes sit under the first path that uses them, in step
  // order, and quizzes in no path at all fall to the end.
  $: data = (() => {
    const membership = new Map<string, Membership[]>();
    const rank = new Map<string, [number, number]>();
    $account.paths.forEach((path, pathIndex) => {
      const tag: Membership = { id: path.id, name: path.name, icon: path.icon, shade: path.shade, classNames: classesOnPaths($account, [path.id]) };
      path.steps.forEach((step, stepIndex) => {
        const tags = membership.get(step.quizId);
        if (tags) { if (!tags.some((held) => held.id === path.id)) tags.push(tag); }
        else { membership.set(step.quizId, [tag]); rank.set(step.quizId, [pathIndex, stepIndex]); }
      });
    });
    const quizzes: Quiz[] = $account.quizzes
      .map((quiz) => ({ ...quiz, progressions: membership.get(quiz.id) ?? [] }))
      .sort((a, b) => {
        const [aPath, aStep] = rank.get(a.id) ?? [Infinity, 0];
        const [bPath, bStep] = rank.get(b.id) ?? [Infinity, 0];
        return aPath - bPath || aStep - bStep || a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
      });
    const attempts: Record<string, number> = {};
    for (const attempt of $account.attempts) attempts[attempt.quizId] = (attempts[attempt.quizId] ?? 0) + 1;
    return { quizzes, attempts };
  })();

  // Downloading through a button rather than a link, because these cards are
  // already links and a nested one would not be valid.
  let sharing: Quiz | null = null;
  function sharePractice(event: MouseEvent, quiz: Quiz) {
    event.preventDefault();
    event.stopPropagation();
    sharing = quiz;
  }

  function exportQuiz(event: MouseEvent, quiz: Quiz) {
    event.preventDefault();
    event.stopPropagation();
    downloadQuizPdf(quiz);
  }

  // The filter only changes which quizzes are listed; the list keeps its
  // path-membership order underneath. Values are "all", "progression:<id>"
  // or "loose".
  let filter = "all";
  // Paths in the order the list already puts them in, each with its quiz count.
  $: progressionOptions = data.quizzes
    .flatMap((quiz) => quiz.progressions)
    .reduce((options: (Membership & { count: number })[], progression) => {
      const seen = options.find((option) => option.id === progression.id);
      if (seen) seen.count += 1; else options.push({ ...progression, count: 1 });
      return options;
    }, []);
  $: looseCount = data.quizzes.filter((quiz) => !quiz.progressions.length).length;
  // Deleting the last quiz of a path takes its pill away with it.
  $: if (filter.startsWith("progression:") && !progressionOptions.some((option) => option.id === filter.slice(12))) filter = "all";
  $: listedQuizzes = data.quizzes.filter((quiz) => {
    if (filter === "all") return true;
    if (filter === "loose") return !quiz.progressions.length;
    return quiz.progressions.some((progression) => progression.id === filter.slice(12));
  });
  $: emptyNote =
    filter === "loose"
      ? "Every one of your quizzes is already in a learning path."
      : "This learning path has no quizzes yet.";

  // "Remove this quiz from a path" lives on the path editor. This is the rarer
  // action: destroying the quiz itself, everywhere it is used. So the warning
  // spells out how far that reaches before it happens.
  function deleteWarning(quiz: Quiz): string {
    const title = quiz.title || "this quiz";
    const attempts = data.attempts[quiz.id] ?? 0;
    const pathCount = quiz.progressions.length;
    const classNames = [...new Set(quiz.progressions.flatMap((membership) => membership.classNames))].sort((a, b) => a.localeCompare(b));

    const lines = [`Delete "${title}"? This cannot be undone.`];
    if (pathCount) {
      const pathWord = pathCount === 1 ? "1 learning path" : `${pathCount} learning paths`;
      const classWord = !classNames.length ? "" : classNames.length === 1 ? ` used by ${classNames[0]}` : ` used by ${classNames.length} classes: ${classNames.join(", ")}`;
      lines.push(`It is in ${pathWord}${classWord}. Deleting it removes that step from every one of them, and anyone on it moves to the next quiz.`);
    }
    if (attempts) {
      lines.push(`Students' ${attempts} recorded attempt${attempts === 1 ? "" : "s"} at this quiz stay in their history.`);
    }
    return lines.join("\n\n");
  }

  function deleteQuiz(event: MouseEvent, quiz: Quiz) {
    event.preventDefault();
    event.stopPropagation();
    if (confirm(deleteWarning(quiz))) removeQuiz(quiz.id);
  }
</script>

<ImportDropTarget bind:open={importOpen}>
<section class="workspace-page">
  <header class="workspace-heading"><div><p class="eyebrow">QUIZ LIBRARY</p><h1>Quizzes</h1><p>Every quiz you have made. Each tag shows the learning paths using a quiz, and the classes on them. Editing a quiz changes it everywhere it is used.</p></div><div class="workspace-heading-actions"><ImportButton bind:open={importOpen} /><a class="primary-action" href={`${base}/new`}><Icon name="plus" size={15} /> New quiz</a></div></header>
  {#if message}<p class="message success">{message}</p>{/if}

  {#if data.quizzes.length}
    <div class="picker-filters" role="group" aria-label="Show quizzes in a learning path">
      <button type="button" class="filter-pill" class:on={filter === "all"} aria-pressed={filter === "all"} on:click={() => (filter = "all")}>All <span class="pill-count">{data.quizzes.length}</span></button>
      {#each progressionOptions as option (option.id)}
        {@const value = `progression:${option.id}`}
        <button type="button" class={`filter-pill ${shadeClass(option.shade)}`} class:on={filter === value} aria-pressed={filter === value} on:click={() => (filter = value)}><i><IconGlyph name={option.icon || null} fallback="route" size={13} /></i> {option.name} <span class="pill-count">{option.count}</span></button>
      {/each}
      {#if looseCount}
        <button type="button" class="filter-pill" class:on={filter === "loose"} aria-pressed={filter === "loose"} on:click={() => (filter = "loose")}>No learning path <span class="pill-count">{looseCount}</span></button>
      {/if}
    </div>

    <div class="library-list">
      {#each listedQuizzes as quiz (quiz.id)}
        <a class="library-card" href={`${base}/${quiz.id}`}>
          <span class={`quiz-operation ${shadeClass(quiz.shade)}`}><IconGlyph name={quiz.icon || null} fallback="clipboard-list" size={20} /></span>
          <div class="library-card-body">
            <h2>{quiz.title}</h2>
            <p>{quiz.problems.length} questions{formatTimeLimit(quiz.timeLimitSeconds) ? ` · ${formatTimeLimit(quiz.timeLimitSeconds)}` : " · no time limit"}</p>
            <div class="card-memberships">
              {#each quiz.progressions as progression}
                <span class={`membership-tag ${shadeClass(progression.shade)}`}><IconGlyph name={progression.icon || null} fallback="route" size={11} /> {progression.name} {#if progression.classNames.length}<em>{progression.classNames.join(", ")}</em>{/if}</span>
              {/each}
              {#if !quiz.progressions.length}
                <span class="membership-tag none">Not in a learning path</span>
              {/if}
            </div>
          </div>
          <span class="library-edit-hint"><Icon name="pencil" size={14} /> Edit</span>
          <button type="button" class="ghost-btn" title="A link students can practice this quiz from" on:click={(event) => sharePractice(event, quiz)}><Icon name="link" size={14} /> Practice link</button>
          <button type="button" class="ghost-btn" title="Export as PDF" on:click={(event) => exportQuiz(event, quiz)}><Icon name="upload" size={14} /> Export</button>
          <button
            type="button"
            class="ghost-btn danger"
            title="Delete this quiz everywhere it's used — this cannot be undone"
            on:click={(event) => deleteQuiz(event, quiz)}
          >Delete quiz</button>
        </a>
      {:else}
        <p class="editor-note">{emptyNote}</p>
      {/each}
    </div>
  {:else}
    <section class="library-list"><a class="empty-workspace empty-link" href={`${base}/new`}><span><Icon name="clipboard-list" size={22} /></span><h2>No quizzes yet</h2><p>Start with a quiz, then add it to a learning path whenever you are ready.</p></a></section>
  {/if}
</section>

</ImportDropTarget>

{#if sharing}<PracticeLinkDialog quiz={sharing} onClose={() => (sharing = null)} />{/if}
