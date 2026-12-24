<script lang="ts">
  import { RefreshCw } from "@lucide/svelte";
  import { EMPTY_REPLY, explainError } from "$lib/openrouter";

  interface Props {
    error: string;
    onRetry: () => void;
  }
  let { error, onRetry }: Props = $props();
</script>

<div class="response-error" role="alert">
  <strong>這次沒有收到回應</strong>
  <p>{explainError(error)}</p>
  {#if error !== EMPTY_REPLY}
    <details>
      <summary>技術細節</summary>
      {error}
    </details>
  {/if}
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
    margin-top: 8px;
    padding-inline: 12px;
    border-color: var(--accent-rule);
  }
  details {
    font-size: 13px;
    color: var(--ink-3);
    overflow-wrap: anywhere;
  }
  summary {
    width: fit-content;
    padding: 4px 0;
    cursor: pointer;
  }
</style>
