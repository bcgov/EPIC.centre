import { useEffect } from "react";

/** Holds the page at the top while active, so a full-screen page never scrolls to the footer (MAP-119). */
export const useLockPageScroll = (active: boolean) => {
  useEffect(() => {
    if (!active) return undefined;
    const root = document.documentElement;
    const previous = root.style.overflow;
    // A reload can restore the page part-way down, where it would then be stuck.
    window.scrollTo(0, 0);
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [active]);
};
