<script lang="ts">
  import { X, RefreshCw, Download, Upload } from "@lucide/svelte";
  import ModelSelect from "./ModelSelect.svelte";
  import {
    PERSONA_META,
    PERSONAS,
    DEFAULT_PROMPTS,
    DEFAULT_STANDALONE_PROMPT,
    type InteractionMode,
  } from "$lib/data/personas";
  import {
    API_PROVIDERS,
    settings,
    clearKey,
    resetPrompts,
    resetStandalonePrompt,
  } from "$lib/stores/settings.svelte";
  import { describeError, explainError, testConnection } from "$lib/openrouter";
  import { modal } from "$lib/dialog";
  import ConfirmDialog from "./ConfirmDialog.svelte";

  interface Props {
    open: boolean;
    focusApi?: boolean;
    onClose: () => void;
    onExportSession: () => void;
    onImportSession: () => void;
    onModeChange: (mode: InteractionMode) => void;
  }
  let {
    open,
    focusApi = false,
    onClose,
    onExportSession,
    onImportSession,
    onModeChange,
  }: Props = $props();

  let showKey = $state(false);
  let testing = $state(false);
  let testResult = $state<"" | "ok" | string>("");
  let apiSectionEl: HTMLElement | undefined = $state();
  const providerMeta = $derived(
    API_PROVIDERS.find((p) => p.id === settings.apiProvider) ??
      API_PROVIDERS[0],
  );

  $effect(() => {
    if (open && focusApi && apiSectionEl) {
      apiSectionEl.scrollIntoView({ block: "start" });
    }
  });

  // Edited prompts are study conditions: never discard them on a single click.
  let pendingReset = $state<{ what: string; run: () => void } | null>(null);
  const promptsEdited = $derived(
    PERSONAS.some((p) => settings.prompts[p] !== DEFAULT_PROMPTS[p]),
  );

  async function runTest() {
    testing = true;
    testResult = "";
    try {
      await testConnection();
      testResult = "ok";
    } catch (e: unknown) {
      testResult = describeError(e);
    } finally {
      testing = false;
    }
  }
</script>

{#if open}
  <button
    class="drawer-backdrop"
    aria-label="關閉設定"
    tabindex="-1"
    onclick={onClose}
  ></button>
  <div
    class="drawer"
    role="dialog"
    aria-modal="true"
    aria-labelledby="drawer-title"
    tabindex="-1"
    {@attach modal(() => onClose())}
  >
    <div class="drawer-head">
      <strong
        id="drawer-title"
        style="font-family: var(--serif); font-size: 18px;">研究者設定</strong
      >
      <button class="icon-btn" onclick={onClose}><X /> 關閉</button>
    </div>
    <div class="drawer-body">
      <div class="drawer-section">
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 18px;">
          變更會自動儲存在這個瀏覽器。
        </p>
        <h3>互動模式</h3>
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
          切換模式會清除目前的對話。
        </p>
        <div class="mode-toggle" role="group" aria-label="互動模式">
          <button
            type="button"
            class:active={settings.mode === "personas"}
            onclick={() => {
              if (settings.mode !== "personas") onModeChange("personas");
            }}
            aria-pressed={settings.mode === "personas"}
          >
            <strong>三種聲音</strong>
            <span>提問者、導師、對手同時回應</span>
          </button>
          <button
            type="button"
            class:active={settings.mode === "standalone"}
            onclick={() => {
              if (settings.mode !== "standalone") onModeChange("standalone");
            }}
            aria-pressed={settings.mode === "standalone"}
          >
            <strong>單一 LLM</strong>
            <span>只有一位對話夥伴</span>
          </button>
        </div>
      </div>

      <div class="drawer-section" bind:this={apiSectionEl}>
        <h3>API 金鑰與模型</h3>
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
          使用你自己的金鑰。金鑰只存在這個瀏覽器，按「清除金鑰」就會移除。
        </p>

        <label class="demo-switch">
          <input
            type="checkbox"
            checked={settings.demoMode}
            onchange={(e) => (settings.demoMode = e.currentTarget.checked)}
          />
          <span>
            <strong>示範模式</strong>
            {settings.demoMode
              ? "開啟中：使用預先寫好的回應，不會用到下方的金鑰與模型。"
              : "關閉中：由下方的模型即時回應。"}
          </span>
        </label>

        <label class="api-label" for="drawer-key">{providerMeta.keyLabel}</label
        >
        <div class="api-key-row">
          <input
            id="drawer-key"
            class="field"
            type={showKey ? "text" : "password"}
            placeholder={providerMeta.keyPlaceholder}
            value={settings.apiKey}
            oninput={(e) => {
              settings.apiKey = e.currentTarget.value;
              settings.demoMode = false;
              testResult = "";
            }}
            autocomplete="off"
            spellcheck="false"
          />
          <button
            class="icon-btn"
            aria-label={showKey ? "隱藏金鑰" : "顯示金鑰"}
            onclick={() => (showKey = !showKey)}
          >
            {showKey ? "隱藏" : "顯示"}
          </button>
        </div>

        <label class="api-label" for="drawer-model" style="margin-top: 14px;"
          >模型</label
        >
        <ModelSelect
          id="drawer-model"
          apiProvider={settings.apiProvider}
          value={settings.model}
          onChange={(v) => (settings.model = v)}
        />

        <div class="row" style="gap: 8px; margin-top: 14px;">
          <button
            class="btn btn-ghost btn-sm"
            onclick={runTest}
            disabled={!settings.apiKey || testing}
          >
            {testing ? "測試中…" : "測試連線"}
          </button>
          <button
            class="btn btn-ghost btn-sm"
            onclick={clearKey}
            disabled={!settings.apiKey}
          >
            清除金鑰
          </button>
        </div>

        {#if testResult === "ok"}
          <p class="api-success" role="status">✓ 連線成功。</p>
        {:else if testResult}
          <p class="api-error" role="alert">
            {explainError(testResult)}<br /><small>{testResult}</small>
          </p>
        {/if}
      </div>

      {#if settings.mode === "personas"}
        <div class="drawer-section">
          <h3>角色提示詞</h3>
          <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
            分別調整每個角色的行為，從下一則訊息開始生效。
          </p>
          {#each PERSONAS as p (p)}
            {@const meta = PERSONA_META[p]}
            <div style="margin-bottom: 16px;">
              <div class="prompt-label">
                <strong>
                  <span
                    style="width: 10px; height: 10px; border-radius: 50%; background: var({meta.var}); display: inline-block;"
                  ></span>
                  {meta.name}
                </strong>
                <button
                  class="icon-btn"
                  disabled={settings.prompts[p] === DEFAULT_PROMPTS[p]}
                  aria-label={`還原${meta.name}的提示詞`}
                  onclick={() =>
                    (pendingReset = {
                      what: `${meta.name}的提示詞`,
                      run: () =>
                        (settings.prompts = {
                          ...settings.prompts,
                          [p]: DEFAULT_PROMPTS[p],
                        }),
                    })}
                  style="font-size: 12px;"
                >
                  <RefreshCw /> 還原預設
                </button>
              </div>
              <textarea
                class="prompt-edit"
                aria-label={`${meta.name}的提示詞`}
                value={settings.prompts[p]}
                oninput={(e) =>
                  (settings.prompts = {
                    ...settings.prompts,
                    [p]: e.currentTarget.value,
                  })}
              ></textarea>
            </div>
          {/each}
          <button
            class="btn btn-ghost btn-sm"
            disabled={!promptsEdited}
            onclick={() =>
              (pendingReset = { what: "全部提示詞", run: resetPrompts })}
          >
            <RefreshCw /> 全部還原預設
          </button>
        </div>
      {:else}
        <div class="drawer-section">
          <h3>單一 LLM 提示詞</h3>
          <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
            調整 LLM 的系統提示詞，從下一則訊息開始生效。
          </p>
          <div style="margin-bottom: 16px;">
            <div class="prompt-label">
              <strong>系統提示詞</strong>
              <button
                class="icon-btn"
                disabled={settings.standalonePrompt ===
                  DEFAULT_STANDALONE_PROMPT}
                onclick={() =>
                  (pendingReset = {
                    what: "系統提示詞",
                    run: resetStandalonePrompt,
                  })}
                style="font-size: 12px;"
              >
                <RefreshCw /> 還原預設
              </button>
            </div>
            <textarea
              class="prompt-edit"
              aria-label="系統提示詞"
              value={settings.standalonePrompt}
              oninput={(e) =>
                (settings.standalonePrompt = e.currentTarget.value)}
            ></textarea>
          </div>
        </div>
      {/if}

      <div class="drawer-section">
        <h3>對話紀錄</h3>
        <div class="row" style="gap: 10px; flex-wrap: wrap;">
          <button class="btn btn-ghost" onclick={onImportSession}>
            <Upload /> 匯入 JSON
          </button>
          <button class="btn btn-ghost" onclick={onExportSession}>
            <Download /> 匯出 JSON
          </button>
        </div>
        <p class="muted text-sans" style="font-size: 12px; margin-top: 8px;">
          匯入先前的對話來檢視或繼續，或匯出目前的對話。匯出檔不含 API 金鑰。
        </p>
      </div>
    </div>
  </div>
{/if}

{#if open && pendingReset}
  <ConfirmDialog
    title={`要還原${pendingReset.what}嗎？`}
    body="你修改過的內容會換回預設值，無法復原。"
    confirmLabel="還原預設"
    onCancel={() => (pendingReset = null)}
    onConfirm={() => {
      pendingReset?.run();
      pendingReset = null;
    }}
  />
{/if}

<style>
  .demo-switch {
    display: flex;
    gap: 12px;
    margin-bottom: 18px;
    padding: 12px 14px;
    border: 1px solid var(--rule);
    border-radius: var(--r-sm);
    font-family: var(--sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--ink-2);
    cursor: pointer;
  }
  .demo-switch input {
    flex-shrink: 0;
    margin: 2px 0 0;
  }
  .demo-switch strong {
    display: block;
    color: var(--ink);
  }
  :global(.drawer-backdrop) {
    appearance: none;
    border: 0;
    padding: 0;
    cursor: default;
  }
  :global(.api-success) {
    color: oklch(0.5 0.12 150);
    font-family: var(--sans);
    font-size: 13px;
    margin: 10px 0 0;
  }
</style>
