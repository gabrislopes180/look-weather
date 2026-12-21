import fs from "node:fs/promises";
import {
  ai,
  CHAT_MODEL,
  EMBEDDING_MODEL,
  TOP_K,
  MIN_SCORE,
} from "../config.js";
import { cosineSimilarity } from "../utils/cosine-similarity.js";
import { RAG_SYSTEM_PROMPT } from "../prompts/rag.prompt.js";
import { withRetry } from "../utils/with-retry.js";

// busca os chunks mais relevantes (é isto que vai virar tool)
export async function searchDocuments(question) {
  const response = await withRetry(
    () =>
      ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: question,
        config: { taskType: "RETRIEVAL_QUERY" },
      }),
    { label: "embedContent" },
  );
  const questionVector = response.embeddings[0].values;

  const chunks = JSON.parse(await fs.readFile("db-vector.json", "utf-8"));

  return chunks
    .map((chunk) => ({
      source: chunk.source,
      text: chunk.text,
      score: cosineSimilarity(questionVector, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .filter((chunk) => chunk.score >= MIN_SCORE)
    .slice(0, TOP_K);
}

// fluxo completo do /prompt: busca + resposta
export async function answerWithDocuments(question) {
  const topChunks = await searchDocuments(question);

  if (topChunks.length === 0) {
    return {
      answer: "Não tenho informações sobre esse assunto.",
      found: false,
      sources: [],
    };
  }

  const context = topChunks
    .map((chunk, i) => `[${i + 1}] (fonte: ${chunk.source})\n${chunk.text}`)
    .join("\n\n");

  const llmResponse = await ai.models.generateContent({
    model: CHAT_MODEL,
    contents: `Contexto:\n${context}\n\nPergunta: ${question}`,
    config: { systemInstruction: RAG_SYSTEM_PROMPT },
  });

  return {
    answer: llmResponse.text,
    found: true,
    sources: topChunks.map((c) => ({ source: c.source, score: c.score })),
  };
}
