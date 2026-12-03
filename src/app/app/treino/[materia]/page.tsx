import { notFound } from "next/navigation";
import { TreinoMateria } from "@/components/treino/TreinoMateria";
import { BANCOS, bancoPorId } from "@/lib/treino/bancos";

export function generateStaticParams() {
  return BANCOS.map((b) => ({ materia: b.id }));
}

export default async function TreinoMateriaPage({ params }: { params: Promise<{ materia: string }> }) {
  const { materia } = await params;
  const banco = bancoPorId(materia);
  if (!banco) notFound();
  return <TreinoMateria banco={banco} />;
}
