<script lang="ts">
  import { Check, Copy, Download, ArrowLeft, RefreshCw } from "@lucide/svelte";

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
  let copyFailed = $state(false);
  const moved = $derived(
    postConfidence !== null && Math.abs(postConfidence - confidence) >= 5,
  );
  const shownConfidence = $derived(
    postConfidence === null ? confidence : postConfidence,
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(notepad);
      copyFailed = false;
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      copyFailed = true;
    }
  }
</script>

<div class="page" style="max-width: 720px;">
  <h1 class="display" style="font-size: clamp(34px, 4vw, 48px);">做得好。</h1>
  <p class="lead" style="margin-bottom: 32px;">
    你寫下的內容是你的。留著它、之後再修改，或在另一個場合再次分享。現在重要的是接下來的對話。
  </p>

  <div class="paper-soft" style="margin-bottom: 24px;">
    <div class="muted text-sans" style="font-size: 13px; margin-bottom: 8px;">
      你的草稿
    </div>
    <div
      style="font-family: var(--serif); font-size: 16px; line-height: 1.6; color: var(--ink); white-space: pre-wrap; overflow-wrap: anywhere;"
    >
      {notepad}
    </div>
  </div>

  <div class="row export-actions">
    <button class="btn btn-primary btn-sm" onclick={handleCopy}>
      {#if copied}
        <Check /> 已複製
      {:else}
        <Copy /> 複製草稿
      {/if}
    </button>
    <button class="btn btn-ghost btn-sm" onclick={onExport}>
      <Download /> 儲存為文字檔
    </button>
    <button class="btn btn-ghost btn-sm" onclick={onExportSession}>
      <Download /> 匯出對話 JSON
    </button>
  </div>
  <p class="text-sans export-note" role="status">
    {copyFailed
      ? "瀏覽器不允許複製，請改用「儲存為文字檔」。"
      : copied
        ? "草稿已複製到剪貼簿。"
        : "內容只存在這個頁面，離開前記得複製或匯出。JSON 會包含完整對話，以及你前後兩次填的確定程度。"}
  </p>

  <div class="paper-soft" style="margin-bottom: 24px;">
    <h2 style="margin-bottom: 6px;">
      <label for="post-confidence">你現在的立場在哪？</label>
    </h2>
    <p class="muted text-sans" style="font-size: 13px; margin: 0 0 18px;">
      你一開始是 <strong style="color: var(--ink);">{confidence}% 確定</strong
      >。沒有正確答案——這只是給你自己看的。
    </p>
    <input
      id="post-confidence"
      type="range"
      aria-valuetext={`${shownConfidence}% 確定`}
      min="0"
      max="100"
      step="1"
      value={shownConfidence}
      oninput={(e) => onPostConfidence(Number(e.currentTarget.value))}
      class="stance-slider"
    />
    <div class="stance-labels">
      <span>比較不確定</span>
      <span style="color: var(--ink); font-weight: 500;"
        >{shownConfidence}%</span
      >
      <span>比較確定</span>
    </div>
    {#if moved && postConfidence !== null}
      <p style="margin-top: 12px; font-size: 14px; color: var(--ink-2);">
        你往{postConfidence > confidence ? "更確定" : "更不確定"}的方向移動了 {Math.abs(
          postConfidence - confidence,
        )} 個百分點。值得留意。
      </p>
    {/if}
  </div>

  <div class="row-between end-actions" style="margin-top: 16px;">
    <button class="btn btn-ghost" onclick={onBack}>
      <ArrowLeft class="btn-arrow" /> 回到草稿
    </button>
    <button class="btn btn-ghost" onclick={onRestart}>
      <RefreshCw /> 開始新的對話
    </button>
  </div>
</div>

<style>
  .export-actions {
    gap: 10px;
  }
  @media (max-width: 640px) {
    .export-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
    .export-actions .btn:first-child {
      grid-column: 1 / -1;
    }
  }
  .export-note {
    margin: 10px 0 32px;
    font-size: 14px;
    color: var(--ink-2);
  }
</style>
