// Banco fixo de questões do Treino (escrito à mão a partir dos slides, sem IA na hora).
// Cada conceito tem 2+ questões diferentes com a mesma ideia: a rodada de verificação
// usa uma questão que a pessoa ainda não viu para checar se ela entendeu ou chutou.

export type Questao = {
  id: string;
  enunciado: string;
  /** Print de terminal, código ou tabela em texto, mostrado em fonte mono. */
  contexto?: string;
  /** Exatamente 5 alternativas (A–E). A ordem é embaralhada na tela. */
  alternativas: [string, string, string, string, string];
  /** Índice (0–4) da alternativa correta, na ordem acima. */
  correta: number;
  explicacao: string;
};

export type Conceito = {
  id: string;
  /** Agrupamento que aparece na tela (ex.: "Docker"). */
  tema: string;
  /** Parte da matéria, para filtrar (ex.: "N1", "N2"). */
  parte: string;
  titulo: string;
  /** Frase curta para decorar: aparece depois de responder e no resultado. */
  entenda: string;
  questoes: Questao[];
};

export type Banco = {
  id: string;
  nome: string;
  descricao: string;
  partes: { id: string; nome: string }[];
  conceitos: Conceito[];
  /** Resumo em HTML estático (conteúdo nosso, não vem do usuário). */
  resumoHtml: string;
};
