/* =========================================================
   1. DOM ELEMENT REFERENCES
   ========================================================= */
const eyeL     = document.getElementById('eye-l');
const eyeR     = document.getElementById('eye-r');
const mouth    = document.getElementById('mouth');
const mochi    = document.getElementById('mochi');
const replyBox = document.getElementById('ai-reply');
const cmdInput = document.getElementById('cmd-input');
const netPill  = document.getElementById('net-pill');
const espPill  = document.getElementById('esp-pill');

/* =========================================================
   2. TOOLBAR & VOICE CONTROLS (Settings & Mic)
   ========================================================= */
let micOn = false;

function toggleMic() {
  const btn = document.getElementById('mic-btn');
  micOn = !micOn;
  btn.classList.toggle('listening', micOn);

  if (micOn) {
    replyBox.textContent = '🎙️ Listening... (VOSK voice coming soon)';
    // TODO: Start VOSK offline voice stream via Eel here
  } else {
    replyBox.textContent = 'Mic off.';
  }
}

function openSettings() {
  replyBox.textContent = '⚙️ Settings panel coming next — COM port, model, TTS voice.';
}

/* =========================================================
   3. ARC REACTOR AGENT MODE & NEWS FEED HUD
   ========================================================= */
let agentOn = false;
let muted = false;

function toggleAgent() {
  const wrap = document.getElementById('reactor-wrap');
  const hud  = document.getElementById('news-hud');
  agentOn = !agentOn;

  if (!agentOn) {
    wrap.classList.remove('active');
    hud.classList.remove('open');
    window.speechSynthesis?.cancel();
    return;
  }

  // Activation animation + slide-up HUD
  wrap.classList.add('active');
  setTimeout(() => {
    hud.classList.remove('hidden');
    requestAnimationFrame(() => hud.classList.add('open'));
  }, 700);

  const line = "Agent Levi online. Scanning global feeds for breaking intelligence, boss.";
  typewriter(line);
  speak(line);
  loadNews();
}

function typewriter(text) {
  const el = document.getElementById('hud-typed');
  el.textContent = '';
  let i = 0;
  const timer = setInterval(() => {
    el.textContent += text[i++];
    if (i >= text.length) clearInterval(timer);
  }, 28);
}

function speak(text) {
  if (muted || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.02;
  utterance.pitch = 0.85;
  const voice = speechSynthesis.getVoices().find(v => /male|david|mark/i.test(v.name));
  if (voice) utterance.voice = voice;
  speechSynthesis.speak(utterance);
}

function toggleMute() {
  muted = !muted;
  document.getElementById('mute-btn').textContent = muted ? '🔇' : '🔊';
  if (muted) speechSynthesis?.cancel();
}

async function loadNews() {
  const list = document.getElementById('news-list');
  list.innerHTML = '<div class="stamp">// establishing uplink...</div>';
  try {
    const feed = await fetch(
      'https://api.rss2json.com/v1/api.json?rss_url=' +
      encodeURIComponent('https://feeds.bbci.co.uk/news/world/rss.xml')
    );
    const data = await feed.json();
    list.innerHTML = data.items.slice(0, 5).map(item => {
      const cat = (item.categories?.[0] || 'WORLD').toUpperCase();
      return `<div class="news-item">
        <span class="tag">${cat}</span>
        <a href="${item.link}" target="_blank">${item.title}</a>
        <div class="stamp">${new Date(item.pubDate).toLocaleString()}</div>
      </div>`;
    }).join('');
  } catch {
    list.innerHTML = '<div class="stamp">// uplink failed — check connection</div>';
  }
}

/* =========================================================
   4. DASAI MOCHI FACE EXPRESSIONS & AUTO-BLINK
   ========================================================= */
function setMood(mood) {
  mochi.style.transform = 'translate(0px, 0px)';
  eyeL.style.fill = '#38bdf8';
  eyeR.style.fill = '#38bdf8';
  mouth.style.stroke = '#38bdf8';

  if (mood === 'happy') {
    eyeL.setAttribute('y', 42); eyeL.setAttribute('height', 56);
    eyeR.setAttribute('y', 42); eyeR.setAttribute('height', 56);
    mouth.setAttribute('d', 'M 134 102 Q 150 116 166 102');
  } else if (mood === 'thinking') {
    eyeL.setAttribute('y', 48); eyeL.setAttribute('height', 36);
    eyeR.setAttribute('y', 38); eyeR.setAttribute('height', 46);
    mouth.setAttribute('d', 'M 138 106 Q 150 102 162 106');
    mochi.style.transform = 'translate(12px, -6px)';
  } else if (mood === 'excited') {
    eyeL.setAttribute('y', 34); eyeL.setAttribute('height', 66);
    eyeR.setAttribute('y', 34); eyeR.setAttribute('height', 66);
    mouth.setAttribute('d', 'M 130 98 Q 150 124 170 98');
  } else if (mood === 'sleepy') {
    eyeL.setAttribute('y', 68); eyeL.setAttribute('height', 10);
    eyeR.setAttribute('y', 68); eyeR.setAttribute('height', 10);
    mouth.setAttribute('d', 'M 142 106 Q 150 110 158 106');
  } else if (mood === 'angry') {
    eyeL.style.fill = '#f43f5e';
    eyeR.style.fill = '#f43f5e';
    mouth.style.stroke = '#f43f5e';
    eyeL.setAttribute('y', 52); eyeL.setAttribute('height', 32);
    eyeR.setAttribute('y', 52); eyeR.setAttribute('height', 32);
    mouth.setAttribute('d', 'M 134 112 Q 150 98 166 112');
  }
}

// Natural idle blink every 3.6 seconds
setInterval(() => {
  const prevH = eyeL.getAttribute('height');
  const prevY = eyeL.getAttribute('y');
  eyeL.setAttribute('height', 6); eyeL.setAttribute('y', 68);
  eyeR.setAttribute('height', 6); eyeR.setAttribute('y', 68);
  setTimeout(() => {
    eyeL.setAttribute('height', prevH); eyeL.setAttribute('y', prevY);
    eyeR.setAttribute('height', prevH); eyeR.setAttribute('y', prevY);
  }, 160);
}, 3600);

/* =========================================================
   5. PYTHON EEL BRIDGE (Chat, Status Polling & ESP32 Sync)
   ========================================================= */

// Allow Python to push a mood update into the browser UI
if (typeof eel !== 'undefined') {
  eel.expose(ui_set_mood);
  function ui_set_mood(mood) {
    setMood(mood);
  }
}

// Update UI mood AND send command to Python -> ESP32 OLED
function setMoodAndSend(mood) {
  setMood(mood);
  if (typeof eel !== 'undefined' && eel.ui_set_mood) {
    eel.ui_set_mood(mood)();
  }
}

// Poll internet and ESP32 serial connection every 5 seconds
async function updateStatus() {
  if (typeof eel === 'undefined' || !eel.get_status) return;
  try {
    const status = await eel.get_status()();

    netPill.className   = status.online ? 'pill online' : 'pill warn';
    netPill.textContent = status.online ? '● ONLINE' : '● OFFLINE';

    espPill.className   = status.esp_connected ? 'pill online' : 'pill warn';
    espPill.textContent = status.esp_connected ? '● ESP32: CONNECTED' : '● ESP32: DISCONNECTED';
  } catch (err) {
    console.error('Status update failed:', err);
  }
}

setInterval(updateStatus, 5000);
window.addEventListener('DOMContentLoaded', updateStatus);

// Send user prompt to Python Ollama brain (phi4-mini)
async function sendPrompt() {
  const text = cmdInput.value.trim();
  if (!text) return;

  cmdInput.value = '';
  setMood('thinking');
  replyBox.textContent = `Thinking about: "${text}"...`;

  try {
    const result = await eel.ui_ask(text)();
    if (result?.reply) {
      setMood(result.mood || 'happy');
      replyBox.textContent = result.reply;
    }
  } catch (err) {
    setMood('angry');
    replyBox.textContent = `Error: ${err.message || err}`;
  }
}

// Submit prompt on Enter key
cmdInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendPrompt();
});