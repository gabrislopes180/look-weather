import { ai, CHAT_MODEL, MAX_STEPS } from "../config.js";
import { toolDeclarations, toolFunctions } from "../tools/index.js";
import { AGENT_SYSTEM_PROMPT } from "../prompts/agent.prompt.js";
import { withRetry } from "../utils/with-retry.js";

export async function runAgent(question, history = []) {
  const contents = [...history, { role: "user", parts: [{ text: question }] }];

  const toolsUsed = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: CHAT_MODEL,
          contents,
          config: {
            systemInstruction: AGENT_SYSTEM_PROMPT,
            tools: [{ functionDeclarations: toolDeclarations }],
          },
        }),
      { label: `generateContent (step ${step})` },
    );

    if (!response.functionCalls?.length) {
      return { answer: response.text, toolsUsed, contents };
    }

    contents.push(response.candidates[0].content);

    const responseParts = [];
    for (const call of response.functionCalls) {
      const fn = toolFunctions[call.name];
      const result = fn
        ? await fn(call.args)
        : { error: `tool '${call.name}' não existe` };

      toolsUsed.push({ step, name: call.name, args: call.args, result });
      responseParts.push({
        functionResponse: { id: call.id, name: call.name, response: result },
      });
    }

    contents.push({ role: "user", parts: responseParts });
  }

  throw new Error("limite de passos atingido");
}
