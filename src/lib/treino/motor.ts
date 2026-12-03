import type { Banco, Conceito, Questao } from "./tipos";

// Regras do Treino, sem React (dá para testar com node).

export type Status = "firme" | "chute" | "erro";

export type ProgressoConceito = {
  firmes: number;
  chutes: number;
  erros: number;
  /** Ids das questões já vistas, da mais antiga para a mais recente. */
  vistas: string[];
  ultima: number;
};
export type Progresso = Record<string, ProgressoConceito>;

export type Item = { conceitoId: string; questaoId: string; ordem: number[] };

export type Resposta = {
  item: Item;
  /** Índice da alternativa escolhida, na ordem original do banco. */
  escolha: number;
  chutei: boolean;
  status: Status;
};

/** Nota mínima (acertos sem chute) para liberar a verificação. */
export const NOTA_PARA_VERIFICAR = 7;
export const TAMANHO_PROVA = 10;

type Rng = () => number;

export function embaralhar<T>(lista: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function statusDe(acertou: boolean, chutei: boolean): Status {
  if (!acertou) return "erro";
  return chutei ? "chute" : "firme";
}

/** Quanto mais alto, mais o conceito precisa cair na próxima prova. */
function prioridade(p: ProgressoConceito | undefined, rng: Rng) {
  if (!p) return 2 + rng(); // nunca visto
  return p.erros * 2 + p.chutes * 1.5 - p.firmes * 0.8 + rng() * 1.2;
}

/** Escolhe uma questão do conceito, evitando as já vistas e as proibidas. */
export function escolherQuestao(c: Conceito, p: ProgressoConceito | undefined, proibidas: string[] = [], rng: Rng = Math.random): Questao {
  const livres = c.questoes.filter((q) => !proibidas.includes(q.id));
  const base = livres.length ? livres : c.questoes;
  const naoVistas = base.filter((q) => !p?.vistas.includes(q.id));
  if (naoVistas.length) return naoVistas[Math.floor(rng() * naoVistas.length)];
  // Todas vistas: pega a vista há mais tempo.
  const vistas = p?.vistas ?? [];
  return [...base].sort((a, b) => vistas.indexOf(a.id) - vistas.indexOf(b.id))[0];
}

function item(c: Conceito, q: Questao, rng: Rng): Item {
  return { conceitoId: c.id, questaoId: q.id, ordem: embaralhar([0, 1, 2, 3, 4], rng) };
}

export function montarProva(banco: Banco, progresso: Progresso, opcoes: { parte?: string; quantidade?: number; rng?: Rng } = {}): Item[] {
  const rng = opcoes.rng ?? Math.random;
  const n = opcoes.quantidade ?? TAMANHO_PROVA;
  const pool = banco.conceitos.filter((c) => !opcoes.parte || c.parte === opcoes.parte);
  const ordenados = [...pool].sort((a, b) => prioridade(progresso[b.id], rng) - prioridade(progresso[a.id], rng));
  return embaralhar(ordenados.slice(0, n), rng).map((c) => item(c, escolherQuestao(c, progresso[c.id], [], rng), rng));
}

/**
 * Verificação: os mesmos conceitos que a pessoa acertou, com OUTRA questão.
 * Se faltar conceito para chegar a 10, completa com conceitos novos da mesma parte.
 */
export function montarVerificacao(banco: Banco, respostas: Resposta[], progresso: Progresso, opcoes: { parte?: string; rng?: Rng } = {}): Item[] {
  const rng = opcoes.rng ?? Math.random;
  const porId = new Map(banco.conceitos.map((c) => [c.id, c]));
  const acertos = respostas.filter((r) => r.status !== "erro");
  const itens = acertos.map((r) => {
    const c = porId.get(r.item.conceitoId)!;
    return item(c, escolherQuestao(c, progresso[c.id], [r.item.questaoId], rng), rng);
  });
  return completar(banco, progresso, itens, opcoes.parte, rng);
}

/** Reforço: conceitos que a pessoa errou ou chutou, com outra questão. */
export function montarReforco(banco: Banco, conceitoIds: string[], progresso: Progresso, opcoes: { parte?: string; rng?: Rng; evitar?: Record<string, string> } = {}): Item[] {
  const rng = opcoes.rng ?? Math.random;
  const itens = conceitoIds
    .map((id) => banco.conceitos.find((c) => c.id === id))
    .filter((c): c is Conceito => !!c)
    .slice(0, TAMANHO_PROVA)
    .map((c) => item(c, escolherQuestao(c, progresso[c.id], opcoes.evitar?.[c.id] ? [opcoes.evitar[c.id]] : [], rng), rng));
  return completar(banco, progresso, itens, opcoes.parte, rng);
}

function completar(banco: Banco, progresso: Progresso, itens: Item[], parte: string | undefined, rng: Rng) {
  if (itens.length >= TAMANHO_PROVA) return embaralhar(itens, rng).slice(0, TAMANHO_PROVA);
  const usados = new Set(itens.map((i) => i.conceitoId));
  const extra = montarProva(
    { ...banco, conceitos: banco.conceitos.filter((c) => !usados.has(c.id)) },
    progresso,
    { parte, quantidade: TAMANHO_PROVA - itens.length, rng },
  );
  return embaralhar([...itens, ...extra], rng);
}

export function registrar(progresso: Progresso, r: Resposta): Progresso {
  const atual = progresso[r.item.conceitoId] ?? { firmes: 0, chutes: 0, erros: 0, vistas: [], ultima: 0 };
  const vistas = [...atual.vistas.filter((v) => v !== r.item.questaoId), r.item.questaoId];
  return {
    ...progresso,
    [r.item.conceitoId]: {
      firmes: atual.firmes + (r.status === "firme" ? 1 : 0),
      chutes: atual.chutes + (r.status === "chute" ? 1 : 0),
      erros: atual.erros + (r.status === "erro" ? 1 : 0),
      vistas,
      ultima: Date.now(),
    },
  };
}

/** Conceitos que ainda pedem estudo: mais erros/chutes do que acertos firmes. */
export function pontosFracos(banco: Banco, progresso: Progresso) {
  return banco.conceitos
    .map((c) => ({ c, p: progresso[c.id] }))
    .filter(({ p }) => p && p.erros + p.chutes > p.firmes)
    .sort((a, b) => b.p!.erros + b.p!.chutes - b.p!.firmes - (a.p!.erros + a.p!.chutes - a.p!.firmes));
}

export function questaoDe(banco: Banco, it: Item) {
  const c = banco.conceitos.find((x) => x.id === it.conceitoId)!;
  const q = c.questoes.find((x) => x.id === it.questaoId)!;
  return { c, q };
}

/** Conferência do banco (usada no teste): ids únicos, 5 alternativas, gabarito válido, 2+ questões por conceito. */
export function validarBanco(banco: Banco): string[] {
  const erros: string[] = [];
  const ids = new Set<string>();
  for (const c of banco.conceitos) {
    if (ids.has(c.id)) erros.push(`conceito repetido: ${c.id}`);
    ids.add(c.id);
    if (c.questoes.length < 2) erros.push(`${c.id}: precisa de 2+ questões`);
    if (!banco.partes.some((p) => p.id === c.parte)) erros.push(`${c.id}: parte inválida ${c.parte}`);
    for (const q of c.questoes) {
      if (ids.has(q.id)) erros.push(`questão repetida: ${q.id}`);
      ids.add(q.id);
      if (q.alternativas.length !== 5) erros.push(`${q.id}: precisa de 5 alternativas`);
      if (!(q.correta >= 0 && q.correta <= 4)) erros.push(`${q.id}: gabarito fora de 0–4`);
      if (new Set(q.alternativas).size !== 5) erros.push(`${q.id}: alternativas repetidas`);
      if (/\b(letra|alternativa) [A-E]\b/.test(q.explicacao)) erros.push(`${q.id}: explicação cita letra (a ordem é embaralhada)`);
    }
  }
  return erros;
}
