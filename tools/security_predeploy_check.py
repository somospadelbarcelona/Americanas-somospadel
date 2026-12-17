#!/usr/bin/env python3
"""
Pre-deploy security verification script for SomosPadel.
Checks that critical security controls remain intact before deploying.
"""

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

HARDCODED_PINS = ["212121", "501501", "210021", "262524", "808808"]


def iter_client_files():
    for html in ROOT.glob("*.html"):
        yield html
    js_dir = ROOT / "js"
    if js_dir.exists():
        for p in js_dir.rglob("*.js"):
            yield p


def main() -> int:
    errors = []

    # 1. Check no hardcoded admin PINs or signInAnonymously in root HTML & js/
    for path in iter_client_files():
        rel = path.relative_to(ROOT).as_posix()
        text = path.read_text(encoding="utf-8", errors="ignore")
        for pin in HARDCODED_PINS:
            if pin in text:
                errors.append(f"[PIN EXPUESTO] '{pin}' encontrado en {rel}")
        if "signInAnonymously" in text:
            errors.append(f"[AUTH ANÓNIMA] 'signInAnonymously' encontrado en {rel}")
        if "createAuthTokenForPlayer" in text:
            errors.append(
                f"[TOKEN INSEGURO] Referencia directa a 'createAuthTokenForPlayer' en {rel} (usa 'authenticatePlayer')"
            )

    # 2. Check firebase.json
    fb_json_path = ROOT / "firebase.json"
    try:
        fb_cfg = json.loads(fb_json_path.read_text(encoding="utf-8"))
        ignore_list = fb_cfg.get("hosting", {}).get("ignore", [])
        required_ignores = ["backups/**", "docs/**", "api/**", "*.db", "*.xlsx", "*.py"]
        for item in required_ignores:
            if item not in ignore_list:
                errors.append(f"[HOSTING IGNORE] Falta '{item}' en firebase.json hosting.ignore")
        headers = fb_cfg.get("hosting", {}).get("headers", [])
        all_header_keys = {
            h.get("key", "").lower()
            for rule in headers
            for h in rule.get("headers", [])
        }
        for req_hdr in [
            "x-content-type-options",
            "x-frame-options",
            "referrer-policy",
            "strict-transport-security",
            "content-security-policy",
        ]:
            if req_hdr not in all_header_keys:
                errors.append(f"[HTTP HEADER] Falta cabecera '{req_hdr}' en firebase.json")
    except Exception as exc:
        errors.append(f"[FIREBASE.JSON] Error parseando firebase.json: {exc}")

    # 3. Check firestore.rules
    rules_text = (ROOT / "firestore.rules").read_text(encoding="utf-8", errors="ignore")
    required_rules_snippets = [
        "sign_in_provider != 'anonymous'",
        "match /auth_credentials/{docId}",
        "match /auth_security/{docId}",
        "match /players_private/{playerId}",
    ]
    for snippet in required_rules_snippets:
        if snippet not in rules_text:
            errors.append(f"[FIRESTORE RULES] Falta regla obligatoria: {snippet}")
    if rules_text.count("{") != rules_text.count("}"):
        errors.append("[FIRESTORE RULES] Llaves desbalanceadas en firestore.rules")

    # 4. Check functions/index.js
    fn_text = (ROOT / "functions" / "index.js").read_text(encoding="utf-8", errors="ignore")
    required_fn_checks = [
        "exports.authenticatePlayer",
        "exports.setPlayerPassword",
        "exports.migratePlayerPrivacyAndCredentials",
        "verifyAndUpgradePlayerPassword",
        "elo_recalculated === true",
        "isAnonymousAuth",
        "isTrustedPushUrl",
    ]
    for snippet in required_fn_checks:
        if snippet not in fn_text:
            errors.append(f"[CLOUD FUNCTIONS] Falta control '{snippet}' en functions/index.js")

    # 5. Check XSS safe handlers in admin-users.js
    admin_users_text = (ROOT / "js" / "modules" / "admin-users.js").read_text(
        encoding="utf-8", errors="ignore"
    )
    if "JSON.stringify(u)" in admin_users_text:
        errors.append("[XSS] Patrón inseguro JSON.stringify(u) aún presente en admin-users.js")
    if "function _escHtml" not in admin_users_text:
        errors.append("[XSS] Falta helper _escHtml en admin-users.js")

    if errors:
        print("SECURITY PRE-DEPLOY CHECK FAILED:")
        for err in errors:
            print("  -", err)
        return 1

    print("SECURITY PRE-DEPLOY CHECK PASSED (0 issues found).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
