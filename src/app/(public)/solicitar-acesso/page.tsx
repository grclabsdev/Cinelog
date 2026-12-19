import type { Metadata } from "next";
import { RequestAccessForm } from "./request-form";

export const metadata: Metadata = { title: "Solicitar acesso" };

export default function SolicitarAcesso() {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-8 sm:py-12">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Solicitar acesso</h1>
        <p className="text-muted-foreground">O CineLog é só para convidados. Depois da aprovação, você recebe por e-mail um código de 8 caracteres, válido por 7 dias.</p>
      </div>
      <RequestAccessForm />
    </div>
  );
}
