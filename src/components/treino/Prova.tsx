"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  NOTA_PARA_VERIFICAR,
  montarReforco,
  montarVerificacao,
  questaoDe,
  registrar,
  statusDe,
  type Item,
  type Progresso,
  type Resposta,
  type Status,
} from "@/lib/treino/motor";
import type { Banco } from "@/lib/treino/tipos";
import { Icon } from "../Icon";

export type TipoRodada = "prova" | "verificacao" | "reforco";

const LETRAS = ["A", "B", "C", "D", "E"];
const NOME_RODADA: Record<TipoRodada, string> = {
  prova: "Prova",
  verificacao: "Verificação",
  reforco: "Reforço",
};

const COR_STATUS: Record<Status, string> = {
  firme: "bg-sucesso",
  chute: "bg-aviso",
  erro: "bg-erro",
};

export function Prova({
  banco,
  itensIniciais,
  tipoInicial,
  parte,
  progresso,
  salvar,
  sair,
}: {
  banco: Banco;
  itensIniciais: Item[];
  tipoInicial: TipoRodada;
  parte?: string;
  progresso: Progresso;
  salvar: (p: Progresso) => void;
  sair: () => void;
}) {
  const [tipo, setTipo] = useState<TipoRodada>(tipoInicial);
  const [itens, setItens] = useState<Item[]>(itensIniciais);
  const [idx, setIdx] = useState(0);
  const [respostas, setRespostas] = useState<Resposta[]>([]);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [riscadas, setRiscadas] = useState<number[]>([]);
  const [chutei, setChutei] = useState(false);
  const [confirmada, setConfirmada] = useState(false);
  const [verResultado, setVerResultado] = useState(false);

  const atual = itens[idx];
  const { c, q } = useMemo(() => questaoDe(banco, atual), [banco, atual]);
  const respostaAtual = confirmada ? respostas[respostas.length - 1] : undefined;

  const escolher = useCallback(
    (orig: number) => {
      if (confirmada || riscadas.includes(orig)) return;
      setEscolha(orig);
    },
    [confirmada, riscadas],
  );

  const riscar = useCallback(
    (orig: number) => {
      if (confirmada) return;
      setRiscadas((r) => (r.includes(orig) ? r.filter((x) => x !== orig) : [...r, orig]));
      setEscolha((e) => (e === orig ? null : e));
    },
    [confirmada],
  );

  const confirmar = useCallback(() => {
    if (escolha === null || confirmada) return;
    const r: Resposta = { item: atual, escolha, chutei, status: statusDe(escolha === q.correta, chutei) };
    setRespostas((rs) => [...rs, r]);
    salvar(registrar(progresso, r));
    setConfirmada(true);
  }, [escolha, confirmada, atual, chutei, q.correta, salvar, progresso]);

  const proxima = useCallback(() => {
    if (idx === itens.length - 1) {
      setVerResultado(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setEscolha(null);
    setRiscadas([]);
    setChutei(false);
    setConfirmada(false);
    setIdx(idx + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [idx, itens.length]);

  const comecar = useCallback((novoTipo: TipoRodada, novos: Item[]) => {
    setTipo(novoTipo);
    setItens(novos);
    setIdx(0);
    setRespostas([]);
    setEscolha(null);
    setRiscadas([]);
    setChutei(false);
    setConfirmada(false);
    setVerResultado(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Teclado: A–E marca, Shift+A–E risca, Enter confirma/avança, ? marca chute.
  useEffect(() => {
    if (verResultado) return;
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const pos = LETRAS.indexOf(e.key.toUpperCase());
      if (pos >= 0 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const orig = atual.ordem[pos];
        if (e.shiftKey) riscar(orig);
        else escolher(orig);
        e.preventDefault();
      } else if (e.key === "Enter") {
        if (confirmada) proxima();
        else confirmar();
        e.preventDefault();
      } else if (e.key === "?" && !confirmada) {
        setChutei((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [verResultado, atual, confirmada, escolher, riscar, confirmar, proxima]);

  if (verResultado) {
    return <Resultado banco={banco} tipo={tipo} respostas={respostas} progresso={progresso} parte={parte} comecar={comecar} sair={sair} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Cabeçalho da rodada */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={sair} className="rounded-lg p-2 text-texto-suave hover:bg-superficie hover:text-texto" aria-label="Sair da prova">
            <Icon name="voltar" />
          </button>
          <span className="rounded-full border border-azul-principal/40 bg-azul-claro px-3 py-1 text-xs font-semibold uppercase tracking-wide text-azul-principal">
            {NOME_RODADA[tipo]}
          </span>
          <span className="text-sm text-texto-suave">
            Questão <b className="text-texto">{idx + 1}</b> de {itens.length}
          </span>
        </div>
        <span className="text-xs text-texto-suave">
          {c.tema} · {c.parte}
        </span>
      </div>
      <ol className="flex gap-1.5" aria-label="Andamento">
        {itens.map((it, i) => {
          const r = respostas[i];
          return (
            <li
              key={it.questaoId + i}
              className={`h-1.5 flex-1 rounded-full ${r ? COR_STATUS[r.status] : i === idx ? "bg-azul-principal" : "bg-borda"}`}
            />
          );
        })}
      </ol>

      {/* Enunciado */}
      <article className="card space-y-4 sm:p-7">
        <p className="whitespace-pre-line text-[1.05rem] leading-relaxed">{q.enunciado}</p>
        {q.contexto && (
          <pre className="overflow-x-auto rounded-lg border border-borda bg-fundo px-4 py-3 font-mono text-sm leading-relaxed text-texto">{q.contexto}</pre>
        )}
      </article>

      {/* Alternativas */}
      <ul className="space-y-2.5">
        {atual.ordem.map((orig, pos) => {
          const riscada = riscadas.includes(orig);
          const marcada = escolha === orig;
          const certa = orig === q.correta;
          let estilo = "border-borda bg-superficie hover:border-azul-principal/60";
          let letra = "bg-fundo text-texto-suave";
          if (confirmada && certa) {
            estilo = "border-sucesso bg-sucesso/10";
            letra = "bg-sucesso text-fundo";
          } else if (confirmada && marcada) {
            estilo = "border-erro bg-erro/10";
            letra = "bg-erro text-fundo";
          } else if (marcada) {
            estilo = "border-azul-principal bg-azul-claro";
            letra = "bg-azul-principal text-sobre-azul";
          }
          return (
            <li key={orig} className={`flex items-stretch overflow-hidden rounded-xl border transition ${estilo} ${riscada && !confirmada ? "opacity-45" : ""}`}>
              <button
                onClick={() => escolher(orig)}
                disabled={confirmada || riscada}
                className="flex flex-1 items-start gap-3 px-4 py-3.5 text-left disabled:cursor-default"
              >
                <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-md text-sm font-semibold ${letra}`}>{LETRAS[pos]}</span>
                <span className={`leading-relaxed ${riscada ? "line-through decoration-2" : ""}`}>{q.alternativas[orig]}</span>
              </button>
              {!confirmada ? (
                <button
                  onClick={() => riscar(orig)}
                  title={riscada ? "Desfazer risco" : "Riscar (acho que não é)"}
                  aria-label={riscada ? `Desfazer risco da ${LETRAS[pos]}` : `Riscar a ${LETRAS[pos]}`}
                  className={`border-l border-borda px-3 text-xs font-medium transition ${riscada ? "text-azul-principal hover:bg-azul-claro" : "text-texto-suave hover:bg-fundo hover:text-erro"}`}
                >
                  {riscada ? "voltar" : <Icon name="fechar" className="size-4" />}
                </button>
              ) : (
                (certa || marcada) && (
                  <span className={`grid place-items-center px-3 ${certa ? "text-sucesso" : "text-erro"}`}>
                    <Icon name={certa ? "check" : "fechar"} className="size-5" />
                  </span>
                )
              )}
            </li>
          );
        })}
      </ul>

      {/* Ações */}
      {!confirmada ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setChutei((v) => !v)}
            aria-pressed={chutei}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
              chutei ? "border-aviso bg-aviso/15 text-aviso" : "border-borda text-texto-suave hover:border-aviso/60 hover:text-aviso"
            }`}
          >
            <span className={`grid size-4 place-items-center rounded border ${chutei ? "border-aviso bg-aviso text-fundo" : "border-texto-suave"}`}>
              {chutei && <Icon name="check" className="size-3" />}
            </span>
            Chutei / não tenho certeza
          </button>
          <button onClick={confirmar} disabled={escolha === null} className="btn px-6">
            Confirmar resposta
          </button>
        </div>
      ) : (
        respostaAtual && <Feedback resposta={respostaAtual} explicacao={q.explicacao} entenda={c.entenda} ultima={idx === itens.length - 1} proxima={proxima} />
      )}

      {!confirmada && (
        <p className="hidden text-xs text-texto-suave sm:block">
          Atalhos: <kbd>A</kbd>–<kbd>E</kbd> marca · <kbd>Shift</kbd>+letra risca · <kbd>?</kbd> chute · <kbd>Enter</kbd> confirma
        </p>
      )}
    </div>
  );
}

function Feedback({ resposta, explicacao, entenda, ultima, proxima }: { resposta: Resposta; explicacao: string; entenda: string; ultima: boolean; proxima: () => void }) {
  const titulo = resposta.status === "firme" ? "Acertou!" : resposta.status === "chute" ? "Acertou, mas no chute" : "Errou";
  const cor = resposta.status === "firme" ? "text-sucesso" : resposta.status === "chute" ? "text-aviso" : "text-erro";
  return (
    <div className="space-y-4">
      <div className="card space-y-3 sm:p-6">
        <p className={`text-lg font-semibold ${cor}`}>{titulo}</p>
        {resposta.status === "chute" && <p className="text-sm text-texto-suave">Conta como &quot;ainda não sabe&quot;: leia a explicação e grave a frase abaixo.</p>}
        <p className="leading-relaxed text-texto">{explicacao}</p>
      </div>
      <Entenda texto={entenda} />
      <div className="flex justify-end">
        <button onClick={proxima} className="btn px-6">
          {ultima ? "Ver resultado" : "Próxima questão"} <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}

export function Entenda({ texto }: { texto: string }) {
  return (
    <div className="rounded-xl border border-aviso/40 bg-aviso/10 px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-aviso">Entenda que…</p>
      <p className="mt-1.5 leading-relaxed text-texto">{texto}</p>
    </div>
  );
}

function Resultado({
  banco,
  tipo,
  respostas,
  progresso,
  parte,
  comecar,
  sair,
}: {
  banco: Banco;
  tipo: TipoRodada;
  respostas: Resposta[];
  progresso: Progresso;
  parte?: string;
  comecar: (t: TipoRodada, itens: Item[]) => void;
  sair: () => void;
}) {
  const firmes = respostas.filter((r) => r.status === "firme").length;
  const chutes = respostas.filter((r) => r.status === "chute").length;
  const erros = respostas.filter((r) => r.status === "erro").length;
  const passou = firmes >= NOTA_PARA_VERIFICAR;
  const fracos = respostas.filter((r) => r.status !== "firme");
  const fortes = respostas.filter((r) => r.status === "firme");

  let titulo: string;
  let texto: string;
  if (passou && tipo === "verificacao") {
    titulo = "Confirmado: você sabe mesmo!";
    texto = "Acertou questões diferentes sobre os mesmos assuntos. Não foi sorte. Faça outra prova para cobrir assuntos novos.";
  } else if (passou) {
    titulo = "Parabéns, você entendeu!";
    texto = "Agora vem a verificação: 10 questões diferentes sobre o que você acertou, para ver se você sabe mesmo ou se foi na maré.";
  } else {
    titulo = "Ainda não. Vamos reforçar";
    texto = `Para passar, acerte pelo menos ${NOTA_PARA_VERIFICAR} sem chutar. Leia os "Entenda que…" abaixo e refaça só o que você errou ou chutou, com questões diferentes.`;
  }

  const evitar = Object.fromEntries(respostas.map((r) => [r.item.conceitoId, r.item.questaoId]));

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="card text-center sm:p-10">
        <p className="text-sm font-medium uppercase tracking-wide text-texto-suave">Resultado · {NOME_RODADA[tipo]}</p>
        <p className="mt-3 text-6xl font-semibold tracking-tight">
          {firmes}
          <span className="text-3xl text-texto-suave">/{respostas.length}</span>
        </p>
        <p className="mt-1 text-sm text-texto-suave">acertos sem chute</p>
        <div className="mx-auto mt-6 flex max-w-md justify-center gap-3 text-sm">
          <span className="flex-1 rounded-lg border border-sucesso/40 bg-sucesso/10 px-3 py-2 text-sucesso">{firmes} certas</span>
          <span className="flex-1 rounded-lg border border-aviso/40 bg-aviso/10 px-3 py-2 text-aviso">{chutes} no chute</span>
          <span className="flex-1 rounded-lg border border-erro/40 bg-erro/10 px-3 py-2 text-erro">{erros} erradas</span>
        </div>
        <h2 className={`mt-8 text-2xl ${passou ? "text-sucesso" : "text-texto"}`}>{titulo}</h2>
        <p className="mx-auto mt-2 max-w-lg text-texto-suave">{texto}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {passou && tipo !== "verificacao" && (
            <button onClick={() => comecar("verificacao", montarVerificacao(banco, respostas, progresso, { parte }))} className="btn px-6">
              Fazer a verificação
            </button>
          )}
          {!passou && fracos.length > 0 && (
            <button
              onClick={() => comecar("reforco", montarReforco(banco, fracos.map((r) => r.item.conceitoId), progresso, { parte, evitar }))}
              className="btn px-6"
            >
              Refazer o que errei
            </button>
          )}
          <button onClick={sair} className="btn-secundario px-6">
            Voltar ao início
          </button>
        </div>
      </section>

      {fracos.length > 0 && (
        <section className="space-y-4">
          <h3 className="text-lg">Para decorar ({fracos.length})</h3>
          <ListaRespostas banco={banco} respostas={fracos} />
        </section>
      )}
      {fortes.length > 0 && (
        <section className="space-y-4">
          <h3 className="text-lg">Você acertou: guarde assim ({fortes.length})</h3>
          <ListaRespostas banco={banco} respostas={fortes} />
        </section>
      )}
    </div>
  );
}

function ListaRespostas({ banco, respostas }: { banco: Banco; respostas: Resposta[] }) {
  return (
    <ul className="space-y-3">
      {respostas.map((r) => {
        const { c, q } = questaoDe(banco, r.item);
        const icone = r.status === "firme" ? "check" : r.status === "chute" ? "ponto" : "fechar";
        const cor = r.status === "firme" ? "text-sucesso" : r.status === "chute" ? "text-aviso" : "text-erro";
        return (
          <li key={r.item.questaoId} className="card space-y-3">
            <div className="flex items-start gap-3">
              <Icon name={icone} className={`mt-0.5 size-5 shrink-0 ${cor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-texto-suave">{c.tema}</p>
                <p className="font-medium">{c.titulo}</p>
                {r.status === "erro" && (
                  <p className="mt-2 text-sm">
                    <span className="text-erro line-through">{q.alternativas[r.escolha]}</span>
                    <br />
                    <span className="text-sucesso">Certa: {q.alternativas[q.correta]}</span>
                  </p>
                )}
              </div>
            </div>
            <p className="rounded-lg border border-aviso/30 bg-aviso/10 px-4 py-3 text-sm leading-relaxed">
              <b className="text-aviso">Entenda que: </b>
              {c.entenda}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
