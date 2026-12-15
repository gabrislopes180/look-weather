import express from "express";
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import fs from "node:fs/promises";
import {
  getCurrentWeather,
  getCurrentWeatherDeclaration,
} from "./tools/get-current-weather.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    ok: true,
    message: "servidor iniciado",
  });
});

const TOP_K = 3;
const MIN_SCORE = 0.6;

const SYSTEM_PROMPT = `Você é um assistente especialista em furacões históricos.
Responda APENAS com as informações fornecidas junto da pergunta.
Se a resposta não estiver nessas informações, diga de forma natural que não sabe sobre esse assunto.
Não invente dados.
Nunca mencione "contexto", "trechos", "documentos", "texto fornecido" ou qualquer detalhe de como você obteve a informação. Responda como se o conhecimento fosse seu.
Responda em português, de forma clara e natural.`;

function cosineSimilarity(a, b) {
  const dot = a.reduce((sum, value, i) => sum + value * b[i], 0);
  const normA = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0));
  const normB = Math.sqrt(b.reduce((sum, value) => sum + value * value, 0));

  return dot / (normA * normB);
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post("/prompt", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: "campo 'question' é obrigatório" });
  }

  // Passo 2: embedding da pergunta
  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: question,
    config: { taskType: "RETRIEVAL_QUERY" },
  });

  const questionVector = response.embeddings[0].values;

  const chunks = JSON.parse(await fs.readFile("db-vector.json", "utf-8"));

  //  comparar a pergunta com cada chunk
  const scored = chunks.map((chunk) => ({
    source: chunk.source,
    text: chunk.text,
    score: cosineSimilarity(questionVector, chunk.embedding),
  }));

  // ordena do mais parecido pro menos parecido
  scored.sort((a, b) => b.score - a.score);

  const topChunks = scored
    .filter((chunk) => chunk.score >= MIN_SCORE)
    .slice(0, TOP_K);

  if (topChunks.length === 0) {
    return res.json({
      question,
      answer: "Não tenho informações sobre esse assunto.",
      sources: [],
    });
  }

  const context = topChunks
    .map((chunk, i) => `[${i + 1}] (fonte: ${chunk.source})\n${chunk.text}`)
    .join("\n\n");

  const userPrompt = `Contexto:\n${context}\n\nPergunta: ${question}`;

  const llmResponse = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: userPrompt,
    config: { systemInstruction: SYSTEM_PROMPT },
  });

  // por enquanto, só pra testar
  res.status(201).json({
    question,
    answer: llmResponse.text,
    sources: topChunks.map((c) => ({ source: c.source, score: c.score })),
  });
});

const toolFunctions = {
  getCurrentWeather: getCurrentWeather,
};

app.post("/chat", async (req, res) => {
  const { question } = req.body;

  if (!question) {
    return res.status(400).json({ error: "campo 'question' é obrigatório" });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: question,
    config: {
      tools: [{ functionDeclarations: [getCurrentWeatherDeclaration] }],
    },
  });

  // caso 1: a LLM respondeu direto, sem pedir tool
  if (!response.functionCalls?.length) {
    return res.json({ answer: response.text });
  }

  // caso 2: a LLM pediu uma tool -> executar
  const call = response.functionCalls[0];
  const fn = toolFunctions[call.name];
  const toolResult = await fn(call.args);

  const contents = [
    // 1. a pergunta do usuário
    { role: "user", parts: [{ text: question }] },

    // 2. o pedido de função que a LLM fez (exatamente como ela devolveu)
    response.candidates[0].content,

    // 3. o resultado da execução
    {
      role: "user",
      parts: [
        {
          functionResponse: {
            id: call.id,
            name: call.name,
            response: toolResult,
          },
        },
      ],
    },
  ];

  // segunda chamada, agora com o resultado em mãos
  const finalResponse = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents,
    config: {
      tools: [{ functionDeclarations: [getCurrentWeatherDeclaration] }],
    },
  });

  res.json({
    answer: finalResponse.text,
    toolCalled: call.name,
    toolResult,
  });
});

app.listen(8000, () => {
  console.log("servidor iniciado");
});
