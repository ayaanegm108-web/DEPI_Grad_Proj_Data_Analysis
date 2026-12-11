export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY environment variable' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const {
      message,
      prompt,
      text,
      messages,
      history,
      contents: rawContents,
      systemInstruction,
      systemPrompt,
      context,
    } = body;

    let contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(rawContents) && rawContents.length > 0) {
      contents = rawContents;
    } else {
      const chatHistory = Array.isArray(messages) ? messages : Array.isArray(history) ? history : [];
      for (const item of chatHistory) {
        const firstPart = Array.isArray(item?.parts) ? item.parts.at(0) : null;
        const msgText = firstPart?.text ?? item?.content ?? item?.text ?? item?.message ?? '';
        if (msgText) {
          contents.push({
            role: item.role === 'assistant' || item.role === 'model' ? 'model' : 'user',
            parts: [{ text: String(msgText) }],
          });
        }
      }

      const singleInput = message ?? prompt ?? text;
      if (singleInput) {
        contents.push({
          role: 'user',
          parts: [{ text: String(singleInput) }],
        });
      }
    }

    if (contents.length === 0) {
      return res.status(400).json({ error: 'No message or contents provided' });
    }

    const sysText = systemInstruction || systemPrompt || context;
    const payload: Record<string, any> = { contents };
    if (sysText) {
      payload.systemInstruction = {
        parts: [{ text: typeof sysText === 'string' ? sysText : JSON.stringify(sysText) }],
      };
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || 'Gemini API request failed',
        details: data,
      });
    }

    const firstCandidate = Array.isArray(data?.candidates) ? data.candidates.at(0) : null;
    const parts = Array.isArray(firstCandidate?.content?.parts) ? firstCandidate.content.parts : [];
    const replyText = parts.map((p: any) => p?.text || '').join('').trim();

    return res.status(200).json({
      text: replyText,
      reply: replyText,
      response: replyText,
      candidates: data?.candidates,
    });
  } catch (err: any) {
    return res.status(500).json({
      error: err?.message || 'Internal server error in /api/gemini/chat',
    });
  }
}
