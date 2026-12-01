// Supabase Edge Function: ussd (Simulated USSD Aggregator Protocol)
// Input: { sessionId: string, text: string } (NEVER accepts or stores phone numbers)
// Output: text/plain starting with "CON " (continue) or "END " (finish)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

type Lang = 'am' | 'om' | 'ti' | 'en';

const LANG_MAP: Record<string, Lang> = {
  '1': 'am',
  '2': 'om',
  '3': 'ti',
  '4': 'en',
};

const COPY: Record<
  Lang,
  {
    menu: string;
    infoMenu: string;
    info72: string;
    infoLegal: string;
    infoShelter: string;
    regionMenu: string;
    svcNational: string;
    svcAddis: string;
    svcOromia: string;
    svcAmhara: string;
    svcTigray: string;
    cbMenu: string;
    cbDone: (ref: string, win: string) => string;
    emergency: string;
    invalid: string;
  }
> = {
  am: {
    menu: 'CON መስከረም (Simulated *123#)\n1. መረጃ (72ሰ/መብቶች)\n2. አገልግሎት ፈልግ\n3. ደህንነቱ የተጠበቀ ጥሪ ቀጠሮ\n4. አስቸኳይ: 991 / 7711',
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
    menu: 'CON Meskerem (Simulated *123#)\n1. Odeeffannoo (72h)\n2. Tajaajila barbaadi\n3. Beellama bilbila nageenyaa\n4. Ariifachiisaa: 991 / 7711',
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
    menu: 'CON መስከረም (Simulated *123#)\n1. ሓበሬታ (72ሰ/መሰላት)\n2. ኣገልግሎት ድለ\n3. ውሑስ ቆጸራ ጻውዒት\n4. ህጹጽ: 991 / 7711',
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
    menu: 'CON Meskerem (Simulated *123#)\n1. Get Info (72h / Rights)\n2. Find Services\n3. Request Safe Callback\n4. Emergency: 991 / 7711',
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

function handleUssdSession(text: string): string {
  const parts = text ? text.split('*').filter((p) => p.length > 0) : [];

  if (parts.length === 0) {
    return (
      'CON Meskerem (Simulated *123#)\n' +
      '1. አማርኛ (Amharic)\n' +
      '2. Afaan Oromoo\n' +
      '3. ትግርኛ (Tigrinya)\n' +
      '4. English'
    );
  }

  const lang = LANG_MAP[parts[0]];
  if (!lang) {
    return COPY.en.invalid;
  }
  const c = COPY[lang];

  if (parts.length === 1) {
    return c.menu;
  }

  const branch = parts[1];
  if (branch === '4') {
    return c.emergency;
  }

  if (branch === '1') {
    if (parts.length === 2) return c.infoMenu;
    if (parts[2] === '1') return c.info72;
    if (parts[2] === '2') return c.infoLegal;
    if (parts[2] === '3') return c.infoShelter;
    return c.invalid;
  }

  if (branch === '2') {
    if (parts.length === 2) return c.regionMenu;
    const regions: Record<string, string> = {
      '1': c.svcNational,
      '2': c.svcAddis,
      '3': c.svcOromia,
      '4': c.svcAmhara,
      '5': c.svcTigray,
    };
    return regions[parts[2]] || c.invalid;
  }

  if (branch === '3') {
    if (parts.length === 2) return c.cbMenu;
    const windows: Record<string, string> = {
      '1': '09:00-12:00',
      '2': '15:00-18:00',
      '3': '18:00-20:00',
    };
    const chosen = windows[parts[2]];
    if (!chosen) return c.invalid;
    const ref = `USSD-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    return c.cbDone(ref, chosen);
  }

  return c.invalid;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    let text = '';
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = await req.json();
      text = typeof body?.text === 'string' ? body.text : '';
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const form = await req.formData();
      text = String(form.get('text') || '');
    }

    const ussdReply = handleUssdSession(text.trim());
    return new Response(ussdReply, {
      headers: { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  } catch {
    return new Response('END Service temporarily unavailable.', {
      headers: { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
});
