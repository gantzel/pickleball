"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Panel over the map: a bottom sheet on phones (slides up, drag the handle down to close)
 * and a floating card in the top-left corner from the sm breakpoint.
 */
export function Sheet({ children, onClose, label, as = "article", ...rest }: {
  children: ReactNode;
  onClose: () => void;
  label: string;
  as?: "article" | "div";
} & Omit<React.HTMLAttributes<HTMLElement>, "children">) {
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  const Tag = as;
  // The map container is transformed, which would trap a fixed panel, so on phones the sheet
  // is rendered straight into <body>.
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const set = () => setPhone(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  const down = (e: React.PointerEvent) => {
    start.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (start.current !== null) setDrag(Math.max(0, e.clientY - start.current));
  };
  const up = () => {
    if (drag > 80) onClose();
    start.current = null;
    setDrag(0);
  };

  const panel = (
    <Tag
      aria-label={label}
      {...rest}
      style={drag ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}
      className="sheet-in fixed inset-x-0 bottom-0 z-[1100] flex max-h-[78dvh] flex-col rounded-t-[22px] bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.18)] transition-transform sm:absolute sm:z-[500] sm:bottom-auto sm:left-3 sm:right-auto sm:top-3 sm:max-h-[calc(100%-1.5rem)] sm:w-[22rem] sm:rounded-[16px] sm:shadow-xl sm:[animation:none]"
    >
      <div
        className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 sm:hidden"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <span className="h-1.5 w-10 rounded-full bg-line" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] sm:rounded-[16px]">{children}</div>
    </Tag>
  );
  return phone ? createPortal(panel, document.body) : panel;
}
