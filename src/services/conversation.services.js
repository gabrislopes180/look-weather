import { randomUUID } from "node:crypto";

// fica em memória: reiniciar o servidor apaga tudo
const conversations = new Map();

export function createConversation() {
  const id = randomUUID();
  conversations.set(id, []);
  return id;
}

export function getHistory(conversationId) {
  return conversations.get(conversationId) ?? null;
}

export function saveHistory(conversationId, contents) {
  conversations.set(conversationId, contents);
}
