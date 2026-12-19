import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SearchBox } from "@/features/catalog/search-box";
import { requireActiveAccess } from "@/server/authorization/guards";

export const metadata: Metadata = { title: "Buscar" };

export default async function Buscar() {
  await requireActiveAccess();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Buscar" description="Filmes e séries do catálogo TMDB. Abra um título para registrar e dar nota." />
      <SearchBox autoFocus />
    </div>
  );
}
