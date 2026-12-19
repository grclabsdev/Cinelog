"use client";

import { LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth/client";
import { removeDeviceAction, updateNameAction } from "./actions";

export function NameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await updateNameAction(name);
          if (r.ok) toast.success("Nome atualizado");
          else toast.error(r.error);
        });
      }}
    >
      <div className="flex-1 space-y-2">
        <Label htmlFor="name">Nome de exibição</Label>
        <Input id="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      </div>
      <Button type="submit" variant="outline" loading={pending} disabled={pending || name.trim() === initial}>Salvar</Button>
    </form>
  );
}

export function RemoveDeviceButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const ok = await removeDeviceAction(id).then(() => true, () => false);
          if (ok) toast.success("Dispositivo removido");
          else toast.error("Não foi possível remover agora. Tente de novo.");
        })
      }
      aria-label="Remover dispositivo"
    >
      <Trash2 aria-hidden className="text-danger" />
    </Button>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button variant="outline" onClick={async () => { await authClient.signOut(); router.replace("/"); }}>
      <LogOut aria-hidden /> Sair
    </Button>
  );
}
