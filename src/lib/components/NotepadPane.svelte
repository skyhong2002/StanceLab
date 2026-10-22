<script lang="ts">
  import { Pencil, Maximize2, Minimize2, Check } from "@lucide/svelte";
  import { tr } from "$lib/i18n";

  interface Props {
    notepad: string;
    onNotepad: (v: string) => void;
    isFullscreen: boolean;
    onToggleFullscreen: () => void;
    onComplete: () => void;
    postingDestination?: string;
  }

  let {
    notepad,
    onNotepad,
    isFullscreen,
    onToggleFullscreen,
    onComplete,
    postingDestination = "",
  }: Props = $props();
  const ready = $derived(notepad.trim().length > 0);
</script>

<section class={["pane", "pane-notepad", { fullscreen: isFullscreen }]}>
  <header class="pane-head">
    <div class="pane-title">
      <span class="pane-title-icon"><Pencil /></span>
      <div>
        <div class="pane-title-main">{tr("文章草稿", "Post draft")}</div>
        <div class="pane-title-sub">
          {postingDestination
            ? tr(
                `預計發到 ${postingDestination} 的文章`,
                `Draft planned for ${postingDestination}`,
              )
            : tr("預計對外發出的草稿", "Draft intended for sharing")}
        </div>
      </div>
    </div>
    <div class="pane-actions">
      <button
        class="mini-btn"
        onclick={onToggleFullscreen}
        title={isFullscreen
          ? tr("恢復分割檢視", "Restore split view")
          : tr("將此面板全螢幕", "Make this pane fullscreen")}
      >
        {#if isFullscreen}<Minimize2 />{:else}<Maximize2 />{/if}
      </button>
    </div>
  </header>

  <div class="pane-body notepad-body">
    <textarea
      class="notepad-area"
      placeholder={tr(
        "開始草擬你真正要分享的貼文。你可以用每張卡片上的複製圖示，把對話中的句子貼過來，或自由書寫。沒有任何內容會自行離開這個頁面。",
        "Start drafting the post you really want to share. Use the copy icon on any card to bring a line from the conversation here, or write freely. Nothing leaves this page on its own.",
      )}
      value={notepad}
      oninput={(e) => onNotepad(e.currentTarget.value)}
    ></textarea>
  </div>

  <footer class="notepad-foot">
    <button
      class="btn btn-primary btn-sm"
      onclick={onComplete}
      disabled={!ready}
      title={ready
        ? tr("標記為完成並繼續", "Mark complete and continue")
        : tr("請先寫點東西", "Write something first")}
    >
      <Check />
      {tr("完成", "Done")}
    </button>
  </footer>
</section>

<style>
  :global(.inline-icon) {
    vertical-align: -2px;
    width: 12px;
    height: 12px;
    display: inline-block;
  }
</style>
