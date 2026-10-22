<script lang="ts">
  import { Key, X, ShieldCheck, ArrowRight } from "@lucide/svelte";
  import ModelSelect from "./ModelSelect.svelte";
  import {
    API_PROVIDERS,
    DEFAULT_MODEL_BY_PROVIDER,
    settings,
    type ApiProviderId,
  } from "$lib/stores/settings.svelte";
  import { tr } from "$lib/i18n";

  interface Props {
    onClose: () => void;
  }
  let { onClose }: Props = $props();

  let keyDraft = $state(settings.apiKey);
  let providerDraft = $state<ApiProviderId>(settings.apiProvider);
  let modelDraft = $state(settings.model);
  let showKey = $state(false);
  let error = $state("");
  const providerMeta = $derived(
    API_PROVIDERS.find((p) => p.id === providerDraft) ?? API_PROVIDERS[0],
  );

  function providerHelp(id: ApiProviderId) {
    return id === "openrouter"
      ? tr(
          "使用任何 OpenRouter 聊天完成模型。",
          "Use any OpenRouter chat-completions model.",
        )
      : tr(
          "使用 OpenCode Go 提供的聊天完成模型。",
          "Use chat-completions models exposed through OpenCode Go.",
        );
  }

  function keyLabel(id: ApiProviderId) {
    return id === "openrouter"
      ? tr("OpenRouter API 金鑰", "OpenRouter API key")
      : tr("OpenCode Go API 金鑰", "OpenCode Go API key");
  }

  function chooseProvider(id: ApiProviderId) {
    providerDraft = id;
    modelDraft = DEFAULT_MODEL_BY_PROVIDER[id];
    keyDraft = id === settings.apiProvider ? settings.apiKey : "";
    error = "";
  }

  function save() {
    const k = keyDraft.trim();
    if (!k && providerDraft !== "opencode-go") {
      error = tr(
        `請貼上 ${providerMeta.name} 金鑰，或使用下方的 Demo 模式。`,
        `Paste your ${providerMeta.name} key, or use demo mode below.`,
      );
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
  role="button"
  tabindex="-1"
  onclick={onClose}
  onkeydown={(e) => {
    if (e.key === "Escape") onClose();
  }}
>
  <div
    class="api-modal"
    role="dialog"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
  >
    <header class="api-modal-head">
      <div class="api-modal-title">
        <span class="api-modal-icon"><Key /></span>
        <div>
          <div class="pane-title-main">
            {tr("新增 API 金鑰", "Add an API key")}
          </div>
          <div class="pane-title-sub">
            {tr(
              "StanceLab 的三種聲音與問題產生器會使用你選擇的 Provider 呼叫模型。",
              "StanceLab's three voices and question generator use your selected provider for model calls.",
            )}
          </div>
        </div>
      </div>
      <button class="icon-btn" onclick={onClose} title={tr("關閉", "Close")}
        ><X /></button
      >
    </header>

    <div class="api-modal-body">
      <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
        {tr(
          "沒有金鑰嗎？如果你想按量付費，請選擇 OpenRouter；如果你已訂閱 Go，請選擇 OpenCode Go。",
          "Don't have a key? Choose OpenRouter for pay-as-you-go access, or OpenCode Go if you already subscribe to Go.",
        )}
      </p>

      <div class="api-label">{tr("提供者", "Provider")}</div>
      <div
        class="provider-toggle"
        role="radiogroup"
        aria-label={tr("API Provider", "API provider")}
      >
        {#each API_PROVIDERS as provider (provider.id)}
          <button
            type="button"
            class:active={providerDraft === provider.id}
            onclick={() => chooseProvider(provider.id)}
            role="radio"
            aria-checked={providerDraft === provider.id}
          >
            <strong>{provider.name}</strong>
            <span>{providerHelp(provider.id)}</span>
          </button>
        {/each}
      </div>

      <p class="muted text-sans" style="font-size: 13px; margin: 14px 0;">
        {tr("需要金鑰嗎？", "Need a key?")}
        {#if providerDraft === "openrouter"}
          <a
            href="https://openrouter.ai/keys"
            target="_blank"
            rel="noreferrer noopener"
            class="link-inline">{tr("開啟 OpenRouter", "Open OpenRouter")}</a
          >
        {:else}
          <a
            href="https://opencode.ai/zen"
            target="_blank"
            rel="noreferrer noopener"
            class="link-inline">{tr("開啟 OpenCode Go", "Open OpenCode Go")}</a
          >
        {/if}.
      </p>

      <label class="api-label" for="api-key-input"
        >{keyLabel(providerMeta.id)}</label
      >
      <div class="api-key-row">
        <input
          id="api-key-input"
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
          title={showKey ? tr("隱藏", "Hide") : tr("顯示", "Show")}
        >
          {showKey ? tr("隱藏", "Hide") : tr("顯示", "Show")}
        </button>
      </div>

      <label class="api-label" for="api-model-select" style="margin-top: 18px;"
        >{tr("模型", "Model")}</label
      >
      <ModelSelect
        id="api-model-select"
        apiProvider={providerDraft}
        value={modelDraft}
        onChange={(v) => (modelDraft = v)}
      />

      {#if error}
        <p class="api-error">{error}</p>
      {/if}

      <div class="safety" style="margin-top: 22px;">
        <ShieldCheck />
        <div>
          {#if providerDraft === "openrouter"}
            <strong
              >{tr(
                "你的金鑰會留在此瀏覽器。",
                "Your key stays in this browser.",
              )}</strong
            >
            {tr(
              "除了 OpenRouter 之外，我們不會把它傳送到其他地方。",
              "We never send it anywhere except OpenRouter.",
            )}
          {:else}
            <strong
              >{tr(
                "StanceLab 不會儲存你的金鑰。",
                "Your key is not stored by StanceLab.",
              )}</strong
            >
            {tr(
              "它只會透過此 App 轉送，因為 OpenCode Go 會阻擋瀏覽器直接請求。",
              "It is forwarded through this app only because OpenCode Go blocks browser-direct requests.",
            )}
          {/if}
        </div>
      </div>
    </div>

    <footer class="api-modal-foot">
      <button class="link-button" onclick={useDemo}>
        {tr("使用 Demo 模式（預設回應）", "Use demo mode (scripted responses)")}
      </button>
      <button class="btn btn-primary btn-sm" onclick={save}>
        {tr("儲存並繼續", "Save & continue")}
        <ArrowRight class="btn-arrow" />
      </button>
    </footer>
  </div>
</div>

<style>
  :global(.api-modal) {
    background: var(--paper);
    border: 1px solid var(--rule-soft);
    border-radius: var(--r-lg);
    box-shadow: var(--shadow-card);
    max-width: 520px;
    width: calc(100% - 32px);
    max-height: calc(100vh - 64px);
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
    padding: 12px 24px 8px;
    overflow-y: auto;
  }
  :global(.api-modal-foot) {
    display: flex;
    justify-content: space-between;
    align-items: center;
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
    text-transform: uppercase;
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
    color: oklch(0.5 0.14 25);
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
