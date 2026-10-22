import { browser } from "$app/environment";
import {
  DEFAULT_PROMPTS,
  DEFAULT_STANDALONE_PROMPT,
  type InteractionMode,
  type PersonaKind,
} from "$lib/data/personas";

const STORAGE_KEY = "stancelab.settings.v3";
export type ApiProviderId = "openrouter" | "opencode-go";
export type Language = "zh-Hant" | "en";

export interface ApiProviderOption {
  id: ApiProviderId;
  name: string;
  keyLabel: string;
  keyPlaceholder: string;
  help: string;
  keyUrl: string;
  endpoint: string;
}

export const API_PROVIDERS: ApiProviderOption[] = [
  {
    id: "openrouter",
    name: "OpenRouter",
    keyLabel: "OpenRouter API key",
    keyPlaceholder: "sk-or-v1-...",
    help: "Use any OpenRouter chat-completions model.",
    keyUrl: "https://openrouter.ai/keys",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
  },
  {
    id: "opencode-go",
    name: "OpenCode Go",
    keyLabel: "OpenCode Go API key",
    keyPlaceholder: "sk-...",
    help: "Use OpenCode Go models exposed through its chat-completions endpoint.",
    keyUrl: "https://opencode.ai/zen",
    endpoint: "/api/opencode-go/chat",
  },
];

export const DEFAULT_MODEL_BY_PROVIDER: Record<ApiProviderId, string> = {
  openrouter: "anthropic/claude-sonnet-4.6",
  "opencode-go": "deepseek-v4-flash",
};

interface Persisted {
  language: Language;
  apiProvider: ApiProviderId;
  apiKey: string;
  model: string;
  prompts: Record<PersonaKind, string>;
  standalonePrompt: string;
  demoMode: boolean;
  mode: InteractionMode;
}

function defaults(): Persisted {
  return {
    language: "zh-Hant",
    apiProvider: "opencode-go",
    apiKey: "",
    model: DEFAULT_MODEL_BY_PROVIDER["opencode-go"],
    prompts: { ...DEFAULT_PROMPTS },
    standalonePrompt: DEFAULT_STANDALONE_PROMPT,
    demoMode: false,
    mode: "personas",
  };
}

function load(): Persisted {
  if (!browser) return defaults();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    const apiProvider: ApiProviderId =
      parsed.apiProvider === "openrouter" ? "openrouter" : "opencode-go";
    const language: Language = parsed.language === "en" ? "en" : "zh-Hant";
    return {
      language,
      apiProvider,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model:
        typeof parsed.model === "string" && parsed.model
          ? parsed.model
          : DEFAULT_MODEL_BY_PROVIDER[apiProvider],
      prompts: { ...DEFAULT_PROMPTS, ...(parsed.prompts ?? {}) },
      standalonePrompt:
        typeof parsed.standalonePrompt === "string" && parsed.standalonePrompt
          ? parsed.standalonePrompt
          : DEFAULT_STANDALONE_PROMPT,
      demoMode: !!parsed.demoMode,
      mode: parsed.mode === "standalone" ? "standalone" : "personas",
    };
  } catch {
    return defaults();
  }
}

const initial = load();

export const settings = $state<Persisted>({ ...initial });

if (browser) {
  $effect.root(() => {
    $effect(() => {
      const payload = JSON.stringify({
        language: settings.language,
        apiProvider: settings.apiProvider,
        apiKey: settings.apiKey,
        model: settings.model,
        prompts: settings.prompts,
        standalonePrompt: settings.standalonePrompt,
        demoMode: settings.demoMode,
        mode: settings.mode,
      });
      localStorage.setItem(STORAGE_KEY, payload);
    });
  });
}

export type ModelProvider = "anthropic" | "openai" | "google" | "opencode";

export interface ModelOption {
  apiProvider: ApiProviderId;
  id: string;
  name: string;
  provider: ModelProvider;
  blurb: string;
  blurbEn?: string;
  tier: "flagship" | "balanced" | "fast";
}

export const MODEL_OPTIONS: ModelOption[] = [
  {
    apiProvider: "openrouter",
    id: "anthropic/claude-opus-4.8",
    name: "Claude Opus 4.8",
    provider: "anthropic",
    blurb: "最強的推理。",
    blurbEn: "The strongest reasoning.",
    tier: "flagship",
  },
  {
    apiProvider: "openrouter",
    id: "anthropic/claude-sonnet-4.6",
    name: "Claude Sonnet 4.6",
    provider: "anthropic",
    blurb: "在三種聲音間都能細膩推理。",
    blurbEn: "Nuanced reasoning across all three voices.",
    tier: "flagship",
  },
  {
    apiProvider: "openrouter",
    id: "google/gemini-3.1-pro-preview",
    name: "Gemini 3.1 Pro",
    provider: "google",
    blurb: "長脈絡推理，預覽版。",
    blurbEn: "Long-context reasoning, in preview.",
    tier: "flagship",
  },
  {
    apiProvider: "openrouter",
    id: "google/gemini-3.5-flash",
    name: "Gemini 3.5 Flash",
    provider: "google",
    blurb: "回應俐落，成本低廉。",
    blurbEn: "Crisp responses at a lower cost.",
    tier: "fast",
  },
  {
    apiProvider: "openrouter",
    id: "openai/gpt-5.5",
    name: "GPT-5.5",
    provider: "openai",
    blurb: "OpenAI 全能旗艦。",
    blurbEn: "OpenAI's all-purpose flagship.",
    tier: "flagship",
  },
  {
    apiProvider: "openrouter",
    id: "openai/gpt-5.4-mini",
    name: "GPT-5.4 Mini",
    provider: "openai",
    blurb: "更小、更快、更便宜。",
    blurbEn: "Smaller, faster, and more affordable.",
    tier: "fast",
  },
  {
    apiProvider: "opencode-go",
    id: "glm-5.1",
    name: "GLM-5.1",
    provider: "opencode",
    blurb: "OpenCode Go 中每次請求預算最高的強大程式模型。",
    blurbEn: "Strong Go coding model with the highest per-request budget.",
    tier: "flagship",
  },
  {
    apiProvider: "opencode-go",
    id: "glm-5",
    name: "GLM-5",
    provider: "opencode",
    blurb: "透過 OpenCode Go 提供均衡推理。",
    blurbEn: "Balanced reasoning through OpenCode Go.",
    tier: "balanced",
  },
  {
    apiProvider: "opencode-go",
    id: "kimi-k2.6",
    name: "Kimi K2.6",
    provider: "opencode",
    blurb: "Go 聊天端點上的最新 Kimi 選項。",
    blurbEn: "Current Kimi option on the Go chat endpoint.",
    tier: "balanced",
  },
  {
    apiProvider: "opencode-go",
    id: "kimi-k2.5",
    name: "Kimi K2.5",
    provider: "opencode",
    blurb: "適合較長工作階段的低成本 Kimi 選項。",
    blurbEn: "Lower-cost Kimi option for longer sessions.",
    tier: "balanced",
  },
  {
    apiProvider: "opencode-go",
    id: "deepseek-v4-pro",
    name: "DeepSeek V4 Pro",
    provider: "opencode",
    blurb: "Go 上更深入的推理模型。",
    blurbEn: "Deeper reasoning model on Go.",
    tier: "flagship",
  },
  {
    apiProvider: "opencode-go",
    id: "deepseek-v4-flash",
    name: "DeepSeek V4 Flash",
    provider: "opencode",
    blurb: "快速、適合大量使用的 Go 模型。",
    blurbEn: "Fast, high-volume Go model.",
    tier: "fast",
  },
  {
    apiProvider: "opencode-go",
    id: "mimo-v2.5",
    name: "MiMo-V2.5",
    provider: "opencode",
    blurb: "支援長脈絡的 Go 聊天模型。",
    blurbEn: "Long-context Go chat model.",
    tier: "balanced",
  },
  {
    apiProvider: "opencode-go",
    id: "mimo-v2.5-pro",
    name: "MiMo-V2.5 Pro",
    provider: "opencode",
    blurb: "能力更高的 MiMo 選項。",
    blurbEn: "Higher-capability MiMo option.",
    tier: "flagship",
  },
];

export function getModelOptions(apiProvider: ApiProviderId): ModelOption[] {
  return MODEL_OPTIONS.filter((m) => m.apiProvider === apiProvider);
}

export function getSuggestedModels(apiProvider: ApiProviderId): string[] {
  return getModelOptions(apiProvider).map((m) => m.id);
}

export const SUGGESTED_MODELS = getSuggestedModels("openrouter");

export const PROVIDER_LABEL: Record<ModelProvider, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  opencode: "Go",
};

export function clearKey() {
  settings.apiKey = "";
}

/** OpenCode Go can use the host's server-side Demo credential. */
export function canUseLiveApi(): boolean {
  return settings.apiProvider === "opencode-go" || Boolean(settings.apiKey);
}

export function resetPrompts() {
  settings.prompts = { ...DEFAULT_PROMPTS };
}

export function resetStandalonePrompt() {
  settings.standalonePrompt = DEFAULT_STANDALONE_PROMPT;
}
