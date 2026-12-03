import Link from "next/link";
import { redirect } from "next/navigation";
import { Grade } from "@/components/Grade";
import { Icon } from "@/components/Icon";
import { NewSubjectForm } from "@/components/NewSubjectForm";
import { gradeDoCurso, meusCursos } from "@/lib/catalogo";
import { sessao, type Subject } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const FUSO = "America/Sao_Paulo";

function saudacao(agora: Date) {
  const hora = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: FUSO }).format(agora));
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

async function carregar() {
  const cursos = await meusCursos();
  if (cursos.length === 0) return null;
  const { db, userId, user } = await sessao();
  const [grades, proprias, materiais, resumos] = await Promise.all([
    Promise.all(cursos.map((c) => gradeDoCurso(c.id))),
    db.from("subjects").select("id, name").eq("user_id", userId).order("created_at", { ascending: true }),
    db.from("materials").select("*", { count: "exact", head: true }).eq("user_id", userId),
    db.from("summaries").select("*", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  return { cursos, user, grades, proprias, materiais, resumos };
}

// Se o Supabase estiver fora (ex.: projeto pausado no plano grátis), o início ainda abre com o Treino,
// que não depende do banco.
function SemBanco() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl sm:text-4xl">Bem-vindo de volta</h1>
      <CartaoTreino />
      <div className="card border-aviso/40 text-sm">
        <p className="font-medium text-aviso">Matérias e materiais estão indisponíveis agora</p>
        <p className="mt-1 text-texto-suave">
          O site não conseguiu falar com o Supabase. No plano grátis, o projeto é pausado depois de alguns dias sem uso:
          entre em supabase.com/dashboard e clique em &quot;Restore project&quot;. O Treino funciona normalmente enquanto isso.
        </p>
      </div>
    </div>
  );
}

export default async function Home() {
  let dados: Awaited<ReturnType<typeof carregar>>;
  try {
    dados = await carregar();
  } catch (e) {
    console.error("Início sem banco:", e);
    return <SemBanco />;
  }
  // Primeiro acesso: ainda sem curso.
  if (!dados) redirect("/app/escolher-curso");
  const { cursos, user, grades, proprias, materiais, resumos } = dados;
  // Primeiro nome, vindo do cadastro.
  const nome = String(user.user_metadata?.nome ?? "").split(" ")[0];
  const minhas = (proprias.data ?? []) as Pick<Subject, "id" | "name">[];
  const agora = new Date();
  const hoje = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: FUSO }).format(agora);

  const stats = [
    { label: "Matérias no curso", value: grades.reduce((n, g) => n + g.length, 0) },
    { label: "Materiais enviados", value: materiais.count ?? 0 },
    { label: "Resumos gerados", value: resumos.count ?? 0 },
  ];

  return (
    <div className="space-y-12">
      <section>
        <p className="text-sm text-texto-suave first-letter:uppercase">{hoje}</p>
        <h1 className="mt-1 text-3xl sm:text-4xl">
          {saudacao(agora)}
          {nome && `, ${nome}`}
        </h1>
      </section>

      <CartaoTreino />

      <section className="grid gap-5 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <p className="text-sm text-texto-suave">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold">{s.value.toLocaleString("pt-BR")}</p>
          </div>
        ))}
      </section>

      {cursos.map((c, i) => (
        <section key={c.id}>
          <h2 className="text-xl">{c.nome}</h2>
          <div className="mt-5">
            <Grade materias={grades[i]} />
          </div>
        </section>
      ))}

      <section className="space-y-4 border-t border-borda pt-8">
        {minhas.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-texto-suave">Minhas matérias</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {minhas.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/app/materias/${s.id}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-borda px-3 py-2 text-sm hover:border-azul-principal"
                  >
                    <Icon name="livro" className="size-4 text-azul-principal" />
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <details className="group">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm text-texto-suave hover:text-azul-principal [&::-webkit-details-marker]:hidden">
            <Icon name="mais" className="size-4" />
            Criar matéria própria
          </summary>
          <div className="mt-4 max-w-2xl">
            <NewSubjectForm />
          </div>
        </details>
      </section>
    </div>
  );
}

function CartaoTreino() {
  return (
    <Link
      href="/app/treino"
      className="card group flex flex-col gap-4 border-azul-principal/40 bg-azul-claro/60 transition hover:border-azul-principal sm:flex-row sm:items-center sm:justify-between sm:p-7"
    >
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-azul-principal text-sobre-azul">
          <Icon name="questoes" className="size-6" />
        </span>
        <div>
          <h2 className="text-xl">Treino de provas</h2>
          <p className="mt-1 text-sm text-texto-suave">10 questões de A a E, correção na hora, &quot;Entenda que…&quot; e rodada de verificação.</p>
        </div>
      </div>
      <span className="btn shrink-0 group-hover:brightness-110">Treinar agora →</span>
    </Link>
  );
}
