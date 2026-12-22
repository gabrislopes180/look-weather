import { randomUUID } from "node:crypto";
import { MAX_TURNS } from "../config.js";

// Percorre o histórico e anota a posição de cada pergunta real. Os resultados de tools também têm role: "user", mas não têm text, então ficam de fora.
// Se há até MAX_TURNS perguntas, não corta nada.
// Se há mais, pega a posição da pergunta que inicia a janela e corta tudo antes dela com slice.

const conversations = new Map();

// uma pergunta real do usuário: role "user" com texto (não functionResponse)
function isUserQuestion(content) {
  return content.role === "user" && content.parts.some((part) => part.text);
}

// mantém só os últimos MAX_TURNS turnos, sempre cortando no início de um turno
function trimHistory(contents) {
  const turnStarts = [];
  contents.forEach((content, index) => {
    if (isUserQuestion(content)) turnStarts.push(index);
  });

  if (turnStarts.length <= MAX_TURNS) return contents;

  const cutIndex = turnStarts[turnStarts.length - MAX_TURNS];
  return contents.slice(cutIndex);
}

export function createConversation() {
  const id = randomUUID();
  conversations.set(id, []);
  return id;
}

export function getHistory(conversationId) {
  return conversations.get(conversationId) ?? null;
}

export function saveHistory(conversationId, contents) {
  conversations.set(conversationId, trimHistory(contents));
}
