import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const CHAT_MODEL = "gemini-3.5-flash-lite";
export const EMBEDDING_MODEL = "gemini-embedding-001";

export const TOP_K = 3;
export const MIN_SCORE = 0.6;
export const MAX_STEPS = 5;
export const MAX_TURNS = 5;
