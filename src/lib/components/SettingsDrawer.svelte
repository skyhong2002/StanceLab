<script lang="ts">
  import { X, RefreshCw, Download, Upload } from "@lucide/svelte";
  import ModelSelect from "./ModelSelect.svelte";
  import {
    PERSONA_META,
    PERSONAS,
    DEFAULT_PROMPTS,
    DEFAULT_PROMPTS_EN,
    DEFAULT_STANDALONE_PROMPT,
    DEFAULT_STANDALONE_PROMPT_EN,
    type InteractionMode,
  } from "$lib/data/personas";
  import {
    API_PROVIDERS,
    DEFAULT_MODEL_BY_PROVIDER,
    settings,
    clearKey,
    resetPrompts,
    resetStandalonePrompt,
    type ApiProviderId,
  } from "$lib/stores/settings.svelte";
  import { testConnection } from "$lib/openrouter";
  import { tr } from "$lib/i18n";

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

  function promptForDisplay(kind: (typeof PERSONAS)[number]) {
    const prompt = settings.prompts[kind];
    return settings.language === "en" && prompt === DEFAULT_PROMPTS[kind]
      ? DEFAULT_PROMPTS_EN[kind]
      : prompt;
  }

  function standalonePromptForDisplay() {
    return settings.language === "en" &&
      settings.standalonePrompt === DEFAULT_STANDALONE_PROMPT
      ? DEFAULT_STANDALONE_PROMPT_EN
      : settings.standalonePrompt;
  }

  $effect(() => {
    if (open && focusApi && apiSectionEl) {
      apiSectionEl.scrollIntoView({ block: "start" });
    }
  });

  async function runTest() {
    testing = true;
    testResult = "";
    try {
      await testConnection();
      testResult = "ok";
    } catch (e: unknown) {
      testResult = e instanceof Error ? e.message : "failed";
    } finally {
      testing = false;
    }
  }

  function chooseApiProvider(id: ApiProviderId) {
    settings.apiProvider = id;
    settings.model = DEFAULT_MODEL_BY_PROVIDER[id];
    settings.apiKey = "";
    settings.demoMode = false;
    testResult = "";
  }
</script>

{#if open}
  <button
    class="drawer-backdrop"
    aria-label={tr("關閉設定", "Close settings")}
    onclick={onClose}
  ></button>
  <aside class="drawer">
    <div class="drawer-head">
      <strong style="font-family: var(--serif); font-size: 18px;"
        >{tr("研究者設定", "Researcher settings")}</strong
      >
      <button class="icon-btn" onclick={onClose}
        ><X /> {tr("關閉", "Close")}</button
      >
    </div>
    <div class="drawer-body">
      <div class="drawer-section">
        <h3>{tr("語言", "Language")}</h3>
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
          {tr(
            "切換整個介面的顯示語言。",
            "Change the language used throughout the interface.",
          )}
        </p>
        <div
          class="mode-toggle"
          role="radiogroup"
          aria-label={tr("語言", "Language")}
        >
          <button
            type="button"
            class:active={settings.language === "zh-Hant"}
            onclick={() => (settings.language = "zh-Hant")}
            role="radio"
            aria-checked={settings.language === "zh-Hant"}
          >
            <strong>繁體中文</strong>
            <span>{tr("繁體中文介面", "Traditional Chinese interface")}</span>
          </button>
          <button
            type="button"
            class:active={settings.language === "en"}
            onclick={() => (settings.language = "en")}
            role="radio"
            aria-checked={settings.language === "en"}
          >
            <strong>English</strong>
            <span>{tr("English 介面", "English interface")}</span>
          </button>
        </div>
      </div>

      <div class="drawer-section">
        <h3>{tr("互動模式", "Interaction mode")}</h3>
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
          {tr(
            "切換模式會重設目前的對話。",
            "Switching mode will reset the current conversation.",
          )}
        </p>
        <div
          class="mode-toggle"
          role="radiogroup"
          aria-label={tr("互動模式", "Interaction mode")}
        >
          <button
            type="button"
            class:active={settings.mode === "personas"}
            onclick={() => {
              if (settings.mode !== "personas") onModeChange("personas");
            }}
            role="radio"
            aria-checked={settings.mode === "personas"}
          >
            <strong>{tr("三種聲音", "Three personas")}</strong>
            <span
              >{tr("提問者、導師、對手", "Interviewer, Mentor, Opponent")}</span
            >
          </button>
          <button
            type="button"
            class:active={settings.mode === "standalone"}
            onclick={() => {
              if (settings.mode !== "standalone") onModeChange("standalone");
            }}
            role="radio"
            aria-checked={settings.mode === "standalone"}
          >
            <strong>{tr("獨立 LLM", "Standalone LLM")}</strong>
            <span>{tr("單一對話夥伴", "Single conversational partner")}</span>
          </button>
        </div>
      </div>

      <div class="drawer-section" bind:this={apiSectionEl}>
        <h3>{tr("API 存取", "API access")}</h3>
        <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
          {#if settings.apiProvider === "opencode-go"}
            {tr(
              "此 Demo 使用主機共享的 OpenCode Go 存取權限。你也可以選擇加入自己的金鑰；請求會透過此 App 轉送。",
              "This Demo is using the host's shared OpenCode Go access. You may optionally add your own key; calls are forwarded through this app.",
            )}
          {:else}
            {tr(
              "使用你自己的 Provider 金鑰。只儲存在此瀏覽器，按下清除金鑰後會移除。",
              "Bring your own provider key. Stored only in this browser. Cleared on Clear key.",
            )}
          {/if}
        </p>

        <div class="api-label">{tr("提供者", "Provider")}</div>
        <div
          class="provider-toggle"
          role="radiogroup"
          aria-label={tr("API 提供者", "API provider")}
        >
          {#each API_PROVIDERS as provider (provider.id)}
            <button
              type="button"
              class:active={settings.apiProvider === provider.id}
              onclick={() => chooseApiProvider(provider.id)}
              role="radio"
              aria-checked={settings.apiProvider === provider.id}
            >
              <strong>{provider.name}</strong>
              <span>{providerHelp(provider.id)}</span>
            </button>
          {/each}
        </div>

        <label class="api-label" for="drawer-key" style="margin-top: 14px;"
          >{keyLabel(providerMeta.id)}</label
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
          <button class="icon-btn" onclick={() => (showKey = !showKey)}>
            {showKey ? tr("隱藏", "Hide") : tr("顯示", "Show")}
          </button>
        </div>

        <label class="api-label" for="drawer-model" style="margin-top: 14px;"
          >{tr("模型", "Model")}</label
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
            disabled={(!settings.apiKey &&
              settings.apiProvider !== "opencode-go") ||
              testing}
          >
            {testing
              ? tr("測試中…", "Testing…")
              : tr("測試連線", "Test connection")}
          </button>
          <button
            class="btn btn-ghost btn-sm"
            onclick={clearKey}
            disabled={!settings.apiKey}
          >
            {tr("清除金鑰", "Clear key")}
          </button>
          <label
            class="row"
            style="gap: 8px; align-items: center; margin-left: auto;"
          >
            <input
              type="checkbox"
              checked={settings.demoMode}
              onchange={(e) => (settings.demoMode = e.currentTarget.checked)}
            />
            <span class="muted text-sans" style="font-size: 13px;"
              >{tr("Demo 模式", "Demo mode")}</span
            >
          </label>
        </div>

        {#if testResult === "ok"}
          <p class="api-success">
            ✓ {tr("連線成功。", "Connected successfully.")}
          </p>
        {:else if testResult}
          <p class="api-error">{testResult}</p>
        {/if}
      </div>

      {#if settings.mode === "personas"}
        <div class="drawer-section">
          <h3>{tr("Persona 提示詞", "Persona prompts")}</h3>
          <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
            {tr(
              "分別編輯每個 Persona 的行為；變更會套用在下一則訊息。",
              "Edit each persona's behavior independently. Changes apply on the next message.",
            )}
          </p>
          {#each PERSONAS as p (p)}
            {@const meta = PERSONA_META[p]}
            <div style="margin-bottom: 16px;">
              <div class="prompt-label">
                <strong>
                  <span
                    style="width: 10px; height: 10px; border-radius: 50%; background: var({meta.var}); display: inline-block;"
                  ></span>
                  {tr(meta.name, meta.nameEn)}
                </strong>
                <button
                  class="icon-btn"
                  onclick={() =>
                    (settings.prompts = {
                      ...settings.prompts,
                      [p]: DEFAULT_PROMPTS[p],
                    })}
                  style="font-size: 12px;"
                >
                  <RefreshCw />
                  {tr("重設", "Reset")}
                </button>
              </div>
              <textarea
                class="prompt-edit"
                value={promptForDisplay(p)}
                oninput={(e) =>
                  (settings.prompts = {
                    ...settings.prompts,
                    [p]: e.currentTarget.value,
                  })}
              ></textarea>
            </div>
          {/each}
          <button class="btn btn-ghost btn-sm" onclick={resetPrompts}>
            <RefreshCw />
            {tr("重設所有提示詞", "Reset all prompts")}
          </button>
        </div>
      {:else}
        <div class="drawer-section">
          <h3>{tr("獨立提示詞", "Standalone prompt")}</h3>
          <p class="muted text-sans" style="font-size: 13px; margin: 0 0 14px;">
            {tr(
              "編輯 LLM 的系統提示詞；變更會套用在下一則訊息。",
              "Edit the LLM's system prompt. Changes apply on the next message.",
            )}
          </p>
          <div style="margin-bottom: 16px;">
            <div class="prompt-label">
              <strong>{tr("系統提示詞", "System prompt")}</strong>
              <button
                class="icon-btn"
                onclick={resetStandalonePrompt}
                style="font-size: 12px;"
              >
                <RefreshCw />
                {tr("重設", "Reset")}
              </button>
            </div>
            <textarea
              class="prompt-edit"
              value={standalonePromptForDisplay()}
              oninput={(e) =>
                (settings.standalonePrompt = e.currentTarget.value)}
            ></textarea>
          </div>
        </div>
      {/if}

      <div class="drawer-section">
        <h3>{tr("工作階段", "Session")}</h3>
        <div class="row" style="gap: 10px; flex-wrap: wrap;">
          <button class="btn btn-ghost" onclick={onImportSession}>
            <Upload />
            {tr("匯入 JSON", "Import JSON")}
          </button>
          <button class="btn btn-ghost" onclick={onExportSession}>
            <Download />
            {tr("匯出 JSON", "Export JSON")}
          </button>
        </div>
        <p class="muted text-sans" style="font-size: 12px; margin-top: 8px;">
          {tr(
            "匯入先前的工作階段以檢視或繼續，或匯出目前的工作階段。API 金鑰永遠不會包含在檔案中。",
            "Import a previous session to review or continue, or export the current one. The API key is never included.",
          )}
        </p>
      </div>
    </div>
  </aside>
{/if}

<style>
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
