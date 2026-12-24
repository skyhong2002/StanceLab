<script lang="ts">
  import {
    MessageSquare,
    Maximize2,
    Minimize2,
    Sparkles,
    ArrowRight,
    RefreshCw,
  } from "@lucide/svelte";
  import PersonaCard from "./PersonaCard.svelte";
  import StandaloneMessage from "./StandaloneMessage.svelte";
  import QuestionBanner from "./QuestionBanner.svelte";
  import {
    PERSONAS,
    type InteractionMode,
    type PersonaKind,
    type Turn,
  } from "$lib/data/personas";

  interface Props {
    mode: InteractionMode;
    scripted: boolean;
    onSetKey: () => void;
    question: string;
    onQuestion: (v: string) => void;
    turns: Turn[];
    currentInput: string;
    onCurrentInput: (v: string) => void;
    onSend: () => void;
    isThinking: boolean;
    onUseAsFollowUp: (p: PersonaKind | null, body: string) => void;
    onQuoteToNotepad: (p: PersonaKind | null, body: string) => void;
    onRetry: (idx: number, p: PersonaKind) => void;
    onRetryStandalone: (idx: number) => void;
    expandedPersona: { t: number; p: PersonaKind } | null;
    onExpandPersona: (v: { t: number; p: PersonaKind } | null) => void;
    isFullscreen: boolean;
    onToggleFullscreen: () => void;
    composerRef: (el: HTMLTextAreaElement | null) => void;
  }

  let {
    mode,
    scripted,
    onSetKey,
    question,
    onQuestion,
    turns,
    currentInput,
    onCurrentInput,
    onSend,
    isThinking,
    onUseAsFollowUp,
    onQuoteToNotepad,
    onRetry,
    onRetryStandalone,
    expandedPersona,
    onExpandPersona,
    isFullscreen,
    onToggleFullscreen,
    composerRef,
  }: Props = $props();

  let bodyEl: HTMLElement | undefined = $state();
  let composerEl: HTMLTextAreaElement | undefined = $state();
  const modKey = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "")
    ? "⌘"
    : "Ctrl";
  let collapsedMap = $state<Record<string, boolean>>({});

  $effect(() => {
    composerRef(composerEl ?? null);
  });

  // Bring a new turn to the top so it is read from its beginning, and stop
  // moving the page as soon as the reader scrolls on their own.
  let following = false;
  let seenTurns = 0;

  $effect(() => {
    const last = turns.at(-1);
    void (mode === "personas"
      ? PERSONAS.map((p) => last?.responses?.[p] ?? "").join("")
      : last?.standaloneResponse);
    void isThinking;
    if (turns.length !== seenTurns) {
      following = turns.length > seenTurns;
      seenTurns = turns.length;
    }
    const block = bodyEl?.querySelector<HTMLElement>(
      ".turn-block:last-of-type",
    );
    if (!bodyEl || !block || !following) return;
    // In a short pane the reply matters more than re-reading your own words.
    const target =
      bodyEl.clientHeight < 560
        ? (block.querySelector(".persona-grid, .standalone-grid") ?? block)
        : block;
    const top =
      bodyEl.scrollTop +
      target.getBoundingClientRect().top -
      bodyEl.getBoundingClientRect().top -
      18;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    bodyEl.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  });

  // Grow the composer with its content, up to the CSS max-height.
  function fitComposer() {
    if (!composerEl?.clientWidth) return; // hidden: nothing to measure
    composerEl.style.height = "auto";
    composerEl.style.height = `${composerEl.scrollHeight}px`;
  }
  $effect(() => {
    void currentInput;
    fitComposer();
  });
  $effect(() => {
    if (!bodyEl) return;
    const observer = new ResizeObserver(fitComposer);
    observer.observe(bodyEl);
    return () => observer.disconnect();
  });

  function isCollapsed(i: number, p: PersonaKind) {
    return !!collapsedMap[`${i}-${p}`];
  }
  function toggleCollapse(i: number, p: PersonaKind) {
    const key = `${i}-${p}`;
    collapsedMap = { ...collapsedMap, [key]: !collapsedMap[key] };
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (currentInput.trim() && !isThinking) onSend();
    }
  }

  const completedExchanges = $derived(
    turns.filter((t) =>
      mode === "personas"
        ? PERSONAS.some((p) => t.responses?.[p]) && !t.streaming?.length
        : !!t.standaloneResponse && !t.standaloneStreaming,
    ).length,
  );
</script>

<section class={["pane", "pane-convo", { fullscreen: isFullscreen }]}>
  <header class="pane-head">
    <div class="pane-title">
      <span class="pane-title-icon"><MessageSquare /></span>
      <div>
        <div class="pane-title-main">
          {mode === "personas" ? "三種聲音" : "對話"}
        </div>
        <div class="pane-title-sub">
          {completedExchanges} 次往返
        </div>
      </div>
    </div>
    <div class="pane-actions">
      <button
        class="mini-btn"
        onclick={onToggleFullscreen}
        title={isFullscreen ? "恢復分割檢視" : "將此面板全螢幕"}
        aria-label={isFullscreen ? "恢復分割檢視" : "將對話面板全螢幕"}
      >
        {#if isFullscreen}<Minimize2 />{:else}<Maximize2 />{/if}
      </button>
    </div>
  </header>

  <QuestionBanner {question} {onQuestion} />

  {#if scripted}
    <p class="demo-note">
      <span>示範模式：回應是預先寫好的範例</span>
      <button class="link-button" onclick={onSetKey}>設定金鑰</button>
    </p>
  {/if}

  <div
    class="pane-body"
    bind:this={bodyEl}
    onpointerdown={() => (following = false)}
    onwheel={() => (following = false)}
    ontouchmove={() => (following = false)}
    onkeydown={() => (following = false)}
    role="presentation"
  >
    {#if turns.length === 0 && !isThinking}
      <div class="empty-convo">
        <div class="empty-convo-mark"><Sparkles /></div>
        {#if mode === "personas"}
          <h3>準備好了就開始。</h3>
          <p>
            你的意見已經在下方的輸入框裡了。修改它，或直接送出——三種聲音會同時回應。
          </p>
        {:else}
          <h3>準備好了就開始。</h3>
          <p>
            你的意見已經在下方的輸入框裡了。修改它，或直接送出——對話夥伴會回應你。
          </p>
        {/if}
      </div>
    {/if}

    {#each turns as turn, idx (idx)}
      <div class="turn-block">
        <div class="turn-user">
          <span class="turn-user-label">你寫的</span>{turn.user}
        </div>
        {#if mode === "personas"}
          {@const failed = PERSONAS.filter((p) => turn.errors?.[p])}
          {#if failed.length > 1}
            <button
              class="btn btn-ghost btn-sm retry-all"
              onclick={() => failed.forEach((p) => onRetry(idx, p))}
            >
              <RefreshCw />
              {failed.length} 則回應失敗，全部重試
            </button>
          {/if}
          <div class="persona-grid">
            {#each PERSONAS as p (p)}
              {@const body = turn.responses?.[p] ?? null}
              {@const thinking = turn.thinking?.[p] ?? null}
              {@const err = turn.errors?.[p]}
              {@const loading =
                !turn.responses &&
                !err &&
                isThinking &&
                idx === turns.length - 1}
              {@const streaming =
                !loading && !err && !!turn.streaming?.includes(p)}
              <PersonaCard
                kind={p}
                {body}
                {thinking}
                isLoading={loading}
                isStreaming={streaming}
                error={err}
                onUseAsFollowUp={() => onUseAsFollowUp(p, body ?? "")}
                onSendToNotepad={() => onQuoteToNotepad(p, body ?? "")}
                onExpand={() =>
                  onExpandPersona(
                    expandedPersona &&
                      expandedPersona.t === idx &&
                      expandedPersona.p === p
                      ? null
                      : { t: idx, p },
                  )}
                collapsed={isCollapsed(idx, p)}
                onToggleCollapse={() => toggleCollapse(idx, p)}
                onRetry={() => onRetry(idx, p)}
              />
            {/each}
          </div>
        {:else}
          <div class="standalone-grid">
            <StandaloneMessage
              body={turn.standaloneResponse ?? null}
              thinking={turn.standaloneThinking ?? null}
              isLoading={!turn.standaloneResponse &&
                !turn.standaloneError &&
                isThinking &&
                idx === turns.length - 1}
              isStreaming={!!turn.standaloneStreaming}
              error={turn.standaloneError}
              onSendToNotepad={() =>
                onQuoteToNotepad(null, turn.standaloneResponse ?? "")}
              onUseAsFollowUp={() =>
                onUseAsFollowUp(null, turn.standaloneResponse ?? "")}
              onRetry={() => onRetryStandalone(idx)}
            />
          </div>
        {/if}
      </div>
    {/each}
  </div>

  <div class="sr-only" role="status">
    {isThinking ? "思考中" : turns.length ? "回應已更新" : ""}
  </div>

  <div class="composer">
    <div
      class={["composer-inner", { idle: turns.length > 0 && !currentInput }]}
    >
      <textarea
        aria-label="你的訊息"
        placeholder={turns.length === 0
          ? "你的意見在這裡——修改它，或直接送出。"
          : mode === "personas"
            ? "回覆你覺得最有幫助的那個聲音。"
            : "繼續對話。"}
        value={currentInput}
        oninput={(e) => onCurrentInput(e.currentTarget.value)}
        onkeydown={onKey}
        rows={turns.length === 0 ? 2 : 1}
        bind:this={composerEl}
      ></textarea>
      <div class="composer-row">
        <span class="composer-hint">
          <span class="composer-keys">
            <span class="kbd">{modKey}</span> <span class="kbd">↵</span> 送出
          </span>
          {#if mode === "personas"}<span>三種聲音都會看到並回應</span>{/if}
        </span>
        <button
          class="btn btn-primary btn-sm"
          disabled={!currentInput.trim() || isThinking}
          onclick={onSend}
        >
          {isThinking ? "思考中…" : "送出"}
          {#if !isThinking}<ArrowRight class="btn-arrow" />{/if}
        </button>
      </div>
    </div>
  </div>
</section>
