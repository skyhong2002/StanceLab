<script lang="ts">
  import { Upload, X, ArrowRight } from "@lucide/svelte";
  import { modal } from "$lib/dialog";
  import { API_PROVIDERS } from "$lib/stores/settings.svelte";

  interface SessionData {
    mode?: string;
    opinion?: string;
    question?: string;
    confidence?: number;
    postingDestination?: string;
    postConfidence?: number | null;
    feeling?: string[];
    turns?: unknown[];
    prompts?: Record<string, string>;
    standalonePrompt?: string;
    apiProvider?: string;
    model?: string;
    notepad?: string;
    timestamp?: string;
  }

  interface Props {
    replacesWork: boolean;
    onImport: (data: SessionData) => void;
    onClose: () => void;
  }

  let { replacesWork, onImport, onClose }: Props = $props();

  let parsed: SessionData | null = $state(null);
  let error = $state("");
  let fileName = $state("");
  let dragging = $state(false);

  function validate(data: unknown): {
    valid: boolean;
    data?: SessionData;
    err?: string;
  } {
    if (!data || typeof data !== "object") {
      return {
        valid: false,
        err: "這不是 StanceLab 匯出的對話檔。請選擇用「匯出對話 JSON」存下的檔案。",
      };
    }
    const d = data as SessionData;
    if (d.mode !== "personas" && d.mode !== "standalone") {
      return {
        valid: false,
        err: "這不是 StanceLab 匯出的對話檔。請選擇用「匯出對話 JSON」存下的檔案。",
      };
    }
    if (typeof d.opinion !== "string" || !d.opinion.trim()) {
      return { valid: false, err: "這個對話檔沒有意見內容，無法匯入。" };
    }
    if (!Array.isArray(d.turns) || d.turns.length === 0) {
      return { valid: false, err: "這個對話檔還沒有任何往返，無法匯入。" };
    }
    return { valid: true, data: d };
  }

  function handleFile(file: File) {
    error = "";
    parsed = null;
    fileName = file.name;
    if (!file.name.endsWith(".json")) {
      error = "請選擇 .json 檔案。";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(reader.result as string);
        const result = validate(raw);
        if (result.valid && result.data) {
          parsed = result.data;
        } else {
          error = result.err ?? "無法讀取這個檔案。";
        }
      } catch {
        error = "檔案內容不是有效的 JSON，請確認後再試。";
      }
    };
    reader.readAsText(file);
  }

  function onFileInput(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    if (input.files?.[0]) handleFile(input.files[0]);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    dragging = false;
    if (e.dataTransfer?.files?.[0]) handleFile(e.dataTransfer.files[0]);
  }

  function onDragOver(e: DragEvent) {
    e.preventDefault();
    dragging = true;
  }

  function onDragLeave() {
    dragging = false;
  }

  const truncatedOpinion = $derived.by(() => {
    const p = parsed;
    if (!p) return "";
    return p.opinion && p.opinion.length > 120
      ? p.opinion.slice(0, 120) + "…"
      : (p.opinion ?? "");
  });

  const modeLabel = $derived.by(() => {
    const m = parsed?.mode;
    if (m === "personas") return "三種聲音";
    if (m === "standalone") return "單一 LLM";
    return "";
  });

  const turnCount = $derived.by(() => {
    const p = parsed;
    return p?.turns?.length ?? 0;
  });

  const providerLabel = $derived.by(() => {
    const p = parsed?.apiProvider;
    if (!p) return "";
    return API_PROVIDERS.find((x) => x.id === p)?.name ?? p;
  });

  const formattedDate = $derived.by(() => {
    const ts = parsed?.timestamp;
    if (!ts) return "";
    return new Date(ts).toLocaleString("zh-TW", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  });
</script>

<div
  class="modal-backdrop"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget) onClose();
  }}
>
  <div
    class="api-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="import-modal-title"
    tabindex="-1"
    {@attach modal(() => onClose())}
  >
    <header class="api-modal-head">
      <div class="api-modal-title">
        <span class="api-modal-icon"><Upload /></span>
        <div>
          <div class="pane-title-main" id="import-modal-title">匯入對話</div>
          <div class="pane-title-sub">載入先前匯出的對話，檢視或繼續。</div>
        </div>
      </div>
      <button class="icon-btn" onclick={onClose} title="關閉" aria-label="關閉"
        ><X /></button
      >
    </header>

    <div class="api-modal-body">
      {#if !parsed}
        <label
          class={["drop-zone", { dragging }]}
          ondrop={onDrop}
          ondragover={onDragOver}
          ondragleave={onDragLeave}
        >
          <input
            type="file"
            accept=".json"
            onchange={onFileInput}
            class="drop-input"
          />
          <Upload />
          <div>
            <strong>選擇 JSON 檔案</strong>
            <span class="drag-hint">或拖曳到這裡</span>
          </div>
        </label>
        {#if error}
          <p class="api-error" role="alert">
            <strong>{fileName}</strong><br />{error}
          </p>
        {/if}
      {:else}
        <div class="import-preview">
          <div class="import-preview-row">
            <span class="import-label">模式</span>
            <span class="import-value">{modeLabel}</span>
          </div>
          <div class="import-preview-row">
            <span class="import-label">意見</span>
            <span class="import-value">{truncatedOpinion}</span>
          </div>
          {#if parsed.question}
            <div class="import-preview-row">
              <span class="import-label">問題</span>
              <span class="import-value"
                >{parsed.question.length > 80
                  ? parsed.question.slice(0, 80) + "…"
                  : parsed.question}</span
              >
            </div>
          {/if}
          <div class="import-preview-row">
            <span class="import-label">往返</span>
            <span class="import-value">{turnCount} 次</span>
          </div>
          {#if typeof parsed.confidence === "number"}
            <div class="import-preview-row">
              <span class="import-label">確定程度</span>
              <span class="import-value">{parsed.confidence}%</span>
            </div>
          {/if}
          {#if parsed.model || providerLabel}
            <div class="import-preview-row">
              <span class="import-label">模型</span>
              <span class="import-value"
                >{providerLabel}{parsed.model ? ` / ${parsed.model}` : ""}</span
              >
            </div>
          {/if}
          {#if formattedDate}
            <div class="import-preview-row">
              <span class="import-label">匯出時間</span>
              <span class="import-value">{formattedDate}</span>
            </div>
          {/if}
        </div>
        {#if replacesWork}
          <p class="import-warning">
            匯入會取代目前的意見、對話與草稿，還沒匯出的內容會消失。
          </p>
        {/if}
      {/if}
    </div>

    <footer class="api-modal-foot">
      {#if parsed}
        <button
          class="btn btn-ghost btn-sm"
          onclick={() => {
            parsed = null;
            error = "";
          }}
        >
          選擇其他檔案
        </button>
        <button
          class="btn btn-primary btn-sm"
          onclick={() => onImport(parsed!)}
        >
          {replacesWork ? "取代並匯入" : "匯入"}
          <ArrowRight class="btn-arrow" />
        </button>
      {:else}
        <button class="btn btn-ghost btn-sm" onclick={onClose}>取消</button>
      {/if}
    </footer>
  </div>
</div>

<style>
  @media (pointer: coarse) {
    .drop-zone .drag-hint {
      display: none;
    }
  }
  .drop-zone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    border: 2px dashed var(--rule);
    border-radius: var(--r);
    padding: 40px 20px;
    cursor: pointer;
    transition: all 0.15s;
    background: var(--paper-2);
    text-align: center;
  }
  .drop-zone:hover,
  .drop-zone.dragging {
    border-color: oklch(0.7 0.06 65);
    background: oklch(0.97 0.025 65);
  }
  .drop-zone :global(svg) {
    width: 28px;
    height: 28px;
    color: var(--ink-3);
  }
  .drop-zone strong {
    font-family: var(--sans);
    font-size: 14px;
    color: var(--ink);
  }
  .drop-zone span {
    display: block;
    font-family: var(--sans);
    font-size: 12px;
    color: var(--ink-3);
  }
  .drop-input {
    position: absolute;
    width: 0;
    height: 0;
    opacity: 0;
    pointer-events: none;
  }
  .drop-zone {
    position: relative;
  }
  .drop-zone:focus-within {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .import-warning {
    margin: 18px 0 0;
    font-family: var(--sans);
    font-size: 13px;
    line-height: 1.6;
    color: var(--danger);
  }
  .import-preview {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .import-preview-row {
    display: flex;
    gap: 12px;
    align-items: baseline;
  }
  .import-label {
    font-family: var(--sans);
    font-size: 12px;
    color: var(--ink-3);
    min-width: 80px;
    flex-shrink: 0;
  }
  .import-value {
    font-size: 14px;
    color: var(--ink);
    line-height: 1.4;
    min-width: 0;
    overflow-wrap: anywhere;
  }
</style>
