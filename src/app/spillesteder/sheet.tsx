"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Panel over the map: a bottom sheet on phones (slides up, drag the handle down to close)
 * and a card in the top-left corner of the map on desktop (md and up).
 */
/** Below the md breakpoint: place cards open as a bottom sheet instead of on the map. */
export function useIsPhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const set = () => setPhone(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return phone;
}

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
  const phone = useIsPhone();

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
      className="sheet-in fixed inset-x-0 bottom-0 z-[1100] flex max-h-[78dvh] flex-col rounded-t-[22px] bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.18)] transition-transform md:absolute md:z-[500] md:bottom-auto md:left-3 md:right-auto md:top-3 md:max-h-[calc(100%-1.5rem)] md:w-[22rem] md:rounded-[16px] md:shadow-xl md:[animation:none]"
    >
      <div
        className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5 md:hidden"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <span className="h-1.5 w-10 rounded-full bg-line" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] md:rounded-[16px]">{children}</div>
    </Tag>
  );
  return phone ? createPortal(panel, document.body) : panel;
}
