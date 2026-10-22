<script lang="ts">
  import {
    MessageCircleQuestion,
    BookOpen,
    Swords,
    Copy,
    X,
    Maximize2,
    ChevronUp,
    ChevronDown,
    FilePlus,
    Reply,
    RefreshCw,
  } from "@lucide/svelte";
  import { PERSONA_META, type PersonaKind } from "$lib/data/personas";
  import { tr } from "$lib/i18n";
  import { renderMarkdown } from "$lib/markdown";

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
    isExpanded: boolean;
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
    isExpanded,
    onUseAsFollowUp,
    onSendToNotepad,
    onExpand,
    onToggleCollapse,
    onRetry,
  }: Props = $props();

  const meta = $derived(PERSONA_META[kind]);
  const displayName = $derived(tr(meta.name, meta.nameEn));
  const GlyphIcon = $derived(glyphIcons[meta.glyph]);
  let showThinking = $state(false);
</script>

<div class={["persona-card", kind, { expanded: isExpanded }]}>
  <div class="persona-head">
    <button
      class="persona-name persona-name-btn"
      onclick={onToggleCollapse}
      title={collapsed ? tr("展開", "Expand") : tr("收合", "Collapse")}
    >
      <span class="persona-glyph"><GlyphIcon /></span>
      {displayName}
    </button>
    <div class="persona-head-actions">
      {#if !isLoading && !error && !isStreaming}
        <button
          class="mini-btn"
          onclick={onSendToNotepad}
          title={tr("送到記事本", "Send to notepad")}
        >
          <Copy />
        </button>
      {/if}
      <button
        class="mini-btn"
        onclick={onExpand}
        title={isExpanded
          ? tr("收合", "Collapse")
          : tr("開啟全螢幕", "Open fullscreen")}
      >
        {#if isExpanded}
          <X />
        {:else}
          <Maximize2 />
        {/if}
      </button>
    </div>
  </div>

  {#if !collapsed}
    <div class="persona-body">
      {#if isLoading}
        <div
          class="typing-dots"
          aria-label={tr(`${meta.name} 正在思考`, `${meta.nameEn} is thinking`)}
        >
          <span></span><span></span><span></span>
        </div>
      {:else if error}
        <p style="color: var(--ink-2);">
          <strong
            >{tr("無法連線到語言模型。", "Couldn't reach the model.")}</strong
          ><br />
          <span class="muted text-sans" style="font-size: 12px;">{error}</span>
        </p>
      {:else if body}
        <div class="chat-response">
          {@html renderMarkdown(body)}
        </div>
        {#if isStreaming}
          <span class="streaming-cursor">▍</span>
        {/if}
        {#if thinking}
          <div class="thinking-section">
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
      {:else if isStreaming}
        <span class="streaming-cursor">▍</span>
      {/if}
    </div>
    {#if !isLoading && !error && !isStreaming}
      <div class="persona-foot">
        <button
          class="notebook-btn"
          title={tr("加入記事本", "Add to notebook")}
          onclick={onSendToNotepad}
        >
          <FilePlus />
        </button>
        <button
          class="persona-followup"
          title={tr("回覆", "Reply")}
          onclick={onUseAsFollowUp}
        >
          <Reply />
        </button>
      </div>
    {/if}
    {#if !isLoading && error}
      <div class="persona-foot">
        <button
          class="persona-followup"
          title={tr("重試", "Retry")}
          onclick={onRetry}
        >
          <RefreshCw />
        </button>
      </div>
    {/if}
  {/if}
</div>
