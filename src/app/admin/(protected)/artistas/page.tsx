import { Suspense } from "react";
import { ArtistasListPanel } from "@/components/admin/artistas-list-panel";

export default function AdminArtistasPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Carregando...</p>}>
      <ArtistasListPanel />
    </Suspense>
  );
}
