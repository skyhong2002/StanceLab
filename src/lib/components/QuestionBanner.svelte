<script lang="ts">
  import { Pencil } from "@lucide/svelte";
  import { isImeKey } from "$lib/dialog";

  interface Props {
    question: string;
    onQuestion: (v: string) => void;
  }
  let { question, onQuestion }: Props = $props();

  let editing = $state(false);
  let draft = $state("");
  let inputEl: HTMLInputElement = $state()!;

  $effect(() => {
    if (!editing) {
      draft = question;
    }
  });

  $effect(() => {
    if (editing) {
      inputEl?.focus();
    }
  });

  function commit() {
    const trimmed = draft.trim();
    onQuestion(trimmed || question);
    editing = false;
  }

  function onKey(e: KeyboardEvent) {
    if (isImeKey(e)) return;
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    }
    if (e.key === "Escape") {
      draft = question;
      editing = false;
    }
  }
</script>

<div class="anchor-question editable">
  <span class="anchor-quote">“</span>
  {#if editing}
    <input
      bind:this={inputEl}
      class="anchor-input"
      aria-label="討論的問題"
      value={draft}
      oninput={(e) => (draft = e.currentTarget.value)}
      onblur={commit}
      onkeydown={onKey}
    />
  {:else}
    <button
      class="anchor-text"
      title="編輯問題"
      onclick={() => (editing = true)}
    >
      <span>{question || "我到底想釐清的是什麼？"}</span>
      <Pencil />
    </button>
  {/if}
</div>
