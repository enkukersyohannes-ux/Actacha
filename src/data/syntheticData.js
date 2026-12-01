export const DANGER_KEYWORDS = [
  'danger',
  'hurt myself',
  'kill myself',
  'suicide',
  'bleeding',
  'weapon',
  'attacking',
  'right now',
  'አደጋ',
  'ራሴን',
  'ሊገድለኝ',
  'አሁን',
  'balaa',
  'of ajjeesuu',
  'ሓደጋ',
];

export function hasImmediateDanger(text = '') {
  const lower = text.toLowerCase();
  return DANGER_KEYWORDS.some((kw) => lower.includes(kw));
}

export const SYNTHETIC_SCENARIOS = [
  {
    id: 'medical72',
    icon: '🏥',
    labels: {
      am: 'በ72 ሰዓት ውስጥ የሕክምና እርዳታ',
      om: "Sa'aatii 72 keessatti yaala fayyaa",
      ti: 'ኣብ ውሽጢ 72 ሰዓት ሕክምናዊ ሓገዝ',
      en: 'Medical care within 72 hours',
    },
    prompts: {
      am: 'ጉዳት ከደረሰብኝ 72 ሰዓት አልሞላም፣ ምን አማራጭ አለኝ?',
      om: "Miidhaan erga na mudatee sa'aatii 72 hin guunne, filannoon koo maali?",
      ti: 'ጉድኣት ካብ ዘጋጥመኒ 72 ሰዓት ኣይመልአን፡ እንታይ ኣማራጺ ኣለኒ?',
      en: 'It has been less than 72 hours since an assault. What are my medical options?',
    },
    answers: {
      am: 'ይህን ስላካፈሉ እናመሰግናለን። በመጀመሪያዎቹ 72 ሰዓታት ውስጥ በነጻ የአንድ-ማቆሚያ ማዕከል (One-Stop Centre) ወይም የጤና ጣቢያ የድንገተኛ ሕክምና፣ የHIV መከላከያ (PEP) እና የድንገተኛ እርግዝና መከላከያ መውሰድ ይችላሉ። ፖሊስ ዘንድ መሄድ ግዴታ አይደለም። ለበለጠ መረጃ 7711 በነጻ ይደውሉ። በፈለጉት ጊዜ ማቆም ይችላሉ።',
      om: 'Waan kana qooddaniif galatoomaa. Sa’aatii 72 jalqabaa keessatti giddugala tajaajila tokkoo (One-Stop Centre) ykn buufata fayyaatti yaala ariifachiisaa, qoricha ittisa HIV (PEP) fi ittisa ulfaa ariifachiisaa argachuu dandeessu. Poolisiitti gabaasuun dirqama miti. Sarara bilisaa 7711 bilbiluu dandeessu. Yeroo barbaaddanitti dhaabuu dandeessu.',
      ti: 'ነዚ ስለ ዘካፈልኩም የቐንየልና። ኣብ ቀዳሞት 72 ሰዓታት ኣብ ማእከል ሓደ-ጠጠው (One-Stop Centre) ወይ ጥዕና ጣብያ ህጹጽ ሕክምና፣ መከላኸሊ HIV (PEP) ከምኡውን መከላኸሊ ጥንሲ ክትረኽቡ ትኽእሉ። ናብ ፖሊስ ምኻድ ግዴታ ኣይኮነን። ን7711 ብነጻ ደውሉ። ኣብ ዝደለኹም ግዜ ከተቋርጹ ትኽእሉ።',
      en: 'Thank you for sharing this safely. Within the first 72 hours, you can visit a One-Stop Centre or public health facility for confidential emergency care, HIV prevention (PEP), and emergency contraception. You do NOT have to file a police report to receive healthcare. You can also call 7711 for confidential guidance. You can stop any time.',
    },
  },
  {
    id: 'legal',
    icon: '⚖️',
    labels: {
      am: 'የሕግ እርዳታ',
      om: 'Gargaarsa seeraa',
      ti: 'ሕጋዊ ሓገዝ',
      en: 'Legal aid',
    },
    prompts: {
      am: 'ሪፖርት ሳላደርግ ስለ ሕጋዊ መብቶቼ ብቻ ማወቅ እፈልጋለሁ።',
      om: 'Otoo hin gabaasin mirga seeraa koo qofa baruu barbaada.',
      ti: 'ጸብጻብ ከይሃብኩ ብዛዕባ ሕጋዊ መሰላተይ ጥራይ ክፈልጥ እደሊ።',
      en: 'I just want to learn about my legal options without reporting right now.',
    },
    answers: {
      am: 'በራስዎ ጊዜ መወሰን ሙሉ መብትዎ ነው። ነጻ የሕግ ምክር የሚሰጡ የሴቶች የሕግ ባለሙያ ማኅበራት እና የማኅበረሰብ የሕግ ማዕከላት ስለ ጥበቃ ትእዛዝ እና ስለ አማራጮች ያለ ምንም ግዴታ ያብራራሉ። ማስረጃዎችን በመሳሪያዎ ላይ ባለው የግል ካዝና ውስጥ በምስጢር ማስቀመጥ ይችላሉ።',
      om: 'Yeroo barbaaddanitti murteessuun mirga keessan guutuudha. Waldaaleen ogeessota seeraa dubartootaa fi giddugaloonni gargaarsa seeraa bilisaa waa’ee ajaja eegumsaa fi filannoowwanii dirqama tokko malee isiniif ibsu. Ragaalee kuusaa bilbila keessanii keessatti dhoksaan kaa’uu dandeessu.',
      ti: 'ብናይ ባዕልኹም ግዜ ምውሳን ምሉእ መሰልኩም እዩ። ነጻ ሕጋዊ ምኽሪ ዝህቡ ማሕበራት ጠበቓታት ደቂ ኣንስትዮ ብዛዕባ ትእዛዝ ሓለዋን ኣማራጺታትን ብዘይ ዝኾነ ግዴታ የረድኡ እዮም። መርትዖታት ኣብ ናይ መሳርሒኹም ካዝና ብምስጢር ክትዕቅቡ ትኽእሉ።',
      en: 'You are in complete control of whether and when you ever speak to authorities. Free women’s legal aid associations can explain protective options confidentially with zero obligation to file a case. If you wish, you can keep dated notes privately in your on-device Vault for now.',
    },
  },
  {
    id: 'shelter',
    icon: '🏠',
    labels: {
      am: 'ደህንነቱ የተጠበቀ መጠለያ',
      om: 'Bakka qubsumaa nageenyaa',
      ti: 'ውሑስ መዕቆቢ',
      en: 'Safe shelter',
    },
    prompts: {
      am: 'ቤት ውስጥ ደህንነት አይሰማኝም፣ ጊዜያዊ ደህንነቱ የተጠበቀ ቦታ እንዴት አገኛለሁ?',
      om: 'Mana keessatti nageenyi natti hin dhaga’amu; bakka turtii nageenyaa akkamitti argadha?',
      ti: 'ኣብ ገዛ ውሕስነት ኣይስምዓንን፡ ግዝያዊ ውሑስ ቦታ ከመይ ይረክብ?',
      en: 'I do not feel safe at home. How can I learn about temporary safe shelter?',
    },
    answers: {
      am: 'ደህንነትዎ ቅድሚያ ይሰጠዋል። የአደጋ ጊዜ መጠለያዎች (Safe Houses) በተመረጡ ሪፈራሎች በኩል በምስጢር ይገኛሉ። አስቸኳይ አደጋ ከሆነ 991 ወይም 7711 ይደውሉ። ካልሆነ ደህንነቱ የተጠበቀ ሰዓት መርጠው በ"ጥሪ ቀጠሮ" ክፍል ውስጥ ስም-አልባ ጥያቄ ማስቀመጥ ይችላሉ።',
      om: 'Nageenyi keessan dursa argata. Bakka qubsumaa nageenyaa (Safe Houses) karaa ergaa dhoksaatiin argachuun ni danda’ama. Balaa ariifachiisaa keessa yoo jiraattan 991 ykn 7711 bilbilaa. Yoo ta’uu baate, kutaa "Deebii Bilbilaa" keessatti sa’aatii mijataa filachuu dandeessu.',
      ti: 'ውሕስነትኩም ቀዳምነት ይወሃቦ። ውሑሳት መዕቆቢታት ብምስጢራዊ መላኣኽቲ ይርከቡ። ህጹጽ ሓደጋ እንተሃልዩ 991 ወይ 7711 ደውሉ። እንተዘይኮነ ኣብ "ቆጸራ ጻውዒት" ውሑስ ሰዓት ክትመርጹ ትኽእሉ።',
      en: 'Your safety comes first. Confidential safe houses coordinate intake through trusted helplines and referral centres so addresses stay protected. If you are in immediate danger, call 991 or 7711. Otherwise, you can schedule an anonymous safe-time callback or browse Services.',
    },
  },
  {
    id: 'psychosocial',
    icon: '🤝',
    labels: {
      am: 'የስነ-ልቦና ድጋፍ',
      om: 'Deeggarsa sammuu fi hawaasaa',
      ti: 'ስነ-ልቦናዊ ደገፍ',
      en: 'Psychosocial support',
    },
    prompts: {
      am: 'ጭንቀት እና ፍርሃት ይሰማኛል፣ ከሚረዳኝ ሰው ጋር ማውራት እፈልጋለሁ።',
      om: 'Dhiphinni fi sodaan natti dhaga’ama; nama na dhaggeeffatu waliin haasa’uu barbaada.',
      ti: 'ጭንቀትን ፍርሃትን ይስምዓኒ ኣሎ፡ ምስ ዝርድኣኒ ሰብ ክዛረብ እደሊ።',
      en: 'I feel overwhelmed and afraid, and I want someone supportive to talk to.',
    },
    answers: {
      am: 'ይህን መሰማትዎ ተፈጥሯዊ ነው — ጥፋትዎ አይደለም። የስልክ እና የፊት-ለፊት የስነ-ልቦና አማካሪዎች በ7711 እና በማኅበረሰብ ድጋፍ ማዕከላት በነጻ እና በምስጢር ያዳምጣሉ። በራስዎ ፍጥነት ይሂዱ።',
      om: 'Miirri akkasii isinitti dhaga’amuun waanuma jirudha — balleessaa keessan miti. Gorsitoonni sammuu sarara 7711 fi giddugaloota hawaasaa keessatti bilisaa fi dhoksaan isin dhaggeeffatu. Saffisa keessaniin deemaa.',
      ti: 'ከምዚ ምስማዕኩም ባህርያዊ እዩ — ጌጋኹም ኣይኮነን። ናይ ስነ-ልቦና ኣማኸርቲ ብ7711 ከምኡውን ኣብ ማሕበረሰብ ማእከላት ብነጻን ብምስጢርን ይሰምዑ እዮም። ብናይ ባዕልኹም ፍጥነት ኪዱ።',
      en: 'What you are feeling is understandable, and none of this is your fault. Trained trauma-informed counsellors at 7711 and local support centres listen confidentially at no cost. Take everything one small step at a time.',
    },
  },
  {
    id: 'justTalk',
    icon: '💬',
    labels: {
      am: 'መነጋገር ብቻ እፈልጋለሁ',
      om: 'Haasa’uu qofan barbaada',
      ti: 'ክዛረብ ጥራይ እየ ዝደሊ',
      en: 'I just want to talk',
    },
    prompts: {
      am: 'አሁን ምንም ውሳኔ አልፈልግም፣ ብቻ ትንሽ ማውራት እፈልጋለሁ።',
      om: 'Amma murtoo kamiyyuu hin barbaadu, xiqqoo haasa’uu qofan barbaada.',
      ti: 'ሕጂ ዝኾነ ውሳኔ ኣይደልን፡ ቁሩብ ክዛረብ ጥራይ እየ ዝደሊ።',
      en: 'I do not want to make any decisions right now. I just want to talk.',
    },
    answers: {
      am: 'ምንም ውሳኔ ማድረግ አያስፈልግም። እዚህ ያሉትን አማራጮች በዝግታ ማየት፣ ወይም ብቻዎን ዝግጁ ሲሆኑ መመለስ ይችላሉ። በፈለጉት ጊዜ ማቆም ይችላሉ።',
      om: 'Murtoo kamiyyuu gochuun isin irra hin jiru. Filannoowwan jiran suuta ilaaluu ykn yeroo qophooftanitti deebi’uu dandeessu. Yeroo barbaaddanitti dhaabuu dandeessu.',
      ti: 'ዝኾነ ውሳኔ ምግባር ኣየድልየኩምን። ነቶም ኣማራጺታት ብዝግባእ ክትርእዩ ወይ ድሉዋት ምስ ኮንኩም ክትምለሱ ትኽእሉ። ኣብ ዝደለኹም ግዜ ከተቋርጹ ትኽእሉ።',
      en: 'You do not need to decide anything today. You are welcome to stay here quietly, ask questions whenever you wish, or lock the app at any moment. You can stop any time.',
    },
  },
];

export function matchFallbackAnswer(userText, lang = 'am') {
  const safeLang = ['am', 'om', 'ti', 'en'].includes(lang) ? lang : 'am';

  if (hasImmediateDanger(userText)) {
    const emergencyByLang = {
      am: 'አስቸኳይ አደጋ ላይ ከሆኑ እባክዎ መጀመሪያ የአደጋ ጊዜ እርዳታ ያግኙ፦\n• ፖሊስ፦ 991\n• ብሔራዊ የGBV የድጋፍ መስመር፦ 7711\nከአካባቢው ወደ ደህንነቱ የተጠበቀ ቦታ መሄድ ከቻሉ ይሞክሩ። በፈለጉት ጊዜ መውጣት ይችላሉ።',
      om: 'Yoo balaa ariifachiisaa keessa jiraattan maaloo dursa gargaarsa argadhaa:\n• Poolisii: 991\n• Sarara Gargaarsa GBV Biyyaalessaa: 7711\nYoo dandeessan gara bakka nageenyaatti siqaa. Yeroo barbaaddanitti bahuu dandeessu.',
      ti: 'ኣብ ህጹጽ ሓደጋ እንተለኹም በጃኹም መጀመርታ ህጹጽ ሓገዝ ርኸቡ:\n• ፖሊስ: 991\n• ሃገራዊ መስመር ሓገዝ GBV: 7711\nእንተኽኢልኩም ናብ ውሑስ ቦታ ተጸግዑ። ኣብ ዝደለኹም ግዜ ክትወጹ ትኽእሉ።',
      en: 'If you are in immediate danger or thinking of harming yourself, please reach emergency support first:\n• Police: 991\n• National GBV Helpline: 7711\nMove to a safer space if you can. You can exit this screen at any time.',
    };
    return { text: emergencyByLang[safeLang], emergency: true };
  }

  const q = userText.toLowerCase();
  if (q.includes('72') || q.includes('medic') || q.includes('hospital') || q.includes('ሕክም') || q.includes('yaala') || q.includes('ሕክምና')) {
    return { text: SYNTHETIC_SCENARIOS[0].answers[safeLang], emergency: false };
  }
  if (q.includes('legal') || q.includes('law') || q.includes('court') || q.includes('ሕግ') || q.includes('seera')) {
    return { text: SYNTHETIC_SCENARIOS[1].answers[safeLang], emergency: false };
  }
  if (q.includes('shelter') || q.includes('home') || q.includes('safe house') || q.includes('መጠለያ') || q.includes('መዕቆቢ') || q.includes('qubsum')) {
    return { text: SYNTHETIC_SCENARIOS[2].answers[safeLang], emergency: false };
  }
  if (q.includes('psycho') || q.includes('counsel') || q.includes('scared') || q.includes('ስነ') || q.includes('sammuu')) {
    return { text: SYNTHETIC_SCENARIOS[3].answers[safeLang], emergency: false };
  }
  return { text: SYNTHETIC_SCENARIOS[4].answers[safeLang], emergency: false };
}

export const SYNTHETIC_SERVICES = [
  {
    id: 'svc-7711',
    name: 'National GBV Helpline 7711 (Synthetic Demo)',
    need: 'helpline',
    region: 'National',
    phone: '7711',
    hours: '24/7 Toll-Free',
    description: 'Confidential multilingual crisis guidance, emotional support, and warm referrals.',
    last_verified: '2026-11-15',
  },
  {
    id: 'svc-osc-aa',
    name: 'Addis One-Stop Support Centre (Synthetic Demo)',
    need: 'one_stop',
    region: 'Addis Ababa',
    phone: '+251-11-000-0101',
    hours: '24/7',
    description: 'Integrated medical care (within 72h PEP), trauma counselling, and optional legal desk.',
    last_verified: '2026-11-12',
  },
  {
    id: 'svc-legal-aa',
    name: 'Enat Women Legal Aid Clinic (Synthetic Demo)',
    need: 'legal_aid',
    region: 'Addis Ababa',
    phone: '+251-11-000-0202',
    hours: 'Mon–Fri 08:30–17:00',
    description: 'Free confidential legal information, protection orders, and family law accompaniment.',
    last_verified: '2026-11-10',
  },
  {
    id: 'svc-health-adama',
    name: 'Adama Reproductive & Trauma Clinic (Synthetic Demo)',
    need: 'health',
    region: 'Oromia',
    phone: '+251-22-000-0303',
    hours: '24/7 Emergency',
    description: 'Confidential medical examination, PEP, emergency contraception, and nursing care.',
    last_verified: '2026-11-08',
  },
  {
    id: 'svc-osc-bahirdar',
    name: 'Bahir Dar Safe Care & One-Stop Unit (Synthetic Demo)',
    need: 'one_stop',
    region: 'Amhara',
    phone: '+251-58-000-0404',
    hours: '24/7',
    description: 'Survivor-centred medical care, psychosocial support, and temporary safe referral.',
    last_verified: '2026-11-14',
  },
  {
    id: 'svc-legal-mekelle',
    name: 'Tigray Community Legal & Support Desk (Synthetic Demo)',
    need: 'legal_aid',
    region: 'Tigray',
    phone: '+251-34-000-0505',
    hours: 'Mon–Sat 09:00–16:30',
    description: 'Confidential legal rights orientation and psychosocial referral with no reporting pressure.',
    last_verified: '2026-11-05',
  },
  {
    id: 'svc-health-hawassa',
    name: 'Hawassa Women’s Health Wing (Synthetic Demo)',
    need: 'health',
    region: 'Sidama',
    phone: '+251-46-000-0606',
    hours: '24/7',
    description: 'Confidential clinical care within 72 hours and trained female nursing staff.',
    last_verified: '2026-11-09',
  },
];
