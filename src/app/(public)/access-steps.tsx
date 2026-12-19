import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Pedir acesso", "Aprovação", "Entrar e ativar"];

/** Onde a pessoa está na jornada de acesso (pedido → aprovação do admin → código). */
export function AccessSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Etapas do acesso" className="flex gap-2">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        return (
          <li key={label} aria-current={n === current ? "step" : undefined} className="flex-1 space-y-2">
            <div className={cn("h-0.5 bg-subtle", (done || n === current) && "bg-watched")} />
            <p className={cn("flex items-center gap-1 text-xs text-muted-foreground", n === current && "font-medium text-foreground")}>
              {done && <Check aria-hidden className="size-3 text-watched" />}
              <span className="sr-only">{done ? "Concluída: " : n === current ? "Etapa atual: " : "Próxima: "}</span>
              <span aria-hidden className="t-num">{String(n).padStart(2, "0")}</span> {label}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
