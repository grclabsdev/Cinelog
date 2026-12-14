"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { PushOptIn } from "@/components/pwa/push-opt-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestAccessAction } from "@/features/access/actions";
import { accessRequestSchema } from "@/features/access/schemas";

export function RequestAccessForm() {
  const [sent, setSent] = useState(false);
  const form = useForm<z.input<typeof accessRequestSchema>>({ resolver: zodResolver(accessRequestSchema), defaultValues: { email: "" } });

  const onSubmit = form.handleSubmit(async (values) => {
    const res = await requestAccessAction(values);
    if (res.ok) setSent(true);
    else form.setError("email", { message: res.error });
  });

  if (sent) {
    return (
      <div className="space-y-5">
        <div role="status" className="flex gap-3 rounded-xl border border-watched/30 bg-watched/10 p-4">
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-watched" />
          <p>Sua solicitação foi recebida! O administrador analisará seu pedido e você receberá uma notificação quando seu acesso for liberado.</p>
        </div>
        <PushOptIn variant="prelogin" />
      </div>
    );
  }

  const error = form.formState.errors.email?.message;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Seu e-mail Google</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@gmail.com"
          aria-invalid={!!error}
          aria-describedby={error ? "email-error" : "email-hint"}
          className="h-11"
          {...form.register("email")}
        />
        {error ? (
          <p id="email-error" role="alert" className="text-sm text-danger">{error}</p>
        ) : (
          <p id="email-hint" className="text-sm text-muted-foreground">Use o mesmo e-mail da conta Google com que você vai entrar.</p>
        )}
      </div>
      <Button type="submit" size="lg" className="h-11 w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Enviando…" : "Solicitar acesso"}
      </Button>
    </form>
  );
}
