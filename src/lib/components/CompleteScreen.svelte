<script lang="ts">
  import { Check, Copy, Download, ArrowLeft, RefreshCw } from "@lucide/svelte";
  import { tr } from "$lib/i18n";

  interface Props {
    notepad: string;
    confidence: number;
    postConfidence: number | null;
    onPostConfidence: (v: number) => void;
    onExport: () => void;
    onExportSession: () => void;
    onRestart: () => void;
    onBack: () => void;
  }

  let {
    notepad,
    confidence,
    postConfidence,
    onPostConfidence,
    onExport,
    onExportSession,
    onRestart,
    onBack,
  }: Props = $props();

  let copied = $state(false);
  const moved = $derived(
    postConfidence !== null && Math.abs(postConfidence - confidence) >= 5,
  );
  const shownConfidence = $derived(
    postConfidence === null ? confidence : postConfidence,
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(notepad);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      // ignore
    }
  }
</script>

<div class="page" style="max-width: 720px;">
  <h1 class="display" style="font-size: clamp(34px, 4vw, 48px);">
    {tr("做得好。", "Nice work.")}
  </h1>
  <p class="lead" style="margin-bottom: 32px;">
    {tr(
      "你寫下的內容是你的。留著它、之後再修改，或在另一個場合再次分享。現在重要的是接下來的對話。",
      "What you wrote is yours. Keep it, revise it later, or share it in another setting. What matters now is the conversation that follows.",
    )}
  </p>

  <div class="paper-soft" style="margin-bottom: 24px;">
    <div
      class="muted text-sans"
      style="font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;"
    >
      {tr("你分享的內容", "Your shared content")}
    </div>
    <div
      style="font-family: var(--serif); font-size: 16px; line-height: 1.6; color: var(--ink); white-space: pre-wrap;"
    >
      {notepad}
    </div>
  </div>

  <div class="row" style="gap: 10px; margin-bottom: 32px;">
    <button class="btn btn-ghost btn-sm" onclick={handleCopy}>
      {#if copied}
        <Check /> {tr("已複製", "Copied")}
      {:else}
        <Copy /> {tr("複製", "Copy")}
      {/if}
    </button>
    <button class="btn btn-ghost btn-sm" onclick={onExport}>
      <Download />
      {tr("儲存為文字檔", "Save as text")}
    </button>
    <button class="btn btn-ghost btn-sm" onclick={onExportSession}>
      <Download />
      {tr("匯出對話 JSON", "Export conversation JSON")}
    </button>
  </div>

  <div class="paper-soft" style="margin-bottom: 24px;">
    <h2 style="margin-bottom: 6px;">
      {tr("你現在的立場在哪？", "Where is your stance now?")}
    </h2>
    <p class="muted text-sans" style="font-size: 13px; margin: 0 0 18px;">
      {tr("你一開始是", "You started at")}
      <strong style="color: var(--ink);"
        >{confidence}% {tr("確定", "certain")}</strong
      >{tr(
        "。沒有正確答案——這只是給你自己看的。",
        ". There is no right answer—this is just for you.",
      )}
    </p>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      value={shownConfidence}
      oninput={(e) => onPostConfidence(Number(e.currentTarget.value))}
      class="stance-slider"
    />
    <div class="stance-labels">
      <span>{tr("比較不確定", "Less certain")}</span>
      <span style="color: var(--ink); font-weight: 500;"
        >{shownConfidence}%</span
      >
      <span>{tr("比較確定", "More certain")}</span>
    </div>
    {#if moved && postConfidence !== null}
      <p
        style="margin-top: 12px; font-size: 14px; font-style: italic; color: var(--ink-2);"
      >
        {tr(
          `你往${postConfidence > confidence ? "更確定" : "更不確定"}的方向移動了 ${Math.abs(postConfidence - confidence)} 個百分點。值得留意。`,
          `You moved ${Math.abs(postConfidence - confidence)} percentage points toward being ${postConfidence > confidence ? "more" : "less"} certain. Worth noticing.`,
        )}
      </p>
    {/if}
  </div>

  <div class="row-between" style="margin-top: 16px;">
    <button class="btn btn-ghost" onclick={onBack}>
      <ArrowLeft class="btn-arrow" />
      {tr("回到我的記事本", "Back to my notepad")}
    </button>
    <button class="btn btn-primary" onclick={onRestart}>
      <RefreshCw />
      {tr("開始新的對話", "Start a new conversation")}
    </button>
  </div>
</div>
