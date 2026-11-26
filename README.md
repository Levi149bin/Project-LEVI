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