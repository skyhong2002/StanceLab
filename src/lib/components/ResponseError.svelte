<script lang="ts">
  import { RefreshCw } from "@lucide/svelte";
  import { explainError } from "$lib/openrouter";

  interface Props {
    error: string;
    onRetry: () => void;
  }
  let { error, onRetry }: Props = $props();
</script>

<div class="response-error" role="alert">
  <strong>這次沒有收到回應</strong>
  <p>{explainError(error)}</p>
  <p class="response-error-detail">{error}</p>
  <button class="card-action retry" onclick={onRetry}><RefreshCw /> 重試</button
  >
</div>

<style>
  .response-error {
    font-family: var(--sans);
    font-size: 14px;
    line-height: 1.6;
    color: var(--ink-2);
  }
  .response-error strong {
    font-weight: 600;
    color: var(--danger);
  }
  .response-error p {
    margin: 2px 0 0;
    font-size: 14px;
  }
  .retry {
    padding-inline: 12px;
    border-color: var(--accent-rule);
  }
  .response-error .response-error-detail {
    margin: 4px 0 10px;
    font-size: 12px;
    color: var(--ink-3);
    overflow-wrap: anywhere;
  }
</style>
