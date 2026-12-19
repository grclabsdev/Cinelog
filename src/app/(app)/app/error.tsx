"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Algo deu errado</h1>
      <p className="text-muted-foreground">Seus registros estão seguros. Tente carregar de novo em instantes.</p>
      {error.digest && <p className="text-xs text-muted-foreground">Código para suporte: <code>{error.digest}</code></p>}
      <Button onClick={reset}>Tentar novamente</Button>
    </div>
  );
}
