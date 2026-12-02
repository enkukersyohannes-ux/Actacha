import crypto from 'node:crypto';
import express from 'express';
import { dbRun } from '../db.js';
import { generateGuideReply } from '../lib/llmAdapter.js';

const router = express.Router();

const GUIDE_SYSTEM_PROMPT = `You are a gentle, trauma-informed support guide for Ethiopia.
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

router.post('/guide', async (req, res) => {
  const lang = ['am', 'om', 'ti', 'en'].includes(req.body?.lang) ? req.body.lang : 'am';
  const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const safeMessages = rawMessages
    .filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string')
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

  const latestUserText = safeMessages.filter((m) => m.role === 'user').pop()?.content || '';
  const emergency = DANGER_PATTERNS.some((rx) => rx.test(latestUserText));

  try {
    const { reply, provider } = await generateGuideReply({
      systemPrompt: `${GUIDE_SYSTEM_PROMPT}\nPreferred response language code: ${lang}.`,
      messages: safeMessages.length
        ? safeMessages
        : [{ role: 'user', content: 'Hello, I would like gentle support options.' }],
    });
    return res.json({ reply, provider, emergency });
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Guide unavailable',
      fallbackRecommended: true,
      emergency,
    });
  }
});

// Anonymous write-only safe callback endpoint (NOT linked to any user account/name/phone)
router.post('/callbacks', async (req, res) => {
  try {
    const safeDay = String(req.body?.safeDay || '').trim();
    const safeWindow = String(req.body?.safeWindow || '').trim();
    const contactMethod = String(req.body?.contactMethod || '').trim();
    const language = ['am', 'om', 'ti', 'en'].includes(req.body?.language)
      ? req.body.language
      : 'am';
    const providerId = req.body?.providerId ? String(req.body.providerId).trim().slice(0, 60) : null;
    const safeNote = req.body?.safeNote ? String(req.body.safeNote).trim().slice(0, 120) : null;

    const allowedMethods = ['voice_call', 'missed_call_ping', 'trusted_friend_code', 'ussd_alert'];
    if (!safeDay || !safeWindow || !allowedMethods.includes(contactMethod)) {
      return res.status(400).json({ error: 'Safe day, time window, and contact method are required.' });
    }

    const anonRef = `MSK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const requestedDate = new Date().toISOString().slice(0, 10);

    await dbRun(
      `INSERT INTO safe_callbacks
        (id, anon_ref, provider_id, safe_day, safe_window, contact_method, language, safe_note, requested_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        anonRef,
        providerId,
        safeDay,
        safeWindow,
        contactMethod,
        language,
        safeNote,
        requestedDate,
      ]
    );

    return res.status(201).json({
      anonRef,
      safeDay,
      safeWindow,
      contactMethod,
      requestedDate,
    });
  } catch {
    return res.status(500).json({ error: 'Unable to save anonymous callback window.' });
  }
});

// Simulated USSD Aggregator Endpoint: input { sessionId, text } -> "CON ..." or "END ..."
// Never accepts or stores phone numbers.
const LANG_MAP = { '1': 'am', '2': 'om', '3': 'ti', '4': 'en' };

const USSD_COPY = {
  am: {
    menu: 'CON መስከረም / እናት (Simulated *123#)\n1. መረጃ (72ሰ/መብቶች)\n2. አገልግሎት ፈልግ\n3. ደህንነቱ የተጠበቀ ጥሪ ቀጠሮ\n4. አስቸኳይ: 991 / 7711',
    infoMenu: 'CON መረጃ ይምረጡ:\n1. በ72 ሰዓት ሕክምና\n2. የሕግ እርዳታ\n3. ደህንነቱ የተጠበቀ መጠለያ',
    info72: 'END በ72 ሰዓት ውስጥ በነጻ የጤና ማዕከል የHIV መከላከያ (PEP) ማግኘት ይቻላል። ፖሊስ ሪፖርት ግዴታ አይደለም። 7711 ይደውሉ።',
    infoLegal: 'END ነጻ የሕግ ምክር ከሴቶች ሕግ ማኅበራት ያለ ምንም ግዴታ ይገኛል። በፈለጉት ጊዜ ማቆም ይችላሉ።',
    infoShelter: 'END ደህንነቱ የተጠበቀ መጠለያ በ7711 ሪፈራል ይገኛል። አደጋ ላይ ከሆኑ 991 ይደውሉ።',
    regionMenu: 'CON ክልል ይምረጡ:\n1. ብሔራዊ (7711)\n2. አዲስ አበባ\n3. ኦሮሚያ\n4. አማራ\n5. ትግራይ',
    svcNational: 'END 7711 ብሔራዊ መስመር (24/7 ነጻ) - [Synthetic Demo, Verified 2026-11-15]',
    svcAddis: 'END Addis One-Stop Centre: +251-11-000-0101 (24/7) | Legal Aid: +251-11-000-0202 [Synthetic]',
    svcOromia: 'END Adama Trauma Clinic: +251-22-000-0303 (24/7) [Synthetic Demo]',
    svcAmhara: 'END Bahir Dar One-Stop Unit: +251-58-000-0404 (24/7) [Synthetic Demo]',
    svcTigray: 'END Tigray Legal & Support Desk: +251-34-000-0505 [Synthetic Demo]',
    cbMenu: 'CON ደህንነቱ የተጠበቀ ሰዓት:\n1. ጠዋት (09:00-12:00)\n2. ከሰዓት (15:00-18:00)\n3. ማታ (18:00-20:00)',
    cbDone: (ref, win) =>
      `END ቀጠሮ ተቀምጧል (${win})። ስም-አልባ መለያ: ${ref}። ምንም ስልክ ቁጥር አልተቀመጠም (Simulated)።`,
    emergency: 'END አስቸኳይ እርዳታ:\nፖሊስ: 991\nብሔራዊ የGBV መስመር: 7711 (24/7 ነጻ)',
    invalid: 'END የተሳሳተ ምርጫ። እባክዎ *123# እንደገና ይደውሉ።',
  },
  om: {
    menu: 'CON Safe Space (Simulated *123#)\n1. Odeeffannoo (72h)\n2. Tajaajila barbaadi\n3. Beellama bilbila nageenyaa\n4. Ariifachiisaa: 991 / 7711',
    infoMenu: 'CON Odeeffannoo filadhu:\n1. Yaala sa’aatii 72\n2. Gargaarsa seeraa\n3. Bakka qubsumaa',
    info72: 'END Sa’aatii 72 keessatti yaala PEP gabaasa poolisii malee argachuu dandeessu. 7711 bilbilaa.',
    infoLegal: 'END Gorsi seeraa bilisaa dirqama malee ni kennama. Yeroo barbaaddanitti dhaabuu dandeessu.',
    infoShelter: 'END Bakki qubsumaa karaa 7711 argama. Balaa ariifachiisaaf 991 bilbilaa.',
    regionMenu: 'CON Naannoo filadhu:\n1. Biyyaalessa (7711)\n2. Finfinnee\n3. Oromiyaa\n4. Amaaraa\n5. Tigraay',
    svcNational: 'END Sarara 7711 (24/7 Bilisa) - [Synthetic Demo, Verified 2026-11-15]',
    svcAddis: 'END Addis One-Stop: +251-11-000-0101 (24/7) [Synthetic Demo]',
    svcOromia: 'END Adama Clinic: +251-22-000-0303 (24/7) [Synthetic Demo]',
    svcAmhara: 'END Bahir Dar One-Stop: +251-58-000-0404 (24/7) [Synthetic Demo]',
    svcTigray: 'END Tigray Support Desk: +251-34-000-0505 [Synthetic Demo]',
    cbMenu: 'CON Sa’aatii mijataa:\n1. Ganama (09:00-12:00)\n2. Waaree booda (15:00-18:00)\n3. Galgala (18:00-20:00)',
    cbDone: (ref, win) =>
      `END Beellamni olkaa’ameera (${win}). ID dhokataa: ${ref}. Lakkoofsi hin kuufamne (Simulated).`,
    emergency: 'END Ariifachiisaa:\nPoolisii: 991\nSarara 7711 (24/7 Bilisa)',
    invalid: 'END Filannoo sirrii miti. Maaloo *123# irra deebi’aa.',
  },
  ti: {
    menu: 'CON ውሑስ ቦታ (Simulated *123#)\n1. ሓበሬታ (72ሰ/መሰላት)\n2. ኣገልግሎት ድለ\n3. ውሑስ ቆጸራ ጻውዒት\n4. ህጹጽ: 991 / 7711',
    infoMenu: 'CON ሓበሬታ ምረጹ:\n1. ሕክምና ኣብ 72 ሰዓት\n2. ሕጋዊ ሓገዝ\n3. ውሑስ መዕቆቢ',
    info72: 'END ኣብ ውሽጢ 72 ሰዓት ብዘይ ጸብጻብ ፖሊስ PEP ክትረኽቡ ትኽእሉ። 7711 ደውሉ።',
    infoLegal: 'END ነጻ ሕጋዊ ምኽሪ ብዘይ ግዴታ ይርከብ። ኣብ ዝደለኹም ግዜ ከተቋርጹ ትኽእሉ።',
    infoShelter: 'END ውሑስ መዕቆቢ ብ7711 ይርከብ። ንህጹጽ ሓደጋ 991 ደውሉ።',
    regionMenu: 'CON ክልል ምረጹ:\n1. ሃገራዊ (7711)\n2. ኣዲስ ኣበባ\n3. ኦሮሚያ\n4. ኣምሓራ\n5. ትግራይ',
    svcNational: 'END 7711 ሃገራዊ መስመር (24/7 ነጻ) - [Synthetic Demo, Verified 2026-11-15]',
    svcAddis: 'END Addis One-Stop: +251-11-000-0101 (24/7) [Synthetic Demo]',
    svcOromia: 'END Adama Clinic: +251-22-000-0303 (24/7) [Synthetic Demo]',
    svcAmhara: 'END Bahir Dar One-Stop: +251-58-000-0404 (24/7) [Synthetic Demo]',
    svcTigray: 'END Tigray Support Desk: +251-34-000-0505 [Synthetic Demo]',
    cbMenu: 'CON ውሑስ ሰዓት:\n1. ንግሆ (09:00-12:00)\n2. ድሕሪ ቀትሪ (15:00-18:00)\n3. ምሸት (18:00-20:00)',
    cbDone: (ref, win) =>
      `END ቆጸራ ተቐሚጡ (${win})። ስም-ኣልቦ ID: ${ref}። ቁጽሪ ስልኪ ኣይተቐመጠን (Simulated)።`,
    emergency: 'END ህጹጽ ሓገዝ:\nፖሊስ: 991\nመስመር 7711 (24/7 ነጻ)',
    invalid: 'END ጌጋ ምርጫ። *123# ዳግማይ ደውሉ።',
  },
  en: {
    menu: 'CON Safe Space (Simulated *123#)\n1. Get Info (72h / Rights)\n2. Find Services\n3. Request Safe Callback\n4. Emergency: 991 / 7711',
    infoMenu: 'CON Choose info topic:\n1. Medical care within 72h\n2. Legal aid options\n3. Safe shelter info',
    info72: 'END Free emergency care & HIV PEP are available within 72h without filing a police report. Call 7711.',
    infoLegal: 'END Free legal aid can explain options with zero pressure to report. You can stop any time.',
    infoShelter: 'END Confidential shelter referrals are coordinated via 7711. In immediate danger call 991.',
    regionMenu: 'CON Choose region:\n1. National (7711)\n2. Addis Ababa\n3. Oromia\n4. Amhara\n5. Tigray',
    svcNational: 'END 7711 National GBV Helpline (24/7 Toll-Free) [Synthetic Demo, Verified 2026-11-15]',
    svcAddis: 'END Addis One-Stop: +251-11-000-0101 (24/7) | Legal Aid: +251-11-000-0202 [Synthetic]',
    svcOromia: 'END Adama Clinic: +251-22-000-0303 (24/7) [Synthetic Demo]',
    svcAmhara: 'END Bahir Dar One-Stop: +251-58-000-0404 (24/7) [Synthetic Demo]',
    svcTigray: 'END Tigray Support Desk: +251-34-000-0505 [Synthetic Demo]',
    cbMenu: 'CON Pick safe window:\n1. Morning (09:00-12:00)\n2. Afternoon (15:00-18:00)\n3. Evening (18:00-20:00)',
    cbDone: (ref, win) =>
      `END Safe callback saved (${win}). Anon ID: ${ref}. No phone number stored (Simulated).`,
    emergency: 'END Emergency:\nPolice: 991\nNational GBV Helpline: 7711 (24/7 Free)',
    invalid: 'END Invalid choice. Please dial *123# again.',
  },
};

router.post('/ussd', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const parts = text ? text.split('*').filter((p) => p.length > 0) : [];

    if (parts.length === 0) {
      return res
        .type('text/plain; charset=utf-8')
        .send(
          'CON Safe Space (Simulated *123#)\n1. አማርኛ (Amharic)\n2. Afaan Oromoo\n3. ትግርኛ (Tigrinya)\n4. English'
        );
    }

    const lang = LANG_MAP[parts[0]];
    if (!lang) return res.type('text/plain; charset=utf-8').send(USSD_COPY.en.invalid);
    const c = USSD_COPY[lang];

    if (parts.length === 1) return res.type('text/plain; charset=utf-8').send(c.menu);
    const branch = parts[1];
    if (branch === '4') return res.type('text/plain; charset=utf-8').send(c.emergency);

    if (branch === '1') {
      if (parts.length === 2) return res.type('text/plain; charset=utf-8').send(c.infoMenu);
      if (parts[2] === '1') return res.type('text/plain; charset=utf-8').send(c.info72);
      if (parts[2] === '2') return res.type('text/plain; charset=utf-8').send(c.infoLegal);
      if (parts[2] === '3') return res.type('text/plain; charset=utf-8').send(c.infoShelter);
      return res.type('text/plain; charset=utf-8').send(c.invalid);
    }

    if (branch === '2') {
      if (parts.length === 2) return res.type('text/plain; charset=utf-8').send(c.regionMenu);
      const regions = {
        '1': c.svcNational,
        '2': c.svcAddis,
        '3': c.svcOromia,
        '4': c.svcAmhara,
        '5': c.svcTigray,
      };
      return res.type('text/plain; charset=utf-8').send(regions[parts[2]] || c.invalid);
    }

    if (branch === '3') {
      if (parts.length === 2) return res.type('text/plain; charset=utf-8').send(c.cbMenu);
      const windows = { '1': '09:00-12:00', '2': '15:00-18:00', '3': '18:00-20:00' };
      const chosen = windows[parts[2]];
      if (!chosen) return res.type('text/plain; charset=utf-8').send(c.invalid);

      const ref = `USSD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      await dbRun(
        `INSERT INTO safe_callbacks
          (id, anon_ref, provider_id, safe_day, safe_window, contact_method, language, safe_note, requested_date)
         VALUES (?, ?, NULL, 'today_tomorrow', ?, 'ussd_alert', ?, NULL, ?)`,
        [crypto.randomUUID(), ref, chosen, lang, new Date().toISOString().slice(0, 10)]
      );

      return res.type('text/plain; charset=utf-8').send(c.cbDone(ref, chosen));
    }

    return res.type('text/plain; charset=utf-8').send(c.invalid);
  } catch {
    return res.type('text/plain; charset=utf-8').send('END Service temporarily unavailable.');
  }
});

export default router;
