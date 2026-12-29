"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Label } from "@/components/ui/label";
import { redeemCodeAction } from "@/features/access/actions";
import { redeemSchema } from "@/features/access/schemas";

export function RedeemForm() {
  const form = useForm<z.input<typeof redeemSchema>, unknown, z.output<typeof redeemSchema>>({
    resolver: zodResolver(redeemSchema),
    defaultValues: { code: "" },
  });
  const onSubmit = form.handleSubmit(async (values) => {
    const res = await redeemCodeAction(values); // sucesso redireciona no servidor
    if (res && !res.ok) form.setError("code", { message: res.error });
  });
  const error = form.formState.errors.code?.message;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="code">Código de acesso</Label>
        <Input
          id="code"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          autoCorrect="off"
          enterKeyHint="go"
          maxLength={9}
          placeholder="ABCD2345"
          aria-invalid={!!error}
          aria-describedby={error ? "code-error" : "code-hint"}
          className="h-12 text-center font-mono text-xl tracking-[0.3em] uppercase"
          {...form.register("code")}
        />
        {error ? (
          <p id="code-error" role="alert" className="text-sm text-danger">{error}</p>
        ) : (
          <p id="code-hint" className="text-sm text-muted-foreground">Letras e números, sem diferença entre maiúsculas e minúsculas. Hífen e espaço são ignorados.</p>
        )}
      </div>
      <div className="flex justify-center">
        <SubmitButton type="submit" size="lg" className="h-12 w-full" status={form.formState.isSubmitting ? "pending" : undefined}>Ativar acesso</SubmitButton>
      </div>
    </form>
  );
}
