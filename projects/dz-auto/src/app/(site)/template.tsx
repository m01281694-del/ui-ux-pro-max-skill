import type { ReactNode } from "react";

/** Rejoué à chaque navigation : transition d'entrée de page. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-transition">{children}</div>;
}
