"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SubmitButton } from "@/components/ui/submit-button";
import { useAction } from "@/lib/use-action";
import { approveAction, rejectAction, revokeAction } from "@/features/admin/actions";

type Status = "PENDING" | "APPROVED" | "ACTIVATED" | "EXPIRED" | "REJECTED" | "REVOKED";

export function RequestActions({ id, email, status, hasPush }: { id: string; email: string; status: Status; hasPush: boolean }) {
  const { pending, status: sending, run } = useAction();
  const [approveOpen, setApproveOpen] = useState(false);
  const [confirm, setConfirm] = useState<"reject" | "revoke" | null>(null);
  const [channels, setChannels] = useState({ email: true, push: hasPush });
  const [issued, setIssued] = useState<{ code: string; expiresAt: string } | null>(null);

  const approveLabel = status === "PENDING" ? "Aprovar" : status === "REVOKED" ? "Reativar" : "Gerar novo código";
  const canApprove = status !== "ACTIVATED";
  const canReject = status === "PENDING" || status === "APPROVED" || status === "EXPIRED";
  const canRevoke = status === "APPROVED" || status === "ACTIVATED";

  return (
    <div className="flex flex-wrap gap-2">
      {canApprove && (
        <Button size="xs" onClick={() => { setIssued(null); setApproveOpen(true); }}>{approveLabel}</Button>
      )}
      {canReject && <Button size="xs" variant="outline" onClick={() => setConfirm("reject")}>Rejeitar</Button>}
      {canRevoke && <Button size="xs" variant="destructive" onClick={() => setConfirm("revoke")}>Revogar</Button>}

      <Dialog open={approveOpen} onOpenChange={setApproveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{approveLabel}: {email}</DialogTitle>
            <DialogDescription>
              Gera um código de 8 caracteres válido por 7 dias. Um código anterior ainda não usado deixa de valer.
            </DialogDescription>
          </DialogHeader>
          {issued ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Código para envio manual — ele não será exibido de novo:</p>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-subtle bg-elevated p-4">
                <code className="font-mono text-2xl tracking-[0.25em] text-rating">{issued.code}</code>
                <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(issued.code).then(() => toast.success("Código copiado"))}>
                  <Copy aria-hidden /> Copiar
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Expira em {new Date(issued.expiresAt).toLocaleString("pt-BR")}.</p>
            </div>
          ) : (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">Enviar por</legend>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={channels.email} onChange={(e) => setChannels((c) => ({ ...c, email: e.target.checked }))} className="size-4" />
                E-mail (Resend)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" disabled={!hasPush} checked={channels.push} onChange={(e) => setChannels((c) => ({ ...c, push: e.target.checked }))} className="size-4" />
                Notificação push {hasPush ? "" : "(sem dispositivo inscrito)"}
              </label>
            </fieldset>
          )}
          <DialogFooter>
            {issued ? (
              <Button onClick={() => setApproveOpen(false)}>Concluir</Button>
            ) : (
              <SubmitButton
                status={sending}
                onClick={() =>
                  run(async () => {
                    const r = await approveAction({ requestId: id, ...channels });
                    if (r.ok) setIssued({ code: r.code, expiresAt: r.expiresAt });
                    return r;
                  })
                }
              >
                Confirmar e gerar código
              </SubmitButton>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirm === "revoke" ? "Revogar acesso?" : "Rejeitar solicitação?"}</DialogTitle>
            <DialogDescription>
              {confirm === "revoke"
                ? `${email} perde o acesso agora e todas as sessões abertas são encerradas. Os dados pessoais são mantidos.`
                : `${email} não poderá entrar. Você pode reavaliar depois.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancelar</Button>
            <Button
              className="bg-danger text-white hover:bg-danger/85"
              disabled={pending}
              onClick={() => {
                const revoke = confirm === "revoke";
                setConfirm(null);
                run(() => (revoke ? revokeAction(id) : rejectAction(id)), { success: revoke ? "Acesso revogado" : "Solicitação rejeitada", optimistic: () => {} });
              }}
            >
              {confirm === "revoke" ? "Revogar" : "Rejeitar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
