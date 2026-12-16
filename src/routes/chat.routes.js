import { Router } from "express";
import { runAgent } from "../services/agent.services.js";

const router = Router();

router.post("/chat", async (req, res) => {
  const { question } = req.body;
  if (!question) {
    return res.status(400).json({ error: "campo 'question' é obrigatório" });
  }

  try {
    const result = await runAgent(question);
    res.json({ question, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
