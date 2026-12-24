<script lang="ts">
  import { Key, X, ShieldCheck, ArrowRight } from "@lucide/svelte";
  import { modal } from "$lib/dialog";
  import ModelSelect from "./ModelSelect.svelte";
  import {
    API_PROVIDERS,
    DEFAULT_MODEL_BY_PROVIDER,
    settings,
  } from "$lib/stores/settings.svelte";

  interface Props {
    onClose: () => void;
  }
  let { onClose }: Props = $props();

  let keyDraft = $state(settings.apiKey);
  const providerDraft = settings.apiProvider;
  let modelDraft = $state(settings.model);
  let showKey = $state(false);
  let error = $state("");
  let ownKey = $state(false);
  let keyEl: HTMLInputElement | undefined = $state();

  $effect(() => {
    if (ownKey) keyEl?.focus();
  });
  const providerMeta = $derived(
    API_PROVIDERS.find((p) => p.id === providerDraft) ?? API_PROVIDERS[0],
  );

  function save() {
    const k = keyDraft.trim();
    if (!k) {
      error = `請貼上你的 ${providerMeta.name} 金鑰，或返回改用示範模式。`;
      keyEl?.focus();
      return;
    }
    settings.apiProvider = providerDraft;
    settings.apiKey = k;
    settings.model =
      modelDraft.trim() || DEFAULT_MODEL_BY_PROVIDER[providerDraft];
    settings.demoMode = false;
    onClose();
  }

  function useDemo() {
    settings.demoMode = true;
    onClose();
  }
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
    aria-labelledby="api-modal-title"
    tabindex="-1"
    {@attach modal(() => onClose())}
  >
    <header class="api-modal-head">
      <div class="api-modal-title">
        <span class="api-modal-icon"><Key /></span>
        <div>
          <div class="pane-title-main" id="api-modal-title">
            {ownKey ? "設定 API 金鑰" : "選擇使用方式"}
          </div>
          <div class="pane-title-sub">
            {ownKey
              ? "金鑰用來取得 AI 的即時回應。"
              : "寫下意見，和 AI 談一談，再整理成草稿。"}
          </div>
        </div>
      </div>
      <button class="icon-btn" onclick={onClose} title="關閉" aria-label="關閉"
        ><X /></button
      >
    </header>

    {#if !ownKey}
      <div class="api-modal-body start-choices">
        <button class="start-choice" onclick={useDemo}>
          <strong>先用示範模式</strong>
          <span>不需要金鑰。回應是預先寫好的範例，適合先了解流程。</span>
        </button>
        <button class="start-choice" onclick={() => (ownKey = true)}>
          <strong>使用自己的 API 金鑰</strong>
          <span>由 AI 針對你的內容即時回應，需要 OpenRouter 金鑰。</span>
        </button>
      </div>
    {:else}
      <div class="api-modal-body">
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
          還沒有金鑰？OpenRouter 可以依用量付費，使用多種模型。
          <a
            href="https://openrouter.ai/keys"
            target="_blank"
            rel="noreferrer noopener"
            class="link-inline">前往 OpenRouter 取得金鑰</a
          >
        </p>

        <label class="api-label" for="api-key-input"
          >{providerMeta.keyLabel}</label
        >
        <div class="api-key-row">
          <input
            id="api-key-input"
            bind:this={keyEl}
            aria-invalid={!!error}
            aria-describedby={error ? "api-key-error" : undefined}
            class="field"
            type={showKey ? "text" : "password"}
            placeholder={providerMeta.keyPlaceholder}
            value={keyDraft}
            oninput={(e) => {
              keyDraft = e.currentTarget.value;
              error = "";
            }}
            autocomplete="off"
            spellcheck="false"
          />
          <button
            class="icon-btn"
            onclick={() => (showKey = !showKey)}
            aria-label={showKey ? "隱藏金鑰" : "顯示金鑰"}
          >
            {showKey ? "隱藏" : "顯示"}
          </button>
        </div>

        {#if error}
          <p class="api-error" id="api-key-error" role="alert">{error}</p>
        {/if}

        <label
          class="api-label"
          for="api-model-select"
          style="margin-top: 18px;">模型</label
        >
        <ModelSelect
          id="api-model-select"
          apiProvider={providerDraft}
          value={modelDraft}
          onChange={(v) => (modelDraft = v)}
        />

        <div class="safety" style="margin-top: 22px;">
          <ShieldCheck />
          <div>
            <strong>金鑰只存在這個瀏覽器。</strong>除了
            OpenRouter，不會送到其他地方。
          </div>
        </div>
      </div>

      <footer class="api-modal-foot">
        <button class="btn btn-ghost btn-sm" onclick={() => (ownKey = false)}>
          返回
        </button>
        <button class="btn btn-primary btn-sm" onclick={save}>
          儲存並繼續 <ArrowRight class="btn-arrow" />
        </button>
      </footer>
    {/if}
  </div>
</div>

<style>
  .start-choices {
    display: grid;
    gap: 12px;
    padding-bottom: 24px;
  }
  .start-choice {
    display: grid;
    gap: 4px;
    padding: 18px;
    text-align: left;
    background: var(--paper);
    border: 1px solid var(--rule);
    border-radius: var(--r);
    font-family: var(--sans);
    color: var(--ink-2);
    transition: all 0.15s;
  }
  .start-choice:hover {
    background: oklch(0.97 0.025 65);
    border-color: oklch(0.78 0.05 65);
  }
  .start-choice strong {
    font-size: 16px;
    font-weight: 600;
    color: var(--ink);
  }
  .start-choice span {
    font-size: 14px;
    line-height: 1.55;
  }
  :global(.api-modal) {
    background: var(--paper);
    border: 1px solid var(--rule-soft);
    border-radius: var(--r-lg);
    box-shadow: var(--shadow-card);
    max-width: 520px;
    width: 100%;
    max-height: calc(100dvh - 80px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  :global(.api-modal-head) {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding: 24px 24px 12px;
  }
  :global(.api-modal-title) {
    display: flex;
    gap: 14px;
    align-items: center;
  }
  :global(.api-modal-icon) {
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--paper-3);
    color: var(--ink-2);
  }
  :global(.api-modal-icon svg) {
    width: 18px;
    height: 18px;
  }
  :global(.api-modal-body) {
    padding: 12px 24px 20px;
    overflow-y: auto;
  }
  :global(.api-modal-foot) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 18px 24px 22px;
    border-top: 1px solid var(--rule-soft);
    background: var(--paper-2);
  }
  :global(.api-label) {
    display: block;
    font-family: var(--sans);
    font-size: 12px;
    letter-spacing: 0.08em;
    color: var(--ink-3);
    margin: 0 0 6px;
  }
  :global(.api-key-row) {
    display: flex;
    gap: 8px;
  }
  :global(.api-key-row .field) {
    flex: 1;
  }
  :global(.api-error) {
    color: var(--danger);
    font-family: var(--sans);
    font-size: 13px;
    margin: 10px 0 0;
  }
  :global(.link-inline) {
    color: var(--ink);
    text-decoration: underline;
    text-decoration-color: var(--rule);
    text-underline-offset: 3px;
  }
  :global(.link-button) {
    background: none;
    border: 0;
    color: var(--ink-2);
    font-family: var(--sans);
    font-size: 13px;
    text-decoration: underline;
    text-decoration-color: var(--rule);
    text-underline-offset: 3px;
    cursor: pointer;
    padding: 6px 0;
  }
  :global(.link-button:hover) {
    color: var(--ink);
  }
</style>
