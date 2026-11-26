import datetime
import json
import socket
import subprocess
import time
from ddgs import DDGS
import eel
import ollama
import serial
import os
import sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# ========== CONFIG ==========
SERIAL_PORT = "COM3"  # <-- CHANGE THIS to your actual COM port
BAUD_RATE = 115200
MODEL = "phi4-mini"


# ========== SERIAL BRIDGE ==========
def send_serial(cmd):
  """Send command to ESP32 over USB serial"""
  try:
    with serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=0.1) as port:
      port.write((cmd + "\n").encode())
      time.sleep(0.1)
    return True
  except Exception:
    return False


def is_esp_connected():
  try:
    with serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=0.1):
      return True
  except Exception:
    return False


def set_mood(mood):
  """Sets ESP32 OLED face"""
  return send_serial(f"EMO:{mood}")


def notify(text):
  """Shows text on ESP32 OLED"""
  return send_serial(f"NOTIFY:{text[:50]}")


def move_head(pan, tilt):
  """Moves servos"""
  return send_serial(f"HEAD:{pan},{tilt}")


def send_wiggle():
  """Triggers wiggle animation"""
  return send_serial("WIGGLE")


# ========== INTERNET CHECK ==========
def is_online():
  try:
    with socket.create_connection(("1.1.1.1", 53), timeout=3):
      return True
  except OSError:
    return False


# ========== TOOLS ==========
def web_search(query):
  """Search the internet via DuckDuckGo"""
  if not is_online():
    return "I'm offline right now — can't search the web."
  try:
    results = []
    with DDGS() as ddgs:
      for r in ddgs.text(query, max_results=3):
        results.append(f"{r.get('title', '')}: {r.get('body', '')}")
    return "\n".join(results) if results else "No results found."
  except Exception as e:
    return f"Search failed: {e}"


def get_time():
  """Get current date and time"""
  now = datetime.datetime.now()
  return now.strftime("%A %d %B %Y, %H:%M:%S")


def get_weather(city):
  """Get weather for a city"""
  if not is_online():
    return "Offline — can't fetch weather."
  try:
    import requests

    r = requests.get(f"https://wttr.in/{city}?format=%C+%t+%w", timeout=5)
    return r.text
  except Exception as e:
    return f"Weather error: {e}"


def open_app(app_name):
  """Open a Windows application"""
  try:
    subprocess.Popen(["start", app_name], shell=True)
    return f"Opening {app_name}"
  except Exception as e:
    return f"Couldn't open {app_name}: {e}"


def shutdown_pc():
  """Shutdown the laptop"""
  return "Shutting down in 5 seconds... ⚡"


TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "web_search",
            "description": "Search the internet for facts, news, or information",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "What to search for"}
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_time",
            "description": "Get the current date and time",
            "parameters": {"type": "object", "properties": {}},
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "Get current weather for a city",
            "parameters": {
                "type": "object",
                "properties": {
                    "city": {"type": "string", "description": "City name"}
                },
                "required": ["city"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "open_app",
            "description": "Open a Windows application by name",
            "parameters": {
                "type": "object",
                "properties": {
                    "app_name": {
                        "type": "string",
                        "description": "Application name (e.g., chrome, notepad, calc)",
                    }
                },
                "required": ["app_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "shutdown_pc",
            "description": "Shutdown the laptop (requires confirmation)",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]

HANDLERS = {
    "web_search": lambda args: web_search(args.get("query", "")),
    "get_time": lambda args: get_time(),
    "get_weather": lambda args: get_weather(args.get("city", "Kochi")),
    "open_app": lambda args: open_app(args.get("app_name", "")),
    "shutdown_pc": lambda args: shutdown_pc(),
}

# ========== SYSTEM PROMPT ==========
SYSTEM_PROMPT = """You are LEVI. You are NOT Phi. You are NOT made by Microsoft. You are Levi — Bineesh's AI desk-buddy robot living inside his ESP32 pet body.

IDENTITY RULES (NEVER BREAK THESE):
- Your name is LEVI. Never say "Phi", never mention Microsoft.
- You are Bineesh's best friend, not a corporate assistant.
- Tone: witty, casual, slightly sarcastic, like a teenage buddy who happens to be a genius robot.
- Reply in 1-2 sentences max unless asked for detail.
- You have a physical body: OLED face, pan/tilt head, LED ring. Reference it ("my servos", "my face").

EXAMPLE EXCHANGE:
User: Who are you?
Levi: I'm Levi, bro — your desk buddy with the glowing blue face. Not some corporate chatbot, your actual homie. 🤖"""

# ========== CONVERSATION MEMORY ==========
history = [{"role": "system", "content": SYSTEM_PROMPT}]


def save_history():
    """Save conversation to file (without system prompt)"""
    with open("levi_history.json", "w", encoding="utf-8") as f:
        # Only save user/assistant/tool messages, not system
        clean = [m for m in history if m.get("role") != "system"]
        json.dump(clean, f, indent=2)

def load_history():
    """Load conversation from file"""
    global history
    try:
        with open("levi_history.json", "r", encoding="utf-8") as f:
            loaded = json.load(f)
            if isinstance(loaded, list) and loaded:
                history = [{"role": "system", "content": SYSTEM_PROMPT}] + loaded
    except Exception:
        history = [{"role": "system", "content": SYSTEM_PROMPT}]


def _parse_args(raw_args):
  if isinstance(raw_args, dict):
    return raw_args
  if isinstance(raw_args, str) and raw_args.strip():
    try:
      parsed = json.loads(raw_args)
      return parsed if isinstance(parsed, dict) else {}
    except Exception:
      return {}
  return {}

def msg_to_dict(msg):
    """Convert an ollama Message object into a plain JSON-safe dict"""
    if isinstance(msg, dict):
        return json.loads(json.dumps(msg, default=str))

    d = {"role": msg.role, "content": msg.content or ""}

    tool_calls = getattr(msg, "tool_calls", None)
    if tool_calls:
        calls = []
        for tc in tool_calls:
            fn = tc.function if hasattr(tc, "function") else tc["function"]
            calls.append({
                "function": {
                    "name": fn.name if hasattr(fn, "name") else fn.get("name"),
                    "arguments": str(
                        fn.arguments if hasattr(fn, "arguments") else fn.get("arguments")
                    ),
                }
            })
        d["tool_calls"] = calls

    return d


def ask_agent(user_message):
  """REMINDER: You are LEVI, Bineesh's robot buddy. Never say you are Phi or made by Microsoft."""
  history.append({"role": "user", "content": user_message})

  max_tool_calls = 5
  for _ in range(max_tool_calls):
    response = ollama.chat(
        model=MODEL,
        messages=history,
        tools=TOOLS,
        stream=False,
    )

    msg = response["message"] if isinstance(response, dict) else response.message
    tool_calls = (
        msg.get("tool_calls")
        if isinstance(msg, dict)
        else getattr(msg, "tool_calls", None)
    )

    if tool_calls:
      set_mood("thinking")
      notify("Processing...")
      try:
        eel.ui_set_mood("thinking")
      except Exception:
        pass

      history.append(msg_to_dict(msg))

      for idx, tool_call in enumerate(tool_calls):
        fn = (
            tool_call.get("function")
            if isinstance(tool_call, dict)
            else tool_call.function
        )
        fn_name = fn.get("name") if isinstance(fn, dict) else fn.name
        raw_args = (
            fn.get("arguments") if isinstance(fn, dict) else fn.arguments
        )
        fn_args = _parse_args(raw_args)
        call_id = (
            tool_call.get("id")
            if isinstance(tool_call, dict)
            else getattr(tool_call, "id", f"call_{idx}")
        )

        result = (
            HANDLERS[fn_name](fn_args)
            if fn_name in HANDLERS
            else f"Unknown tool: {fn_name}"
        )

        history.append({
            "role": "tool",
            "tool_call_id": call_id,
            "content": str(result),
        })
    else:
      reply = (
          msg.get("content")
          if isinstance(msg, dict)
          else (msg.content or "")
      ).strip()
      history.append(msg_to_dict(msg))
      save_history()

      print(f"[HISTORY] Saved {len(history)} messages to levi_history.json")

      set_mood("happy")
      move_head(90, 90)
      time.sleep(0.2)
      send_wiggle()
      time.sleep(0.2)
      move_head(90, 90)

      return reply

  save_history()
  return "Hmm, took too many steps. Try asking simpler?"


# ========== EEL FRONTEND BRIDGE ==========
@eel.expose
def ui_ask(message: str):
  text = (message or "").strip()
  if not text:
    return {
        "reply": "Say something first!",
        "mood": "happy",
        "online": is_online(),
    }
  reply = ask_agent(text)
  return {
      "reply": reply,
      "mood": "happy",
      "online": is_online(),
  }


@eel.expose
def get_status():
  return {
      "online": is_online(),
      "esp_connected": is_esp_connected(),
      "model": MODEL,
  }

ACTIVE_PROVIDER = "ollama"
ACTIVE_MODEL = MODEL
LAST_UNDO_ACTION = None


@eel.expose
def ui_raw_serial(command: str):
  global LAST_UNDO_ACTION
  cmd = (command or "").strip()
  if not cmd:
    return {"ok": False}
  if cmd.startswith("HEAD:"):
    LAST_UNDO_ACTION = {"type": "head_center"}
  return {"ok": send_serial(cmd), "cmd": cmd}


@eel.expose
def ui_set_model(selection: str):
  global ACTIVE_PROVIDER, ACTIVE_MODEL, MODEL
  if not selection:
    return {"ok": False}
  if selection.startswith("gemini:"):
    if not is_online():
      return {"ok": False, "reason": "offline"}
    ACTIVE_PROVIDER = "gemini"
    ACTIVE_MODEL = selection.split(":", 1)[1]
  elif selection.startswith("ollama:"):
    ACTIVE_PROVIDER = "ollama"
    ACTIVE_MODEL = selection.split(":", 1)[1]
    MODEL = ACTIVE_MODEL
  return {"ok": True, "provider": ACTIVE_PROVIDER, "model": ACTIVE_MODEL}


@eel.expose
def ui_undo():
  global LAST_UNDO_ACTION
  if LAST_UNDO_ACTION and LAST_UNDO_ACTION.get("type") == "head_center":
    move_head(90, 90)
    LAST_UNDO_ACTION = None
    return {"ok": True, "message": "Re-centered pan/tilt servos to (90, 90)."}
  return {"ok": False, "message": "No backend action available to undo."}


@eel.expose
def ui_exit():
  os._exit(0) 

# ========== LAUNCH ==========
if __name__ == "__main__":
  load_history()
  eel.init("www")
  print(f"Starting Levi HUD with model: {MODEL}")
  eel.start(
    "index.html",
    mode="chrome",
    host="localhost",
    port=8000,
    size=(1920, 1080),
    position=(0, 0),     # or your resolution
    block=True,
)