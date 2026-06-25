import { useEffect, useCallback } from "react";

interface UseSidebarKeyboardShortcutsProps {
  onToggleLeft: () => void;
  onToggleRight: () => void;
  enabled?: boolean;
}

/**
 * Hook to add keyboard shortcuts for toggling dashboard sidebars
 * - [ (left bracket): Toggle left sidebar
 * - ] (right bracket): Toggle right sidebar
 */
export function useSidebarKeyboardShortcuts({
  onToggleLeft,
  onToggleRight,
  enabled = true,
}: UseSidebarKeyboardShortcutsProps) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      // Ignore if modifier keys are pressed (for other shortcuts)
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      switch (event.key) {
        case "[":
          event.preventDefault();
          onToggleLeft();
          break;
        case "]":
          event.preventDefault();
          onToggleRight();
          break;
      }
    },
    [onToggleLeft, onToggleRight]
  );

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown, enabled]);
}
