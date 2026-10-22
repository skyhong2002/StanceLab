<script lang="ts">
  import {
    MessageCircleQuestionMark,
    BookOpen,
    Swords,
    X,
    ChevronUp,
    ChevronDown,
    Copy,
    Reply,
  } from "@lucide/svelte";
  import {
    PERSONA_META,
    type PersonaKind,
    type Turn,
  } from "$lib/data/personas";
  import { tr } from "$lib/i18n";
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
  const displayName = $derived(tr(meta.name, meta.nameEn));
  const GlyphIcon = $derived(glyphIcons[meta.glyph]);
  const body = $derived(turn.responses?.[persona] ?? "");
  const thinking = $derived(turn.thinking?.[persona] ?? "");
  let showThinking = $state(false);
</script>

<div
  class="modal-backdrop"
  role="button"
  tabindex="-1"
  onclick={onClose}
  onkeydown={(e) => {
    if (e.key === "Escape") onClose();
  }}
>
  <div
    class={["modal-card", persona]}
    role="dialog"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
  >
    <header class="modal-head">
      <div class="persona-name">
        <span class="persona-glyph"><GlyphIcon /></span>
        {displayName}
      </div>
      <button class="icon-btn" onclick={onClose}
        ><X /> {tr("關閉", "Close")}</button
      >
    </header>
    <div class="modal-body">
      <div class="modal-context">{tr("回覆：", "Reply:")}</div>
      <div class="turn-user" style="margin-bottom: 22px;">{turn.user}</div>
      <div class="chat-response" style="font-size: 18px; line-height: 1.65;">
        {@html renderMarkdown(body)}
      </div>
      {#if thinking}
        <div class="thinking-section" style="margin-top: 18px;">
          <button
            class="thinking-toggle"
            onclick={() => (showThinking = !showThinking)}
          >
            {#if showThinking}<ChevronUp />{:else}<ChevronDown />{/if}
            {showThinking
              ? tr("隱藏思考過程", "Hide reasoning")
              : tr("查看思考過程", "View reasoning")}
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
        <Copy />
        {tr("引用到記事本", "Quote to notepad")}
      </button>
      <button
        class="btn btn-primary btn-sm"
        onclick={() => {
          onUseAsFollowUp(persona, body);
          onClose();
        }}
      >
        <Reply />
        {tr("回覆這則", "Reply to this")}
      </button>
    </footer>
  </div>
</div>
