<script lang="ts">
  import {
    MessageCircleQuestion,
    BookOpen,
    Swords,
    Maximize2,
    ChevronUp,
    ChevronDown,
    FilePlus,
    Reply,
  } from "@lucide/svelte";
  import { PERSONA_META, type PersonaKind } from "$lib/data/personas";
  import { renderMarkdown } from "$lib/markdown";
  import { EMPTY_REPLY } from "$lib/openrouter";
  import ResponseError from "./ResponseError.svelte";

  const glyphIcons = {
    interviewer: MessageCircleQuestion,
    mentor: BookOpen,
    opponent: Swords,
  } as const;

  interface Props {
    kind: PersonaKind;
    body: string | null;
    thinking: string | null;
    isLoading: boolean;
    isStreaming: boolean;
    error?: string;
    collapsed: boolean;
    onUseAsFollowUp: () => void;
    onSendToNotepad: () => void;
    onExpand: () => void;
    onToggleCollapse: () => void;
    onRetry: () => void;
  }

  let {
    kind,
    body,
    thinking,
    isLoading,
    isStreaming,
    error,
    collapsed,
    onUseAsFollowUp,
    onSendToNotepad,
    onExpand,
    onToggleCollapse,
    onRetry,
  }: Props = $props();

  const meta = $derived(PERSONA_META[kind]);
  const GlyphIcon = $derived(glyphIcons[meta.glyph]);
  let showThinking = $state(false);
  const answered = $derived(!isLoading && !error && !isStreaming);
</script>

<div class={["persona-card", kind]}>
  <div class="persona-head">
    <button
      class="persona-name persona-name-btn"
      onclick={onToggleCollapse}
      aria-expanded={!collapsed}
      title={collapsed ? "展開" : "收合"}
    >
      <span class="persona-glyph"><GlyphIcon /></span>
      {meta.name}
      {#if collapsed}<ChevronDown class="persona-chevron" />{/if}
    </button>
    {#if answered && body}
      <button
        class="mini-btn"
        onclick={onExpand}
        title="放大閱讀"
        aria-label={`放大閱讀${meta.name}的回應`}
      >
        <Maximize2 />
      </button>
    {/if}
  </div>

  {#if !collapsed}
    <div class="persona-body">
      {#if error}
        <ResponseError {error} {onRetry} />
      {:else if body}
        <div class="chat-response">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised by DOMPurify -->
          {@html renderMarkdown(body)}
        </div>
        {#if isStreaming}
          <span class="streaming-cursor">▍</span>
        {/if}
        {#if thinking}
          <div class="thinking-section">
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
      {:else if isLoading || isStreaming}
        <div class="thinking-now">
          <span class="typing-dots"
            ><span></span><span></span><span></span></span
          >
          思考中
        </div>
      {:else}
        <ResponseError error={EMPTY_REPLY} {onRetry} />
      {/if}
    </div>
    {#if answered && body}
      <div class="persona-foot">
        <button
          class="card-action"
          title="把這則回應引用到草稿"
          onclick={onSendToNotepad}
        >
          <FilePlus /> 引用到草稿
        </button>
        <button
          class="card-action"
          title="接續這則回應繼續談"
          onclick={onUseAsFollowUp}
        >
          <Reply /> 回覆
        </button>
      </div>
    {/if}
  {/if}
</div>
