# -*- coding: utf-8 -*-
"""
Motor de Autenticación y Extracción de Nombres Reales de Playtomic
Utiliza la API oficial de Playtomic Manager (manager.playtomic.io/api) para obtener los
jugadores, parejas, nombres y fotos reales inscritos en cualquier torneo a partir de su ID.
"""

import os
import base64
import urllib.request
import urllib.error
import json
import time

PLAYTOMIC_API_BASE = "https://manager.playtomic.io/api"

_SCRAPER_DIR = os.path.dirname(os.path.abspath(__file__))
SECRETS_FILE = os.path.join(_SCRAPER_DIR, "playtomic_secrets.json")       # privado, en .gitignore
TOKEN_CACHE_FILE = os.path.join(_SCRAPER_DIR, "playtomic_token_cache.json")  # privado, en .gitignore
STORAGE_STATE_FILE = os.path.join(_SCRAPER_DIR, "manager_storage_state.json")

# Tras un login fallido no se vuelve a intentar hasta pasado este tiempo,
# para no machacar a Playtomic con logins (eso es lo que provoca los bloqueos).
AUTH_FAILURE_COOLDOWN_SECS = 60 * 60
DEFAULT_TOKEN_TTL_SECS = 50 * 60


def load_credentials():
    """Lee email/contraseña de playtomic_secrets.json o de las variables PLAYTOMIC_EMAIL / PLAYTOMIC_PASSWORD."""
    email = os.environ.get("PLAYTOMIC_EMAIL")
    password = os.environ.get("PLAYTOMIC_PASSWORD")
    if os.path.exists(SECRETS_FILE):
        try:
            with open(SECRETS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            email = email or data.get("email")
            password = password or data.get("password")
        except Exception:
            pass
    return (email or "").strip(), (password or "").strip()


def _read_token_cache():
    try:
        with open(TOKEN_CACHE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _write_token_cache(data):
    try:
        with open(TOKEN_CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
    except Exception:
        pass


def _jwt_expiry(token):
    """Devuelve el 'exp' (epoch) del JWT si se puede leer, o None."""
    try:
        payload = token.split(".")[1]
        payload += "=" * (-len(payload) % 4)
        return float(json.loads(base64.urlsafe_b64decode(payload)).get("exp"))
    except Exception:
        return None


def _load_refresh_token_from_storage_state():
    """Lee el refreshToken de manager_storage_state.json si existe (respaldo si falta en caché)."""
    if not os.path.exists(STORAGE_STATE_FILE):
        return None
    try:
        with open(STORAGE_STATE_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        for origin in data.get("origins", []):
            if "playtomic" in str(origin.get("origin", "")):
                for item in origin.get("localStorage", []):
                    if item.get("name") == "playtomic:auth":
                        auth_obj = json.loads(item.get("value", "{}"))
                        rt = auth_obj.get("refreshToken")
                        if isinstance(rt, dict):
                            return rt.get("value")
                        if isinstance(rt, str) and rt.strip():
                            return rt.strip()
    except Exception:
        pass
    return None


def get_cached_token(force_login=False):
    """
    Devuelve (token, error). Reutiliza la sesión guardada en disco mientras sea válida,
    de modo que cada ejecución programada NO hace un login nuevo.
    Si el último login falló, espera AUTH_FAILURE_COOLDOWN_SECS antes de reintentar.
    """
    now = time.time()
    cache = _read_token_cache()

    token = cache.get("access_token")
    expires_at = float(cache.get("expires_at") or 0)
    if token and not force_login and now < expires_at - 120:
        return token, None

    # Intentar renovar sesión con refresh_token antes de hacer un login completo
    # (reduce logins repetidos y evita bloqueos 429 / LOGIN_NOT_COMPLETED).
    refresh_tok = cache.get("refresh_token") or _load_refresh_token_from_storage_state()
    if refresh_tok and not force_login:
        ref = playtomic_refresh_token(refresh_tok)
        if ref.get("success") and ref.get("access_token"):
            tok = ref["access_token"]
            exp = _jwt_expiry(tok) or (now + DEFAULT_TOKEN_TTL_SECS)
            _write_token_cache({
                "access_token": tok,
                "refresh_token": ref.get("refresh_token") or refresh_tok,
                "obtained_at": now,
                "expires_at": exp,
                "auth_blocked_until": 0,
                "last_error": None,
            })
            return tok, None

    blocked_until = float(cache.get("auth_blocked_until") or 0)
    if not force_login and now < blocked_until:
        mins = int((blocked_until - now) / 60) + 1
        return None, f"login en pausa {mins} min tras error previo: {cache.get('last_error', '')}"

    email, password = load_credentials()
    if not email or not password:
        return None, f"faltan credenciales en {SECRETS_FILE}"

    auth = playtomic_login(email, password)
    if auth.get("success") and auth.get("access_token"):
        tok = auth["access_token"]
        exp = _jwt_expiry(tok) or (now + DEFAULT_TOKEN_TTL_SECS)
        _write_token_cache({
            "access_token": tok,
            "refresh_token": auth.get("refresh_token"),
            "obtained_at": now,
            "expires_at": exp,
            "auth_blocked_until": 0,
            "last_error": None,
        })
        return tok, None

    err = f"HTTP {auth.get('code', '?')}: {str(auth.get('error', ''))[:200]}"
    cache.update({
        "access_token": None,
        "expires_at": 0,
        "auth_blocked_until": now + AUTH_FAILURE_COOLDOWN_SECS,
        "last_error": err,
        "last_error_at": now,
    })
    _write_token_cache(cache)
    return None, err


def invalidate_cached_token():
    """Borra el token guardado (p. ej. si la API responde 401)."""
    cache = _read_token_cache()
    cache["access_token"] = None
    cache["expires_at"] = 0
    _write_token_cache(cache)


def playtomic_refresh_token(refresh_token):
    """Renueva el access_token usando el refresh_token sin disparar un login completo."""
    if not refresh_token:
        return {"success": False, "error": "sin refresh_token"}
    url = f"{PLAYTOMIC_API_BASE}/v3/auth/token"
    payload = json.dumps({
        "refresh_token": str(refresh_token).strip(),
        "requested_user_scopes": [{"scope_type": "CUSTOMER", "scope_id": None, "role": "ROLE_CUSTOMER"}],
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            "Accept": "application/json, text/plain, */*",
            "x-requested-with": "com.playtomic.manager 1.328.0+build.5972",
            "referer": "https://manager.playtomic.io/"
        },
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            if data.get("access_token"):
                return {
                    "success": True,
                    "access_token": data.get("access_token"),
                    "refresh_token": data.get("refresh_token") or refresh_token,
                }
            return {"success": False, "error": "respuesta sin access_token"}
    except urllib.error.HTTPError as e:
        return {"success": False, "code": e.code, "error": e.read().decode("utf-8", errors="ignore")}
    except Exception as e:
        return {"success": False, "error": str(e)}


def playtomic_login(email=None, password=None):
    """Inicia sesión en la API oficial de Playtomic y obtiene el access_token."""
    if not email or not password:
        c_email, c_pass = load_credentials()
        email = email or c_email
        password = password or c_pass
    url = f"{PLAYTOMIC_API_BASE}/v3/auth/login"
    payload = json.dumps({
        "requested_user_scopes": [{"scope_type": "CUSTOMER", "role": "ROLE_CUSTOMER", "scope_id": None}],
        "email": email.strip(),
        "password": password.strip()
    }).encode('utf-8')

    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            "Accept": "application/json, text/plain, */*",
            "x-requested-with": "com.playtomic.manager 1.328.0+build.5972",
            "referer": "https://manager.playtomic.io/auth/login"
        },
        method="POST"
    )

    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            access_token = data.get("access_token")
            refresh_token = data.get("refresh_token")
            user_id = data.get("user_id")
            return {
                "success": True,
                "access_token": access_token,
                "refresh_token": refresh_token,
                "user_id": user_id
            }
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', errors='ignore')
        return {
            "success": False,
            "code": e.code,
            "error": body
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

def fetch_tournament_participants(tournament_id, access_token):
    """Obtiene la lista real de jugadores/equipos inscritos en un torneo de Playtomic."""
    url = f"{PLAYTOMIC_API_BASE}/v2/tournaments/{tournament_id}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {access_token}",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json, text/plain, */*",
            "x-requested-with": "com.playtomic.manager 1.328.0+build.5972"
        }
    )

    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            return {"success": True, "data": data}
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', errors='ignore')
        return {"success": False, "code": e.code, "error": body}
    except Exception as e:
        return {"success": False, "error": str(e)}

def fetch_club_tournaments(tenant_id, access_token, size=200):
    """Obtiene todos los torneos/americanas publicados en un club desde la API v2 de Playtomic Manager."""
    from datetime import datetime, timedelta
    from_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%dT00:00:00")
    url = f"{PLAYTOMIC_API_BASE}/v2/tournaments?tenant_id={tenant_id}&from_start_date={from_date}&size={size}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {access_token}",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json, text/plain, */*",
            "x-requested-with": "com.playtomic.manager 1.328.0+build.5972"
        }
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            return {"success": True, "data": data if isinstance(data, list) else []}
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', errors='ignore')
        return {"success": False, "code": e.code, "error": body}
    except Exception as e:
        return {"success": False, "error": str(e)}

