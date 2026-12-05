# Sincronización Playtomic ⇄ App (Somos Pádel BCN)

## Cuentas y sedes (IMPORTANTE)

| # | Sede (club Playtomic) | Organizador en Playtomic | Qué americanas se sincronizan |
|---|---|---|---|
| 1 | NEW Play Padel Pro Hospitalet (tenant `bd2ea8dd-4c1d-4e64-98eb-3ff2ab9b2051`) | **somospadeleugestion@gmail.com** (somospadel barcelona, user_id `17701167`) | Las organizadas por esta cuenta o que mencionen "Somos" |
| 2 | Barcelona Pádel El Prat (tenant `da77c69a-43b3-11e8-8674-52540049669c`) | **Eduard Bainad Puig** | **Solo** las que pongan "Somos Pádel Barcelona" en el nombre/descripción (o estén en `playtomic_tournaments_urls.txt`) |

- El script **solo inicia sesión con la cuenta 1** (`somospadeleugestion@gmail.com`). Con esa misma sesión lee los torneos de las dos sedes por la API de Playtomic Manager.
- Las americanas de El Prat de otros organizadores/marcas (Crazyxpadel, Jaleo, Vibra…) se descartan.

## Archivos

- `playtomic_auto_daemon.py` → sincronizador principal (lo lanza la tarea programada `SomosPadelPlaytomicSync` vía `run_sync_silent.vbs` → `run_sync.bat`).
- `playtomic_authenticated_fetcher.py` → login + API Playtomic Manager. Guarda la sesión en disco.
- `playtomic_secrets.json` → **privado (en .gitignore)**: email y contraseña de la cuenta 1.
- `playtomic_token_cache.json` → **privado**: sesión guardada; si un login falla, no se reintenta en 60 min.
- `playtomic_sync_status.json` → resultado del último ciclo (`ok`, `synced`, `auth_error`, `last_success`).
- `playtomic_tournaments_urls.txt` → enlaces añadidos a mano.

## Si las americanas se desincronizan

1. Mira `playtomic_sync_status.json` o el final de `playtomic_daemon.log` (busca `❌ CICLO FALLIDO`).
2. `HTTP 429` / `LOGIN_NOT_COMPLETED` → Playtomic ha frenado los logins. Entra a mano en https://manager.playtomic.io con la cuenta 1, completa lo que pida y espera a que pase la pausa.
3. Para forzar un login nuevo: borra `playtomic_token_cache.json`.
4. Frecuencia recomendada de la tarea: **15 min** (con 5 min Playtomic acabó bloqueando).
