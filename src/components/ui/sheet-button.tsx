"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Botão que abre uma folha com o que não precisa estar sempre na tela. */
export function SheetButton({ title, sheet, children, ...props }: { title: string; sheet: React.ReactNode } & Omit<React.ComponentProps<typeof Button>, "title" | "onClick">) {
  const [open, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null); // foco no título: no primeiro link, a folha abriria rolada até ele
  return (
    <>
      <Button variant="outline" {...props} onClick={() => setOpen(true)}>{children}</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent initialFocus={heading} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle ref={heading} tabIndex={-1} className="outline-none">{title}</DialogTitle>
          </DialogHeader>
          {sheet}
        </DialogContent>
      </Dialog>
    </>
  );
}
