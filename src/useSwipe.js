import { useRef } from "react";

// Left/right swipe detection. Spread the result onto an element: <div {...useSwipe(onLeft, onRight)}>
export default function useSwipe(onLeft, onRight) {
  const start = useRef(null);
  return {
    onTouchStart(e) {
      // Ignore swipes that begin in a text field (selecting text) or with two fingers
      if (e.touches.length > 1 || e.target.closest("input, textarea, select")) { start.current = null; return; }
      start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    },
    onTouchEnd(e) {
      const s = start.current; start.current = null;
      if (!s) return;
      const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) onLeft(); else onRight();
    },
  };
}
