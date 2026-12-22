# -*- coding: utf-8 -*-
"""
Registra y arranca el Servicio Autónomo Invisible de WhatsApp de Somos Pádel
en el Inicio de Windows del usuario actual (sin pedir permisos de administrador
y sin mostrar ninguna ventana de consola .bat).
"""
import os
import subprocess
import sys
import time
import urllib.request

WORKSPACE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRIDGE_SCRIPT = os.path.join(WORKSPACE, "tools", "whatsapp_auto_bridge.py")

APPDATA = os.environ.get("APPDATA") or ""
STARTUP_FOLDER = os.path.join(
    APPDATA, r"Microsoft\Windows\Start Menu\Programs\Startup"
)
VBS_NAME = "SomosPadel_WhatsApp_Autonomo.vbs"
LOCAL_VBS = os.path.join(WORKSPACE, "tools", "run_whatsapp_silent.vbs")
STARTUP_VBS = os.path.join(STARTUP_FOLDER, VBS_NAME)


def get_pythonw_path():
    exe = sys.executable
    pyw = exe.replace("python.exe", "pythonw.exe")
    if os.path.exists(pyw):
        return pyw
    return exe


def build_vbs_content(pythonw_path, script_path):
    return (
        'Set WshShell = CreateObject("WScript.Shell")\r\n'
        f'WshShell.CurrentDirectory = "{WORKSPACE}"\r\n'
        f'WshShell.Run """{pythonw_path}"" ""{script_path}""", 0, False\r\n'
    )


def is_bridge_alive():
    try:
        with urllib.request.urlopen("http://127.0.0.1:8766/api/whatsapp/status", timeout=1.5) as resp:
            return resp.status == 200
    except Exception:
        return False


def install_and_start():
    pyw = get_pythonw_path()
    vbs_code = build_vbs_content(pyw, BRIDGE_SCRIPT)

    with open(LOCAL_VBS, "w", encoding="utf-8") as f:
        f.write(vbs_code)

    installed_startup = False
    if os.path.isdir(STARTUP_FOLDER):
        try:
            with open(STARTUP_VBS, "w", encoding="utf-8") as f:
                f.write(vbs_code)
            installed_startup = True
        except Exception as e:
            print(f"WARN_STARTUP_COPY: {e}")

    if not is_bridge_alive():
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
        subprocess.Popen([pyw, BRIDGE_SCRIPT], cwd=WORKSPACE, creationflags=flags)

        deadline = time.time() + 12.0
        while time.time() < deadline:
            if is_bridge_alive():
                break
            time.sleep(0.5)

    alive = is_bridge_alive()
    print(f"STARTUP_INSTALLED={installed_startup}")
    print(f"STARTUP_PATH={STARTUP_VBS}")
    print(f"BRIDGE_RUNNING_NOW={alive}")


if __name__ == "__main__":
    install_and_start()
