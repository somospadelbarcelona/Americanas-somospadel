# -*- coding: utf-8 -*-
"""
===========================================================================
⚡ SERVICIO AUTÓNOMO DE AUTO-ENVÍO WHATSAPP · SOMOS PÁDEL BARCELONA (0,00 €)
===========================================================================
Corre 100% solo en segundo plano al iniciar Windows (sin abrir ningún .bat
y sin que aparezcan ventanas molestas):

- Incluye servidor de captura de QR en tiempo real (`/api/whatsapp/qr`):
  el administrador escanea el QR DIRECTAMENTE dentro del panel Admin de la web
  (sin tener que buscar ninguna ventana externa).
- Una vez vinculado el QR una sola vez, guarda la sesión persistente en
  `%LOCALAPPDATA%\\SomosPadel\\whatsapp_bridge_profile` y auto-envía todos los
  mensajes cuando el admin pulsa "Enviar SÍ" en el panel (o en modo automático).
===========================================================================
"""

import argparse
import base64
import ctypes
import http.server
import json
import os
import queue
import re
import socketserver
import sys
import threading
import time
import urllib.parse
from datetime import datetime

try:
    if sys.stdout and hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if sys.stderr and hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass


BRIDGE_HOST = "127.0.0.1"
BRIDGE_PORT = int(os.environ.get("SOMOSPADEL_WA_BRIDGE_PORT", "8766"))

LOCAL_APPDATA = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
SOMOSPADEL_DIR = os.path.join(LOCAL_APPDATA, "SomosPadel")
PROFILE_DIR = os.path.join(SOMOSPADEL_DIR, "whatsapp_bridge_profile")
LOG_FILE = os.path.join(SOMOSPADEL_DIR, "whatsapp_auto_bridge.log")

COMMAND_QUEUE = queue.Queue()
INBOUND_BUFFER = []
STATE_LOCK = threading.Lock()
STATE = {
    "running": True,
    "state": "starting",  # starting | qr_required | ready | sending | error
    "connected": False,
    "qrRequired": False,
    "qrImageDataUrl": None,
    "qrUpdatedAt": None,
    "headlessMode": False,
    "browserName": "",
    "profileDir": PROFILE_DIR,
    "sentCount": 0,
    "lastSentAt": None,
    "lastRecipient": None,
    "lastError": None,
    "minimizedOnce": False,
    "startedAt": datetime.now().isoformat(),
}


def log(msg):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    line = f"[{ts}] {msg}"
    try:
        if sys.stdout:
            print(line, flush=True)
    except Exception:
        pass
    try:
        os.makedirs(SOMOSPADEL_DIR, exist_ok=True)
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(line + "\n")
    except Exception:
        pass


def update_state(**kwargs):
    with STATE_LOCK:
        STATE.update(kwargs)


def get_state_snapshot(include_qr=False):
    with STATE_LOCK:
        snap = dict(STATE)
    if not include_qr:
        snap["hasQrImage"] = bool(snap.get("qrImageDataUrl"))
        snap.pop("qrImageDataUrl", None)
    snap["queueSize"] = COMMAND_QUEUE.qsize()
    return snap


def normalize_phone_digits(raw_phone):
    if not raw_phone:
        return ""
    s = str(raw_phone).strip()
    digits = re.sub(r"[^\d]", "", s)
    if digits.startswith("00") and len(digits) > 4:
        digits = digits[2:]
    if len(digits) == 9 and digits[0] in ("6", "7", "8", "9"):
        digits = "34" + digits
    if len(digits) < 9 or len(digits) > 15:
        return ""
    return digits


def find_browser_executable():
    candidates = [
        ("Google Chrome", r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
        ("Google Chrome (x86)", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
        ("Microsoft Edge", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
        ("Microsoft Edge (x64)", r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    ]
    local_chrome = os.path.join(LOCAL_APPDATA, r"Google\Chrome\Application\chrome.exe")
    if os.path.exists(local_chrome):
        return ("Google Chrome (User)", local_chrome)
    for label, path in candidates:
        if os.path.exists(path):
            return (label, path)
    return ("Chromium", None)


def _iter_whatsapp_hwnds():
    hwnds = []
    if os.name != "nt":
        return hwnds
    try:
        user32 = ctypes.windll.user32
        EnumWindowsProc = ctypes.WINFUNCTYPE(ctypes.c_bool, ctypes.c_void_p, ctypes.c_void_p)

        def callback(hwnd, _lparam):
            if not user32.IsWindowVisible(hwnd):
                return True
            length = user32.GetWindowTextLengthW(hwnd)
            if length <= 0:
                return True
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            title = buf.value or ""
            if "WhatsApp" in title and ("Edge" in title or "Chrome" in title or "WhatsApp Web" in title):
                hwnds.append(hwnd)
            return True

        user32.EnumWindows(EnumWindowsProc(callback), 0)
    except Exception:
        pass
    return hwnds


def minimize_whatsapp_window_if_windows():
    if os.name != "nt":
        return
    try:
        user32 = ctypes.windll.user32
        for hwnd in _iter_whatsapp_hwnds():
            user32.ShowWindow(hwnd, 6)  # SW_MINIMIZE
    except Exception:
        pass


def restore_and_focus_whatsapp_window_if_windows():
    if os.name != "nt":
        return False
    focused = False
    try:
        user32 = ctypes.windll.user32
        for hwnd in _iter_whatsapp_hwnds():
            user32.ShowWindow(hwnd, 9)  # SW_RESTORE
            user32.SetForegroundWindow(hwnd)
            focused = True
    except Exception:
        pass
    return focused


class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


class WhatsAppBridgeHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def _send_json(self, status_code, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/api/whatsapp/status", "/status", "/health"):
            snap = get_state_snapshot(include_qr=False)
            self._send_json(200, {"ok": True, **snap})
            return

        if path in ("/api/whatsapp/qr", "/qr"):
            # Solicitar captura fresca del QR al hilo Playwright si aún no está conectado
            if not STATE.get("connected"):
                evt = threading.Event()
                job = {"type": "capture_qr", "event": evt, "result": None}
                COMMAND_QUEUE.put(job)
                evt.wait(timeout=8.0)
            snap = get_state_snapshot(include_qr=True)
            self._send_json(
                200,
                {
                    "ok": True,
                    "connected": snap.get("connected", False),
                    "qrRequired": snap.get("qrRequired", False),
                    "state": snap.get("state", "starting"),
                    "qrImageDataUrl": snap.get("qrImageDataUrl"),
                    "qrUpdatedAt": snap.get("qrUpdatedAt"),
                },
            )
            return

        if path in ("/api/whatsapp/inbound", "/inbound"):
            with STATE_LOCK:
                items = list(INBOUND_BUFFER)
                INBOUND_BUFFER.clear()
            self._send_json(200, {"ok": True, "messages": items})
            return

        self._send_json(404, {"ok": False, "error": "Ruta no encontrada en WhatsApp Auto-Bridge."})

    def do_POST(self):
        path = self.path.split("?")[0]
        body = {}
        try:
            length = int(self.headers.get("Content-Length") or "0")
            if length > 0:
                raw_body = self.rfile.read(length).decode("utf-8")
                body = json.loads(raw_body) if raw_body.strip() else {}
        except Exception as e:
            self._send_json(400, {"ok": False, "error": f"JSON inválido: {e}"})
            return

        if path in ("/api/whatsapp/focus", "/focus"):
            evt = threading.Event()
            job = {"type": "focus", "event": evt, "result": {"ok": True}}
            COMMAND_QUEUE.put(job)
            evt.wait(timeout=6.0)
            self._send_json(200, job["result"])
            return

        if path in ("/api/whatsapp/reload-qr", "/reload-qr"):
            evt = threading.Event()
            job = {"type": "reload_qr", "event": evt, "result": {"ok": True}}
            COMMAND_QUEUE.put(job)
            evt.wait(timeout=12.0)
            snap = get_state_snapshot(include_qr=True)
            self._send_json(200, {"ok": True, **snap})
            return

        if path in ("/api/whatsapp/send", "/send"):
            phone_digits = normalize_phone_digits(body.get("phone") or body.get("to") or "")
            text = str(body.get("text") or body.get("message") or "").strip()

            if not phone_digits:
                self._send_json(400, {"ok": False, "code": "INVALID_PHONE", "error": "Teléfono destinatario no válido."})
                return
            if not text:
                self._send_json(400, {"ok": False, "code": "EMPTY_MESSAGE", "error": "El texto del mensaje está vacío."})
                return

            evt = threading.Event()
            job = {
                "type": "send",
                "phone": phone_digits,
                "text": text,
                "contactName": str(body.get("contactName") or "").strip(),
                "event": evt,
                "result": None,
            }
            COMMAND_QUEUE.put(job)

            finished = evt.wait(timeout=45.0)
            if not finished or job["result"] is None:
                self._send_json(
                    504,
                    {
                        "ok": False,
                        "code": "TIMEOUT",
                        "error": "Tiempo de espera agotado enviando por WhatsApp.",
                    },
                )
                return

            res = job["result"]
            self._send_json(200 if res.get("ok") else 422, res)
            return

        self._send_json(404, {"ok": False, "error": "Ruta POST desconocida."})


def detect_whatsapp_session_state(page):
    """Detecta si WhatsApp Web ya tiene la sesión iniciada o si muestra el código QR."""
    logged_selectors = [
        "#pane-side",
        "#side",
        'div[aria-label="Lista de chats"]',
        'div[aria-label="Chat list"]',
        'span[data-icon="new-chat-outline"]',
        'span[data-icon="chat"]',
    ]
    for sel in logged_selectors:
        try:
            if page.locator(sel).first.is_visible(timeout=220):
                return "ready"
        except Exception:
            pass

    # Si aparece botón de recargar QR caducado, pulsarlo automáticamente
    reload_qr_selectors = [
        'button:has-text("Recargar")',
        'button:has-text("Reload")',
        'div[data-ref] button',
        'span[data-icon="refresh-large"]',
    ]
    for rsel in reload_qr_selectors:
        try:
            rb = page.locator(rsel).first
            if rb.is_visible(timeout=120):
                rb.click()
                time.sleep(0.5)
                break
        except Exception:
            pass

    qr_selectors = [
        'canvas[aria-label*="QR"]',
        'canvas[aria-label*="Scan"]',
        "div[data-ref] canvas",
        "div[data-ref]",
    ]
    for sel in qr_selectors:
        try:
            if page.locator(sel).first.is_visible(timeout=180):
                return "qr_required"
        except Exception:
            pass

    return "loading"


def capture_qr_data_url(page):
    """Extrae la imagen PNG en base64 del código QR directamente del DOM/pantalla para mostrarla dentro del Admin."""
    st = detect_whatsapp_session_state(page)
    if st == "ready":
        update_state(connected=True, qrRequired=False, state="ready", qrImageDataUrl=None)
        return None

    # 1. Intentar leer el canvas del QR directamente o hacer screenshot del contenedor QR
    qr_box_selectors = [
        "div[data-ref]",
        'canvas[aria-label*="QR"]',
        'canvas[aria-label*="Scan"]',
        "canvas",
    ]
    png_bytes = None
    for sel in qr_box_selectors:
        try:
            loc = page.locator(sel).first
            if loc.is_visible(timeout=250):
                box = loc.bounding_box()
                if box and box.get("width", 0) >= 120 and box.get("height", 0) >= 120:
                    pad = 18
                    clip = {
                        "x": max(0, box["x"] - pad),
                        "y": max(0, box["y"] - pad),
                        "width": box["width"] + pad * 2,
                        "height": box["height"] + pad * 2,
                    }
                    png_bytes = page.screenshot(type="png", clip=clip)
                    break
        except Exception:
            pass

    # 2. Fallback: captura de la página completa de login de WhatsApp Web si el QR aún se está montando
    if not png_bytes:
        try:
            png_bytes = page.screenshot(type="png")
        except Exception:
            png_bytes = None

    if png_bytes:
        b64 = base64.b64encode(png_bytes).decode("ascii")
        data_url = f"data:image/png;base64,{b64}"
        now_iso = datetime.now().isoformat()
        update_state(
            qrImageDataUrl=data_url,
            qrUpdatedAt=now_iso,
            qrRequired=(st == "qr_required"),
            connected=False,
        )
        return data_url
    return None


def get_invalid_number_dialog_text(page):
    try:
        dialog = page.locator('div[role="dialog"], div[data-animate-modal-popup="true"]').first
        if dialog.is_visible(timeout=150):
            txt = (dialog.inner_text() or "").lower()
            invalid_phrases = [
                "no es válido",
                "no es valido",
                "url is invalid",
                "no está en whatsapp",
                "isn't on whatsapp",
            ]
            if any(p in txt for p in invalid_phrases):
                try:
                    btn = dialog.locator("button").first
                    if btn.is_visible(timeout=200):
                        btn.click()
                except Exception:
                    pass
                return txt
    except Exception:
        pass
    return None


def type_multiline_into_composer(page, composer, text):
    composer.click()
    time.sleep(0.15)
    lines = text.split("\n")
    for idx, line in enumerate(lines):
        if line:
            page.keyboard.insert_text(line)
        if idx < len(lines) - 1:
            page.keyboard.down("Shift")
            page.keyboard.press("Enter")
            page.keyboard.up("Shift")
    time.sleep(0.25)


def send_whatsapp_message_sync(page, phone_digits, text, contact_name=""):
    current_state = detect_whatsapp_session_state(page)
    if current_state == "qr_required":
        capture_qr_data_url(page)
        update_state(connected=False, qrRequired=True, state="qr_required")
        return {
            "ok": False,
            "code": "QR_REQUIRED",
            "error": "Escanea el código QR de WhatsApp que aparece ahora mismo en tu pantalla del Admin (solo 1 vez).",
        }

    update_state(state="sending", lastError=None)
    label = f"{contact_name} (+{phone_digits})" if contact_name else f"+{phone_digits}"
    log(f"📤 Auto-enviando WhatsApp a {label}...")

    encoded_text = urllib.parse.quote(text, safe="")
    send_url = f"https://web.whatsapp.com/send?phone={phone_digits}&text={encoded_text}&type=phone_number&app_absent=0"

    try:
        used_spa_shortcut = False
        if detect_whatsapp_session_state(page) == "ready":
            try:
                used_spa_shortcut = bool(
                    page.evaluate(
                        """({ phone, encodedText }) => {
                            try {
                                const id = '__sp_wa_fast_link';
                                let a = document.getElementById(id);
                                if (!a) {
                                    a = document.createElement('a');
                                    a.id = id;
                                    a.style.display = 'none';
                                    document.body.appendChild(a);
                                }
                                a.setAttribute('href', `https://api.whatsapp.com/send?phone=${phone}&text=${encodedText}`);
                                a.click();
                                return true;
                            } catch (_) {
                                return false;
                            }
                        }""",
                        {"phone": phone_digits, "encodedText": encoded_text},
                    )
                )
            except Exception:
                used_spa_shortcut = False

        composer_selectors = [
            '#main footer div[contenteditable="true"]',
            'footer div[contenteditable="true"][data-tab="10"]',
            '#main div[contenteditable="true"][role="textbox"]',
        ]

        composer = None
        spa_deadline = time.time() + (4.2 if used_spa_shortcut else 0.0)
        while time.time() < spa_deadline and composer is None:
            inv = get_invalid_number_dialog_text(page)
            if inv:
                update_state(state="ready", connected=True, qrRequired=False)
                return {
                    "ok": False,
                    "code": "INVALID_WHATSAPP_NUMBER",
                    "error": f"El número +{phone_digits} no figura activo en WhatsApp.",
                }
            for sel in composer_selectors:
                loc = page.locator(sel).first
                try:
                    if loc.is_visible(timeout=180):
                        curr_txt = (loc.inner_text() or "").strip()
                        if curr_txt:
                            composer = loc
                            break
                except Exception:
                    pass
            if composer is None:
                time.sleep(0.22)

        if composer is None:
            page.goto(send_url, wait_until="domcontentloaded", timeout=30000)
            nav_deadline = time.time() + 26.0
            while time.time() < nav_deadline and composer is None:
                st = detect_whatsapp_session_state(page)
                if st == "qr_required":
                    capture_qr_data_url(page)
                    update_state(connected=False, qrRequired=True, state="qr_required")
                    return {
                        "ok": False,
                        "code": "QR_REQUIRED",
                        "error": "Escanea el código QR de WhatsApp que aparece en el panel Admin.",
                    }
                inv = get_invalid_number_dialog_text(page)
                if inv:
                    update_state(state="ready", connected=True, qrRequired=False)
                    return {
                        "ok": False,
                        "code": "INVALID_WHATSAPP_NUMBER",
                        "error": f"El número +{phone_digits} no tiene cuenta activa de WhatsApp.",
                    }
                for sel in composer_selectors:
                    loc = page.locator(sel).first
                    try:
                        if loc.is_visible(timeout=200):
                            composer = loc
                            break
                    except Exception:
                        pass
                if composer is None:
                    time.sleep(0.3)

        if composer is None:
            update_state(state="ready", lastError="No se abrió la caja de texto del chat a tiempo.")
            return {
                "ok": False,
                "code": "COMPOSER_TIMEOUT",
                "error": "WhatsApp tardó demasiado en cargar el chat. Reintenta en unos segundos.",
            }

        time.sleep(0.55)
        current_box_text = ""
        try:
            current_box_text = (composer.inner_text() or "").strip()
        except Exception:
            current_box_text = ""

        if not current_box_text:
            type_multiline_into_composer(page, composer, text)

        send_btn_selectors = [
            '#main footer button[aria-label="Enviar"]',
            '#main footer button[aria-label="Send"]',
            '#main footer button[aria-label="Envia"]',
            '#main footer button:has(span[data-icon="send"])',
            '#main footer button:has(span[data-icon="wds-ic-send-filled"])',
            '#main footer span[data-icon="send"]',
            '#main footer span[data-icon="wds-ic-send-filled"]',
            'footer button[data-tab="11"]',
        ]

        clicked_send = False
        for btn_sel in send_btn_selectors:
            btn = page.locator(btn_sel).first
            try:
                if btn.is_visible(timeout=220):
                    btn.click()
                    clicked_send = True
                    break
            except Exception:
                pass

        if not clicked_send:
            composer.click()
            time.sleep(0.1)
            page.keyboard.press("Enter")

        confirm_deadline = time.time() + 5.0
        dispatched = False
        while time.time() < confirm_deadline:
            try:
                remaining = (composer.inner_text() or "").strip()
                if not remaining:
                    dispatched = True
                    break
            except Exception:
                dispatched = True
                break
            time.sleep(0.2)

        if not dispatched:
            try:
                composer.click()
                page.keyboard.press("Enter")
                time.sleep(0.7)
            except Exception:
                pass

        time.sleep(0.55)
        now_iso = datetime.now().isoformat()
        with STATE_LOCK:
            STATE["sentCount"] = int(STATE.get("sentCount", 0)) + 1
            STATE["lastSentAt"] = now_iso
            STATE["lastRecipient"] = f"+{phone_digits}"
            STATE["connected"] = True
            STATE["qrRequired"] = False
            STATE["qrImageDataUrl"] = None
            STATE["state"] = "ready"
            STATE["lastError"] = None

        log(f"✅ WhatsApp auto-enviado con éxito a {label}.")
        return {
            "ok": True,
            "sent": True,
            "transport": "local_whatsapp_bridge",
            "phone": phone_digits,
            "timestamp": now_iso,
            "messageId": f"wabridge_{int(time.time() * 1000)}",
        }
    except Exception as e:
        err_msg = str(e)
        log(f"❌ Error auto-enviando a {label}: {err_msg}")
        update_state(state="ready", lastError=err_msg)
        return {
            "ok": False,
            "code": "SEND_EXCEPTION",
            "error": f"Error durante el auto-envío: {err_msg}",
        }


def run_bridge(headless=True):
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        log("❌ ERROR: Playwright no está instalado en este Python.")
        sys.exit(1)

    os.makedirs(PROFILE_DIR, exist_ok=True)
    browser_label, browser_exe = find_browser_executable()
    update_state(browserName=browser_label, headlessMode=bool(headless))

    try:
        httpd = ThreadedHTTPServer((BRIDGE_HOST, BRIDGE_PORT), WhatsAppBridgeHandler)
    except OSError as e:
        log(f"ℹ️ El puerto {BRIDGE_PORT} ya está activo (servicio autónomo en ejecución): {e}")
        sys.exit(0)

    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    log("======================================================================")
    log(f"⚡ SERVICIO AUTÓNOMO WHATSAPP ACTIVO EN http://{BRIDGE_HOST}:{BRIDGE_PORT}")
    log(f"🌐 Motor: {browser_label} | Modo Invisible (Headless): {headless}")
    log(f"💾 Sesión persistente: {PROFILE_DIR}")
    log("======================================================================")

    modern_ua = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    )

    with sync_playwright() as p:
        extra_args = [
            "--disable-blink-features=AutomationControlled",
            "--no-default-browser-check",
            "--no-first-run",
            "--disable-notifications",
            "--disable-background-timer-throttling",
            "--disable-backgrounding-occluded-windows",
            "--disable-renderer-backgrounding",
        ]
        if headless:
            extra_args.append("--headless=new")

        launch_kwargs = {
            "user_data_dir": PROFILE_DIR,
            "headless": False if "--headless=new" in extra_args else bool(headless),
            "user_agent": modern_ua,
            "viewport": {"width": 1280, "height": 900},
            "args": extra_args,
        }
        if browser_exe:
            launch_kwargs["executable_path"] = browser_exe

        context = p.chromium.launch_persistent_context(**launch_kwargs)
        page = context.pages[0] if context.pages else context.new_page()

        log("🔄 Cargando WhatsApp en segundo plano...")
        try:
            page.goto("https://web.whatsapp.com/", wait_until="domcontentloaded", timeout=45000)
        except Exception as e:
            log(f"⚠️ Aviso inicial al cargar web.whatsapp.com: {e}")

        last_poll = 0.0
        last_qr_snap = 0.0
        try:
            while True:
                try:
                    job = COMMAND_QUEUE.get(timeout=0.25)
                except queue.Empty:
                    job = None

                if job is not None:
                    try:
                        jtype = job.get("type")
                        if jtype == "focus":
                            restored = False
                            if not headless:
                                restored = restore_and_focus_whatsapp_window_if_windows()
                                try:
                                    page.bring_to_front()
                                except Exception:
                                    pass
                            qr_url = capture_qr_data_url(page)
                            job["result"] = {
                                "ok": True,
                                "focused": restored,
                                "headless": headless,
                                "qrImageDataUrl": qr_url,
                                "connected": STATE.get("connected", False),
                            }
                        elif jtype == "capture_qr":
                            qr_url = capture_qr_data_url(page)
                            job["result"] = {"ok": True, "qrImageDataUrl": qr_url}
                        elif jtype == "reload_qr":
                            try:
                                page.goto("https://web.whatsapp.com/", wait_until="domcontentloaded", timeout=30000)
                                time.sleep(1.5)
                            except Exception:
                                pass
                            qr_url = capture_qr_data_url(page)
                            job["result"] = {"ok": True, "qrImageDataUrl": qr_url}
                        elif jtype == "send":
                            job["result"] = send_whatsapp_message_sync(
                                page,
                                job["phone"],
                                job["text"],
                                job.get("contactName", ""),
                            )
                    finally:
                        job["event"].set()
                    continue

                now = time.time()
                if now - last_poll >= 1.5:
                    last_poll = now
                    st = detect_whatsapp_session_state(page)
                    if st == "ready":
                        was_ready = STATE.get("connected", False)
                        update_state(
                            connected=True,
                            qrRequired=False,
                            qrImageDataUrl=None,
                            state="ready",
                        )
                        if not was_ready:
                            log("✅ WHATSAPP VINCULADO Y AUTÓNOMO: Listo para enviar en 1 clic.")
                        if not headless and not STATE.get("minimizedOnce"):
                            update_state(minimizedOnce=True)
                            minimize_whatsapp_window_if_windows()
                    elif st == "qr_required":
                        update_state(connected=False, qrRequired=True, state="qr_required", minimizedOnce=False)
                        if now - last_qr_snap >= 3.0 or not STATE.get("qrImageDataUrl"):
                            last_qr_snap = now
                            capture_qr_data_url(page)
                    else:
                        if not STATE.get("connected"):
                            update_state(state="starting")
        except KeyboardInterrupt:
            log("🛑 Cerrando Servicio Autónomo WhatsApp...")
        finally:
            try:
                context.close()
            except Exception:
                pass
            try:
                httpd.shutdown()
            except Exception:
                pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Servicio Autónomo WhatsApp Somos Pádel")
    parser.add_argument(
        "--visible",
        action="store_true",
        help="Muestra la ventana del navegador en lugar de correr 100%% invisible en segundo plano.",
    )
    args = parser.parse_args()
    run_bridge(headless=not args.visible)
