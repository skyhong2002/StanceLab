<script lang="ts">
  import { Check, Download } from "@lucide/svelte";
  import { modal } from "$lib/dialog";

  interface Props {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
    onExport?: () => void;
  }
  let { title, body, confirmLabel, onConfirm, onCancel, onExport }: Props =
    $props();
  let exported = $state(false);
</script>

<div
  class="modal-backdrop confirm-backdrop"
  role="presentation"
  onclick={(e) => {
    if (e.target === e.currentTarget) onCancel();
  }}
>
  <div
    class="confirm-card"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="confirm-title"
    aria-describedby="confirm-body"
    tabindex="-1"
    {@attach modal(() => onCancel())}
  >
    <h2 id="confirm-title">{title}</h2>
    <p id="confirm-body">{body}</p>
    {#if onExport}
      <button
        class="btn btn-ghost btn-sm confirm-export"
        onclick={() => {
          onExport();
          exported = true;
        }}
      >
        {#if exported}<Check /> 已匯出 JSON{:else}<Download /> 先匯出對話 JSON{/if}
      </button>
    {/if}
    <div class="confirm-actions">
      <button class="btn btn-ghost btn-sm" onclick={onCancel}>取消</button>
      <button class="btn btn-danger btn-sm" onclick={onConfirm}>
        {confirmLabel}
      </button>
    </div>
  </div>
</div>

<style>
  .confirm-backdrop {
    z-index: 120;
  }
  .confirm-card {
    background: var(--paper);
    border: 1px solid var(--rule);
    border-radius: var(--r-lg);
    box-shadow: var(--shadow-card);
    width: 100%;
    max-width: 420px;
    padding: 24px;
  }
  .confirm-card p {
    margin: 0 0 22px;
    font-family: var(--sans);
    font-size: 14px;
    line-height: 1.65;
    color: var(--ink-2);
  }
  .confirm-export {
    width: 100%;
    margin-bottom: 10px;
  }
  .confirm-actions > .btn {
    flex: 1;
  }
  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
</style>
