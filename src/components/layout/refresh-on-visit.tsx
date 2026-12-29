"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

let last = 0;

/** Telas que outras pessoas também mudam (Clube): abre na hora pelo cache e busca o que há de novo por trás, sem carregamento. */
export function RefreshOnVisit() {
  const router = useRouter();
  useEffect(() => {
    if (Date.now() - last < 15_000) return;
    last = Date.now();
    router.refresh();
  }, [router]);
  return null;
}
