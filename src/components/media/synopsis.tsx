"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Sinopse recolhida em duas linhas; o texto todo abre no toque. */
export function Synopsis({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  if (text.length <= 100) return <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>;
  return (
    <div>
      <p className={cn("text-sm leading-relaxed text-muted-foreground", !open && "line-clamp-2")}>{text}</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="-mb-2 flex min-h-10 items-center gap-1 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        {open ? "Mostrar menos" : "Ler sinopse completa"} <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-300 ease-spring", open && "rotate-180")} />
      </button>
    </div>
  );
}
