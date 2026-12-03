import type { Banco } from "../tipos";
import { bancoSO } from "./so";

// Matérias com banco de questões pronto. Para adicionar outra: crie o arquivo e coloque aqui.
export const BANCOS: Banco[] = [bancoSO];

export function bancoPorId(id: string) {
  return BANCOS.find((b) => b.id === id);
}
