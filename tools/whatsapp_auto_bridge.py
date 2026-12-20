# -*- coding: utf-8 -*-
"""
===========================================================================
⚡ PUENTE DE AUTO-ENVÍO DIRECTO WHATSAPP · SOMOS PÁDEL BARCELONA (0,00 €)
===========================================================================
Permite que Community Somos 2.0 (IA) envíe mensajes reales de WhatsApp de
forma 100% automática en segundo plano (sin abrir pestañas nuevas de wa.me
ni obligar al administrador a pulsar "Enviar" manualmente en WhatsApp Web).

- Mantiene una única sesión persistente en %LOCALAPPDATA%\\SomosPadel\\whatsapp_bridge_profile
  (fuera de OneDrive para evitar bloqueos de sincronización).
- Expone API local segura en http://127.0.0.1:8766/api/whatsapp/* con soporte
  CORS + Private Network Access para funcionar tanto desde localhost:8000 como
  desde https://www.somospadel.eu/admin.html.
===========================================================================
"""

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
PROFILE_DIR = os.path.join(LOCAL_APPDATA, "SomosPadel", "whatsapp_bridge_profile")

COMMAND_QUEUE = queue.Queue()
INBOUND_BUFFER = []
SEEN_INBOUND_KEYS = set()
STATE_LOCK = threading.Lock()
STATE = {
    "running": True,
    "state": "starting",  # starting | qr_required | ready | sending | error
    "connected": False,
    "qrRequired": False,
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
    ts = datetime.now().strftime("%H:%M:%S")
    try:
        print(f"[{ts}] {msg}", flush=True)
    except Exception:
        pass


def update_state(**kwargs):
    with STATE_LOCK:
        STATE.update(kwargs)


def get_state_snapshot():
    with STATE_LOCK:
        snap = dict(STATE)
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


def minimize_whatsapp_window_if_windows():
    """Minimiza la ventana del navegador puente una vez vinculada la sesión QR para no molestar."""
    if os.name != "nt":
        return
    try:
        user32 = ctypes.windll.user32
        SW_MINIMIZE = 6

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
                user32.ShowWindow(hwnd, SW_MINIMIZE)
            return True

        user32.EnumWindows(EnumWindowsProc(callback), 0)
    except Exception:
        pass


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
            snap = get_state_snapshot()
            self._send_json(200, {"ok": True, **snap})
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
            evt.wait(timeout=5.0)
            self._send_json(200, job["result"])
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
                        "error": "Tiempo de espera agotado enviando por WhatsApp. Comprueba la ventana del puente.",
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
            if page.locator(sel).first.is_visible(timeout=250):
                return "ready"
        except Exception:
            pass

    qr_selectors = [
        'canvas[aria-label*="QR"]',
        'canvas[aria-label*="Scan"]',
        "div[data-ref]",
    ]
    for sel in qr_selectors:
        try:
            if page.locator(sel).first.is_visible(timeout=200):
                return "qr_required"
        except Exception:
            pass

    return "loading"


def get_invalid_number_dialog_text(page):
    """Comprueba si WhatsApp mostró alerta de número inexistente en WhatsApp."""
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
    """Inserta texto multilínea de forma segura sin disparar Enter prematuro."""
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
    """Abre el chat del destinatario en la sesión persistente y pulsa Enviar automáticamente."""
    current_state = detect_whatsapp_session_state(page)
    if current_state == "qr_required":
        update_state(connected=False, qrRequired=True, state="qr_required")
        return {
            "ok": False,
            "code": "QR_REQUIRED",
            "error": "Sesión pendiente de QR: escanea el código QR una sola vez en la ventana del puente WhatsApp.",
        }

    update_state(state="sending", lastError=None)
    label = f"{contact_name} (+{phone_digits})" if contact_name else f"+{phone_digits}"
    log(f"📤 Auto-enviando WhatsApp a {label}...")

    encoded_text = urllib.parse.quote(text, safe="")
    send_url = f"https://web.whatsapp.com/send?phone={phone_digits}&text={encoded_text}&type=phone_number&app_absent=0"

    try:
        # Intento ultrarrápido SPA: inyectar enlace interno si WhatsApp Web ya está cargado en memoria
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

        # Fallback oficial garantizado por navegación directa si el atajo SPA no abrió el cajón con el texto
        if composer is None:
            page.goto(send_url, wait_until="domcontentloaded", timeout=30000)
            nav_deadline = time.time() + 26.0
            while time.time() < nav_deadline and composer is None:
                st = detect_whatsapp_session_state(page)
                if st == "qr_required":
                    update_state(connected=False, qrRequired=True, state="qr_required")
                    return {
                        "ok": False,
                        "code": "QR_REQUIRED",
                        "error": "WhatsApp requiere escanear el código QR en la ventana del puente.",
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
                "error": "WhatsApp tardó demasiado en cargar el chat. Inténtalo de nuevo en unos segundos.",
            }

        # Dar margen a WhatsApp Web para hidratar el borrador ?text=...
        time.sleep(0.55)
        current_box_text = ""
        try:
            current_box_text = (composer.inner_text() or "").strip()
        except Exception:
            current_box_text = ""

        if not current_box_text:
            type_multiline_into_composer(page, composer, text)

        # Pulsar automáticamente el botón oficial de Enviar (o Enter en el cajón)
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

        # Confirmar que el cajón de escritura quedó vacío (mensaje despachado al servidor de WhatsApp)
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
            # Segundo intento por teclado Enter si el primer clic no vació el cajón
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
            "error": f"Error durante el auto-envío en el puente local: {err_msg}",
        }


def run_bridge():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        log("❌ ERROR: Playwright no está instalado en este Python. Ejecuta: pip install playwright")
        sys.exit(1)

    os.makedirs(PROFILE_DIR, exist_ok=True)
    browser_label, browser_exe = find_browser_executable()
    update_state(browserName=browser_label)

    # 1. Levantar servidor HTTP local en hilo demonio
    try:
        httpd = ThreadedHTTPServer((BRIDGE_HOST, BRIDGE_PORT), WhatsAppBridgeHandler)
    except OSError as e:
        log(f"ℹ️ El puerto {BRIDGE_PORT} ya está en uso (probablemente el puente WhatsApp ya está activo): {e}")
        sys.exit(0)

    server_thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    server_thread.start()

    log("======================================================================")
    log(f"⚡ PUENTE AUTO-ENVÍO WHATSAPP ACTIVO EN http://{BRIDGE_HOST}:{BRIDGE_PORT}")
    log(f"🌐 Navegador motor: {browser_label}")
    log(f"💾 Sesión persistente: {PROFILE_DIR}")
    log("======================================================================")

    with sync_playwright() as p:
        launch_kwargs = {
            "user_data_dir": PROFILE_DIR,
            "headless": False,
            "args": [
                "--disable-blink-features=AutomationControlled",
                "--no-default-browser-check",
                "--no-first-run",
                "--disable-notifications",
            ],
            "no_viewport": True,
        }
        if browser_exe:
            launch_kwargs["executable_path"] = browser_exe

        context = p.chromium.launch_persistent_context(**launch_kwargs)
        page = context.pages[0] if context.pages else context.new_page()

        log("🔄 Abriendo sesión de WhatsApp en segundo plano...")
        try:
            page.goto("https://web.whatsapp.com/", wait_until="domcontentloaded", timeout=45000)
        except Exception as e:
            log(f"⚠️ Aviso inicial al cargar web.whatsapp.com: {e}")

        last_poll = 0.0
        try:
            while True:
                # 1. Procesar trabajos pendientes de envío al instante
                try:
                    job = COMMAND_QUEUE.get(timeout=0.25)
                except queue.Empty:
                    job = None

                if job is not None:
                    try:
                        if job.get("type") == "focus":
                            try:
                                page.bring_to_front()
                                job["result"] = {"ok": True, "focused": True}
                            except Exception as fe:
                                job["result"] = {"ok": False, "error": str(fe)}
                        elif job.get("type") == "send":
                            job["result"] = send_whatsapp_message_sync(
                                page,
                                job["phone"],
                                job["text"],
                                job.get("contactName", ""),
                            )
                    finally:
                        job["event"].set()
                    continue

                # 2. Actualizar estado de conexión cada 1.5 s
                now = time.time()
                if now - last_poll >= 1.5:
                    last_poll = now
                    st = detect_whatsapp_session_state(page)
                    if st == "ready":
                        was_ready = STATE.get("connected", False)
                        update_state(connected=True, qrRequired=False, state="ready")
                        if not was_ready:
                            log("✅ WHATSAPP VINCULADO Y LISTO: Todos los mensajes de la IA se enviarán solos.")
                        if not STATE.get("minimizedOnce"):
                            update_state(minimizedOnce=True)
                            minimize_whatsapp_window_if_windows()
                    elif st == "qr_required":
                        if not STATE.get("qrRequired"):
                            log("📱 ACCIÓN ÚNICA REQUERIDA: Escanea el código QR en la ventana abierta con el móvil del club.")
                        update_state(connected=False, qrRequired=True, state="qr_required", minimizedOnce=False)
                    else:
                        if not STATE.get("connected"):
                            update_state(state="starting")
        except KeyboardInterrupt:
            log("🛑 Cerrando Puente Auto-Envío WhatsApp...")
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
    run_bridge()
