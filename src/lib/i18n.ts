import { settings } from "$lib/stores/settings.svelte";

export function tr(zhHant: string, english: string): string {
  return settings.language === "en" ? english : zhHant;
}
