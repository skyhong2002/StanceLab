<script lang="ts">
  import { Bot, ChevronUp, ChevronDown, FilePlus, Reply } from "@lucide/svelte";
  import { renderMarkdown } from "$lib/markdown";
  import { EMPTY_REPLY } from "$lib/openrouter";
  import ResponseError from "./ResponseError.svelte";

  interface Props {
    body: string | null;
    thinking: string | null;
    isLoading: boolean;
    isStreaming: boolean;
    error?: string;
    onSendToNotepad: () => void;
    onUseAsFollowUp: () => void;
    onRetry: () => void;
  }

  let {
    body,
    thinking,
    isLoading,
    isStreaming,
    error,
    onSendToNotepad,
    onUseAsFollowUp,
    onRetry,
  }: Props = $props();

  let showThinking = $state(false);
</script>

<div class="standalone-card">
  <div class="standalone-head">
    <span class="standalone-name">
      <span class="standalone-glyph"><Bot /></span>
      LLM 回答
    </span>
  </div>

  <div class="standalone-body">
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
        <span class="typing-dots"><span></span><span></span><span></span></span>
        思考中
      </div>
    {:else}
      <ResponseError error={EMPTY_REPLY} {onRetry} />
    {/if}
  </div>

  {#if !isLoading && !error && !isStreaming && body}
    <div class="standalone-foot">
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
</div>
