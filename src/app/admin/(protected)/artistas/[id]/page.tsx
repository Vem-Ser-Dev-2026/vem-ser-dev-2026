import { notFound } from "next/navigation";
import { ArtistaDetailPanel } from "@/components/admin/artista-detail-panel";

type AdminArtistaPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminArtistaDetailPage({
  params,
}: AdminArtistaPageProps) {
  const { id } = await params;
  const artistaId = Number(id);

  if (!Number.isInteger(artistaId)) {
    notFound();
  }

  return <ArtistaDetailPanel artistaId={artistaId} />;
}
