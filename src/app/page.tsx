import { redirect } from "next/navigation";

// Sem login nem página pública: o site é só para uso pessoal.
export default function Inicio() {
  redirect("/app");
}
