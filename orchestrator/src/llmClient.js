import dotenv from 'dotenv';
dotenv.config();

/**
 * Executes an LLM API call using the Anthropic Messages API with automated retries (429/5xx)
 * and fail-fast behavior for client errors (4xx).
 * 
 * @param {Object} params
 * @param {string} params.system - System prompt context
 * @param {string} params.prompt - User prompt / payload
 * @param {number} [params.maxTokens=4000] - Maximum completion tokens
 * @param {number} [params.retries=2] - Number of retry attempts for transient errors
 * @returns {Promise<string>} Raw text output from model
 */
export async function callModel({ system, prompt, maxTokens = 4000, retries = 2 }) {
  const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

  if (!anthropicApiKey) {
    throw new Error(
      'Missing API Key. ANTHROPIC_API_KEY is not configured in environment variables.'
    );
  }

  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';
  const url = 'https://api.anthropic.com/v1/messages';

  const payload = {
    model,
    max_tokens: maxTokens,
    system: system || undefined,
    messages: [{ role: 'user', content: prompt }]
  };

  let attempt = 0;
  let delay = 1000;

  while (attempt <= retries) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'x-api-key': anthropicApiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errorBody = await res.text();
        const error = new Error(`Anthropic API Error (${res.status}): ${errorBody}`);
        error.status = res.status;
        throw error;
      }

      const data = await res.json();
      const text = data.content?.[0]?.text;
      if (!text) {
        throw new Error('Anthropic API returned an empty content array.');
      }

      return text;
    } catch (error) {
      const status = error.status;

      // Fail fast on client errors (400-499, excluding 429 Rate Limit)
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw new Error(`LLM Client Fatal Error (${status}): ${error.message}`);
      }

      attempt++;
      if (attempt > retries) {
        throw new Error(
          `LLM Client failed after ${retries + 1} attempts. Error: ${error.message}`
        );
      }

      console.warn(`[llmClient] Attempt ${attempt} failed (${error.message}). Retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
}

/**
 * Robustly parses JSON response text, handling markdown fences (```json ... ```)
 * and extracting the outermost {...} JSON block.
 * 
 * @param {string} text - Raw string output from LLM
 * @returns {Object} Parsed JSON object
 */
export function parseJsonResponse(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('parseJsonResponse received empty or non-string input.');
  }

  // 1. Strip markdown code fences if present
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
  cleaned = cleaned.replace(/\s*```$/i, '');

  // 2. Extract outermost JSON object bracket {...}
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  // 3. Attempt JSON parse
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new Error(
      `Failed to parse JSON response: ${err.message}\n---\nRAW TEXT OUTPUT:\n${text}\n---`
    );
  }
}
