<script lang="ts">
  import { ArrowRight, X } from "@lucide/svelte";
  import { tr } from "$lib/i18n";
  import { settings, type Language } from "$lib/stores/settings.svelte";

  interface Props {
    onClose: () => void;
  }

  let { onClose }: Props = $props();

  function chooseLanguage(language: Language) {
    settings.language = language;
  }
</script>

<div
  class="welcome-backdrop"
  role="button"
  tabindex="-1"
  onclick={onClose}
  onkeydown={(e) => {
    if (e.key === "Escape") onClose();
  }}
>
  <div
    class="welcome-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="welcome-title"
    tabindex="-1"
    onclick={(e) => e.stopPropagation()}
    onkeydown={(e) => e.stopPropagation()}
  >
    <header class="welcome-head">
      <div>
        <p class="welcome-eyebrow">
          {tr("首次使用說明", "Welcome to StanceLab")}
        </p>
        <h2 id="welcome-title">TAICHI · StanceLab</h2>
      </div>
      <button
        class="icon-btn"
        onclick={onClose}
        title={tr("關閉", "Close")}
        aria-label={tr("關閉", "Close")}
      >
        <X />
      </button>
    </header>

    <div
      class="welcome-language"
      role="radiogroup"
      aria-label={tr("語言", "Language")}
    >
      <button
        type="button"
        class:active={settings.language === "zh-Hant"}
        role="radio"
        aria-checked={settings.language === "zh-Hant"}
        onclick={() => chooseLanguage("zh-Hant")}
      >
        繁體中文
      </button>
      <button
        type="button"
        class:active={settings.language === "en"}
        role="radio"
        aria-checked={settings.language === "en"}
        onclick={() => chooseLanguage("en")}
      >
        English
      </button>
    </div>

    {#if settings.language === "zh-Hant"}
      <div class="welcome-copy">
        <p class="welcome-greeting">
          嗨你好！我是<a
            class="link-inline"
            href="https://skyhong.tw"
            target="_blank"
            rel="noreferrer noopener">洪軾凱</a
          >。
        </p>
        <p>
          這是專為 TAICHI 部署的頁面，讓所有人都能方便地使用我們開發的
          StanceLab。
        </p>
        <div class="welcome-note">
          <p>
            <strong>使用前請注意：</strong>在操作 StanceLab
            時，語言模型會使用前幾天更新的 DeepSeek V4 Flash，並以我訂閱的
            OpenCode Go 作為 Provider，透過其 API Key 進行連線。
          </p>
        </div>
        <p>
          非常建議使用語音轉文字輸入，讓打字更快一點，也更有 brain dump
          （把腦中想法直接倒出來）的感覺。
        </p>
        <p class="welcome-signoff">Happy Thinking!</p>
        <p class="welcome-resources">
          {tr("歡迎參考我們的 ", "You are also welcome to explore our ")}
          <a
            class="link-inline"
            href="https://skyhong2002.github.io/StanceLab-Docs/deliverables/TAICHI-poster/main.pdf"
            target="_blank"
            rel="noreferrer noopener">Poster</a
          >
          {tr(" 與 ", " and ")}
          <a
            class="link-inline"
            href="https://skyhong2002.github.io/StanceLab-Docs/deliverables/milestone_6_final_presentation/StanceLab.html"
            target="_blank"
            rel="noreferrer noopener">Presentation</a
          >
          {tr("，以及透過 ", ", and connect with us at ")}
          <a class="link-inline" href="mailto:sky.cs14@nycu.edu.tw"
            >sky.cs14@nycu.edu.tw</a
          >{tr("交流！", "!")}
        </p>
      </div>
      <button class="btn btn-primary welcome-action" onclick={onClose}>
        開始使用 StanceLab <ArrowRight class="btn-arrow" />
      </button>
    {:else}
      <div class="welcome-copy">
        <p class="welcome-greeting">
          Hi! I’m <a
            class="link-inline"
            href="https://skyhong.tw"
            target="_blank"
            rel="noreferrer noopener">Sky Shih-Kai Hong</a
          >.
        </p>
        <p>
          This page is deployed especially for TAICHI, so everyone can easily
          use the StanceLab we developed.
        </p>
        <div class="welcome-note">
          <p>
            <strong>Before you begin:</strong> while using StanceLab, the language
            model will use the recently updated DeepSeek V4 Flash model, with OpenCode
            Go as the provider, accessed through the API key included with my subscription.
          </p>
        </div>
        <p>
          We highly recommend using voice-to-text input to type faster and
          capture your thoughts in a brain-dump style.
        </p>
        <p class="welcome-signoff">Happy Thinking!</p>
        <p class="welcome-resources">
          {tr("歡迎參考我們的 ", "You are also welcome to explore our ")}
          <a
            class="link-inline"
            href="https://skyhong2002.github.io/StanceLab-Docs/deliverables/TAICHI-poster/main.pdf"
            target="_blank"
            rel="noreferrer noopener">Poster</a
          >
          {tr(" 與 ", " and ")}
          <a
            class="link-inline"
            href="https://skyhong2002.github.io/StanceLab-Docs/deliverables/milestone_6_final_presentation/StanceLab.html"
            target="_blank"
            rel="noreferrer noopener">Presentation</a
          >
          {tr("，以及透過 ", ", and connect with us at ")}
          <a class="link-inline" href="mailto:sky.cs14@nycu.edu.tw"
            >sky.cs14@nycu.edu.tw</a
          >{tr("交流！", "!")}
        </p>
      </div>
      <button class="btn btn-primary welcome-action" onclick={onClose}>
        Start using StanceLab <ArrowRight class="btn-arrow" />
      </button>
    {/if}
  </div>
</div>

<style>
  .welcome-backdrop {
    position: fixed;
    inset: 0;
    z-index: 120;
    display: grid;
    place-items: center;
    padding: 20px;
    overflow-y: auto;
    background: oklch(0.2 0.01 70 / 0.46);
    backdrop-filter: blur(5px);
    animation: fadeUp 0.25s ease;
  }

  .welcome-modal {
    width: min(560px, 100%);
    max-height: calc(100vh - 40px);
    overflow-y: auto;
    background: var(--paper);
    border: 1px solid var(--rule);
    border-radius: var(--r-lg);
    box-shadow: 0 30px 80px -30px oklch(0.2 0.02 70 / 0.55);
    padding: 28px;
  }

  .welcome-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 18px;
  }

  .welcome-head h2 {
    margin: 0;
    font-size: clamp(25px, 5vw, 32px);
    font-weight: 400;
  }

  .welcome-eyebrow {
    margin: 0 0 8px;
    color: var(--ink-3);
    font-family: var(--sans);
    font-size: 11px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .welcome-language {
    display: inline-flex;
    gap: 3px;
    margin: 24px 0 20px;
    padding: 3px;
    border: 1px solid var(--rule);
    border-radius: 999px;
    background: var(--paper-2);
    font-family: var(--sans);
  }

  .welcome-language button {
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink-3);
    padding: 7px 13px;
    font-size: 12px;
    transition:
      background 0.15s,
      color 0.15s,
      box-shadow 0.15s;
  }

  .welcome-language button:hover {
    color: var(--ink);
  }

  .welcome-language button.active {
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--shadow-soft);
  }

  .welcome-copy {
    color: var(--ink-2);
    font-size: 17px;
    line-height: 1.7;
  }

  .welcome-copy p {
    margin: 0 0 16px;
  }

  .welcome-copy .welcome-greeting {
    color: var(--ink);
    font-size: 21px;
    line-height: 1.35;
  }

  .welcome-note {
    margin: 22px 0;
    padding: 16px 18px;
    border: 1px solid oklch(0.86 0.04 65);
    border-radius: var(--r);
    background: oklch(0.96 0.025 65);
  }

  .welcome-note p {
    margin: 0;
  }

  .welcome-note strong {
    color: var(--ink);
  }

  .welcome-signoff {
    color: var(--ink);
    font-family: var(--sans);
    font-size: 14px;
    letter-spacing: 0.04em;
  }

  .welcome-resources {
    margin-top: 20px;
    color: var(--ink-2);
    font-family: var(--sans);
    font-size: 13px;
    line-height: 1.65;
  }

  .welcome-action {
    width: 100%;
    justify-content: center;
    margin-top: 8px;
  }

  @media (max-width: 560px) {
    .welcome-backdrop {
      padding: 12px;
    }

    .welcome-modal {
      max-height: calc(100vh - 24px);
      padding: 22px;
    }

    .welcome-copy {
      font-size: 16px;
    }
  }
</style>
