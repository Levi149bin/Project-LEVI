/* =========================================================
   1. DOM REFERENCES & STATE
   ========================================================= */
const eyeL = document.getElementById('eye-l');
const eyeR = document.getElementById('eye-r');
const mouth = document.getElementById('mouth');
const mochi = document.getElementById('mochi');
const orbStage = document.getElementById('orb-stage');
const replyBox = document.getElementById('ai-reply');
const cmdInput = document.getElementById('cmd-input');
const netPill = document.getElementById('net-pill');
const espPill = document.getElementById('esp-pill');
const modelSelect = document.getElementById('model-select');

let micOn = false;
let wakeWordOn = false;
let agentOn = false;
let muted = false;
let isOnlineState = true;
let actionHistoryStack = [];
let memories = JSON.parse(localStorage.getItem('levi_memories_v1') || '[]');
let configState = JSON.parse(localStorage.getItem('levi_cfg_v1') || '{"botName":"LEVI","userName":"Bineesh","accent":"#38bdf8","voice":"default"}');

/* =========================================================
   2. GALAXY BOOT SEQUENCE & ORB PARTICLE ENGINE
   ========================================================= */
const BOOT_STAGES = [
  'Connecting to the LLM...',
  'Collecting info...',
  'Loading files...',
  'Connecting to internet...',
  'Setting up UI...',
  'Starting LEVI...'
];

function runBootSequence() {
  const stepsEl = document.getElementById('boot-steps');
  const canvas = document.getElementById('galaxy-canvas');
  const ctx = canvas.getContext('2d');

  function resizeGalaxy() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeGalaxy();
  window.addEventListener('resize', resizeGalaxy);

  const stars = Array.from({ length: 180 }, (_, i) => ({
    angle: Math.random() * Math.PI * 2,
    radius: 25 + Math.random() * Math.max(canvas.width, canvas.height) * 0.45,
    speed: 0.0015 + Math.random() * 0.0035,
    size: 1 + Math.random() * 2.2,
    hue: i % 3 === 0 ? 195 : i % 3 === 1 ? 215 : 265
  }));

  let bootAnimId;
  function drawGalaxy() {
    ctx.fillStyle = 'rgba(2, 5, 14, 0.24)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    stars.forEach(s => {
      s.angle += s.speed;
      const x = cx + Math.cos(s.angle) * s.radius;
      const y = cy + Math.sin(s.angle) * s.radius * 0.65;
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${s.hue}, 95%, 65%, 0.85)`;
      ctx.fill();
    });
    bootAnimId = requestAnimationFrame(drawGalaxy);
  }
  drawGalaxy();

  stepsEl.innerHTML = BOOT_STAGES.map((label, idx) => `<li id="bstep-${idx}">• ${label}</li>`).join('');

  let idx = 0;
  function nextStep() {
    if (idx > 0) {
      const prev = document.getElementById(`bstep-${idx - 1}`);
      if (prev) {
        prev.className = 'done';
        prev.textContent = `✓ ${BOOT_STAGES[idx - 1]}`;
      }
    }
    if (idx < BOOT_STAGES.length) {
      const cur = document.getElementById(`bstep-${idx}`);
      if (cur) {
        cur.className = 'active';
        cur.textContent = `▸ ${BOOT_STAGES[idx]}`;
      }
      idx++;
      setTimeout(nextStep, 550);
    } else {
      setTimeout(() => {
        cancelAnimationFrame(bootAnimId);
        finishBoot();
      }, 500);
    }
  }
  nextStep();
}

function finishBoot() {
  const screen = document.getElementById('boot-screen');
  if (screen) screen.classList.add('fade-out');
}

// Orbiting particles around the Siri-ring sphere + audio reactivity
function startOrbParticles() {
  const canvas = document.getElementById('orb-particles-canvas');
  const ctx = canvas.getContext('2d');
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  const dots = Array.from({ length: 36 }, (_, i) => ({
    angle: (i / 36) * Math.PI * 2,
    dist: 108 + (i % 4) * 7,
    speed: 0.008 + (i % 5) * 0.002,
    r: 1.5 + (i % 3) * 0.8
  }));

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pulse = (micOn || agentOn) ? 1.08 + Math.sin(Date.now() * 0.012) * 0.08 : 1 + Math.sin(Date.now() * 0.003) * 0.02;
    orbStage.style.setProperty('--audio-scale', pulse.toFixed(3));

    dots.forEach(d => {
      d.angle += d.speed * pulse;
      const x = cx + Math.cos(d.angle) * d.dist * pulse;
      const y = cy + Math.sin(d.angle) * d.dist * pulse;
      ctx.beginPath();
      ctx.arc(x, y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  tick();
}

/* =========================================================
   3. MOCHI FACE EXPRESSIONS & BLINK
   ========================================================= */
function setMood(mood) {
  mochi.style.transform = 'translate(0px, 0px)';
  eyeL.style.fill = configState.accent || '#38bdf8';
  eyeR.style.fill = configState.accent || '#38bdf8';
  mouth.style.stroke = configState.accent || '#38bdf8';

  if (mood === 'happy') {
    eyeL.setAttribute('y', 42); eyeL.setAttribute('height', 56);
    eyeR.setAttribute('y', 42); eyeR.setAttribute('height', 56);
    mouth.setAttribute('d', 'M 134 102 Q 150 116 166 102');
  } else if (mood === 'thinking') {
    eyeL.setAttribute('y', 48); eyeL.setAttribute('height', 36);
    eyeR.setAttribute('y', 38); eyeR.setAttribute('height', 46);
    mouth.setAttribute('d', 'M 138 106 Q 150 102 162 106');
    mochi.style.transform = 'translate(10px, -5px)';
  } else if (mood === 'excited') {
    eyeL.setAttribute('y', 34); eyeL.setAttribute('height', 66);
    eyeR.setAttribute('y', 34); eyeR.setAttribute('height', 66);
    mouth.setAttribute('d', 'M 130 98 Q 150 124 170 98');
  } else if (mood === 'sleepy') {
    eyeL.setAttribute('y', 68); eyeL.setAttribute('height', 10);
    eyeR.setAttribute('y', 68); eyeR.setAttribute('height', 10);
    mouth.setAttribute('d', 'M 142 106 Q 150 110 158 106');
  } else if (mood === 'angry') {
    eyeL.style.fill = '#f43f5e'; eyeR.style.fill = '#f43f5e'; mouth.style.stroke = '#f43f5e';
    eyeL.setAttribute('y', 52); eyeL.setAttribute('height', 32);
    eyeR.setAttribute('y', 52); eyeR.setAttribute('height', 32);
    mouth.setAttribute('d', 'M 134 112 Q 150 98 166 112');
  }
}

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
   4. VOICE, PTT (CTRL+SPACE), WAKE WORD & SPEECH
   ========================================================= */
function toggleMic(forceState = null) {
  const btn = document.getElementById('mic-btn');
  micOn = forceState !== null ? forceState : !micOn;
  btn.classList.toggle('active-mode', micOn);
  replyBox.textContent = micOn
    ? '🎙️ PTT Mic active — speak your command...'
    : 'Mic standby.';
}

function toggleWakeWord() {
  wakeWordOn = !wakeWordOn;
  document.getElementById('wake-btn').classList.toggle('active-mode', wakeWordOn);
  replyBox.textContent = wakeWordOn
    ? '👂 Wake word "Hey LEVI" armed (auto-sleeps after 2m silence).'
    : 'Wake word disarmed.';
}

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.code === 'Space') {
    e.preventDefault();
    if (!micOn) toggleMic(true);
  }
});

document.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && micOn && !e.ctrlKey) {
    toggleMic(false);
  }
});

function speak(text) {
  if (muted || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  if (configState.voice === 'deep') { utter.pitch = 0.78; utter.rate = 0.98; }
  else if (configState.voice === 'fast') { utter.pitch = 1.0; utter.rate = 1.18; }
  else { utter.pitch = 0.9; utter.rate = 1.03; }
  window.speechSynthesis.speak(utter);
}

function toggleMute() {
  muted = !muted;
  document.getElementById('mute-btn').textContent = muted ? '🔇' : '🔊';
  if (muted) window.speechSynthesis?.cancel();
}

/* =========================================================
   5. MODEL SWITCHER (LOCAL OLLAMA VS ONLINE GEMINI)
   ========================================================= */
function syncModelOptions() {
  const geminiOpt = Array.from(modelSelect.options).find(o => o.value.startsWith('gemini:'));
  if (geminiOpt) {
    geminiOpt.disabled = !isOnlineState;
    if (!isOnlineState && modelSelect.value.startsWith('gemini:')) {
      modelSelect.value = 'ollama:phi4-mini';
    }
  }
}

async function handleModelSwitch(selected) {
  if (selected.startsWith('gemini:') && !isOnlineState) {
    modelSelect.value = 'ollama:phi4-mini';
    replyBox.textContent = 'Offline mode: Cloud Gemini is locked until internet is available.';
    return;
  }
  replyBox.textContent = `Switched active brain to ${selected}.`;
  if (typeof eel !== 'undefined' && eel.ui_set_model) {
    await eel.ui_set_model(selected)();
  }
}

/* =========================================================
   6. LIVE GLOBAL NEWS HUD (SPEECH + TYPEWRITER + FALLBACK)
   ========================================================= */
const FALLBACK_NEWS = [
  { tag: 'TECH', title: 'Edge AI & Local Micro-Models Gain Traction on Consumer Hardware', link: 'https://news.ycombinator.com', date: 'LIVE FEED' },
  { tag: 'ROBOTICS', title: 'Low-Cost ESP32 & Sensor Fusion Companions Expand Maker Toolkits', link: 'https://www.raspberrypi.com/news/', date: 'LIVE FEED' },
  { tag: 'WORLD', title: 'Global Science & Infrastructure Briefings — Feed Fallback Active', link: 'https://www.bbc.com/news/world', date: 'LIVE FEED' },
  { tag: 'FINANCE', title: 'Semiconductor & Compute Supply Chain Watch', link: 'https://www.reuters.com', date: 'LIVE FEED' },
  { tag: 'SPACE', title: 'Orbital Telemetry & Deep-Space Observation Updates', link: 'https://www.nasa.gov/news/', date: 'LIVE FEED' }
];

function toggleAgent() {
  const wrap = document.getElementById('reactor-wrap');
  const hud = document.getElementById('news-hud');
  agentOn = !agentOn;

  if (!agentOn) {
    wrap.classList.remove('active');
    hud.classList.remove('open');
    setTimeout(() => hud.classList.add('hidden'), 300);
    window.speechSynthesis?.cancel();
    return;
  }

  wrap.classList.add('active');
  hud.classList.remove('hidden');
  requestAnimationFrame(() => hud.classList.add('open'));

  const line = `Agent ${configState.botName} online. Scanning global feeds for breaking intelligence boss.`;
  typewriter(line);
  speak(line);
  loadNews();
}

function typewriter(text) {
  const el = document.getElementById('hud-typed');
  el.textContent = '';
  let i = 0;
  const t = setInterval(() => {
    el.textContent += text[i++];
    if (i >= text.length) clearInterval(t);
  }, 26);
}

function renderNewsItems(items) {
  const list = document.getElementById('news-list');
  list.innerHTML = items.slice(0, 5).map(n => `
    <div class="news-item">
      <span class="tag">${n.tag}</span>
      <a href="${n.link}" target="_blank" rel="noopener noreferrer">${n.title}</a>
      <div class="stamp">${n.date}</div>
    </div>
  `).join('');
}

async function loadNews() {
  const list = document.getElementById('news-list');
  list.innerHTML = '<div class="stamp">// establishing uplink...</div>';
  if (!isOnlineState) {
    renderNewsItems(FALLBACK_NEWS);
    return;
  }
  try {
    const res = await fetch(
      'https://api.rss2json.com/v1/api.json?rss_url=' +
      encodeURIComponent('https://feeds.bbci.co.uk/news/world/rss.xml')
    );
    const data = await res.json();
    if (!data.items?.length) throw new Error('Empty feed');
    renderNewsItems(data.items.slice(0, 5).map(item => ({
      tag: (item.categories?.[0] || 'WORLD').toUpperCase(),
      title: item.title,
      link: item.link,
      date: new Date(item.pubDate).toLocaleString()
    })));
  } catch {
    renderNewsItems(FALLBACK_NEWS);
  }
}

/* =========================================================
   7. DRAWERS, ESP32 DECK, MEMORY, UNDO, VIDEO & EXIT
   ========================================================= */
function toggleDrawer(id) {
  document.querySelectorAll('.drawer').forEach(d => {
    if (d.id === id) d.classList.toggle('hidden');
    else d.classList.add('hidden');
  });
  if (id === 'drawer-memory') renderMemories();
}

function closeDrawers() {
  document.querySelectorAll('.drawer').forEach(d => d.classList.add('hidden'));
}

async function sendEspCmd(cmd, payload) {
  const formatted = payload ? `${cmd}:${payload}` : cmd;
  document.getElementById('esp-last-cmd').textContent = `Last CMD: ${formatted}`;
  actionHistoryStack.push({ type: 'esp', cmd: formatted });
  if (typeof eel !== 'undefined' && eel.ui_raw_serial) {
    await eel.ui_raw_serial(formatted)();
  }
}

async function sendEspOled() {
  const val = document.getElementById('esp-oled-input').value.trim();
  if (!val) return;
  await sendEspCmd('NOTIFY', val.slice(0, 48));
}

function renderMemories() {
  const q = (document.getElementById('mem-search-input')?.value || '').toLowerCase();
  const list = document.getElementById('memory-list');
  const filtered = memories.filter(m => m.text.toLowerCase().includes(q));
  list.innerHTML = filtered.length ? filtered.map(m => `
    <li class="mem-item">
      <span>${m.text} <small class="stamp">(${m.date})</small></span>
      <button class="rgb-btn" onclick="deleteMemory('${m.id}')">✕</button>
    </li>
  `).join('') : '<li class="stamp">No matching facts stored.</li>';
}

function addQuickMemory() {
  const input = document.getElementById('mem-new-input');
  const text = input.value.trim();
  if (!text) return;
  memories.unshift({ id: String(Date.now()), text, date: new Date().toLocaleDateString() });
  localStorage.setItem('levi_memories_v1', JSON.stringify(memories));
  input.value = '';
  renderMemories();
}

function deleteMemory(id) {
  memories = memories.filter(m => m.id !== id);
  localStorage.setItem('levi_memories_v1', JSON.stringify(memories));
  renderMemories();
}

async function undoLastAction() {
  const last = actionHistoryStack.pop();
  if (!last) {
    replyBox.textContent = 'Nothing recent to undo.';
    return;
  }
  if (last.type === 'esp') {
    await sendEspCmd('HEAD', '90,90');
    replyBox.textContent = `Undid ${last.cmd} — reset head to center.`;
  } else if (typeof eel !== 'undefined' && eel.ui_undo) {
    const res = await eel.ui_undo()();
    replyBox.textContent = res?.message || 'Undo executed.';
  }
}

function loadHudVideo() {
  const url = document.getElementById('video-url-input').value.trim();
  const stage = document.getElementById('video-stage');
  if (!url) return;
  const ytMatch = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytMatch) {
    stage.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytMatch[1]}?mute=1&autoplay=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
  } else {
    stage.innerHTML = `<video src="${url}" muted autoplay loop controls></video>`;
  }
}

function toggleVideoMute() {
  const vid = document.querySelector('#video-stage video');
  if (vid) vid.muted = !vid.muted;
}

function clearHudVideo() {
  document.getElementById('video-stage').innerHTML = '<span class="stamp">Video stopped.</span>';
}

function applyCustomization() {
  configState.botName = document.getElementById('cfg-bot-name').value.trim() || 'LEVI';
  configState.userName = document.getElementById('cfg-user-name').value.trim() || 'Bineesh';
  configState.accent = document.getElementById('cfg-accent').value || '#38bdf8';
  configState.voice = document.getElementById('cfg-voice').value || 'default';
  localStorage.setItem('levi_cfg_v1', JSON.stringify(configState));
  document.documentElement.style.setProperty('--accent', configState.accent);
  document.getElementById('brand-name').textContent = configState.botName.toUpperCase();
  setMood('happy');
}

function runBriefing() {
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const msg = `Morning briefing for ${configState.userName}: local clock is ${now}, ${memories.length} memories indexed, HUD ready.`;
  replyBox.textContent = msg;
  speak(msg);
}

function exitHud() {
  replyBox.textContent = 'Powering down LEVIBOT HUD...';
  document.body.classList.add('exiting');
  setTimeout(() => {
    if (typeof eel !== 'undefined' && eel.ui_exit) eel.ui_exit()();
    window.close();
  }, 550);
}

/* =========================================================
   8. EEL BRIDGE & CHAT LOOP
   ========================================================= */
if (typeof eel !== 'undefined') {
  eel.expose(ui_set_mood);
  function ui_set_mood(mood) { setMood(mood); }
}

function setMoodAndSend(mood) {
  setMood(mood);
  if (typeof eel !== 'undefined' && eel.ui_raw_serial) {
    eel.ui_raw_serial(`EMO:${mood}`)();
  }
}

async function updateStatus() {
  if (typeof eel === 'undefined' || !eel.get_status) return;
  try {
    const status = await eel.get_status()();
    isOnlineState = Boolean(status.online);
    netPill.className = isOnlineState ? 'pill online' : 'pill warn';
    netPill.textContent = isOnlineState ? '● ONLINE' : '● OFFLINE';

    espPill.className = status.esp_connected ? 'pill online' : 'pill warn';
    espPill.textContent = status.esp_connected ? '● ESP32: CONNECTED' : '● ESP32: DISCONNECTED';
    syncModelOptions();
  } catch (err) {
    console.error('Status check failed:', err);
  }
}

async function sendPrompt() {
  const text = cmdInput.value.trim();
  if (!text) return;
  cmdInput.value = '';
  setMood('thinking');
  replyBox.textContent = `Processing: "${text}"...`;

  if (typeof eel === 'undefined' || !eel.ui_ask) {
    setMood('happy');
    replyBox.textContent = `[Preview Mode] Heard: "${text}"`;
    return;
  }

  try {
    const result = await eel.ui_ask(text)();
    if (result?.reply) {
      setMood(result.mood || 'happy');
      replyBox.textContent = result.reply;
      speak(result.reply);
    }
  } catch (err) {
    setMood('angry');
    replyBox.textContent = `Error: ${err.message || err}`;
  }
}

async function quickAsk(promptText) {
  cmdInput.value = promptText;
  await sendPrompt();
}

async function clearChat() {
  if (typeof eel !== 'undefined' && eel.ui_clear_history) {
    const res = await eel.ui_clear_history()();
    replyBox.textContent = res?.reply || 'Chat history cleared.';
  }
}

cmdInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendPrompt();
});

window.addEventListener('DOMContentLoaded', () => {
  applyCustomization();
  runBootSequence();
  startOrbParticles();
  updateStatus();
  setInterval(updateStatus, 5000);
}); 