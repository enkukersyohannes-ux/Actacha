const SPEECH_LANG_MAP = {
  am: 'am-ET',
  om: 'om-ET',
  ti: 'ti-ER',
  en: 'en-US',
};

export function isSpeechRecognitionSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function isSpeechSynthesisSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function startVoiceRecognition({ lang, onResult, onError, onEnd }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    onError?.('unsupported');
    return null;
  }

  const recognition = new Recognition();
  recognition.lang = SPEECH_LANG_MAP[lang] || 'am-ET';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    if (transcript) onResult?.(transcript);
  };
  recognition.onerror = (event) => {
    onError?.(event.error || 'error');
  };
  recognition.onend = () => {
    onEnd?.();
  };

  recognition.start();
  return recognition;
}

export function speakText(text, lang) {
  if (!isSpeechSynthesisSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANG_MAP[lang] || 'am-ET';
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
