import { ViewTransition } from "react";
import type {} from "react/experimental"; // tipos de ViewTransition

// Sem tipo (atalhos, redirecionamentos) a página entra pela direita, como um "push". `expand`: o pôster já faz a ligação.
const SLIDE = { "tab-next": "swipe-next", "tab-prev": "swipe-prev", expand: "none", default: "swipe-next" };

/** Cada seção do app entra e sai deslizando. É template, e não layout, porque só ele remonta a cada seção. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={SLIDE} exit={SLIDE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
