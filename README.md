# 🤖 Project LEVI (`LEVIBOT // OS v1.0`)*on progress

A budget-friendly, offline-capable AI desk assistant and physical companion robot. My laptop acts as the central compute/LLM brain (`LEVIBOT // OS`), communicating over USB-to-TTL serial with an **ESP32 WROOM (CP2102)** physical robot body equipped with pan-tilt servos, an animated OLED face, sensors, and RFID access control.

---

## ✨ Features

### Desktop AI Brain & HUD (`LEVIBOT // OS`)
- **Local & Hybrid LLM Engine:** Runs local models via [Ollama](https://ollama.com/) (`phi4-mini` / `qwen3.5:4b`) with offline capability and optional online tool-calling (DuckDuckGo web search, live weather, system time, and Windows app launching).
- **Custom Sci-Fi Web HUD:** Built with vanilla HTML, CSS, and JavaScript bridged directly to Python via [Eel](https://github.com/python-eel/Eel) (`/eel.js`), featuring:
  - Morphing Jarvis energy orb with a real-time animated **Dasai Mochi** SVG face (`Happy`, `Thinking`, `Excited`, `Sleepy`, `Angry` + auto-blink).
  - Arc Reactor Agent Mode with typewriter HUD, audio waveform, and Text-to-Speech (TTS) news briefing.
  - Live network and ESP32 serial connection status indicators.

### Physical Robot Hardware (`ESP32 WROOM CP2102`)
- **Actuation:** 2× Micro SG90 servo motors in a pan-tilt head setup (`HEAD:pan,tilt` & `WIGGLE` animations).
- **Display & Lighting:** 0.96-inch I2C OLED display mirroring Mochi expressions and notifications, framed by a 35mm inner-diameter WS2812B/WLED ring.
- **Sensors & Security:**
  - **INMP441** I2S digital microphone module for voice input.
  - **3× Touch sensors** (top of head + left and right cheeks).
  - **Time-of-Flight (ToF)** distance sensor mounted below the OLED display + **2× IR presence sensors** (left/right).
  - **RFID card & scanner** authentication to unlock both the physical robot and the LeviBot desktop app.

---
CAPABILITIES
🎚️Push-to-Talk	Hold Ctrl+Space and the mic opens — closed the rest of the time. Truly global on Windows, window-scoped elsewhere
🔇 Self-Echo Guard	Never answers its own last sentence: the tail of its own voice is recognised and dropped without muting you
🪪 Runtime Self-Knowledge	Name, OS, abilities and limits are generated from the live system each session — rename it or add a plugin and it knows
🎙️ Wake Word	Local "Hey LEVI" detection — sleeps until called, auto-sleeps after 2 min of silence, and never streams audio while asleep
⚡ Instant Acknowledgment	Speaks a short, context-aware reply in your language the instant a longer task starts — no more silent waiting
🧩 Self-Describing Skills	Every bundled skill declares its own TOOL dict + handler and is auto-discovered at launch — adding one is a single file
🧠 Recallable Memory	No size limit and nothing silently forgotten — the prompt carries what fits, the rest is looked up on demand from a local search
👁️ Memory Panel	See every fact LEVI has stored about you, when it learned it, and delete any of it in one click
↩️ Undo	Take back what the assistant did — files it moved, renamed, created or wrote, and settings it changed
📺 Video on the HUD	Plays YouTube, a local file or any video URL where the avatar sits — starts muted, sound on request
🎙️ Real-time Voice	Ultra-low latency conversation in any language via Gemini Live API
〰️ Reactive HUD	Waveform pulses to real audio — your mic while listening, LEVI while speaking
🎙️ Voice Picker	Choose from 5 native Gemini voices and switch live from the UI — no restart
♾️ Unlimited Sessions	Sliding-window context compression — one conversation can last for hours
🖥️ System Control	Launch apps, adjust volume/brightness, WiFi, shortcuts, power — all by voice
🧩 Autonomous Tasks	High-level planning for complex multi-step goals via agent mode
👁️ Visual Awareness	Screen capture and webcam vision piped into your main Gemini session, labelled by source
🧠 Persistent Memory	Deeply remembers projects, preferences, and personal context across sessions
⌨️ Hybrid Input	Seamlessly switch between keyboard typing and voice commands
🌅 Morning Briefing	On first boot: greets you, reads the time, recaps yesterday, and fetches live news
🔔 Proactive 2.0	Time-aware, context-aware check-ins — knows the time of day, your projects, and what you've been discussing
🗓️ Session Memory	Summarises each conversation and mentions it naturally next morning — consumed after use, never repeats
👁️‍🗨️ Background Monitoring	User-configured topic watching — checks for new headlines once a day and alerts naturally
📊 Hardware Monitoring	Continuous CPU, RAM, GPU and temperature telemetry with localized voice alerts
🌤️ Weather Report	Live weather data for your city, personalized from memory
🗺️ Dynamic Content Panel	Scrollable display layer beneath the HUD that renders web results, news, and search data
🔍 Multi-Mode Web Search	news / research / price / compare / search — Gemini Grounded first, DDG fallback
⏰ Smart Reminders	OS-native scheduled notifications (Windows Task Scheduler / macOS LaunchAgent / Linux systemd)
📂 File Processor	Read, summarize, and answer questions about local files
🌐 Browser Control	Open URLs, navigate tabs, and interact with the browser by voice
📨 Send Message	Compose and send messages through WhatsApp, Telegram, and more
🖱️ Desktop Control	Taskbar, window management, and desktop-level operations
🧑‍💻 Silent Language Memory	Detects spoken language on first use — all future sessions adapt automatically
📱 Remote Dashboard	Control the assistant from your phone via QR code pairing
⚡ Auto-Start on Boot	Registers with the OS startup system (registry / LaunchAgent / .desktop)
📋 Clipboard Intelligence	Copy any text → floating panel with Translate / Summarise / Explain / Fix
🪪 Assistant Customization	Change the assistant name, your name, voice, and colour from the UI — takes effect immediately
   Control panel        A dashboard should be present from where i could control and monitor levi's physical body (esp32 body)      

## 🛠️ Project Structure

```text
Project-LEVI/
├── brain.py            # Python backend: Ollama agent loop, tools, serial bridge & Eel server
├── www/
│   ├── index.html      # LEVIBOT // OS HUD layout
│   ├── style.css       # Glassmorphism, morphing orb & Arc Reactor animations
│   └── main.js         # Mochi expressions, Eel bridge calls & HUD interactions
└── .gitignore          # Excludes local cache, venv, and chat history

🚀 Quick Start
Install Python dependencies:

Bash
pip install ollama eel pyserial ddgs requests
Pull the local model in Ollama:

Bash
ollama pull phi4-mini
Configure your ESP32 serial port:
Update SERIAL_PORT = "COM3" in brain.py to match your ESP32 CP2102 COM port (runs automatically in HUD/test mode even if the ESP32 is unplugged).

Launch LEVIBOT:

Bash
python brain.py
🗺️ Roadmap
[x] Morphing Jarvis orb + Dasai Mochi SVG HUD & Arc Reactor agent panel

[x] Python Eel bridge connected to local Ollama (phi4-mini) with tool calling

[x] USB-to-TTL serial command protocol (EMO:, NOTIFY:, HEAD:, WIGGLE)

[ ] Offline multilingual speech recognition (Vosk) & local voice output

[ ] Full sensor fusion (3× touch, ToF, dual IR, WS2812B ring) & RFID card unlock flow

[ ] Final 3D-printed enclosure & wiring schematic 

#####IMPORTANT#######
This project is still in progress and has not been completed.A lot of progress is still remaining