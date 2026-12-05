import fs from "node:fs/promises";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

const DOCS_DIR = "docs";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function loadDocuments() {
  const files = await fs.readdir(DOCS_DIR);
  const txtFiles = files.filter((file) => file.endsWith(".txt"));

  const documents = [];
  for (const file of txtFiles) {
    const content = await fs.readFile(path.join(DOCS_DIR, file), "utf-8");
    documents.push({ source: file, content });
  }

  return documents;
}

// Passo 2: quebrar em chunks (por parágrafo)
function chunkDocument(doc) {
  return doc.content
    .split(/\n\s*\n/) // linha em branco = novo parágrafo
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
    .map((text, index) => ({
      id: `${doc.source}-chunk-${index}`,
      source: doc.source,
      chunkIndex: index,
      text,
    }));
}

// Passo 3: gerar embedding de cada chunk
async function embedChunks(chunks) {
  const result = [];

  for (const chunk of chunks) {
    const response = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: chunk.text,
      config: { taskType: "RETRIEVAL_DOCUMENT" },
    });

    result.push({ ...chunk, embedding: response.embeddings[0].values });
    console.log(`embedding gerado: ${chunk.id}`);
  }

  return result;
}

// Passo 4: salvar no JSON
const documents = await loadDocuments();
const chunks = documents.flatMap(chunkDocument);
const vectors = await embedChunks(chunks);

await fs.writeFile("db-vector.json", JSON.stringify(vectors, null, 2));
console.log(`${vectors.length} chunks salvos em db-vector.json`);
