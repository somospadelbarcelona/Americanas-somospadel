# -*- coding: utf-8 -*-
"""
Servidor Local de SomosPadel BCN con Soporte para Sincronización Playtomic en Tiempo Real
Permite servir la web en http://localhost:8000 y ejecutar /api/sync-playtomic en 1 clic.
"""
import http.server
import socketserver
import os
import json
import sys
import subprocess
import time
import urllib.parse
import urllib.request
import urllib.error

try:
    if sys.stdout and hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    if sys.stderr and hasattr(sys.stderr, 'reconfigure'):
        sys.stderr.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass

def safe_print(msg):
    try:
        if sys.stdout:
            print(msg)
    except Exception:
        pass

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

class SomosPadelHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def log_message(self, format, *args):
        pass

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()

    def do_GET(self):
        if self.path.startswith('/api/sync-playtomic'):
            self.handle_playtomic_sync()
            return
        if self.path.startswith('/api/delete-playtomic'):
            self.handle_playtomic_delete()
            return
        if self.path.startswith('/api/whatsapp/status'):
            self.handle_whatsapp_status()
            return
        if self.path.startswith('/api/whatsapp/qr'):
            self.handle_whatsapp_qr()
            return
        super().do_GET()

    def do_POST(self):
        if self.path.startswith('/api/sync-playtomic'):
            self.handle_playtomic_sync()
            return
        if self.path.startswith('/api/delete-playtomic'):
            self.handle_playtomic_delete()
            return
        if self.path.startswith('/api/whatsapp/start'):
            self.handle_whatsapp_start()
            return
        if self.path.startswith('/api/whatsapp/focus'):
            self.handle_whatsapp_proxy('POST', '/api/whatsapp/focus', auto_start=True)
            return
        if self.path.startswith('/api/whatsapp/reload-qr'):
            self.handle_whatsapp_proxy('POST', '/api/whatsapp/reload-qr', auto_start=True)
            return
        if self.path.startswith('/api/whatsapp/send'):
            self.handle_whatsapp_proxy('POST', '/api/whatsapp/send', auto_start=True)
            return
        super().do_POST()

    def _send_json(self, status_code, payload):
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(json.dumps(payload, ensure_ascii=False).encode('utf-8'))

    def _query_bridge(self, method='GET', path='/api/whatsapp/status', body_bytes=None, timeout_sec=3.0):
        url = f'http://127.0.0.1:8766{path}'
        headers = {'Content-Type': 'application/json'} if body_bytes is not None else {}
        req = urllib.request.Request(url, data=body_bytes, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            raw = resp.read().decode('utf-8')
            return resp.status, json.loads(raw)

    def _ensure_bridge_started(self):
        try:
            _, data = self._query_bridge('GET', '/api/whatsapp/status', timeout_sec=1.2)
            return True, data
        except Exception:
            pass

        bridge_script = os.path.join(DIRECTORY, 'tools', 'whatsapp_auto_bridge.py')
        if not os.path.exists(bridge_script):
            return False, {'ok': False, 'error': 'No se encontró tools/whatsapp_auto_bridge.py'}

        safe_print("\n[API LOCAL] Arrancando Servicio Autónomo WhatsApp invisible en segundo plano (puerto 8766)...")
        creation_flags = getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000)
        pyw_exe = sys.executable.replace('python.exe', 'pythonw.exe')
        exe_to_use = pyw_exe if os.path.exists(pyw_exe) else sys.executable
        subprocess.Popen([exe_to_use, bridge_script], cwd=DIRECTORY, creationflags=creation_flags)

        deadline = time.time() + 8.0
        while time.time() < deadline:
            time.sleep(0.5)
            try:
                _, data = self._query_bridge('GET', '/api/whatsapp/status', timeout_sec=1.2)
                return True, data
            except Exception:
                pass
        return True, {'ok': True, 'running': True, 'connected': False, 'state': 'starting'}

    def handle_whatsapp_status(self):
        try:
            code, data = self._query_bridge('GET', '/api/whatsapp/status', timeout_sec=1.5)
            self._send_json(code, data)
        except Exception:
            ok, data = self._ensure_bridge_started()
            self._send_json(200 if ok else 500, data)

    def handle_whatsapp_qr(self):
        self._ensure_bridge_started()
        try:
            code, data = self._query_bridge('GET', '/api/whatsapp/qr', timeout_sec=10.0)
            self._send_json(code, data)
        except Exception as e:
            self._send_json(503, {'ok': False, 'error': str(e)})

    def handle_whatsapp_start(self):
        ok, data = self._ensure_bridge_started()
        self._send_json(200 if ok else 500, data)

    def handle_whatsapp_proxy(self, method, target_path, auto_start=False):
        length = int(self.headers.get('Content-Length') or '0')
        body_bytes = self.rfile.read(length) if length > 0 else b'{}'
        if auto_start:
            self._ensure_bridge_started()
        try:
            code, data = self._query_bridge(method, target_path, body_bytes=body_bytes, timeout_sec=48.0)
            self._send_json(code, data)
        except urllib.error.HTTPError as he:
            try:
                err_json = json.loads(he.read().decode('utf-8'))
            except Exception:
                err_json = {'ok': False, 'error': str(he)}
            self._send_json(he.code, err_json)
        except Exception as e:
            self._send_json(503, {
                'ok': False,
                'code': 'BRIDGE_OFFLINE',
                'error': f'Puente WhatsApp local no disponible: {e}'
            })

    def handle_playtomic_delete(self):
        safe_print("\n[API LOCAL] Peticion de Eliminacion Total Playtomic recibida...")
        try:
            parsed = urllib.parse.urlparse(self.path)
            qs = urllib.parse.parse_qs(parsed.query)
            uuid = qs.get('uuid', [None])[0]
            doc_id = qs.get('id', [None])[0]

            if not uuid and not doc_id and self.headers.get('Content-Length'):
                try:
                    length = int(self.headers.get('Content-Length'))
                    body = self.rfile.read(length)
                    data = json.loads(body.decode('utf-8'))
                    uuid = data.get('uuid')
                    doc_id = data.get('id')
                except Exception:
                    pass

            from scraper.playtomic_auto_daemon import mark_tournament_deleted
            mark_tournament_deleted(uuid, doc_id)
            response_data = {
                "success": True,
                "message": "Americana eliminada totalmente y bloqueada de futuras sincronizaciones."
            }
            status_code = 200
        except Exception as e:
            safe_print(f"[API LOCAL] Error en delete Playtomic: {e}")
            response_data = {"success": False, "error": str(e)}
            status_code = 500

        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()
        self.wfile.write(json.dumps(response_data, ensure_ascii=False).encode('utf-8'))

    def handle_playtomic_sync(self):
        safe_print("\n[API LOCAL] Peticion de Sincronizacion Playtomic en Tiempo Real recibida...")
        try:
            parsed = urllib.parse.urlparse(self.path)
            qs = urllib.parse.parse_qs(parsed.query)
            uuid = qs.get('uuid', [None])[0]

            if not uuid and self.headers.get('Content-Length'):
                try:
                    length = int(self.headers.get('Content-Length'))
                    body = self.rfile.read(length)
                    data = json.loads(body.decode('utf-8'))
                    uuid = data.get('uuid')
                except Exception:
                    pass

            from scraper.playtomic_auto_daemon import remember_tournament_uuid, unmark_tournament_deleted, run_sync_cycle
            if uuid:
                safe_print(f"[API LOCAL] Registrando UUID de Playtomic solicitado: {uuid}")
                unmark_tournament_deleted(uuid)
                remember_tournament_uuid(uuid)

            results = run_sync_cycle(deep_discovery=True)
            response_data = {
                "success": True,
                "count": len(results) if results else 0,
                "message": f"Sincronización completada: {len(results) if results else 0} americanas oficiales procesadas.",
                "tournaments": results
            }
            status_code = 200
        except Exception as e:
            safe_print(f"[API LOCAL] Error en sync Playtomic: {e}")
            response_data = {
                "success": False,
                "error": str(e)
            }
            status_code = 500

        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.end_headers()
        self.wfile.write(json.dumps(response_data, ensure_ascii=False).encode('utf-8'))

if __name__ == '__main__':
    os.chdir(DIRECTORY)
    # Auto-iniciar el servicio invisible de WhatsApp al arrancar server.py
    try:
        bridge_path = os.path.join(DIRECTORY, 'tools', 'whatsapp_auto_bridge.py')
        if os.path.exists(bridge_path):
            pyw = sys.executable.replace('python.exe', 'pythonw.exe')
            exe = pyw if os.path.exists(pyw) else sys.executable
            subprocess.Popen([exe, bridge_path], cwd=DIRECTORY, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000))
    except Exception:
        pass
    with ReusableTCPServer(("", PORT), SomosPadelHandler) as httpd:
        safe_print("========================================================")
        safe_print(f"  SERVIDOR SOMOSPADEL ACTIVO EN http://localhost:{PORT}")
        safe_print("  API DE SINCRONIZACION PLAYTOMIC DISPONIBLE")
        safe_print("========================================================")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            safe_print("\nDeteniendo servidor...")
            httpd.server_close()
