import { ai, CHAT_MODEL, MAX_STEPS } from "../config.js";
import { toolDeclarations, toolFunctions } from "../tools/index.js";

export async function runAgent(question) {
  const contents = [{ role: "user", parts: [{ text: question }] }];
  const toolsUsed = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await ai.models.generateContent({
      model: CHAT_MODEL,
      contents,
      config: { tools: [{ functionDeclarations: toolDeclarations }] },
    });

    if (!response.functionCalls?.length) {
      return { answer: response.text, toolsUsed };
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
