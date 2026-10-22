<script lang="ts">
  import { Sparkles, ArrowRight, Upload } from "@lucide/svelte";
  import { tr } from "$lib/i18n";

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
    textareaEl?.focus();
  });

  const ready = $derived(opinion.trim().length > 0);
  const questionSet = $derived(question.trim().length > 0);
</script>

<div class="page" style="max-width: 760px;">
  <h1 class="display">
    {tr("你在想些什麼？", "What are you thinking about?")}
  </h1>
  <p class="lead" style="margin-bottom: 36px;">
    {tr(
      "先寫下你的意見，即使它還粗糙、還沒理清也沒關係。三種不同的 AI 聲音會協助你把它拆解開來，一個提問、一個整理、一個反駁，旁邊還有一塊記事本供你發揮。",
      "Write down your opinion, even if it is rough or unresolved. Three different AI voices will help you unpack it—one asks questions, one organizes, and one challenges you. There is also a notepad for you to work in.",
    )}
  </p>

  <div style="margin-bottom: 28px;">
    <div class="field-head">
      <h2>{tr("你打算發到哪裡？", "Where do you plan to share it?")}</h2>
      <span class="muted text-sans" style="font-size: 12px;"
        >{tr("選填", "Optional")}</span
      >
    </div>
    <p class="muted text-sans" style="font-size: 13px; margin: 0 0 12px;">
      {tr(
        "你計畫把這篇內容發到哪個平台？",
        "Which platform are you planning to post this on?",
      )}
    </p>
    <input
      type="text"
      class="field"
      placeholder={tr(
        "例如：你的部落格、朋友們的 Facebook Group、或你的 Discord 伺服器",
        "e.g. your blog, a Facebook Group for friends, or your Discord server",
      )}
      value={postingDestination}
      oninput={(e) => onPostingDestination(e.currentTarget.value)}
    />
  </div>

  <div style="margin-bottom: 28px;">
    <div class="field-head">
      <h2>{tr("你的意見", "Your opinion")}</h2>
      <span class="muted text-sans" style="font-size: 12px;"
        >{tr("必填", "Required")}</span
      >
    </div>
    <p class="muted text-sans" style="font-size: 13px; margin: 0 0 12px;">
      {tr(
        "一句話或一段話都行，歡迎自相矛盾，把最真實的想法記錄下來就行。",
        "A sentence or a paragraph is fine. Contradictions are welcome—just capture what you really think.",
      )}
    </p>
    <textarea
      bind:this={textareaEl}
      class="field"
      rows={5}
      placeholder={tr(
        "例如：我不認為課堂上應該禁用 AI，但我一直想到那些付不起付費版本的學生——而我對此沒有一個漂亮的答案。",
        "e.g. I don't think AI should be banned in classrooms, but I keep thinking about students who can't afford paid versions—and I don't have a neat answer for that.",
      )}
      value={opinion}
      oninput={(e) => onOpinion(e.currentTarget.value)}
    ></textarea>
    <div class="field-row">
      <span class="muted text-sans" style="font-size: 12px;">
        {tr(
          "用你對朋友說話的方式寫下來。",
          "Write as if you were talking to a friend.",
        )}
      </span>
      <span class="field-counter"
        >{opinion.length}{tr(" 字", " characters")}</span
      >
    </div>
  </div>

  <div style="margin-bottom: 24px;">
    <div class="field-head">
      <h2>
        {tr(
          "對於這個意見你感到多肯定？",
          "How certain are you about this opinion?",
        )}
      </h2>
      <span class="muted text-sans" style="font-size: 12px;">
        {tr("我們會在最後再確認一次", "We will check again at the end")}
      </span>
    </div>
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      value={confidence}
      oninput={(e) => onConfidence(Number(e.currentTarget.value))}
      class="stance-slider"
      style="margin-top: 14px;"
    />
    <div class="stance-labels">
      <span>{tr("非常不確定", "Very uncertain")}</span>
      <span style="color: var(--ink); font-weight: 500;"
        >{confidence}% {tr("確定", "certain")}</span
      >
      <span>{tr("相當確定", "Quite certain")}</span>
    </div>
  </div>

  <div style="margin-bottom: 28px;">
    <div class="field-head">
      <h2>
        {tr("你想討論的問題是什麼？", "What question do you want to explore?")}
      </h2>
      <span class="muted text-sans" style="font-size: 12px;">
        {tr(
          "選填 · 若你略過，我們會幫你建議一個",
          "Optional · If you skip this, we will suggest one for you",
        )}
      </span>
    </div>
    <p class="muted text-sans" style="font-size: 13px; margin: 0 0 12px;">
      {tr(
        "一個能讓對話保持聚焦的問題。如果你還沒有，我們會根據你的意見草擬一個，你可以修改或替換它。",
        "A question to keep the conversation focused. If you do not have one yet, we will draft one from your opinion for you to edit or replace.",
      )}
    </p>
    <div class="question-field">
      <input
        type="text"
        class="field"
        placeholder={tr(
          "例如：大學課堂應該允許使用 AI 工具嗎？",
          "e.g. Should universities allow AI tools in class?",
        )}
        value={question}
        oninput={(e) => onQuestion(e.currentTarget.value)}
      />
      <button
        type="button"
        class={["q-generate", { loading: questionGenerating }]}
        onclick={onGenerateQuestion}
        disabled={!opinion.trim() || questionGenerating}
        title={tr(
          "根據你的意見草擬一個問題",
          "Draft a question from your opinion",
        )}
      >
        {#if questionGenerating}
          <span class="typing-dots small"
            ><span></span><span></span><span></span></span
          >
          {tr("建議中…", "Suggesting…")}
        {:else}
          <Sparkles />
          {questionSet
            ? tr("重寫", "Rewrite")
            : tr("幫我建議一個", "Suggest one")}
        {/if}
      </button>
    </div>
    <div class="muted text-sans" style="font-size: 12px; margin-top: 8px;">
      {questionSet
        ? tr(
            "這會放在對話上方，作為你的定錨。",
            "This will sit above the conversation as your anchor.",
          )
        : tr(
            "想留白嗎？沒問題——你開始時我們會幫你產生一個。",
            "Want to leave it blank? No problem—we will generate one when you begin.",
          )}
    </div>
  </div>

  <div class="row-between" style="margin-top: 32px;">
    <button
      class="btn btn-ghost"
      onclick={onImport}
      title={tr("匯入先前的工作階段", "Import a previous session")}
    >
      <Upload />
      {tr("匯入工作階段", "Import session")}
    </button>
    <button
      class="btn btn-primary"
      disabled={!ready}
      onclick={onBegin}
      title={ready
        ? ""
        : tr("請先寫下你的意見", "Write down your opinion first")}
    >
      {tr("開始反思", "Start reflecting")}
      <ArrowRight class="btn-arrow" />
    </button>
  </div>
</div>
