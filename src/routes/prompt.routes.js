import { Router } from "express";
import { answerWithDocuments } from "../services/rag.services.js";

const router = Router();

router.post("/prompt", async (req, res) => {
  const { question } = req.body;
  if (!question) {
    return res.status(400).json({ error: "campo 'question' é obrigatório" });
  }

  const result = await answerWithDocuments(question);
  res.json({ question, ...result });
});

export default router;
