<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>找不到頁面｜StanceLab</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<header class="topbar">
  <a class="brand" href={resolve("/")}>
    <span class="brand-mark"></span>
    <span class="brand-name">StanceLab</span>
  </a>
</header>

<div class="page" style="max-width: 760px;">
  <h1 class="display">
    {page.status === 404 ? "找不到這個頁面" : "發生錯誤"}
  </h1>
  <p class="lead">StanceLab 只有一個公開頁面，請回到首頁開始。</p>
  <a class="btn btn-primary" href={resolve("/")}>回到 StanceLab</a>
</div>
