"use client";

import { useCallback, useEffect, useState } from "react";
import type { Progresso } from "@/lib/treino/motor";

// Progresso fica no navegador (localStorage), por matéria. Não precisa de banco de dados.
const chave = (bancoId: string) => `birustudy:treino:${bancoId}`;

export function useProgresso(bancoId: string) {
  const [progresso, setProgresso] = useState<Progresso>({});
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(chave(bancoId));
      if (salvo) setProgresso(JSON.parse(salvo));
    } catch {
      // localStorage indisponível ou JSON inválido: começa do zero.
    }
    setCarregado(true);
  }, [bancoId]);

  const salvar = useCallback(
    (novo: Progresso) => {
      setProgresso(novo);
      try {
        localStorage.setItem(chave(bancoId), JSON.stringify(novo));
      } catch {
        // Sem localStorage o treino funciona igual, só não lembra depois.
      }
    },
    [bancoId],
  );

  const zerar = useCallback(() => salvar({}), [salvar]);

  return { progresso, salvar, zerar, carregado };
}
