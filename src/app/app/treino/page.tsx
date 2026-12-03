import Link from "next/link";
import { Icon } from "@/components/Icon";
import { BANCOS } from "@/lib/treino/bancos";

export const metadata = { title: "Treino · BiruStudy" };

export default function TreinoPage() {
  return (
    <div className="space-y-10">
      <section>
        <p className="text-sm font-medium uppercase tracking-wide text-azul-principal">Treino</p>
        <h1 className="mt-1 text-3xl sm:text-4xl">Responda, erre, entenda e responda de novo</h1>
        <p className="mt-3 max-w-2xl text-texto-suave">
          Provas de 10 questões de A a E com correção na hora. Risque o que não é, marque quando chutar e leia o
          &quot;Entenda que…&quot; de cada questão. Faça um pouco todo dia nas semanas antes da prova.
        </p>
      </section>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {BANCOS.map((b) => (
          <li key={b.id}>
            <Link href={`/app/treino/${b.id}`} className="card group flex h-full flex-col transition hover:border-azul-principal/60">
              <span className="grid size-11 place-items-center rounded-lg bg-azul-claro text-azul-principal">
                <Icon name="questoes" />
              </span>
              <h2 className="mt-5 text-lg">{b.nome}</h2>
              <p className="mt-2 flex-1 text-sm text-texto-suave">{b.descricao}</p>
              <p className="mt-5 text-sm font-medium text-azul-principal">
                {b.conceitos.reduce((n, c) => n + c.questoes.length, 0)} questões · treinar →
              </p>
            </Link>
          </li>
        ))}
        <li className="card flex flex-col justify-center border-dashed text-sm text-texto-suave">
          <p className="font-medium text-texto">Em breve</p>
          <p className="mt-1">Redes de Computadores, Estrutura de Dados, Engenharia de Software e Banco de Dados.</p>
        </li>
      </ul>
    </div>
  );
}
