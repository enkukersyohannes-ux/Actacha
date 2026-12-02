export function triggerHaptic(enabled = true, pattern = [40]) {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported browsers
  }
}

export function parseVoiceCommand(rawText = '') {
  const cmd = rawText.toLowerCase().trim();
  if (!cmd) return null;

  if (cmd.includes('sos') || cmd.includes('emergency') || cmd.includes('danger') || cmd.includes('አስቸኳይ')) {
    return { action: 'sos' };
  }
  if (cmd.includes('read') || cmd.includes('speak') || cmd.includes('አንብብ')) {
    return { action: 'read' };
  }
  if (cmd.includes('weather') || cmd.includes('forecast') || cmd.includes('አየር')) {
    return { action: 'navigate', tab: 'weather' };
  }
  if (cmd.includes('psychologist') || cmd.includes('counsel') || cmd.includes('therapy') || cmd.includes('ስነ')) {
    return { action: 'navigate', tab: 'psychologist' };
  }
  if (cmd.includes('lawyer') || cmd.includes('legal') || cmd.includes('ሕግ')) {
    return { action: 'navigate', tab: 'legal' };
  }
  if (cmd.includes('nearby') || cmd.includes('gps') || cmd.includes('map') || cmd.includes('አቅራቢያ')) {
    return { action: 'navigate', tab: 'nearby' };
  }
  if (cmd.includes('loan') || cmd.includes('bank') || cmd.includes('enat') || cmd.includes('ብድር')) {
    return { action: 'navigate', tab: 'loan' };
  }
  if (cmd.includes('calc') || cmd.includes('math') || cmd.includes('ካልኩሌተር')) {
    return { action: 'navigate', tab: 'calculator' };
  }
  if (cmd.includes('setting') || cmd.includes('accessibility') || cmd.includes('ቅንብር')) {
    return { action: 'navigate', tab: 'settings' };
  }
  if (cmd.includes('home') || cmd.includes('dashboard') || cmd.includes('ዳሽቦርድ')) {
    return { action: 'navigate', tab: 'home' };
  }
  return null;
}
