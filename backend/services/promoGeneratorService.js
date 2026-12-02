import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import env from '../config/env.js';
import { LOCAL_UPLOADS_ROOT } from './storageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');
const BACKDROP_PATH = path.join(BACKEND_ROOT, 'assets', 'promo-backdrop.jpg');

const POSTER_FILENAME = 'inauguration-poster.png';
const VIDEO_FILENAME = 'inauguration-promo.mp4';

const CREST_SVG = `<svg width="96" height="96" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 0 16px rgba(217,182,78,0.55));">
  <defs>
    <linearGradient id="npGold" x1="12" y1="8" x2="88" y2="92" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#e5c158" />
      <stop offset="100%" stop-color="#a67c1e" />
    </linearGradient>
  </defs>
  <rect x="21" y="21" width="58" height="58" stroke="url(#npGold)" stroke-width="3.2" transform="rotate(45 50 50)" />
  <rect x="26.5" y="26.5" width="47" height="47" stroke="url(#npGold)" stroke-width="1.6" stroke-opacity="0.82" transform="rotate(45 50 50)" />
  <rect x="21" y="21" width="58" height="58" stroke="url(#npGold)" stroke-width="3.2" />
  <rect x="26.5" y="26.5" width="47" height="47" stroke="url(#npGold)" stroke-width="1.6" stroke-opacity="0.82" />
  <polygon points="50,23 77,50 50,77 23,50" fill="#061021" fill-opacity="0.92" stroke="url(#npGold)" stroke-width="1.8" />
  <text x="50" y="61.5" text-anchor="middle" fill="url(#npGold)" font-family="Georgia, serif" font-size="37" font-weight="700">N</text>
</svg>`;

function escapeXml(value = '') {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(value = '') {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatGuestWithMrs(name = '') {
  const clean = String(name || '').trim() || 'Mrs. Kirthika Shivkumar';
  if (/^mrs\.?\s*/i.test(clean)) {
    return clean.replace(/^mrs\.?\s*/i, 'Mrs. ');
  }
  return `Mrs. ${clean}`;
}

function normalizeNoteWithMrs(note = '', formattedGuestName = 'Mrs. Kirthika Shivkumar') {
  const cleanNote = String(note || '').trim();
  if (!cleanNote) {
    return `We are happy to announce that ${formattedGuestName} is going to launch our first book.`;
  }
  const bareGuest = formattedGuestName.replace(/^Mrs\.\s+/i, '').trim();
  if (!bareGuest) return cleanNote;
  const escapedBare = bareGuest.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(?:Mrs\\.?\\s*)?${escapedBare}`, 'gi');
  return cleanNote.replace(pattern, formattedGuestName);
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || '';
}

function formatScheduleForMedia(launchDateTime) {
  const parsed = new Date(launchDateTime || '2026-12-25T09:00:00+05:30');
  const valid = Number.isNaN(parsed.getTime())
    ? new Date('2026-12-25T09:00:00+05:30')
    : parsed;
  try {
    const datePart = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(valid);
    const timePart = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
      .format(valid)
      .toUpperCase();
    return {
      datePart,
      timePart,
      upperCombined: `${datePart.toUpperCase()} &nbsp;&bull;&nbsp; ${timePart}`,
      mixedCombined: `${datePart} &nbsp;&bull;&nbsp; ${timePart}`,
      spokenDate: datePart,
      spokenTime: timePart,
    };
  } catch {
    return {
      datePart: 'December 25, 2026',
      timePart: '9:00 AM',
      upperCombined: 'DECEMBER 25, 2026 &nbsp;&bull;&nbsp; 9:00 AM',
      mixedCombined: 'December 25, 2026 &nbsp;&bull;&nbsp; 9:00 AM',
      spokenDate: 'December 25, 2026',
      spokenTime: '9:00 AM',
    };
  }
}

async function resolveGuestDataUri(photoUrl = '') {
  if (!photoUrl) return '';
  try {
    if (photoUrl.startsWith('/uploads/')) {
      const localPath = path.join(LOCAL_UPLOADS_ROOT, photoUrl.replace(/^\/uploads\//, ''));
      if (fs.existsSync(localPath)) {
        const ext = path.extname(localPath).toLowerCase();
        const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
        return `data:${mime};base64,${fs.readFileSync(localPath).toString('base64')}`;
      }
    }
    if (/^https?:\/\//i.test(photoUrl)) {
      const res = await fetch(photoUrl);
      if (res.ok) {
        const mime = res.headers.get('content-type') || 'image/jpeg';
        const buf = Buffer.from(await res.arrayBuffer());
        return `data:${mime};base64,${buf.toString('base64')}`;
      }
    }
  } catch {
    // Graceful fallback without photo portrait
  }
  return '';
}

function renderHtmlPlate({ chromeExe, html, htmlPath, pngPath, width, height }) {
  fs.writeFileSync(htmlPath, html, 'utf8');
  const shot = spawnSync(
    chromeExe,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      `--screenshot=${pngPath}`,
      `--window-size=${width},${height}`,
      `file:///${htmlPath.replace(/\\/g, '/')}`,
    ],
    { encoding: 'utf8', timeout: 20000 }
  );
  if (!fs.existsSync(pngPath)) {
    throw new Error(`Chrome render failed for ${path.basename(pngPath)}: ${shot.stderr}`);
  }
}

function synthesizeFullNarrationWav({
  outWavPath,
  eventTitle,
  ceremonyNote,
  guestName,
  guestTitle,
  spokenDate,
  spokenTime,
}) {
  if (process.platform !== 'win32') return false;
  const cleanTitle = escapeXml(eventTitle || 'Grand First Book Launching Inauguration');
  const cleanNote = escapeXml(
    ceremonyNote ||
      `We are happy to announce that ${guestName || 'Mrs. Kirthika Shivkumar'} is going to launch our first book.`
  );
  const cleanGuest = escapeXml(guestName || 'Mrs. Kirthika Shivkumar');
  const cleanRole = escapeXml(guestTitle || 'Managing Director, Arram Charity Trust');
  const cleanDate = escapeXml(spokenDate);
  const cleanTime = escapeXml(spokenTime);

  const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
  <voice name="Microsoft Zira Desktop">
    <prosody rate="-2%" pitch="+2%">
      Welcome to Nitheesh Publications, Knowledge Through Words, Inspiration Through Books.
      <break time="400ms"/>
      Mark your calendar for our ${cleanTitle}, scheduled on ${cleanDate}, at ${cleanTime}.
      <break time="400ms"/>
      ${cleanNote}
      <break time="450ms"/>
      Proudly launched by ${cleanGuest}, ${cleanRole}.
      <break time="450ms"/>
      Do not miss this auspicious silk ribbon cutting ceremony and official unveiling of our very first book on ${cleanDate}, at ${cleanTime}.
      <break time="350ms"/>
      Stay tuned to Nitheesh Publications for the historic celebration.
    </prosody>
  </voice>
</speak>`;

  const ssmlPath = outWavPath.replace(/\.wav$/i, '.ssml.xml');
  fs.writeFileSync(ssmlPath, ssml, 'utf8');

  const psScript = [
    'Add-Type -AssemblyName System.Speech',
    '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
    "try { $synth.SelectVoice('Microsoft Zira Desktop') } catch {}",
    '$synth.Volume = 100',
    `$ssml = [System.IO.File]::ReadAllText('${ssmlPath.replace(/'/g, "''")}', [System.Text.Encoding]::UTF8)`,
    `$synth.SetOutputToWaveFile('${outWavPath.replace(/'/g, "''")}')`,
    '$synth.SpeakSsml($ssml)',
    '$synth.SetOutputToNull()',
    '$synth.Dispose()',
  ].join('\n');

  const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
  const res = spawnSync(
    'powershell',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
    { encoding: 'utf8', timeout: 30000 }
  );
  return res.status === 0 && fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 4096;
}

function writeSoftBgmWav(filePath, durationSec) {
  const sampleRate = 48000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const numChannels = 2;
  const dataSize = numSamples * numChannels * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * 2, 28);
  buffer.writeUInt16LE(numChannels * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const chords = [
    [130.81, 196.0, 261.63],
    [123.47, 196.0, 246.94],
    [110.0, 164.81, 220.0],
    [87.31, 174.61, 220.0],
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const chord = chords[Math.floor(t / 4.5) % chords.length];
    let sample = 0;
    for (let c = 0; c < chord.length; c++) {
      sample += Math.sin(2 * Math.PI * chord[c] * t) * (c === 0 ? 0.24 : 0.14);
    }
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, Math.max(0, (durationSec - t) / 2.2));
    const amp = sample * 0.14 * fadeIn * fadeOut;
    const val = Math.max(-32767, Math.min(32767, Math.round(amp * 32767)));
    const offset = 44 + i * 4;
    buffer.writeInt16LE(val, offset);
    buffer.writeInt16LE(val, offset + 2);
  }
  fs.writeFileSync(filePath, buffer);
}

/**
 * Generates an updated HD Promo Poster (PNG) and full-length Narrated Promo Video (MP4)
 * reflecting the latest ceremony details (date, time, title, note, launcher photo & name).
 */
export async function generatePromoAssetsForCeremony(ceremonyRow) {
  if (
    env.nodeEnv === 'test' ||
    process.env.SKIP_PROMO_REGEN === '1' ||
    process.env.VERCEL === '1'
  ) {
    return { regenerated: false, reason: 'skipped_in_serverless_or_test' };
  }

  const chromeExe = findChromeExecutable();
  const { default: ffmpegPath } = await import('ffmpeg-static').catch(() => ({
    default: null,
  }));
  if (!chromeExe || !ffmpegPath || !fs.existsSync(BACKDROP_PATH)) {
    return { regenerated: false, reason: 'missing_renderer_assets' };
  }

  const workDir = path.join(os.tmpdir(), `np-promo-${crypto.randomUUID()}`);
  fs.mkdirSync(workDir, { recursive: true });

  try {
    const eventTitle =
      ceremonyRow.eventTitle || ceremonyRow.event_title || 'Grand First Book Launching Inauguration';
    const guestName = formatGuestWithMrs(
      ceremonyRow.chiefGuestName ?? ceremonyRow.chief_guest_name
    );
    const ceremonyNote = normalizeNoteWithMrs(
      ceremonyRow.ceremonyNote ?? ceremonyRow.ceremony_note,
      guestName
    );
    const guestTitle =
      ceremonyRow.chiefGuestTitle ||
      ceremonyRow.chief_guest_title ||
      'Managing Director, Arram charity Trust';
    const schedule = formatScheduleForMedia(
      ceremonyRow.launchDateTime ?? ceremonyRow.launch_date_time
    );

    const aiBgB64 = fs.readFileSync(BACKDROP_PATH).toString('base64');
    const guestUri = await resolveGuestDataUri(
      ceremonyRow.chiefGuestPhotoUrl ?? ceremonyRow.chief_guest_photo_url ?? ''
    );

    const escTitleHtml = escapeHtml(eventTitle);
    const escNoteHtml = escapeHtml(ceremonyNote);
    const escGuestHtml = escapeHtml(guestName);
    const escRoleHtml = escapeHtml(guestTitle);

    // 1. Render Poster PNG
    const posterTmp = path.join(workDir, 'poster.png');
    const posterHtml = `<!doctype html><html><head><meta charset="utf-8" /><style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        width: 1080px; height: 1440px; overflow: hidden;
        font-family: Georgia, "Times New Roman", serif;
        background: #061021; color: #fff; position: relative;
      }
      .bg-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center bottom; opacity: 0.98; }
      .backdrop-scrim {
        position: absolute; inset: 0;
        background:
          radial-gradient(ellipse 68% 44% at 50% 24%, #08142b 0%, rgba(8,20,43,0.96) 62%, transparent 100%),
          linear-gradient(180deg, rgba(6,16,33,0.96) 0%, rgba(6,16,33,0.88) 34%, rgba(6,16,33,0.45) 56%, rgba(6,16,33,0.10) 76%, rgba(6,16,33,0.88) 100%);
      }
      .outer-border { position: absolute; inset: 22px; border: 2.5px solid rgba(217,182,78,0.75); border-radius: 22px; box-shadow: inset 0 0 60px rgba(217,182,78,0.18); }
      .inner-border { position: absolute; inset: 34px; border: 1px solid rgba(217,182,78,0.35); border-radius: 16px; }
      .content { position: relative; z-index: 5; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 38px 66px 46px; text-align: center; }
      .crest-wrap { display: flex; flex-direction: column; align-items: center; }
      .brand-top { margin-top: 8px; color: #f3d478; font-size: 20px; font-weight: 700; letter-spacing: 5px; text-transform: uppercase; }
      h1 { margin-top: 14px; font-size: 46px; line-height: 1.14; letter-spacing: 1.5px; color: #fff7dc; text-shadow: 0 6px 26px rgba(0,0,0,0.85); text-transform: uppercase; max-width: 900px; }
      .date-pill { margin-top: 16px; display: inline-block; padding: 12px 32px; border-radius: 999px; background: linear-gradient(90deg, #936a14, #e5c158, #936a14); color: #061021; font-size: 20px; font-weight: 800; letter-spacing: 2px; box-shadow: 0 10px 30px rgba(217,182,78,0.38); }
      .guest-card { width: 100%; max-width: 820px; margin-top: 16px; padding: 26px 32px; border-radius: 22px; border: 2px solid rgba(217,182,78,0.85); background: linear-gradient(135deg, rgba(11,27,54,0.92), rgba(46,12,24,0.92)); box-shadow: 0 24px 55px rgba(0,0,0,0.75); display: flex; align-items: center; gap: 30px; text-align: left; }
      .guest-photo-wrap { width: 210px; height: 252px; flex-shrink: 0; border-radius: 18px; border: 3px solid #f3d478; padding: 5px; background: #061021; box-shadow: 0 14px 32px rgba(0,0,0,0.65); overflow: hidden; }
      .guest-photo-wrap img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 12px; }
      .launched-pill { display: inline-block; padding: 6px 16px; border-radius: 999px; background: #d9b64e; color: #061021; font-size: 13px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; }
      .guest-name { margin-top: 12px; font-size: 38px; line-height: 1.15; font-weight: 700; color: #ffffff; }
      .guest-role { margin-top: 8px; font-size: 21px; font-weight: 600; color: #f3d478; }
      .guest-line { margin-top: 14px; width: 120px; height: 2px; background: linear-gradient(90deg, #d9b64e, transparent); }
      .guest-sub { margin-top: 12px; font-size: 17px; line-height: 1.5; color: rgba(255,255,255,0.88); }
      .sans { font-family: "Segoe UI", system-ui, sans-serif; }
      .spacer-ribbon { height: 300px; }
      .invite-box { width: 100%; max-width: 880px; padding: 18px 30px; border-radius: 16px; border: 1.5px solid rgba(217,182,78,0.55); background: rgba(6,16,33,0.88); font-size: 20px; line-height: 1.55; color: #fef3c7; box-shadow: 0 12px 32px rgba(0,0,0,0.6); }
    </style></head><body>
      <img class="bg-art" src="data:image/jpeg;base64,${aiBgB64}" />
      <div class="backdrop-scrim"></div><div class="outer-border"></div><div class="inner-border"></div>
      <div class="content">
        <div class="crest-wrap">
          ${CREST_SVG}
          <div class="brand-top">NITHEESH PUBLICATIONS</div>
          <h1>${escTitleHtml}</h1>
          <div class="date-pill sans">${schedule.upperCombined}</div>
        </div>
        <div class="guest-card">
          ${guestUri ? `<div class="guest-photo-wrap"><img src="${guestUri}" /></div>` : ''}
          <div>
            <span class="launched-pill sans">Launched By</span>
            <div class="guest-name">${escGuestHtml}</div>
            <div class="guest-role sans">${escRoleHtml}</div>
            <div class="guest-line"></div>
            <p class="guest-sub sans">Ceremonial Silk-Ribbon Cutting &amp; Official Unveiling of Our Historic Very First Book</p>
          </div>
        </div>
        <div class="spacer-ribbon"></div>
        <div class="invite-box sans">${escNoteHtml}</div>
      </div>
    </body></html>`;

    renderHtmlPlate({
      chromeExe,
      html: posterHtml,
      htmlPath: path.join(workDir, 'poster.html'),
      pngPath: posterTmp,
      width: 1080,
      height: 1440,
    });

    const promoDir = path.join(LOCAL_UPLOADS_ROOT, 'promo');
    fs.mkdirSync(promoDir, { recursive: true });
    const posterDest = path.join(promoDir, POSTER_FILENAME);
    fs.copyFileSync(posterTmp, posterDest);

    // 2. Synthesize Full-Length SSML Narration spanning entire video
    const voiceWav = path.join(workDir, 'voice.wav');
    const hasVoice = synthesizeFullNarrationWav({
      outWavPath: voiceWav,
      eventTitle,
      ceremonyNote,
      guestName,
      guestTitle,
      spokenDate: schedule.spokenDate,
      spokenTime: schedule.spokenTime,
    });

    const voiceSec = hasVoice
      ? Math.max(16, (fs.statSync(voiceWav).size - 44) / 44100)
      : 32;

    const totalSec = Number((voiceSec + 1.4).toFixed(2));
    const d0 = Number(Math.max(5.5, voiceSec * 0.21).toFixed(2));
    const d1 = Number(Math.max(8.0, voiceSec * 0.30).toFixed(2));
    const d2 = Number(Math.max(6.8, voiceSec * 0.22).toFixed(2));
    const d3 = Number(Math.max(7.2, totalSec + 2.1 - d0 - d1 - d2).toFixed(2));
    const finalTotal = Number((d0 + d1 + d2 + d3 - 2.1).toFixed(2));

    const bgmWav = path.join(workDir, 'bgm.wav');
    writeSoftBgmWav(bgmWav, finalTotal + 1);

    // 3. Render 4 HD Video Plates referencing the newly rendered Poster
    const posterB64 = fs.readFileSync(posterDest).toString('base64');
    const baseCss = `
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { width: 1280px; height: 720px; overflow: hidden; font-family: Georgia, "Times New Roman", serif; background: radial-gradient(circle at 50% 42%, #182347 0%, #071021 68%, #1c0811 100%); color: #fff; position: relative; }
      .grid { position: absolute; inset: 0; background-image: linear-gradient(to right, rgba(217,182,78,.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(217,182,78,.06) 1px, transparent 1px); background-size: 44px 44px; }
      .frame { position: absolute; inset: 22px; border: 2px solid rgba(217,182,78,.58); border-radius: 18px; box-shadow: inset 0 0 60px rgba(217,182,78,.14); }
      .curtain-left, .curtain-right { position: absolute; top: 0; bottom: 0; width: 140px; background: linear-gradient(90deg, rgba(107,15,26,.85), transparent); }
      .curtain-right { left: auto; right: 0; background: linear-gradient(270deg, rgba(107,15,26,.85), transparent); }
      .sans { font-family: "Segoe UI", system-ui, sans-serif; }
      .pill { display: inline-block; padding: 8px 22px; border-radius: 999px; background: linear-gradient(90deg, #a67c1e, #e5c158, #a67c1e); color: #061021; font-family: "Segoe UI", sans-serif; font-size: 14px; font-weight: 800; letter-spacing: 3px; text-transform: uppercase; }
    `;

    const scenesHtml = [
      `<!doctype html><html><head><meta charset="utf-8" /><style>${baseCss}
        .wrap { position: relative; z-index: 2; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 60px; }
        h1 { font-size: 64px; letter-spacing: 6px; margin-top: 22px; color: #fff; text-shadow: 0 6px 26px rgba(0,0,0,.65); }
        .tag { font-size: 26px; color: #e5c158; font-style: italic; margin-top: 14px; }
        .line { width: 220px; height: 2px; background: linear-gradient(90deg, transparent, #d9b64e, transparent); margin: 28px auto; }
        .sub { font-size: 20px; letter-spacing: 4px; text-transform: uppercase; color: rgba(255,255,255,.82); }
      </style></head><body>
        <div class="grid"></div><div class="curtain-left"></div><div class="curtain-right"></div><div class="frame"></div>
        <div class="wrap">
          <div style="margin-bottom: 16px;">${CREST_SVG}</div>
          <div class="pill">Official Literary Celebration</div>
          <h1>NITHEESH PUBLICATIONS</h1>
          <p class="tag">&ldquo;Knowledge Through Words, Inspiration Through Books&rdquo;</p>
          <div class="line"></div>
          <p class="sub sans">Presents a Historic Milestone</p>
        </div>
      </body></html>`,

      `<!doctype html><html><head><meta charset="utf-8" /><style>${baseCss}
        .wrap { position: relative; z-index: 2; height: 100%; display: flex; align-items: center; justify-content: center; gap: 56px; padding: 48px 80px; }
        .poster { height: 590px; border-radius: 16px; border: 3px solid #d9b64e; box-shadow: 0 24px 60px rgba(0,0,0,.75); }
        .info { flex: 1; }
        .eyebrow { font-size: 14px; letter-spacing: 4px; text-transform: uppercase; color: #e5c158; font-weight: 700; }
        h2 { font-size: 46px; line-height: 1.18; margin-top: 14px; color: #fff; }
        .date-box { margin-top: 24px; display: inline-block; padding: 14px 26px; border: 1.5px solid #d9b64e; border-radius: 12px; background: rgba(6,16,33,.75); font-size: 22px; font-weight: 700; color: #f3d478; letter-spacing: 1px; }
        .note { margin-top: 22px; font-size: 19px; line-height: 1.65; color: rgba(255,255,255,.9); }
      </style></head><body>
        <div class="grid"></div><div class="curtain-left"></div><div class="curtain-right"></div><div class="frame"></div>
        <div class="wrap">
          <img class="poster" src="data:image/png;base64,${posterB64}" />
          <div class="info">
            <p class="eyebrow sans">Mark Your Calendar</p>
            <h2>${escTitleHtml}</h2>
            <div class="date-box sans">${schedule.mixedCombined}</div>
            <p class="note sans">${escNoteHtml}</p>
          </div>
        </div>
      </body></html>`,

      `<!doctype html><html><head><meta charset="utf-8" /><style>${baseCss}
        .wrap { position: relative; z-index: 2; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 50px 90px; }
        .portrait-ring { width: 220px; height: 256px; border-radius: 22px; border: 3px solid #d9b64e; padding: 5px; background: #0b1b36; box-shadow: 0 22px 54px rgba(0,0,0,.75); overflow: hidden; margin-top: 18px; }
        .portrait-ring img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 15px; }
        h2 { font-size: 46px; margin-top: 24px; color: #fff; }
        .role { font-size: 22px; color: #e5c158; margin-top: 8px; font-weight: 600; }
        .ribbon { margin-top: 26px; width: 520px; height: 26px; border-radius: 999px; background: linear-gradient(90deg, #7f1d1d, #dc2626, #e5c158, #dc2626, #7f1d1d); border: 1.5px solid #f3d478; box-shadow: 0 10px 26px rgba(127,29,29,.7); }
      </style></head><body>
        <div class="grid"></div><div class="curtain-left"></div><div class="curtain-right"></div><div class="frame"></div>
        <div class="wrap">
          <div class="pill">Launched By</div>
          ${guestUri ? `<div class="portrait-ring"><img src="${guestUri}" /></div>` : ''}
          <h2>${escGuestHtml}</h2>
          <p class="role sans">${escRoleHtml}</p>
          <div class="ribbon"></div>
        </div>
      </body></html>`,

      `<!doctype html><html><head><meta charset="utf-8" /><style>${baseCss}
        .wrap { position: relative; z-index: 2; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 60px 100px; }
        .eyebrow { font-size: 16px; letter-spacing: 5px; color: #e5c158; text-transform: uppercase; font-weight: 700; }
        h2 { font-size: 52px; margin-top: 18px; line-height: 1.2; color: #fff; }
        .banner { margin-top: 28px; padding: 18px 42px; border: 2px solid #d9b64e; border-radius: 14px; background: rgba(127,29,29,.35); font-size: 28px; font-weight: 700; color: #fde68a; letter-spacing: 2px; }
        .brand { margin-top: 32px; font-size: 22px; letter-spacing: 4px; color: rgba(255,255,255,.88); }
      </style></head><body>
        <div class="grid"></div><div class="curtain-left"></div><div class="curtain-right"></div><div class="frame"></div>
        <div class="wrap">
          <p class="eyebrow sans">Silk-Ribbon Cutting Ceremony</p>
          <h2>Stay Tuned for the Historic Book Launch</h2>
          <div class="banner sans">${schedule.upperCombined}</div>
          <p class="brand">NITHEESH PUBLICATIONS</p>
        </div>
      </body></html>`,
    ];

    const scenePngs = scenesHtml.map((html, idx) => {
      const pngPath = path.join(workDir, `scene_${idx + 1}.png`);
      renderHtmlPlate({
        chromeExe,
        html,
        htmlPath: path.join(workDir, `scene_${idx + 1}.html`),
        pngPath,
        width: 1280,
        height: 720,
      });
      return pngPath;
    });

    // 4. Encode HD Video cleanly matched to full-length voice duration
    const o1 = (d0 - 0.7).toFixed(2);
    const o2 = (d0 + d1 - 1.4).toFixed(2);
    const o3 = (d0 + d1 + d2 - 2.1).toFixed(2);
    const fadeOutSt = Math.max(1, finalTotal - 1.3).toFixed(2);

    const videoFilters = [
      '[0:v]setpts=PTS-STARTPTS,format=yuv420p[v0]',
      '[1:v]setpts=PTS-STARTPTS,format=yuv420p[v1]',
      '[2:v]setpts=PTS-STARTPTS,format=yuv420p[v2]',
      '[3:v]setpts=PTS-STARTPTS,format=yuv420p[v3]',
      `[v0][v1]xfade=transition=fade:duration=0.7:offset=${o1}[x01]`,
      `[x01][v2]xfade=transition=fade:duration=0.7:offset=${o2}[x012]`,
      `[x012][v3]xfade=transition=fade:duration=0.7:offset=${o3},fade=t=in:st=0:d=0.6,fade=t=out:st=${fadeOutSt}:d=1.2,format=yuv420p[vout]`,
    ];

    const ffInputs = [
      '-y',
      '-framerate', '30', '-loop', '1', '-t', String(d0), '-i', scenePngs[0],
      '-framerate', '30', '-loop', '1', '-t', String(d1), '-i', scenePngs[1],
      '-framerate', '30', '-loop', '1', '-t', String(d2), '-i', scenePngs[2],
      '-framerate', '30', '-loop', '1', '-t', String(d3), '-i', scenePngs[3],
    ];

    if (hasVoice) {
      ffInputs.push('-i', voiceWav, '-i', bgmWav);
      videoFilters.push(
        '[4:a]adelay=450|450,aresample=48000,highpass=f=95,equalizer=f=220:t=h:w=180:g=2,equalizer=f=3200:t=h:w=2200:g=4.5,acompressor=threshold=-20dB:ratio=3.5:attack=15:release=180:makeup=3dB,loudnorm=I=-15:TP=-1.5:LRA=7,pan=stereo|c0=c0|c1=c0,asplit=2[vvoice][vduck]',
        '[5:a]aresample=48000,lowpass=f=2600,volume=0.32[vbgmlvl]',
        '[vbgmlvl][vduck]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=350[vbgmducked]',
        `[vvoice][vbgmducked]amix=inputs=2:duration=longest:normalize=0,afade=t=out:st=${fadeOutSt}:d=1.2[aout]`
      );
    } else {
      ffInputs.push('-i', bgmWav);
      videoFilters.push(`[4:a]aresample=48000,volume=0.4,afade=t=out:st=${fadeOutSt}:d=1.2[aout]`);
    }

    const videoTmp = path.join(workDir, 'promo.mp4');
    const ffArgs = [
      ...ffInputs,
      '-filter_complex',
      videoFilters.join(';'),
      '-map', '[vout]',
      '-map', '[aout]',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '20',
      '-c:a', 'aac',
      '-b:a', '256k',
      '-ar', '48000',
      '-t', String(finalTotal),
      '-movflags', '+faststart',
      videoTmp,
    ];

    const enc = spawnSync(ffmpegPath, ffArgs, { encoding: 'utf8', timeout: 120000 });
    if (enc.status !== 0 || !fs.existsSync(videoTmp)) {
      throw new Error(`FFmpeg promo encoding failed: ${enc.stderr}`);
    }

    const videoDest = path.join(promoDir, VIDEO_FILENAME);
    fs.copyFileSync(videoTmp, videoDest);

    return {
      regenerated: true,
      posterSize: fs.statSync(posterDest).size,
      videoSize: fs.statSync(videoDest).size,
      durationSec: finalTotal,
      voiceSec: Number(voiceSec.toFixed(2)),
    };
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
      // Ignore temp cleanup warnings
    }
  }
}
