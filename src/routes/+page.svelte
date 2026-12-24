<script lang="ts">
  import { tick, untrack } from "svelte";
  import {
    Key,
    MessageSquare,
    Pencil,
    RotateCcw,
    Settings,
    Upload,
  } from "@lucide/svelte";
  import StartScreen from "$lib/components/StartScreen.svelte";
  import ConversationPane from "$lib/components/ConversationPane.svelte";
  import NotepadPane from "$lib/components/NotepadPane.svelte";
  import CompleteScreen from "$lib/components/CompleteScreen.svelte";
  import SettingsDrawer from "$lib/components/SettingsDrawer.svelte";
  import ApiKeyModal from "$lib/components/ApiKeyModal.svelte";
  import PersonaModal from "$lib/components/PersonaModal.svelte";
  import ImportModal from "$lib/components/ImportModal.svelte";
  import ConfirmDialog from "$lib/components/ConfirmDialog.svelte";

  import {
    PERSONA_META,
    PERSONAS,
    QUESTION_SUGGESTIONS,
    SCRIPTED_TURNS,
    SCRIPTED_STANDALONE,
    type InteractionMode,
    type PersonaKind,
    type Turn,
  } from "$lib/data/personas";
  import { settings } from "$lib/stores/settings.svelte";
  import {
    chatStream,
    streamingVisibleText,
    suggestQuestion,
    parseThinkingResponse,
    describeError,
    type ChatMessage,
  } from "$lib/openrouter";

  type Step = "start" | "workspace" | "complete";
  type FullscreenPane = null | "convo" | "notepad";

  let step = $state<Step>("start");

  // start state
  let opinion = $state("");
  let question = $state("");
  let questionGenerating = $state(false);
  let confidence = $state(50);
  let postingDestination = $state("");
  let feeling = $state<string[]>([]);

  // workspace state
  let turns = $state<Turn[]>([]);
  let currentInput = $state("");
  let isThinking = $state(false);
  // notepad
  let notepad = $state("");
  let postConfidence = $state<number | null>(null);

  // ui
  let fullscreen = $state<FullscreenPane>(null);
  let expandedPersona = $state<{ t: number; p: PersonaKind } | null>(null);
  let settingsOpen = $state(false);
  let settingsFocusApi = $state(false);
  let apiModalOpen = $state(false);
  let importModalOpen = $state(false);
  let composerEl = $state<HTMLTextAreaElement | null>(null);
  // narrow screens show one pane at a time
  let activePane = $state<"convo" | "notepad">("convo");
  let draftUnseen = $state(false);
  let toast = $state<{ text: string; undo: () => void } | null>(null);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let confirmation = $state<{
    title: string;
    body: string;
    confirmLabel: string;
    run: () => void;
  } | null>(null);

  // Bumped whenever the session is replaced, so replies still in flight for the
  // old session can never be written into the new one.
  let sessionId = $state(0);

  const hasWork = $derived(
    [opinion, question, postingDestination, notepad].some((v) => v.trim()) ||
      turns.length > 0,
  );

  function showToast(text: string, undo: () => void) {
    clearTimeout(toastTimer);
    toast = { text, undo };
    toastTimer = setTimeout(() => (toast = null), 4000);
  }

  function showPane(pane: "convo" | "notepad") {
    activePane = pane;
    if (pane === "notepad") {
      draftUnseen = false;
      toast = null;
    }
  }

  function confirmReplace(
    title: string,
    confirmLabel: string,
    run: () => void,
  ) {
    if (!hasWork) return run();
    confirmation = {
      title,
      body: "目前的意見、對話與草稿只存在這個頁面，還沒匯出的內容會消失，無法復原。",
      confirmLabel,
      run,
    };
  }

  // resizable split between conversation and notepad panes
  let splitPct = $state(67);
  let dragging = $state(false);
  let workspaceEl = $state<HTMLDivElement | null>(null);

  function onDividerDown(e: PointerEvent) {
    e.preventDefault();
    dragging = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onDividerMove(e: PointerEvent) {
    if (!dragging || !workspaceEl) return;
    const rect = workspaceEl.getBoundingClientRect();
    const padding = 14;
    const usable = rect.width - padding * 2;
    if (usable <= 0) return;
    const local = e.clientX - rect.left - padding;
    const pct = (local / usable) * 100;
    splitPct = Math.max(20, Math.min(80, pct));
  }
  function onDividerKey(e: KeyboardEvent) {
    const step = e.key === "ArrowLeft" ? -5 : e.key === "ArrowRight" ? 5 : 0;
    if (!step) return;
    e.preventDefault();
    splitPct = Math.max(20, Math.min(80, splitPct + step));
  }
  function onDividerUp(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    const el = e.currentTarget as HTMLElement;
    if (el.hasPointerCapture(e.pointerId))
      el.releasePointerCapture(e.pointerId);
  }

  // Open the BYOK modal on first run (no key, not in demo mode)
  $effect(() => {
    if (
      !settings.apiKey &&
      !settings.demoMode &&
      step === "start" &&
      !untrack(() => settingsOpen)
    ) {
      apiModalOpen = true;
    }
  });

  function fallbackQuestion() {
    return QUESTION_SUGGESTIONS[
      Math.floor(Math.random() * QUESTION_SUGGESTIONS.length)
    ];
  }

  async function generateQuestion() {
    if (!opinion.trim() || questionGenerating) return;
    const session = sessionId;
    let next: string;
    questionGenerating = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      if (settings.apiKey && !settings.demoMode) {
        const out = await suggestQuestion(opinion, controller.signal);
        const cleaned = out.trim();
        next = cleaned && cleaned.length < 200 ? cleaned : fallbackQuestion();
      } else {
        await new Promise((r) => setTimeout(r, 700));
        next = fallbackQuestion();
      }
    } catch {
      next = fallbackQuestion();
    } finally {
      window.clearTimeout(timeout);
    }
    if (session !== sessionId) return;
    question = next;
    questionGenerating = false;
  }

  async function beginReflecting() {
    const session = sessionId;
    if (!question.trim()) {
      await generateQuestion();
    }
    if (session !== sessionId) return;
    notepad = opinion;
    currentInput = question ? `${opinion}\n\n${question}` : opinion;
    activePane = "convo";
    step = "workspace";
    window.scrollTo(0, 0);
  }

  function buildSystemPrompt(kind: PersonaKind): string {
    const base = settings.prompts[kind];
    const lines = [`Anchor question: ${question || "(none set yet)"}`];
    if (opinion)
      lines.push(
        `User's starting opinion (confidence ${confidence}%): ${opinion}`,
      );
    if (postingDestination.trim())
      lines.push(`User plans to post this to: ${postingDestination.trim()}`);
    if (feeling.length)
      lines.push(`Feelings the user named: ${feeling.join(", ")}`);
    return `${base}\n\n${lines.join("\n")}`;
  }

  function buildMessages(
    kind: PersonaKind,
    priorTurns: Turn[],
    userMsg: string,
  ): ChatMessage[] {
    const messages: ChatMessage[] = [
      { role: "system", content: buildSystemPrompt(kind) },
    ];
    const otherKinds = PERSONAS.filter((k) => k !== kind);
    for (const t of priorTurns) {
      let userContent = t.user;
      if (t.responses) {
        const otherResponses = otherKinds
          .filter((k) => t.responses?.[k])
          .map((k) => `- ${PERSONA_META[k].name}：${t.responses![k]}`);
        if (otherResponses.length > 0) {
          userContent += `\n\n其他觀點的回應：\n${otherResponses.join("\n")}`;
        }
      }
      messages.push({ role: "user", content: userContent });
      if (t.responses?.[kind]) {
        messages.push({ role: "assistant", content: t.responses[kind] });
      }
    }
    messages.push({ role: "user", content: userMsg });
    return messages;
  }

  function buildStandaloneMessages(
    priorTurns: Turn[],
    userMsg: string,
  ): ChatMessage[] {
    const lines = [`Anchor question: ${question || "(none set yet)"}`];
    if (opinion)
      lines.push(
        `User's starting opinion (confidence ${confidence}%): ${opinion}`,
      );
    if (postingDestination.trim())
      lines.push(`User plans to post this to: ${postingDestination.trim()}`);
    if (feeling.length)
      lines.push(`Feelings the user named: ${feeling.join(", ")}`);
    const systemContent = `${settings.standalonePrompt}\n\n${lines.join("\n")}`;
    const messages: ChatMessage[] = [
      { role: "system", content: systemContent },
    ];
    for (const t of priorTurns) {
      messages.push({ role: "user", content: t.user });
      if (t.standaloneResponse) {
        messages.push({ role: "assistant", content: t.standaloneResponse });
      }
    }
    messages.push({ role: "user", content: userMsg });
    return messages;
  }

  // Several retries can overlap; stay busy until the last one has settled.
  function stillStreaming() {
    return turns.some((t) => !!t.streaming?.length || t.standaloneStreaming);
  }

  async function streamPersona(
    turnIdx: number,
    kind: PersonaKind,
    userMsg: string,
  ) {
    const session = sessionId;
    const priorTurns = turns.slice(0, turnIdx);
    const messages = buildMessages(kind, priorTurns, userMsg);
    let accumulated = "";

    // Ensure responses object exists so onChunk can write to it
    const existing = turns[turnIdx];
    if (!existing.responses) {
      turns[turnIdx] = {
        ...existing,
        responses: {} as Record<PersonaKind, string>,
      };
    }

    try {
      const fullText = await chatStream(messages, {
        maxTokens: 2000,
        temperature: 0.8,
        onChunk: (chunk) => {
          if (session !== sessionId) return;
          accumulated += chunk;
          const visible = streamingVisibleText(accumulated);
          const t = turns[turnIdx];
          if (t.responses) {
            t.responses[kind] = visible;
          }
        },
      });

      if (session !== sessionId) return;
      const parsed = parseThinkingResponse(fullText);
      const t = turns[turnIdx];
      if (t.responses) {
        t.responses[kind] = parsed.response;
      }
      t.thinking = { ...(t.thinking ?? {}), [kind]: parsed.thinking };
      t.streaming = (t.streaming ?? []).filter((k) => k !== kind);
    } catch (err) {
      if (session !== sessionId) return;
      const t = turns[turnIdx];
      t.errors = { ...(t.errors ?? {}), [kind]: describeError(err) };
      t.streaming = (t.streaming ?? []).filter((k) => k !== kind);
    }
  }

  async function streamStandalone(turnIdx: number, userMsg: string) {
    const session = sessionId;
    const priorTurns = turns.slice(0, turnIdx);
    const messages = buildStandaloneMessages(priorTurns, userMsg);
    let accumulated = "";

    turns = turns.map((t, i) =>
      i === turnIdx ? { ...t, standaloneStreaming: true } : t,
    );

    try {
      const fullText = await chatStream(messages, {
        maxTokens: 2000,
        temperature: 0.8,
        onChunk: (chunk) => {
          if (session !== sessionId) return;
          accumulated += chunk;
          const visible = streamingVisibleText(accumulated);
          turns = turns.map((t, i) =>
            i === turnIdx ? { ...t, standaloneResponse: visible } : t,
          );
        },
      });

      if (session !== sessionId) return;
      const parsed = parseThinkingResponse(fullText);
      turns = turns.map((t, i) =>
        i === turnIdx
          ? {
              ...t,
              standaloneResponse: parsed.response,
              standaloneThinking: parsed.thinking,
              standaloneStreaming: false,
            }
          : t,
      );
    } catch (err) {
      if (session !== sessionId) return;
      turns = turns.map((t, i) =>
        i === turnIdx
          ? {
              ...t,
              standaloneError: describeError(err),
              standaloneStreaming: false,
            }
          : t,
      );
    }
  }

  async function send() {
    if (!currentInput.trim() || isThinking) return;
    const session = sessionId;
    const userMsg = currentInput.trim();
    currentInput = "";
    const turnIdx = turns.length;
    isThinking = true;

    if (settings.mode === "standalone") {
      const newTurn: Turn = {
        user: userMsg,
        responses: null,
        thinking: {},
        standaloneStreaming: true,
      };
      turns = [...turns, newTurn];

      if (!settings.apiKey || settings.demoMode) {
        setTimeout(() => {
          if (session !== sessionId) return;
          const scripted =
            SCRIPTED_STANDALONE[
              Math.min(turnIdx, SCRIPTED_STANDALONE.length - 1)
            ];
          turns = turns.map((t, i) =>
            i === turnIdx
              ? {
                  ...t,
                  standaloneResponse: scripted.response,
                  standaloneThinking: scripted.thinking,
                  standaloneStreaming: false,
                }
              : t,
          );
          isThinking = stillStreaming();
        }, 1400);
        return;
      }

      try {
        await streamStandalone(turnIdx, userMsg);
      } finally {
        if (session === sessionId) isThinking = stillStreaming();
      }
      return;
    }

    const newTurn: Turn = {
      user: userMsg,
      responses: null,
      thinking: {},
      errors: {},
      streaming: [...PERSONAS],
    };
    turns = [...turns, newTurn];

    if (!settings.apiKey || settings.demoMode) {
      setTimeout(() => {
        if (session !== sessionId) return;
        const scripted =
          SCRIPTED_TURNS[Math.min(turnIdx, SCRIPTED_TURNS.length - 1)];
        const responses: Record<PersonaKind, string> = {
          interviewer: scripted.interviewer.response,
          mentor: scripted.mentor.response,
          opponent: scripted.opponent.response,
        };
        const thinking: Partial<Record<PersonaKind, string>> = {
          interviewer: scripted.interviewer.thinking,
          mentor: scripted.mentor.thinking,
          opponent: scripted.opponent.thinking,
        };
        turns = turns.map((t, i) =>
          i === turnIdx ? { ...t, responses, thinking, streaming: [] } : t,
        );
        isThinking = stillStreaming();
      }, 1400);
      return;
    }

    try {
      await Promise.allSettled(
        PERSONAS.map((k) => streamPersona(turnIdx, k, userMsg)),
      );
    } finally {
      if (session === sessionId) isThinking = stillStreaming();
    }
  }

  async function retryPersona(idx: number, p: PersonaKind) {
    const session = sessionId;
    const t = turns[idx];
    if (!t) return;
    turns = turns.map((tt, i) => {
      if (i !== idx) return tt;
      const responses = { ...(tt.responses ?? {}) } as Partial<
        Record<PersonaKind, string>
      >;
      delete responses[p];
      const thinking = { ...(tt.thinking ?? {}) };
      delete thinking[p];
      const errors = { ...(tt.errors ?? {}) };
      delete errors[p];
      const stillHasResponses = Object.keys(responses).length > 0;
      const streaming = [...(tt.streaming ?? []).filter((k) => k !== p), p];
      return {
        ...tt,
        responses: stillHasResponses
          ? (responses as Record<PersonaKind, string>)
          : ({} as Record<PersonaKind, string>),
        thinking: Object.keys(thinking).length > 0 ? thinking : {},
        errors,
        streaming,
      };
    });
    isThinking = true;
    if (!settings.apiKey || settings.demoMode) {
      setTimeout(() => {
        if (session !== sessionId) return;
        const scripted =
          SCRIPTED_TURNS[Math.min(idx, SCRIPTED_TURNS.length - 1)];
        turns = turns.map((tt, i) => {
          if (i !== idx) return tt;
          const responses = {
            ...(tt.responses ?? {}),
          } as Partial<Record<PersonaKind, string>>;
          responses[p] = scripted[p].response;
          const thinking = { ...(tt.thinking ?? {}) };
          thinking[p] = scripted[p].thinking;
          const streaming = (tt.streaming ?? []).filter((k) => k !== p);
          return {
            ...tt,
            responses: responses as Record<PersonaKind, string>,
            thinking,
            streaming,
          };
        });
        isThinking = stillStreaming();
      }, 800);
      return;
    }
    try {
      await streamPersona(idx, p, t.user);
    } finally {
      if (session === sessionId) isThinking = stillStreaming();
    }
  }

  async function retryStandalone(idx: number) {
    const session = sessionId;
    const t = turns[idx];
    if (!t) return;
    turns = turns.map((tt, i) => {
      if (i !== idx) return tt;
      return {
        ...tt,
        standaloneResponse: undefined,
        standaloneThinking: undefined,
        standaloneError: undefined,
        standaloneStreaming: true,
      };
    });
    isThinking = true;
    if (!settings.apiKey || settings.demoMode) {
      setTimeout(() => {
        if (session !== sessionId) return;
        const scripted =
          SCRIPTED_STANDALONE[Math.min(idx, SCRIPTED_STANDALONE.length - 1)];
        turns = turns.map((tt, i) =>
          i === idx
            ? {
                ...tt,
                standaloneResponse: scripted.response,
                standaloneThinking: scripted.thinking,
                standaloneStreaming: false,
              }
            : tt,
        );
        isThinking = stillStreaming();
      }, 800);
      return;
    }
    try {
      await streamStandalone(idx, t.user);
    } finally {
      if (session === sessionId) isThinking = stillStreaming();
    }
  }

  function useAsFollowUp(persona: PersonaKind | null, body: string) {
    void body;
    const seed = persona
      ? `接續${PERSONA_META[persona].name}的觀點：`
      : "接續對話：";
    // Keep what the user already typed; only an unused lead-in is replaced.
    const typed = currentInput
      .trim()
      .replace(/(^|\n)接續(.{2,3}的觀點|對話)：$/, "")
      .trim();
    currentInput = typed ? `${typed}\n${seed}` : seed;
    showPane("convo");
    setTimeout(() => {
      if (composerEl) {
        composerEl.focus();
        composerEl.setSelectionRange(currentInput.length, currentInput.length);
      }
    }, 50);
  }

  function quoteToNotepad(persona: PersonaKind | null, text: string) {
    if (!text) return;
    const before = notepad;
    const unseenBefore = draftUnseen;
    const label = persona ? PERSONA_META[persona].name : "LLM 回答";
    const lead = notepad && !notepad.endsWith("\n\n") ? "\n\n" : "";
    const quoted = text
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n");
    notepad = `${notepad}${lead}— ${label} said:\n${quoted}\n\n`;
    const quotedNotepad = notepad;
    if (activePane !== "notepad" && matchMedia("(max-width: 920px)").matches)
      draftUnseen = true;
    showToast("已引用到草稿", () => {
      // Never undo over edits made after the quote.
      if (notepad === quotedNotepad) notepad = before;
      draftUnseen = unseenBefore;
      toast = null;
    });
    void tick().then(() => {
      const area = document.querySelector(".notepad-area");
      area?.scrollTo(0, area.scrollHeight);
    });
  }

  function exportText() {
    const blob = new Blob([notepad], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stancelab-post.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportSession() {
    const data = {
      mode: settings.mode,
      opinion,
      question,
      confidence,
      postingDestination,
      postConfidence,
      feeling,
      turns: turns.map((t) => ({
        user: t.user,
        responses: t.responses,
        thinking: t.thinking,
        standaloneResponse: t.standaloneResponse,
        standaloneThinking: t.standaloneThinking,
      })),
      prompts: settings.mode === "personas" ? settings.prompts : undefined,
      standalonePrompt:
        settings.mode === "standalone" ? settings.standalonePrompt : undefined,
      apiProvider: settings.apiProvider,
      model: settings.model,
      notepad,
      timestamp: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stancelab-session.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearSession() {
    sessionId += 1;
    step = "start";
    opinion = "";
    question = "";
    questionGenerating = false;
    confidence = 50;
    postingDestination = "";
    feeling = [];
    turns = [];
    notepad = "";
    postConfidence = null;
    isThinking = false;
    fullscreen = null;
    expandedPersona = null;
    currentInput = "";
    activePane = "convo";
    draftUnseen = false;
    toast = null;
    window.scrollTo(0, 0);
  }

  function restart() {
    if (step === "start" && !hasWork) return;
    confirmReplace("要重新開始嗎？", "清除並重新開始", clearSession);
  }

  function importSession(data: {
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
  }) {
    sessionId += 1;
    settings.mode = data.mode === "standalone" ? "standalone" : "personas";
    opinion = typeof data.opinion === "string" ? data.opinion : "";
    question = typeof data.question === "string" ? data.question : "";
    confidence = typeof data.confidence === "number" ? data.confidence : 50;
    postingDestination =
      typeof data.postingDestination === "string"
        ? data.postingDestination
        : "";
    feeling = Array.isArray(data.feeling) ? data.feeling : [];
    postConfidence =
      typeof data.postConfidence === "number" ? data.postConfidence : null;
    notepad = typeof data.notepad === "string" ? data.notepad : opinion;
    currentInput = "";
    isThinking = false;
    fullscreen = null;
    expandedPersona = null;

    turns = (Array.isArray(data.turns) ? data.turns : []).map((raw) => {
      const t = raw as Partial<Turn>;
      return {
        user: t.user ?? "",
        responses: t.responses ?? null,
        thinking: t.thinking ?? null,
        standaloneResponse: t.standaloneResponse ?? undefined,
        standaloneThinking: t.standaloneThinking ?? undefined,
      };
    });

    questionGenerating = false;

    if (data.prompts && settings.mode === "personas") {
      settings.prompts = { ...settings.prompts, ...data.prompts };
    }
    if (data.standalonePrompt && settings.mode === "standalone") {
      settings.standalonePrompt = data.standalonePrompt;
    }
    // Sessions from a retired provider name models OpenRouter cannot serve.
    const isOpenRouterSession =
      data.apiProvider === undefined || data.apiProvider === "openrouter";
    if (isOpenRouterSession && typeof data.model === "string" && data.model) {
      settings.model = data.model;
    }

    activePane = "convo";
    draftUnseen = false;
    settingsOpen = false;
    step = "workspace";
    importModalOpen = false;
    window.scrollTo(0, 0);
  }

  function openSettings(focus = false) {
    settingsFocusApi = focus;
    settingsOpen = true;
  }

  function handleModeChange(mode: InteractionMode) {
    confirmReplace("切換模式會清除目前的對話", "清除並切換", () => {
      settings.mode = mode;
      clearSession();
    });
  }

  const keyStatus = $derived(
    settings.demoMode ? "demo" : settings.apiKey ? "ok" : "unset",
  );
  function openKey() {
    if (settings.apiKey) openSettings(true);
    else apiModalOpen = true;
  }
  const keyLabel = $derived(
    { ok: "金鑰已設定", demo: "示範模式", unset: "設定金鑰" }[keyStatus],
  );

  // Public metadata only. Session content (opinion, turns, notepad, API key)
  // must never be rendered into <head>.
  const SITE_URL = "https://stancelab.observe.tw/";
  const SITE_TITLE = "StanceLab｜用三種 AI 角色把初步意見整理成清楚立場";
  const SITE_DESCRIPTION =
    "StanceLab 是立場整理工具：寫下初步意見，由提問者、導師與對手三種 AI 角色協助你釐清、組織並挑戰想法，再把重點收進記事本整理成草稿。可用示範模式免金鑰試用，或自帶 OpenRouter API 金鑰。";
</script>

<svelte:head>
  <title>{SITE_TITLE}</title>
  <meta name="description" content={SITE_DESCRIPTION} />
  <link rel="canonical" href={SITE_URL} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="StanceLab" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:url" content={SITE_URL} />
  <meta property="og:title" content={SITE_TITLE} />
  <meta property="og:description" content={SITE_DESCRIPTION} />
</svelte:head>

<svelte:window
  onbeforeunload={(e) => {
    if (hasWork) e.preventDefault();
  }}
/>

<header class="topbar">
  <button class="brand" onclick={restart} title="回到開始畫面">
    <span class="brand-mark"></span>
    <span class="brand-name">StanceLab</span>
  </button>

  <div class="topbar-actions">
    <button
      class="icon-btn key-status"
      data-status={keyStatus}
      onclick={openKey}
      aria-label={keyLabel}
      title={keyLabel}
    >
      <Key />
      <span class="topbar-label">{keyLabel}</span>
      <span class="topbar-short">{keyStatus === "demo" ? "示範" : "金鑰"}</span>
      <span class="status-dot"></span>
    </button>
    <button
      class="icon-btn"
      onclick={() => (importModalOpen = true)}
      aria-label="匯入對話"
      title="匯入先前匯出的對話"
    >
      <Upload /> <span>匯入</span>
    </button>
    {#if step === "workspace" || step === "complete"}
      <button
        class="icon-btn"
        onclick={restart}
        aria-label="重新開始"
        title="重新開始"
      >
        <RotateCcw /> <span class="topbar-label">重新開始</span>
        <span class="topbar-short">重來</span>
      </button>
    {/if}
    <button
      class="icon-btn"
      onclick={() => openSettings(false)}
      aria-label="研究者設定"
      title="研究者設定"
    >
      <Settings /> <span class="topbar-label">研究者設定</span>
      <span class="topbar-short">設定</span>
    </button>
  </div>
</header>

<div class="toast-region" role="status">
  {#if toast}
    <div class="toast">
      <span>{toast.text}</span>
      <button class="toast-action" onclick={toast.undo}>復原</button>
      <button
        class="toast-action toast-draft"
        onclick={() => showPane("notepad")}
      >
        查看草稿
      </button>
    </div>
  {/if}
</div>

{#if step === "start"}
  <StartScreen
    {opinion}
    {question}
    {questionGenerating}
    {confidence}
    {postingDestination}
    onOpinion={(v) => (opinion = v)}
    onQuestion={(v) => (question = v)}
    onConfidence={(v) => (confidence = v)}
    onPostingDestination={(v) => (postingDestination = v)}
    onGenerateQuestion={generateQuestion}
    onBegin={beginReflecting}
    onImport={() => (importModalOpen = true)}
  />
{:else if step === "workspace"}
  <div class="ws-tabs" role="group" aria-label="切換面板">
    <button
      aria-pressed={activePane === "convo"}
      onclick={() => showPane("convo")}
    >
      <MessageSquare /> 對話
    </button>
    <button
      aria-pressed={activePane === "notepad"}
      onclick={() => showPane("notepad")}
    >
      <Pencil /> 草稿與完成
      {#if draftUnseen}<span class="ws-tab-dot" title="有新的引用"></span>{/if}
    </button>
  </div>
  <div
    class={[
      "workspace",
      fullscreen ? `fs-${fullscreen}` : "",
      dragging ? "dragging" : "",
    ]}
    data-pane={activePane}
    style="--split: {splitPct}%"
    bind:this={workspaceEl}
  >
    {#key sessionId}
      <ConversationPane
        mode={settings.mode}
        scripted={!settings.apiKey || settings.demoMode}
        onSetKey={openKey}
        {question}
        onQuestion={(v) => (question = v)}
        {turns}
        {currentInput}
        onCurrentInput={(v) => (currentInput = v)}
        onSend={send}
        {isThinking}
        onUseAsFollowUp={useAsFollowUp}
        onQuoteToNotepad={quoteToNotepad}
        onRetry={retryPersona}
        onRetryStandalone={retryStandalone}
        {expandedPersona}
        onExpandPersona={(v) => (expandedPersona = v)}
        isFullscreen={fullscreen === "convo"}
        onToggleFullscreen={() =>
          (fullscreen = fullscreen === "convo" ? null : "convo")}
        composerRef={(el) => (composerEl = el)}
      />
    {/key}
    {#if !fullscreen}
      <div
        class="workspace-divider"
        role="slider"
        tabindex="0"
        aria-orientation="horizontal"
        aria-label="調整對話與草稿的寬度"
        aria-valuemin="20"
        aria-valuemax="80"
        aria-valuenow={Math.round(splitPct)}
        onkeydown={onDividerKey}
        onpointerdown={onDividerDown}
        onpointermove={onDividerMove}
        onpointerup={onDividerUp}
        onpointercancel={onDividerUp}
      ></div>
    {/if}
    <NotepadPane
      {notepad}
      onNotepad={(v) => {
        notepad = v;
        toast = null; // the quote can no longer be undone cleanly
      }}
      talked={turns.some(
        (t) => t.standaloneResponse || PERSONAS.some((p) => t.responses?.[p]),
      )}
      isFullscreen={fullscreen === "notepad"}
      onToggleFullscreen={() =>
        (fullscreen = fullscreen === "notepad" ? null : "notepad")}
      onComplete={() => {
        toast = null;
        step = "complete";
        window.scrollTo(0, 0);
      }}
      postingDestination={postingDestination.trim() || ""}
    />
  </div>
{:else if step === "complete"}
  <CompleteScreen
    {notepad}
    {confidence}
    {postConfidence}
    onPostConfidence={(v) => (postConfidence = v)}
    onExport={exportText}
    onExportSession={exportSession}
    onRestart={restart}
    onBack={() => (step = "workspace")}
  />
{/if}

{#if settings.mode === "personas" && step === "workspace" && expandedPersona && turns[expandedPersona.t]?.responses}
  <PersonaModal
    turn={turns[expandedPersona.t]}
    persona={expandedPersona.p}
    onClose={() => (expandedPersona = null)}
    onQuoteToNotepad={quoteToNotepad}
    onUseAsFollowUp={useAsFollowUp}
  />
{/if}

<SettingsDrawer
  open={settingsOpen}
  focusApi={settingsFocusApi}
  onClose={() => (settingsOpen = false)}
  onExportSession={exportSession}
  onImportSession={() => (importModalOpen = true)}
  onModeChange={handleModeChange}
/>

{#if apiModalOpen}
  <ApiKeyModal onClose={() => (apiModalOpen = false)} />
{/if}

{#if importModalOpen}
  <ImportModal
    replacesWork={hasWork}
    onImport={importSession}
    onClose={() => (importModalOpen = false)}
  />
{/if}

{#if confirmation}
  <ConfirmDialog
    title={confirmation.title}
    body={confirmation.body}
    confirmLabel={confirmation.confirmLabel}
    onExport={turns.length ? exportSession : undefined}
    onCancel={() => (confirmation = null)}
    onConfirm={() => {
      const { run } = confirmation!;
      confirmation = null;
      run();
    }}
  />
{/if}

<style>
  :global(.key-status) {
    position: relative;
  }
  :global(.key-status .status-dot) {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: inline-block;
    margin-left: 4px;
    background: var(--rule);
  }
  :global(.key-status[data-status="ok"] .status-dot) {
    background: oklch(0.72 0.13 150);
  }
  :global(.key-status[data-status="demo"] .status-dot) {
    background: oklch(0.78 0.13 75);
  }
</style>
