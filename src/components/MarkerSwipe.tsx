import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
}

/**
 * Yolk highlighter swipe behind a single key number — the app's one
 * marker moment per view, like marking up a paper recipe card.
 */
export function MarkerSwipe({ children }: Props) {
  return (
    <span className="marker-swipe">
      <svg className="marker-swipe__stroke" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M3 14 Q 24 5 47 11 T 97 9 L 96 18 Q 72 25 46 18 T 4 20 Z" />
      </svg>
      <span className="marker-swipe__label">{children}</span>
    </span>
  );
}
