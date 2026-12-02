/**
 * Single-file LLM provider adapter for Safe Space Amharic Guide.
 * Reads LLM_PROVIDER ("claude" | "gemini", default "claude") from server env vars.
 * API keys stay strictly on the server and never reach the client.
 */

export async function generateGuideReply({ systemPrompt, messages, timeoutMs = 8000 }) {
  const provider = (process.env.LLM_PROVIDER || 'claude').toLowerCase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === 'gemini') {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured');
      }

      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const contents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 450,
            },
          }),
        }
      );

      if (!res.ok) throw new Error(`Gemini error ${res.status}`);
      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!reply) throw new Error('Empty Gemini response');
      return { reply, provider: 'gemini' };
    }

    // Default: "claude"
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is not configured');
    }

    const model = process.env.CLAUDE_MODEL || 'claude-3-5-sonnet-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        max_tokens: 450,
        temperature: 0.4,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!res.ok) throw new Error(`Claude error ${res.status}`);
    const data = await res.json();
    const reply = data?.content?.[0]?.text?.trim();
    if (!reply) throw new Error('Empty Claude response');
    return { reply, provider: 'claude' };
  } finally {
    clearTimeout(timer);
  }
}
