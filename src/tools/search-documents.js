import { Type } from "@google/genai";
import { searchDocuments } from "../services/rag.services.js";

export const searchDocumentsDeclaration = {
  name: "searchDocuments",
  description:
    "Busca informações na base de conhecimento sobre furacões históricos " +
    "(como Katrina, Mitch e Galveston): mortes, danos, datas, intensidade e consequências. " +
    "Use para perguntas sobre furacões e desastres do passado. " +
    "NÃO use para o clima atual, que é responsabilidade da getCurrentWeather.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description:
          "O que buscar, em linguagem natural. Ex: 'mortes no furacão Katrina'",
      },
    },
    required: ["query"],
  },
};

export async function searchDocumentsTool({ query }) {
  const chunks = await searchDocuments(query);

  if (chunks.length === 0) {
    return { found: false, message: "Nada relevante encontrado na base." };
  }

  return {
    found: true,
    results: chunks.map((c) => ({ source: c.source, text: c.text })),
  };
}
