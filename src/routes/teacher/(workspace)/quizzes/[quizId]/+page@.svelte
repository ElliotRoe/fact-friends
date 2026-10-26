<script lang="ts">
  import { page } from "$app/state";
  import { get } from "svelte/store";
  import { account, findQuiz } from "$lib/account";
  import QuizEditor from "$lib/QuizEditor.svelte";

  // Read once: the editor works on its own copy until it saves.
  const quiz = findQuiz(get(account), page.params.quizId);
</script>

<svelte:head><title>{quiz?.title ?? "Quiz"} · Fact Friends</title></svelte:head>

{#if quiz}
  {#key quiz.id}<QuizEditor {quiz} />{/key}
{:else}
  <p class="message error">This quiz no longer exists. <a href="/teacher/quizzes">Back to quizzes</a></p>
{/if}
