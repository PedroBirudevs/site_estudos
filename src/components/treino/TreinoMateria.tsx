"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { montarProva, montarReforco, pontosFracos, type Item } from "@/lib/treino/motor";
import type { Banco } from "@/lib/treino/tipos";
import { Icon } from "../Icon";
import { Entenda, Prova, type TipoRodada } from "./Prova";
import { useProgresso } from "./useProgresso";

type Aba = "treinar" | "fracos" | "resumo";

export function TreinoMateria({ banco }: { banco: Banco }) {
  const { progresso, salvar, zerar, carregado } = useProgresso(banco.id);
  const [aba, setAba] = useState<Aba>("treinar");
  const [rodada, setRodada] = useState<{ tipo: TipoRodada; itens: Item[]; parte?: string } | null>(null);

  const fracos = useMemo(() => pontosFracos(banco, progresso), [banco, progresso]);
  const vistos = banco.conceitos.filter((c) => progresso[c.id]).length;
  const dominados = banco.conceitos.filter((c) => {
    const p = progresso[c.id];
    return p && p.firmes > p.erros + p.chutes;
  }).length;
  const totalQuestoes = banco.conceitos.reduce((n, c) => n + c.questoes.length, 0);

  if (rodada) {
    return (
      <Prova
        banco={banco}
        itensIniciais={rodada.itens}
        tipoInicial={rodada.tipo}
        parte={rodada.parte}
        progresso={progresso}
        salvar={salvar}
        sair={() => setRodada(null)}
      />
    );
  }

  const iniciar = (parte?: string) => setRodada({ tipo: "prova", itens: montarProva(banco, progresso, { parte }), parte });

  return (
    <div className="space-y-8">
      <div>
        <Link href="/app/treino" className="inline-flex items-center gap-1 text-sm text-texto-suave hover:text-azul-principal">
          <Icon name="voltar" className="size-4" /> Treino
        </Link>
        <h1 className="mt-2 text-3xl sm:text-4xl">{banco.nome}</h1>
        <p className="mt-2 max-w-2xl text-texto-suave">{banco.descricao}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat rotulo="Assuntos já treinados" valor={`${vistos}/${banco.conceitos.length}`} />
        <Stat rotulo="Assuntos dominados" valor={String(dominados)} destaque="text-sucesso" />
        <Stat rotulo="Pontos fracos" valor={String(fracos.length)} destaque={fracos.length ? "text-aviso" : undefined} />
      </div>

      <nav className="flex gap-1 rounded-xl border border-borda bg-superficie p-1" aria-label="Seções">
        {(
          [
            ["treinar", "Treinar"],
            ["fracos", `Pontos fracos${fracos.length ? ` (${fracos.length})` : ""}`],
            ["resumo", "Resumo"],
          ] as const
        ).map(([id, nome]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            aria-current={aba === id ? "page" : undefined}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${aba === id ? "bg-azul-principal text-sobre-azul" : "text-texto-suave hover:text-texto"}`}
          >
            {nome}
          </button>
        ))}
      </nav>

      {aba === "treinar" && (
        <section className="space-y-6">
          <div className="card space-y-5 sm:p-8">
            <div>
              <h2 className="text-xl">Prova de 10 questões</h2>
              <p className="mt-2 text-texto-suave">
                Questões de A a E, uma por vez. Você pode <b className="text-texto">riscar</b> as alternativas que acha que não são e marcar
                <b className="text-aviso"> &quot;chutei&quot;</b> quando não tiver certeza. A correção vem na hora, com a explicação e uma frase para decorar.
                Acertando 7 sem chute, vem a <b className="text-texto">verificação</b>: 10 questões diferentes sobre os mesmos assuntos.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button disabled={!carregado} onClick={() => iniciar()} className="btn px-6 py-3 text-base">
                Começar prova (tudo)
              </button>
              {banco.partes.map((p) => (
                <button key={p.id} disabled={!carregado} onClick={() => iniciar(p.id)} className="btn-secundario px-5 py-3">
                  Só {p.id}: {p.nome}
                </button>
              ))}
            </div>
            <p className="text-xs text-texto-suave">
              {banco.conceitos.length} assuntos · {totalQuestoes} questões no banco. A prova escolhe primeiro o que você nunca viu ou errou.
            </p>
          </div>
          {vistos > 0 && (
            <button
              onClick={() => confirm("Apagar todo o seu progresso nesta matéria?") && zerar()}
              className="text-xs text-texto-suave underline-offset-4 hover:text-erro hover:underline"
            >
              Zerar progresso desta matéria
            </button>
          )}
        </section>
      )}

      {aba === "fracos" && (
        <section className="space-y-4">
          {fracos.length === 0 ? (
            <div className="card text-texto-suave">
              {vistos === 0 ? "Faça uma prova primeiro: os assuntos que você errar ou chutar aparecem aqui." : "Nenhum ponto fraco agora. Continue treinando!"}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-texto-suave">Assuntos com mais erros e chutes do que acertos. Leia e depois treine só eles.</p>
                <button
                  onClick={() => setRodada({ tipo: "reforco", itens: montarReforco(banco, fracos.map((f) => f.c.id), progresso) })}
                  className="btn"
                >
                  Treinar pontos fracos
                </button>
              </div>
              <ul className="space-y-3">
                {fracos.map(({ c, p }) => (
                  <li key={c.id} className="card space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p>
                        <span className="text-xs text-texto-suave">{c.tema} · </span>
                        <span className="font-medium">{c.titulo}</span>
                      </p>
                      <p className="text-xs text-texto-suave">
                        <span className="text-sucesso">{p!.firmes} certas</span> · <span className="text-aviso">{p!.chutes} chutes</span> ·{" "}
                        <span className="text-erro">{p!.erros} erros</span>
                      </p>
                    </div>
                    <Entenda texto={c.entenda} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {aba === "resumo" && (
        // HTML estático escrito por nós (src/lib/treino/bancos), não vem de usuário.
        <article className="resumo card sm:p-8" dangerouslySetInnerHTML={{ __html: banco.resumoHtml }} />
      )}
    </div>
  );
}

function Stat({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: string }) {
  return (
    <div className="card">
      <p className="text-sm text-texto-suave">{rotulo}</p>
      <p className={`mt-2 text-3xl font-semibold ${destaque ?? ""}`}>{valor}</p>
    </div>
  );
}
