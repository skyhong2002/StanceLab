<script lang="ts">
  import {
    MessageCircleQuestionMark,
    BookOpen,
    Swords,
    X,
    ChevronUp,
    ChevronDown,
    FilePlus,
    Reply,
  } from "@lucide/svelte";
  import {
    PERSONA_META,
    type PersonaKind,
    type Turn,
  } from "$lib/data/personas";
  import { modal } from "$lib/dialog";
  import { renderMarkdown } from "$lib/markdown";

  const glyphIcons = {
    interviewer: MessageCircleQuestionMark,
    mentor: BookOpen,
    opponent: Swords,
  } as const;

  interface Props {
    turn: Turn;
    persona: PersonaKind;
    onClose: () => void;
    onQuoteToNotepad: (p: PersonaKind, body: string) => void;
    onUseAsFollowUp: (p: PersonaKind, body: string) => void;
  }

  let { turn, persona, onClose, onQuoteToNotepad, onUseAsFollowUp }: Props =
    $props();

  const meta = $derived(PERSONA_META[persona]);
  const GlyphIcon = $derived(glyphIcons[meta.glyph]);
  const body = $derived(turn.responses?.[persona] ?? "");
  const thinking = $derived(turn.thinking?.[persona] ?? "");
  let showThinking = $state(false);
</script>

<div
  class="modal-backdrop"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}
>
  <div
    class={["modal-card", persona]}
    role="dialog"
    aria-modal="true"
    aria-labelledby="persona-modal-title"
    tabindex="-1"
    {@attach modal(() => onClose())}
  >
    <header class="modal-head">
      <div class="persona-name" id="persona-modal-title">
        <span class="persona-glyph"><GlyphIcon /></span>
        {meta.name}
      </div>
      <button class="icon-btn" onclick={onClose}><X /> 關閉</button>
    </header>
    <div class="modal-body">
      <div class="turn-user" style="margin-bottom: 22px;">
        <span class="turn-user-label">你寫的</span>{turn.user}
      </div>
      <div class="chat-response" style="font-size: 18px; line-height: 1.65;">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by DOMPurify -->
        {@html renderMarkdown(body)}
      </div>
      {#if thinking}
        <div class="thinking-section" style="margin-top: 18px;">
          <button
            class="thinking-toggle"
            aria-expanded={showThinking}
            onclick={() => (showThinking = !showThinking)}
          >
            {#if showThinking}<ChevronUp />{:else}<ChevronDown />{/if}
            {showThinking ? "隱藏思考過程" : "查看思考過程"}
          </button>
          {#if showThinking}
            <div class="thinking-content">
              {thinking}
            </div>
          {/if}
        </div>
      {/if}
    </div>
    <footer class="modal-foot">
      <button
        class="btn btn-ghost btn-sm"
        onclick={() => {
          onQuoteToNotepad(persona, body);
          onClose();
        }}
      >
        <FilePlus /> 引用到草稿
      </button>
      <button
        class="btn btn-primary btn-sm"
        onclick={() => {
          onUseAsFollowUp(persona, body);
          onClose();
        }}
      >
        <Reply /> 回覆這則
      </button>
    </footer>
  </div>
</div>
