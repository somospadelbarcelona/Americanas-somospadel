@echo off
chcp 65001 >nul
title SOMOSPADEL BCN - PUENTE AUTO-ENVIO WHATSAPP IA (2o PLANO)
color 0A
cd /d "%~dp0"

echo ======================================================================
echo   ⚡ SOMOS PADEL BCN - AUTO-ENVIO REAL DE WHATSAPP (COSTE 0,00 EUR)
echo ======================================================================
echo.
echo  - Primera vez: escanea el codigo QR una sola vez en la ventana que se abre.
echo  - Despues: la ventana se minimiza sola y Community Somos 2.0 (IA)
echo    enviara TODOS los mensajes de WhatsApp automaticamente sin que tengas
echo    que entrar a WhatsApp Web ni pulsar Enviar.
echo.

python tools\whatsapp_auto_bridge.py

echo.
pause
