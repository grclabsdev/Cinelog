"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { PushOptIn } from "@/components/pwa/push-opt-in";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Label } from "@/components/ui/label";
import { requestAccessAction } from "@/features/access/actions";
import { accessRequestSchema } from "@/features/access/schemas";
import { AccessSteps } from "../access-steps";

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
      <div className="space-y-6">
        <AccessSteps current={2} />
        <div role="status" className="flex gap-4 border-y border-watched/40 py-4">
          <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-watched" />
          <div className="space-y-1">
            <p className="font-medium">Pedido recebido</p>
            <p className="text-sm text-muted-foreground">Quando o administrador aprovar, o código chega por e-mail. Confira também a caixa de spam.</p>
          </div>
        </div>
        <PushOptIn variant="prelogin" />
        <div className="space-y-2 border-t border-subtle pt-6">
          <p className="text-sm text-muted-foreground">Já recebeu o código?</p>
          <Link href="/entrar" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>Entrar com Google e ativar</Link>
        </div>
      </div>
    );
  }

  const error = form.formState.errors.email?.message;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <AccessSteps current={1} />
      <div className="space-y-2">
        <Label htmlFor="email">Seu e-mail Google</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="send"
          placeholder="voce@gmail.com"
          aria-invalid={!!error}
          aria-describedby={error ? "email-error" : "email-hint"}
          className="h-12"
          {...form.register("email")}
        />
        {error ? (
          <p id="email-error" role="alert" className="text-sm text-danger">{error}</p>
        ) : (
          <p id="email-hint" className="text-sm text-muted-foreground">Use o mesmo e-mail da conta Google com que você vai entrar.</p>
        )}
      </div>
      <div className="flex justify-center">
        <SubmitButton type="submit" size="lg" className="h-12 w-full" status={form.formState.isSubmitting ? "pending" : undefined}>Solicitar acesso</SubmitButton>
      </div>
    </form>
  );
}
