<script lang="ts">
  import { Sparkles, ArrowRight, Upload } from "@lucide/svelte";

  interface Props {
    opinion: string;
    question: string;
    questionGenerating: boolean;
    confidence: number;
    postingDestination: string;
    onOpinion: (v: string) => void;
    onQuestion: (v: string) => void;
    onConfidence: (v: number) => void;
    onPostingDestination: (v: string) => void;
    onGenerateQuestion: () => void;
    onBegin: () => void;
    onImport: () => void;
  }

  let {
    opinion,
    question,
    questionGenerating,
    confidence,
    postingDestination,
    onOpinion,
    onQuestion,
    onConfidence,
    onPostingDestination,
    onGenerateQuestion,
    onBegin,
    onImport,
  }: Props = $props();

  let textareaEl: HTMLTextAreaElement = $state()!;

  $effect(() => {
    if (!document.querySelector('[aria-modal="true"]'))
      textareaEl?.focus({ preventScroll: true });
  });

  const ready = $derived(opinion.trim().length > 0);
  const questionSet = $derived(question.trim().length > 0);
</script>

<div class="page" style="max-width: 760px;">
  <h1 class="display">你在想些什麼？</h1>
  <p class="lead" style="margin-bottom: 36px;">
    先寫下你的意見，即使它還粗糙、還沒理清也沒關係。三種不同的 AI
    聲音會協助你把它拆解開來，一個提問、一個整理、一個反駁，旁邊還有一塊草稿區供你發揮。
  </p>

  <div style="margin-bottom: 28px;">
    <div class="field-head" style="margin-bottom: 12px;">
      <h2><label for="destination">你打算發到哪裡？</label></h2>
      <span class="muted text-sans" style="font-size: 13px;">選填</span>
    </div>
    <input
      id="destination"
      type="text"
      class="field"
      placeholder="例如：部落格、臉書社團、Discord"
      value={postingDestination}
      oninput={(e) => onPostingDestination(e.currentTarget.value)}
    />
  </div>

  <div style="margin-bottom: 28px;">
    <div class="field-head">
      <h2><label for="opinion">你的意見</label></h2>
      <span class="muted text-sans" style="font-size: 13px;">必填</span>
    </div>
    <p class="muted text-sans" style="font-size: 13px; margin: 0 0 12px;">
      一句話或一段話都行，歡迎自相矛盾，把最真實的想法記錄下來就行。
    </p>
    <textarea
      id="opinion"
      bind:this={textareaEl}
      class="field"
      rows={5}
      placeholder="例如：我不認為課堂上應該禁用 AI，但我一直想到那些付不起付費版本的學生——而我對此沒有一個漂亮的答案。"
      value={opinion}
      oninput={(e) => onOpinion(e.currentTarget.value)}
    ></textarea>
    <div class="field-row">
      <span class="muted text-sans" style="font-size: 13px;">
        用你對朋友說話的方式寫下來。
      </span>
      <span class="field-counter">{opinion.length} 字</span>
    </div>
  </div>

  <div style="margin-bottom: 24px;">
    <div class="field-head">
      <h2><label for="confidence">對於這個意見你感到多肯定？</label></h2>
      <span class="muted text-sans" style="font-size: 13px;">
        我們會在最後再確認一次
      </span>
    </div>
    <input
      id="confidence"
      type="range"
      aria-valuetext={`${confidence}% 確定`}
      min="0"
      max="100"
      step="1"
      value={confidence}
      oninput={(e) => onConfidence(Number(e.currentTarget.value))}
      class="stance-slider"
      style="margin-top: 14px;"
    />
    <div class="stance-labels">
      <span>非常不確定</span>
      <span style="color: var(--ink); font-weight: 500;"
        >{confidence}% 確定</span
      >
      <span>相當確定</span>
    </div>
  </div>

  <div style="margin-bottom: 28px;">
    <div class="field-head">
      <h2><label for="question">你想討論的問題是什麼？</label></h2>
      <span class="muted text-sans" style="font-size: 13px;">選填</span>
    </div>
    <p
      id="question-help"
      class="muted text-sans"
      style="font-size: 13px; margin: 0 0 12px;"
    >
      一個能讓對話保持聚焦的問題。如果你還沒有，我們會根據你的意見草擬一個，你可以修改或替換它。
    </p>
    <div class="question-field">
      <input
        id="question"
        aria-describedby="question-help question-note"
        type="text"
        class="field"
        placeholder="例如：大學課堂應該允許使用 AI 工具嗎？"
        value={question}
        oninput={(e) => onQuestion(e.currentTarget.value)}
      />
      <button
        type="button"
        class={["q-generate", { loading: questionGenerating }]}
        onclick={onGenerateQuestion}
        disabled={!opinion.trim() || questionGenerating}
        title="根據你的意見草擬一個問題"
      >
        {#if questionGenerating}
          <span class="typing-dots small"
            ><span></span><span></span><span></span></span
          >
          產生中
        {:else}
          <Sparkles />
          {questionSet ? "重寫" : "幫我建議一個"}
        {/if}
      </button>
    </div>
    <div
      id="question-note"
      class="muted text-sans"
      style="font-size: 13px; margin-top: 8px;"
    >
      {questionSet
        ? "這個問題會固定顯示在對話上方。"
        : "想留白嗎？沒問題——你開始時我們會幫你產生一個。"}
    </div>
  </div>

  <div class="row-between start-actions">
    <button class="btn btn-ghost" onclick={onImport}>
      <Upload /> 匯入先前的對話
    </button>
    <button
      class="btn btn-primary"
      disabled={!ready || questionGenerating}
      onclick={onBegin}
    >
      {#if questionGenerating}
        正在準備問題…
      {:else}
        開始反思 <ArrowRight class="btn-arrow" />
      {/if}
    </button>
  </div>
  {#if !ready}
    <p class="muted text-sans start-hint">寫下你的意見後就能開始。</p>
  {/if}

  <section class="about text-sans" aria-labelledby="about-title">
    <h2 id="about-title">關於 StanceLab</h2>
    <p>
      StanceLab
      協助你在公開發言前，把一個粗糙的反應整理成可以討論的立場。它不替你代寫貼文，而是陪你把想法想清楚。
    </p>
    <ul>
      <li>
        <strong>提問者</strong>提出聚焦、不帶引導的問題，釐清你的意思與前提。
      </li>
      <li><strong>導師</strong>整理你的推理，並建議一個具體的強化方向。</li>
      <li>
        <strong>對手</strong>提出反對意見與邊界情況，替你的立場做壓力測試。
      </li>
    </ul>
    <p>
      有用的回應可以引用到草稿，最後匯出成文字檔；整段對話也能匯出成
      JSON，之後再匯入繼續。偏好單線對話時，也可以改用單一 AI 夥伴。
    </p>
    <p class="muted">
      沒有 API 金鑰也能用示範模式體驗完整流程；使用自己的 OpenRouter
      金鑰時，訊息會直接從你的瀏覽器送到
      OpenRouter。本站沒有資料庫：金鑰只存在你的瀏覽器，對話與草稿不會上傳到本站。
    </p>
  </section>
</div>

<style>
  .start-actions {
    margin-top: 32px;
  }
  .start-hint {
    margin: 10px 0 0;
    font-size: 13px;
    text-align: right;
  }
  .about {
    margin-top: 64px;
    padding-top: 28px;
    border-top: 1px solid var(--rule-soft);
    font-size: 14px;
    line-height: 1.7;
    color: var(--ink-2);
  }
  .about h2 {
    margin-bottom: 10px;
  }
  .about p {
    margin: 0 0 12px;
  }
  .about ul {
    margin: 0 0 12px;
    padding-left: 1.2em;
    list-style: disc;
  }
  .about strong {
    color: var(--ink);
    font-weight: 500;
    margin-right: 0.4em;
  }
</style>
