import { useEffect, useRef, useState } from "react";

type Rect = { x: number; y: number; width: number; height: number };

/**
 * Shared sliding active-item background for the admin sidebar nav.
 * Measures `[aria-current="page"]` relative to its `relative` parent wrapper
 * so it can glide across collapsible groups without being clipped.
 */
export function NavIndicator() {
  const ref = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;

    const measure = () => {
      const active = parent.querySelector<HTMLElement>('[aria-current="page"]');
      if (!active) {
        setRect(null);
        setAnimated(false);
        return;
      }
      const pRect = parent.getBoundingClientRect();
      const aRect = active.getBoundingClientRect();
      const next: Rect = {
        x: aRect.left - pRect.left,
        y: aRect.top - pRect.top,
        width: aRect.width,
        height: aRect.height,
      };
      setRect((prev) =>
        prev &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };

    measure();

    const mo = new MutationObserver(measure);
    mo.observe(parent, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(parent);
    }

    return () => {
      mo.disconnect();
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!rect || animated) return;
    const id = requestAnimationFrame(() => setAnimated(true));
    return () => cancelAnimationFrame(id);
  }, [rect, animated]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute top-0 left-0 rounded-xl border border-border/80 bg-background shadow-2xs ${
        animated
          ? "transition-[transform,height] duration-200 ease-out motion-reduce:transition-none"
          : ""
      }`}
      style={
        rect
          ? {
              width: rect.width,
              height: rect.height,
              transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
            }
          : { opacity: 0 }
      }
    />
  );
}
