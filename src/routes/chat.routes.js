import { Router } from "express";
import { runAgent } from "../services/agent.services.js";
import {
  createConversation,
  getHistory,
  saveHistory,
} from "../services/conversation.services.js";

const router = Router();

router.post("/chat", async (req, res) => {
  const { question } = req.body;
  let { conversationId } = req.body;

  if (!question) {
    return res.status(400).json({ error: "campo 'question' é obrigatório" });
  }

  if (!conversationId) {
    conversationId = createConversation();
  }

  const history = getHistory(conversationId);
  if (history === null) {
    return res.status(404).json({ error: "conversa não encontrada" });
  }

  try {
    const { answer, toolsUsed, contents } = await runAgent(question, history);
    saveHistory(conversationId, contents);
    res.json({ conversationId, question, answer, toolsUsed });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
