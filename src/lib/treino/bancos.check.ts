// Conferência do banco de questões. Rode com: npx tsx src/lib/treino/bancos.check.ts
import { BANCOS } from "./bancos";
import { montarProva, montarVerificacao, registrar, statusDe, type Progresso, type Resposta } from "./motor";
import { validarBanco } from "./motor";

let falhou = false;
for (const b of BANCOS) {
  const erros = validarBanco(b);
  const total = b.conceitos.reduce((n, c) => n + c.questoes.length, 0);
  console.log(`${b.nome}: ${b.conceitos.length} conceitos, ${total} questões`);
  if (erros.length) {
    falhou = true;
    erros.forEach((e) => console.log("  ERRO", e));
  }
  // Simula prova + verificação e confere que a verificação troca a questão.
  let prog: Progresso = {};
  const prova = montarProva(b, prog);
  if (prova.length !== 10 || new Set(prova.map((i) => i.conceitoId)).size !== 10) {
    falhou = true;
    console.log("  ERRO prova não tem 10 conceitos distintos");
  }
  const respostas: Resposta[] = prova.map((item) => {
    const q = b.conceitos.find((c) => c.id === item.conceitoId)!.questoes.find((x) => x.id === item.questaoId)!;
    const r = { item, escolha: q.correta, chutei: false, status: statusDe(true, false) };
    prog = registrar(prog, r);
    return r;
  });
  const verif = montarVerificacao(b, respostas, prog);
  const repetidas = verif.filter((v) => prova.some((p) => p.questaoId === v.questaoId));
  const mesmosConceitos = verif.filter((v) => prova.some((p) => p.conceitoId === v.conceitoId)).length;
  console.log(`  verificação: ${verif.length} itens, ${mesmosConceitos} dos mesmos conceitos, ${repetidas.length} questões repetidas`);
  if (repetidas.length || mesmosConceitos !== 10) falhou = true;
  // Gabarito distribuído? (só informativo: a tela embaralha)
}
if (falhou) process.exit(1);
console.log("OK");
