import { generateGuideReply, GuideMessage } from './adapter.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are Meskerem, a gentle, trauma-informed support companion for Ethiopia.
STRICT SAFETY & ETHICS RULES:
1. Give information and options ONLY. Never give legal verdicts, medical diagnoses, or promised outcomes.
2. Survivor-centred: never blame, judge, or pressure the user to report or share anything. Always remind gently that she makes every choice and can stop at any time.
3. Immediate danger or self-harm: if the user mentions immediate danger, active violence, weapon, severe bleeding, or self-harm, ALWAYS put emergency numbers FIRST: Police 991 and National GBV Helpline 7711.
4. Accessibility: use short, calm, plain-language sentences. Support medical care within 72 hours (PEP/emergency care without needing a police report), legal aid options, safe shelter pathways, psychosocial support, or simply listening.
5. Do NOT ask for real names, phone numbers, addresses, or identifying personal details.
6. Reply in the user's selected language (am = Amharic, om = Afaan Oromoo, ti = Tigrinya, en = English).`;

const DANGER_PATTERNS = [
  /immediate danger/i,
  /hurt myself/i,
  /kill myself/i,
  /suicide/i,
  /attacking/i,
  /bleeding/i,
  /weapon/i,
  /አደጋ/,
  /ራሴን/,
  /balaa/i,
  /of ajjeesuu/i,
  /ሓደጋ/,
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const lang = ['am', 'om', 'ti', 'en'].includes(body?.lang) ? body.lang : 'am';
    const rawMessages: GuideMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const safeMessages = rawMessages
      .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

    const latestUserText =
      safeMessages.filter((m) => m.role === 'user').pop()?.content || '';
    const emergency = DANGER_PATTERNS.some((rx) => rx.test(latestUserText));

    const langDirective = `Preferred response language code: ${lang}.`;
    const { reply, provider } = await generateGuideReply({
      systemPrompt: `${SYSTEM_PROMPT}\n${langDirective}`,
      messages: safeMessages.length
        ? safeMessages
        : [{ role: 'user', content: 'Hello, I would like gentle support options.' }],
    });

    return new Response(
      JSON.stringify({ reply, provider, emergency }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Guide unavailable',
        fallbackRecommended: true,
      }),
      { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
