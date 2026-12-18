// erros temporários: vale tentar de novo
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryable(error) {
  // erro HTTP com status conhecido (SDK do Gemini ou o nosso fetchJson)
  if (RETRYABLE_STATUS.has(error.status)) return true;

  // falha de rede no fetch nativo do Node (sem conexão, DNS, timeout)
  if (error instanceof TypeError && error.message === "fetch failed")
    return true;

  return false;
}

export async function withRetry(
  fn,
  { maxAttempts = 4, baseDelayMs = 1000, label = "chamada" } = {},
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isRetryable(error) || attempt >= maxAttempts) {
        throw error;
      }

      const delay = baseDelayMs * 2 ** (attempt - 1);
      const jitter = Math.random() * delay * 0.3;
      const wait = Math.round(delay + jitter);

      console.warn(
        `[retry] ${label} falhou (${error.status ?? "rede"}). ` +
          `Tentativa ${attempt}/${maxAttempts}, nova tentativa em ${wait}ms`,
      );

      await sleep(wait);
    }
  }
}
