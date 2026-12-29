"use client";

import { LogOut, Trash2 } from "lucide-react";
import { useOptimistic, useState } from "react";
import { DismissButton } from "@/components/layout/dismiss-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth/client";
import { useAction } from "@/lib/use-action";
import { removeDeviceAction, updateNameAction } from "./actions";

export function NameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const [saved, setSaved] = useOptimistic(initial);
  const { pending, run } = useAction();
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pending) run(() => updateNameAction(name), { success: "Nome atualizado", optimistic: () => setSaved(name.trim()) });
      }}
    >
      <div className="flex-1 space-y-2">
        <Label htmlFor="name">Nome de exibição</Label>
        <Input id="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      </div>
      <Button type="submit" variant="outline" disabled={name.trim() === saved}>Salvar</Button>
    </form>
  );
}

export function RemoveDeviceButton({ id }: { id: string }) {
  return (
    <DismissButton variant="ghost" size="sm" aria-label="Remover dispositivo" action={() => removeDeviceAction(id)} success="Dispositivo removido">
      <Trash2 aria-hidden className="text-danger" />
    </DismissButton>
  );
}

export function SignOutButton() {
  // Navegação completa: descarta da memória as telas desta conta antes que outra pessoa entre.
  return (
    <Button variant="outline" onClick={async () => { await authClient.signOut(); location.replace("/"); }}>
      <LogOut aria-hidden /> Sair
    </Button>
  );
}
