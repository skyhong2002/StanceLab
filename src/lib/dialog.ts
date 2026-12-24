const stack: HTMLElement[] = [];

/** True while an IME owns the key; Safari only reveals it as keyCode 229. */
export function isImeKey(e: KeyboardEvent) {
  return e.isComposing || e.keyCode === 229;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Attachment for modal surfaces: moves focus in, keeps Tab inside, closes the
 * topmost one on Escape, locks page scroll and gives focus back on close.
 */
export function modal(onClose: () => void) {
  return (node: HTMLElement) => {
    const previous = document.activeElement as HTMLElement | null;
    stack.push(node);
    document.body.style.overflow = "hidden";
    node.focus({ preventScroll: true });

    function onKeydown(e: KeyboardEvent) {
      if (stack.at(-1) !== node || e.defaultPrevented || isImeKey(e)) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0,
      );
      if (items.length === 0) return;
      const active = document.activeElement;
      const outside = !node.contains(active) || active === node;
      if (e.shiftKey && (outside || active === items[0])) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && (outside || active === items.at(-1))) {
        e.preventDefault();
        items[0].focus();
      }
    }

    // On document, so nested widgets (the model menu) can handle Escape first.
    document.addEventListener("keydown", onKeydown);
    return () => {
      document.removeEventListener("keydown", onKeydown);
      stack.splice(stack.indexOf(node), 1);
      if (stack.length === 0) document.body.style.overflow = "";
      previous?.focus({ preventScroll: true });
    };
  };
}
