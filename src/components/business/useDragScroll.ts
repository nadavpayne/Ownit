import { useRef, type DragEvent, type MouseEvent, type PointerEvent } from "react";

// How far a press must travel to count as a drag rather than a click, in px
const DRAG_THRESHOLD = 4;
// Long enough for `settle`'s smooth scroll to land before mandatory snapping returns
const SETTLE_MS = 400;

/**
 * Lets a mouse drag a snapping horizontal track; touch and trackpads already scroll it natively.
 * Snapping is off during the drag (it would fight the pointer), then `settle` eases onto a card.
 */
export function useDragScroll(settle: () => void) {
  const press = useRef<{ x: number; left: number; dragging: boolean } | null>(null);
  const justDragged = useRef(false);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    press.current = { x: e.clientX, left: e.currentTarget.scrollLeft, dragging: false };
    justDragged.current = false;
  }

  function onPointerMove(e: PointerEvent<HTMLElement>) {
    const current = press.current;
    if (!current) return;
    const el = e.currentTarget;
    const moved = e.clientX - current.x;
    if (!current.dragging) {
      if (Math.abs(moved) < DRAG_THRESHOLD) return;
      current.dragging = true;
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = "none";
    }
    el.scrollLeft = current.left - moved;
  }

  function onPointerUp(e: PointerEvent<HTMLElement>) {
    const wasDragging = press.current?.dragging;
    press.current = null;
    if (!wasDragging) return;
    justDragged.current = true;
    settle();
    const el = e.currentTarget;
    setTimeout(() => {
      el.style.scrollSnapType = "";
    }, SETTLE_MS);
  }

  // The release of a drag must not open the card it ended on
  function onClickCapture(e: MouseEvent<HTMLElement>) {
    if (!justDragged.current) return;
    justDragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  }

  // Links and images start a native drag otherwise, which cancels the pointer events
  function onDragStart(e: DragEvent<HTMLElement>) {
    e.preventDefault();
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClickCapture, onDragStart };
}
