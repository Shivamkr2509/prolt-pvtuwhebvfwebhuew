import { RefObject, useEffect, useRef } from "react";

type Params = {
  isOpen: boolean;
  onClose: () => void;
  containerRef: RefObject<HTMLElement>;
};

/**
 * Accessibility: Escape closes, Arrow keys move focus between focusable items in the drawer.
 * Works without adding per-item props by discovering focusable elements inside the drawer.
 */
export function useDrawerKeyboardNavigation({ isOpen, onClose, containerRef }: Params) {
  const indexRef = useRef(0);

  useEffect(() => {
    if (!isOpen) return;
    const container = containerRef.current;
    if (!container) return;

    const getItems = () => {
      const items = Array.from(
        container.querySelectorAll<HTMLElement>(
          "button:not([disabled]), a[href], [tabindex]:not([tabindex='-1'])"
        )
      ).filter((el) => {
        const style = window.getComputedStyle(el);
        return style.display !== "none" && style.visibility !== "hidden";
      });

      return items;
    };

    const focusAt = (idx: number) => {
      const items = getItems();
      if (!items.length) return;
      const next = ((idx % items.length) + items.length) % items.length;
      indexRef.current = next;
      items[next]?.focus();
    };

    // Focus the first focusable element on open
    requestAnimationFrame(() => focusAt(0));

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        focusAt(indexRef.current + 1);
        return;
      }

      if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        focusAt(indexRef.current - 1);
        return;
      }

      if (e.key === "Home") {
        e.preventDefault();
        focusAt(0);
        return;
      }

      if (e.key === "End") {
        e.preventDefault();
        const items = getItems();
        focusAt(items.length - 1);
      }
    };

    container.addEventListener("keydown", onKeyDown);
    return () => container.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, containerRef]);
}
