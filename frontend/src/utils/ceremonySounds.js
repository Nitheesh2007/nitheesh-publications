// Synthesizes realistic scissor blade-snip + silk ribbon tear + herald chimes
// + studio voice announcements via Web Audio API without external dependencies.

const THANK_YOU_AUDIO_URL = '/uploads/promo/launch-thankyou.mp3';
const ARRIVAL_AUDIO_URL = '/uploads/promo/launch-arrival.mp3';

let sharedAudioCtx = null;
const bufferCache = new Map();
const prefetchMap = new Map();
let activeVoiceTimer = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isAudioContextRunning() {
  return Boolean(sharedAudioCtx && sharedAudioCtx.state === 'running');
}

async function ensureAudioBuffer(url) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  const ctx = getAudioContext();
  if (!ctx || typeof fetch !== 'function') return null;
  if (!prefetchMap.has(url)) {
    prefetchMap.set(
      url,
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
        .then((decoded) => {
          if (decoded) bufferCache.set(url, decoded);
          return decoded;
        })
        .catch(() => null)
    );
  }
  return prefetchMap.get(url);
}

export function primeCeremonyAudio() {
  try {
    getAudioContext();
    void ensureAudioBuffer(THANK_YOU_AUDIO_URL);
    void ensureAudioBuffer(ARRIVAL_AUDIO_URL);
  } catch {
    // ignore audio permission errors
  }
}

function speakFallbackText(text) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices?.() || [];
    const preferred =
      voices.find((v) => /zira|female|en-IN|en-GB|en-US/i.test(`${v.name} ${v.lang}`)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    utter.lang = 'en-IN';
    utter.rate = 0.94;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis fallback errors
  }
}

function playStudioVoiceClip({ url, text, chiefGuestName = '', delayMs = 0 }) {
  try {
    if (activeVoiceTimer) {
      clearTimeout(activeVoiceTimer);
      activeVoiceTimer = null;
    }

    const cleanName = String(chiefGuestName || '').trim();
    const useStudioMp3 = !cleanName || /kirthika/i.test(cleanName);
    const ctx = getAudioContext();

    if (useStudioMp3 && ctx) {
      const startAt = ctx.currentTime + Math.max(0, delayMs) / 1000;
      const triggerBuffer = (buf) => {
        if (!buf) {
          activeVoiceTimer = setTimeout(() => speakFallbackText(text), Math.max(0, delayMs));
          return;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1.18, ctx.currentTime);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(Math.max(ctx.currentTime, startAt));
      };

      const cached = bufferCache.get(url);
      if (cached) {
        triggerBuffer(cached);
      } else {
        void ensureAudioBuffer(url).then(triggerBuffer);
      }
      return;
    }

    activeVoiceTimer = setTimeout(() => {
      speakFallbackText(text);
    }, Math.max(0, delayMs));
  } catch {
    // graceful audio fallback
  }
}

export function formatThankYouTributeText(chiefGuestName = '') {
  const clean = String(chiefGuestName || '').trim();
  if (!clean || /kirthika/i.test(clean)) {
    return 'Thank you Mrs. Kirthika Shivkumar for launching our first Book';
  }
  return `Thank you ${clean} for launching our first Book`;
}

export function formatArrivalIntimationText(chiefGuestName = '') {
  const clean = String(chiefGuestName || '').trim();
  if (!clean || /kirthika/i.test(clean)) {
    return 'The First Book is going to launch by Mrs.Kirthika Shivkumar';
  }
  return `The First Book is going to launch by ${clean}`;
}

export function playThankYouVoice(chiefGuestName = '', delayMs = 0) {
  playStudioVoiceClip({
    url: THANK_YOU_AUDIO_URL,
    text: formatThankYouTributeText(chiefGuestName),
    chiefGuestName,
    delayMs,
  });
}

export function playCelebrationChime(offsetSec = 0) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const base = ctx.currentTime + offsetSec;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const start = base + idx * 0.085;
      const osc = ctx.createOscillator();
      osc.type = idx >= 4 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.14 : 0.11, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  } catch {
    // ignore chime error
  }
}

export function playHeraldBells(offsetSec = 0) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const base = ctx.currentTime + offsetSec;
    // Ceremonial herald bells (G4 -> D5 -> G5 -> B5 -> D6)
    const heraldNotes = [392.0, 587.33, 783.99, 987.77, 1174.66];
    heraldNotes.forEach((freq, idx) => {
      const start = base + idx * 0.14;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.15, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  } catch {
    // ignore herald bell error
  }
}

export function playArrivalIntimationSound(chiefGuestName = '') {
  primeCeremonyAudio();
  playHeraldBells(0);
  playStudioVoiceClip({
    url: ARRIVAL_AUDIO_URL,
    text: formatArrivalIntimationText(chiefGuestName),
    chiefGuestName,
    delayMs: 920,
  });
}

export function playScissorCutSound(options = {}) {
  try {
    const { withVoice = true, chiefGuestName = '' } =
      typeof options === 'object' && options !== null ? options : {};

    const ctx = getAudioContext();
    if (!ctx) {
      if (withVoice) playThankYouVoice(chiefGuestName, 600);
      return;
    }

    const now = ctx.currentTime;

    // 1. Metallic scissor blade shear noise ("shhhk" along taut silk ribbon)
    const shearLen = Math.floor(ctx.sampleRate * 0.14);
    const shearBuf = ctx.createBuffer(1, shearLen, ctx.sampleRate);
    const shearData = shearBuf.getChannelData(0);
    for (let i = 0; i < shearLen; i++) {
      const env = Math.pow(1 - i / shearLen, 1.35);
      shearData[i] = (Math.random() * 2 - 1) * env;
    }
    const shearSrc = ctx.createBufferSource();
    shearSrc.buffer = shearBuf;

    const shearFilter = ctx.createBiquadFilter();
    shearFilter.type = 'bandpass';
    shearFilter.frequency.setValueAtTime(2400, now);
    shearFilter.frequency.exponentialRampToValueAtTime(6400, now + 0.11);
    shearFilter.Q.value = 3.2;

    const shearGain = ctx.createGain();
    shearGain.gain.setValueAtTime(0.01, now);
    shearGain.gain.linearRampToValueAtTime(0.42, now + 0.02);
    shearGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    shearSrc.connect(shearFilter);
    shearFilter.connect(shearGain);
    shearGain.connect(ctx.destination);
    shearSrc.start(now);

    // 2. Crisp steel scissor-tip snap ("snick" when blades close together)
    const clickOsc = ctx.createOscillator();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(3800, now + 0.08);
    clickOsc.frequency.exponentialRampToValueAtTime(1150, now + 0.145);

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.001, now + 0.08);
    clickGain.gain.linearRampToValueAtTime(0.32, now + 0.088);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.155);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now + 0.08);
    clickOsc.stop(now + 0.16);

    // 3. Secondary subtle ribbon pop at separation
    const popOsc = ctx.createOscillator();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(680, now + 0.1);
    popOsc.frequency.exponentialRampToValueAtTime(210, now + 0.19);

    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.18, now + 0.1);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now + 0.1);
    popOsc.stop(now + 0.21);

    // 4. Grand celebratory inaugural chime arpeggio
    playCelebrationChime(0.22);

    // 5. Soft golden shimmer bell sustain
    const bellOsc = ctx.createOscillator();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(1567.98, now + 0.56);
    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.001, now + 0.56);
    bellGain.gain.linearRampToValueAtTime(0.055, now + 0.62);
    bellGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
    bellOsc.connect(bellGain);
    bellGain.connect(ctx.destination);
    bellOsc.start(now + 0.56);
    bellOsc.stop(now + 1.9);

    // 6. Voice tribute announcement right after chimes flourish (~1.05s)
    if (withVoice) {
      playThankYouVoice(chiefGuestName, 1050);
    }
  } catch {
    // Graceful fallback if Web Audio API is unavailable
  }
}

export function playCelebrationReprise(chiefGuestName = '') {
  primeCeremonyAudio();
  playCelebrationChime(0);
  playThankYouVoice(chiefGuestName, 620);
}
