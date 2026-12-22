/**
 * ShuffleAnimator.js
 * Ultra-high-impact Premier Padel Official Broadcast Draw & Court Reveal Animator.
 * Version: 5.0 Premier Padel Panoramic Broadcast Edition (SomosPadel BCN)
 */
(function () {
    'use strict';

    class ShuffleAnimator {
        constructor() {
            this.isAnimating = false;
            this.isPaused = false;
            this._activeTimers = [];
            this._timerRecords = [];
            this._activeIntervals = [];
            this._animFrame = null;
            this._hasFinished = false;
            this._confettiParticles = [];
            this._overlay = null;
            this._onComplete = null;
            this._resizeHandler = null;
            this._finalizeTimer = null;
            this._clockInterval = null;
            this._elapsedSeconds = 0;
            this._rollerInterval = null;
            this._autoCloseElapsed = 0;
        }

        /**
         * Clears all registered timers and intervals cleanly.
         */
        _clearAllTimers() {
            this.isPaused = false;
            if (this._timerRecords && this._timerRecords.length) {
                this._timerRecords.forEach(r => { if (r.id) clearTimeout(r.id); });
                this._timerRecords = [];
            }
            if (this._activeTimers && this._activeTimers.length) {
                this._activeTimers.forEach(t => clearTimeout(t));
                this._activeTimers = [];
            }
            if (this._activeIntervals && this._activeIntervals.length) {
                this._activeIntervals.forEach(i => clearInterval(i));
                this._activeIntervals = [];
            }
            if (this._rollerInterval) {
                clearInterval(this._rollerInterval);
                this._rollerInterval = null;
            }
            if (this._clockInterval) {
                clearInterval(this._clockInterval);
                this._clockInterval = null;
            }
            if (this._animFrame) {
                cancelAnimationFrame(this._animFrame);
                this._animFrame = null;
            }
            if (this._resizeHandler) {
                window.removeEventListener('resize', this._resizeHandler);
                this._resizeHandler = null;
            }
            if (this._finalizeTimer) {
                clearTimeout(this._finalizeTimer);
                this._finalizeTimer = null;
            }
        }

        _addTimer(fn, delay) {
            const record = {
                fn,
                remaining: Math.max(0, delay),
                startedAt: Date.now(),
                id: null,
                done: false
            };
            const run = () => {
                record.done = true;
                const idx = this._timerRecords.indexOf(record);
                if (idx > -1) this._timerRecords.splice(idx, 1);
                fn();
            };
            if (!this.isPaused) {
                record.id = setTimeout(run, record.remaining);
            }
            record._run = run;
            this._timerRecords.push(record);
            return record;
        }

        /**
         * Toggle Pause / Play across reveal sequence, rollers, CSS animations and auto-close bar
         */
        togglePause() {
            if (this._hasFinished || !this._overlay) return;
            this.isPaused = !this.isPaused;

            if (this.isPaused) {
                this._overlay.classList.add('is-paused');
                const now = Date.now();
                this._timerRecords.forEach(r => {
                    if (!r.done && r.id) {
                        clearTimeout(r.id);
                        r.id = null;
                        r.remaining = Math.max(10, r.remaining - (now - r.startedAt));
                    }
                });
            } else {
                this._overlay.classList.remove('is-paused');
                const now = Date.now();
                [...this._timerRecords].forEach(r => {
                    if (!r.done && !r.id) {
                        r.startedAt = now;
                        r.id = setTimeout(r._run, r.remaining);
                    }
                });
            }

            this._syncPauseButtons();
        }

        _syncPauseButtons() {
            if (!this._overlay) return;
            const topPauseBtn = this._overlay.querySelector('#sp-pause-btn');
            const dockPauseBtn = this._overlay.querySelector('#sp-dock-pause-btn');
            if (topPauseBtn) {
                topPauseBtn.innerHTML = this.isPaused
                    ? `<i class="fas fa-play"></i><span>REANUDAR</span>`
                    : `<i class="fas fa-pause"></i><span>PAUSAR</span>`;
                topPauseBtn.classList.toggle('paused-active', this.isPaused);
            }
            if (dockPauseBtn) {
                dockPauseBtn.innerHTML = this.isPaused
                    ? `<i class="fas fa-play"></i>`
                    : `<i class="fas fa-pause"></i>`;
                dockPauseBtn.title = this.isPaused ? 'Reanudar animación' : 'Pausar pantalla';
                dockPauseBtn.classList.toggle('paused-active', this.isPaused);
            }
        }

        _addInterval(fn, delay) {
            const id = setInterval(fn, delay);
            this._activeIntervals.push(id);
            return id;
        }

        /**
         * Resolves player pool once without blocking duplicate database calls.
         */
        async resolvePlayerPool(data = {}) {
            const pool = [];
            const safeData = data || {};
            if (Array.isArray(safeData.players) && safeData.players.length > 0) {
                pool.push(...safeData.players);
            }
            if (Array.isArray(window._allPlayersCache) && window._allPlayersCache.length > 0) {
                pool.push(...window._allPlayersCache);
            }
            if (Array.isArray(window.allUsersCache) && window.allUsersCache.length > 0) {
                pool.push(...window.allUsersCache);
            }

            if (pool.length === 0 && window.FirebaseDB && window.FirebaseDB.players) {
                try {
                    const fastFetch = window.FirebaseDB.players.getAll();
                    const timeout = new Promise(resolve => setTimeout(() => resolve([]), 450));
                    const fetched = await Promise.race([fastFetch, timeout]);
                    if (Array.isArray(fetched) && fetched.length > 0) {
                        window._allPlayersCache = fetched;
                        pool.push(...fetched);
                    }
                } catch (e) {
                    console.warn('[ShuffleAnimator] Fast pool fetch fallback:', e);
                }
            }

            return pool;
        }

        /**
         * Smart broadcast name splitter: Line 1 = First Name(s), Line 2 = Primary Surname (no ellipsis!)
         */
        _splitBroadcastName(rawName) {
            if (!rawName || rawName === '---' || rawName === 'DISPONIBLE') {
                return { firstName: 'PLAZA', lastName: 'DISPONIBLE' };
            }
            const cleaned = String(rawName).trim().replace(/\s+/g, ' ').toUpperCase();
            const parts = cleaned.split(' ');
            if (parts.length === 1) {
                return { firstName: 'JUGADOR', lastName: parts[0] };
            }
            if (parts.length === 2) {
                return { firstName: parts[0], lastName: parts[1] };
            }

            const compoundFirst = [
                'JUAN', 'JOSE', 'JOSÉ', 'MARIA', 'MARÍA', 'MIGUEL', 'FRANCISCO',
                'CARLOS', 'ANA', 'VICTOR', 'VÍCTOR', 'LUIS', 'PEDRO', 'JESUS', 'JESÚS', 'JOAN'
            ];
            const isCompound = parts.length >= 3 && compoundFirst.includes(parts[0]) && !['DE', 'DEL', 'LA', 'LAS', 'LOS'].includes(parts[1]);

            if (isCompound && parts.length >= 3) {
                const firstName = `${parts[0]} ${parts[1]}`;
                const rem = parts.slice(2);
                const lastName = this._extractPrimarySurname(rem);
                return { firstName, lastName };
            }

            const firstName = parts[0];
            const rem = parts.slice(1);
            const lastName = this._extractPrimarySurname(rem);
            return { firstName, lastName };
        }

        _extractPrimarySurname(rem) {
            if (!rem || rem.length === 0) return '';
            if (rem.length === 1) return rem[0];
            if (rem[0] === 'DE' && ['LA', 'LAS', 'LOS', 'EL'].includes(rem[1]) && rem[2]) {
                return `DE ${rem[1]} ${rem[2]}`;
            }
            if (['DE', 'DEL', 'DA', 'VAN', 'VON', 'SAN', 'SANTA'].includes(rem[0]) && rem[1]) {
                return `${rem[0]} ${rem[1]}`;
            }
            return rem[0];
        }

        /**
         * Main entry point for draw animation
         */
        async animate(data = {}, onComplete) {
            const safeData = data || {};

            if (this.isAnimating || this._overlay || document.getElementById('shuffle-animator-overlay')) {
                this.finishAnimation(this._overlay, this._onComplete, true);
            }

            this.isAnimating = true;
            this._hasFinished = false;
            this._onComplete = onComplete;
            this._clearAllTimers();

            // 1. Resolve unified pool immediately
            const playerPool = await this.resolvePlayerPool(safeData);

            // 2. Precompute match data synchronously & sort strictly by court number (1, 2, 3...)
            const matches = safeData.matches || [];
            const currentUser = window.Store ? window.Store.getState('currentUser') : null;
            const matchesData = this._prepareMatchesData(matches, playerPool, currentUser)
                .sort((a, b) => a.court - b.court);

            const myMatchMap = new Map();
            matchesData.forEach(item => {
                myMatchMap.set(item.court, item.isMyMatch);
            });

            // 3. Create Overlay DOM
            const existingOverlay = document.getElementById('shuffle-animator-overlay');
            if (existingOverlay) existingOverlay.remove();

            const overlay = document.createElement('div');
            overlay.id = 'shuffle-animator-overlay';
            this._overlay = overlay;

            const roundNum = safeData.round || 1;
            const maxMatchCourt = matchesData.length ? Math.max(0, ...matchesData.map(m => m.court || 0)) : 0;
            const numCourts = Math.max(safeData.courts || 4, maxMatchCourt, matches.length);

            overlay.innerHTML = `
                <!-- CLUB PADEL ARENA AMBIENT LIGHTING -->
                <div class="sp-ambient-spot light-left"></div>
                <div class="sp-ambient-spot light-right"></div>
                <div class="sp-ambient-spot light-gold"></div>
                <div class="sp-club-perimeter-decor"></div>

                <canvas id="shuffle-canvas" class="sp-canvas-bg"></canvas>

                <!-- TOP BAR WITH QUICK ACTIONS (COMPARTIR PRO + PAUSE/PLAY + SKIP + CLOSE) -->
                <div class="sp-top-actions">
                    <button id="sp-share-pro-btn" class="sp-action-btn sp-share-pro-btn" title="Compartir vídeo HD 12s o póster 4K en WhatsApp e Instagram">
                        <i class="fab fa-whatsapp" style="font-size:0.95rem;"></i>
                        <span>COMPARTIR HD</span>
                    </button>
                    <button id="sp-pause-btn" class="sp-action-btn sp-pause-btn" title="Pausar o reanudar la animación para revisar las pistas con calma">
                        <i class="fas fa-pause"></i>
                        <span>PAUSAR</span>
                    </button>
                    <button id="sp-skip-btn" class="sp-action-btn sp-skip-btn" title="Saltar animación y ver pistas al instante">
                        <i class="fas fa-forward"></i>
                        <span>VER PISTAS YA</span>
                    </button>
                    <button id="sp-close-btn" class="sp-action-btn sp-close-btn" title="Cerrar sorteo">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <!-- SOMOSPADEL HEADER -->
                <header class="sp-draw-header">
                    <div class="sp-broadcast-top-tag">
                        <span class="sp-live-dot"></span>
                        <span>ENTRENOS SOMOSPADEL • BARCELONA</span>
                    </div>
                    <h1 class="sp-draw-headline">
                        <span class="sp-headline-kicker">SORTEO DE PISTAS EN VIVO</span>
                        <span class="sp-headline-main">RONDA ${roundNum}</span>
                    </h1>
                    <p class="sp-draw-subtitle">ENTRENOS SOMOSPADEL • PAREJAS Y PISTAS CONFIRMADAS</p>
                </header>

                <!-- PANORAMIC COURTS GRID -->
                <main id="shuffle-container" class="sp-courts-grid">
                    <!-- Populated dynamically -->
                </main>

                <!-- LOWER TICKER DOCK -->
                <footer class="sp-bottom-dock">
                    <div class="sp-dock-inner">
                        <div class="sp-dock-brand">
                            <span class="sp-brand-shield">SP</span>
                            <span class="sp-brand-tag">DIRECTO</span>
                        </div>
                        <div class="sp-dock-ticker-container">
                            <div id="shuffle-status-marquee" class="sp-dock-ticker">
                                ENTRENOS SOMOSPADEL BCN • ASIGNANDO PISTAS Y PAREJAS POR NIVEL • ¡A DISFRUTAR EN PISTA! •
                            </div>
                        </div>
                        <div class="sp-dock-meta">
                            <button id="sp-dock-share-btn" class="sp-dock-share-btn" title="Compartir vídeo 12s / Póster HD en WhatsApp e Instagram">
                                <i class="fab fa-whatsapp"></i>
                                <i class="fab fa-instagram"></i>
                            </button>
                            <button id="sp-dock-pause-btn" class="sp-dock-pause-btn" title="Pausar pantalla">
                                <i class="fas fa-pause"></i>
                            </button>
                            <div class="sp-dock-timer" id="shuffle-timer">00:00</div>
                            <button id="sp-goto-courts-btn" class="sp-dock-cta-btn">
                                <i class="fas fa-check"></i>
                                <span>IR A PISTAS</span>
                            </button>
                        </div>
                    </div>
                    <div class="sp-dock-progress-bar"><div id="sp-auto-close-bar" class="sp-dock-progress-fill"></div></div>
                </footer>

                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&display=swap');

                    #shuffle-animator-overlay {
                        position: fixed;
                        inset: 0;
                        z-index: 999999;
                        /* Ambientación real de Club de Pádel iluminado: pasillos azul/verde deportivo + luz cenital de focos LED */
                        background-color: #163a5f;
                        background-image:
                            radial-gradient(ellipse at 50% -5%, rgba(186, 230, 253, 0.42) 0%, rgba(30, 96, 168, 0.35) 42%, transparent 75%),
                            radial-gradient(circle at 15% 30%, rgba(16, 185, 129, 0.24) 0%, transparent 55%),
                            radial-gradient(circle at 85% 35%, rgba(56, 189, 248, 0.26) 0%, transparent 55%),
                            linear-gradient(180deg, #1b4978 0%, #153c66 48%, #0f2c4c 100%);
                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                        color: #ffffff;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        overflow-x: hidden;
                        overflow-y: auto;
                        -webkit-overflow-scrolling: touch;
                        padding: 26px 14px calc(135px + env(safe-area-inset-bottom, 0px));
                        opacity: 0;
                        transition: opacity 0.35s cubic-bezier(0.16, 1, 0.3, 1);
                        box-sizing: border-box;
                    }

                    /* Decorado arquitectónico de club de pádel (malla electro-soldada sutil + moqueta exterior de pasillos) */
                    .sp-club-perimeter-decor {
                        position: fixed;
                        inset: 0;
                        pointer-events: none;
                        z-index: 0;
                        background-image:
                            repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.045) 0px, rgba(255, 255, 255, 0.045) 1px, transparent 1px, transparent 36px),
                            repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.04) 0px, rgba(255, 255, 255, 0.04) 1px, transparent 1px, transparent 36px);
                        mask-image: linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 100%);
                        -webkit-mask-image: linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.35) 100%);
                    }

                    /* Focos LED del techo del club */
                    .sp-ambient-spot {
                        position: fixed;
                        width: 580px;
                        height: 580px;
                        border-radius: 50%;
                        pointer-events: none;
                        filter: blur(130px);
                        opacity: 0.32;
                        z-index: 0;
                    }
                    .sp-ambient-spot.light-left { top: -140px; left: -90px; background: #38bdf8; }
                    .sp-ambient-spot.light-right { top: -140px; right: -90px; background: #34d399; opacity: 0.26; }
                    .sp-ambient-spot.light-gold { bottom: 5%; left: 50%; transform: translateX(-50%); background: #2563eb; width: 760px; opacity: 0.28; }

                    .sp-canvas-bg {
                        position: fixed;
                        inset: 0;
                        z-index: 1;
                        pointer-events: none;
                    }

                    /* Top Bar Quick Controls */
                    .sp-top-actions {
                        position: fixed;
                        top: 16px;
                        right: 16px;
                        display: flex;
                        align-items: center;
                        gap: 10px;
                        z-index: 2000;
                    }
                    .sp-action-btn {
                        border: none;
                        outline: none;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                        font-family: 'Outfit', sans-serif;
                        font-weight: 800;
                        border-radius: 12px;
                        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                        user-select: none;
                        backdrop-filter: blur(18px);
                        -webkit-backdrop-filter: blur(18px);
                    }
                    .sp-share-pro-btn {
                        background: linear-gradient(135deg, #25D366 0%, #059669 100%);
                        color: #022c22;
                        border: 1.5px solid #a7f3d0;
                        padding: 9px 14px;
                        font-size: 0.74rem;
                        font-weight: 950;
                        letter-spacing: 0.5px;
                        box-shadow: 0 6px 20px rgba(16, 185, 129, 0.45);
                    }
                    .sp-share-pro-btn:hover {
                        transform: translateY(-1px) scale(1.02);
                        filter: brightness(1.07);
                    }
                    .sp-dock-share-btn {
                        height: 36px;
                        padding: 0 11px;
                        border-radius: 10px;
                        border: 1.5px solid #6ee7b7;
                        background: linear-gradient(135deg, #25D366 0%, #059669 100%);
                        color: #022c22;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 5px;
                        font-size: 0.88rem;
                        font-weight: 900;
                        box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);
                        transition: all 0.2s;
                        flex-shrink: 0;
                    }
                    .sp-dock-share-btn:hover {
                        transform: translateY(-1px);
                        filter: brightness(1.08);
                    }
                    .sp-pause-btn {
                        background: rgba(15, 23, 42, 0.78);
                        color: #ffffff;
                        border: 1.5px solid rgba(255, 255, 255, 0.35);
                        padding: 9px 14px;
                        font-size: 0.74rem;
                        letter-spacing: 0.6px;
                        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
                    }
                    .sp-pause-btn:hover {
                        background: rgba(30, 41, 59, 0.95);
                        border-color: #38bdf8;
                    }
                    .sp-pause-btn.paused-active {
                        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
                        color: #022c22;
                        border-color: #a7f3d0;
                        box-shadow: 0 0 18px rgba(16, 185, 129, 0.55);
                    }
                    .sp-dock-pause-btn {
                        width: 36px;
                        height: 36px;
                        border-radius: 10px;
                        border: 1.5px solid rgba(255, 255, 255, 0.25);
                        background: rgba(255, 255, 255, 0.1);
                        color: #ffffff;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 0.85rem;
                        transition: all 0.2s;
                        flex-shrink: 0;
                    }
                    .sp-dock-pause-btn.paused-active {
                        background: #10b981;
                        color: #022c22;
                        border-color: #6ee7b7;
                        box-shadow: 0 0 14px rgba(16, 185, 129, 0.55);
                    }
                    /* Freeze CSS animations cleanly when user pauses */
                    #shuffle-animator-overlay.is-paused *,
                    #shuffle-animator-overlay.is-paused *::before,
                    #shuffle-animator-overlay.is-paused *::after {
                        animation-play-state: paused !important;
                    }
                    .sp-skip-btn {
                        background: rgba(212, 175, 55, 0.14);
                        color: #f3d474;
                        border: 1px solid rgba(212, 175, 55, 0.45);
                        padding: 9px 16px;
                        font-size: 0.76rem;
                        letter-spacing: 0.8px;
                        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
                    }
                    .sp-skip-btn:hover {
                        background: linear-gradient(135deg, #e5c158 0%, #c59b27 100%);
                        color: #050912;
                        transform: translateY(-1px);
                    }
                    .sp-close-btn {
                        width: 40px;
                        height: 40px;
                        justify-content: center;
                        background: rgba(255, 255, 255, 0.08);
                        color: #ffffff;
                        border: 1px solid rgba(255, 255, 255, 0.16);
                        border-radius: 50%;
                        font-size: 1rem;
                    }
                    .sp-close-btn:hover {
                        background: rgba(255, 255, 255, 0.2);
                        color: #f3d474;
                        transform: scale(1.08);
                    }

                    /* Broadcast Header */
                    .sp-draw-header {
                        position: relative;
                        z-index: 10;
                        text-align: center;
                        margin-top: 6px;
                        margin-bottom: 26px;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        animation: spFadeDown 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
                    }
                    .sp-broadcast-top-tag {
                        display: inline-flex;
                        align-items: center;
                        gap: 8px;
                        background: rgba(15, 23, 42, 0.85);
                        border: 1px solid rgba(212, 175, 55, 0.42);
                        color: #f8fafc;
                        padding: 5px 14px;
                        border-radius: 999px;
                        font-size: 0.66rem;
                        font-weight: 800;
                        letter-spacing: 1.4px;
                        text-transform: uppercase;
                        margin-bottom: 10px;
                        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
                    }
                    .sp-live-dot {
                        width: 7px;
                        height: 7px;
                        border-radius: 50%;
                        background: #ef4444;
                        box-shadow: 0 0 10px #ef4444;
                        animation: spPulse 1.3s infinite ease-in-out;
                    }
                    .sp-gold-divider { color: rgba(212, 175, 55, 0.5); }
                    .sp-fip-tag { color: #f3d474; font-weight: 900; }

                    @keyframes spPulse {
                        0%, 100% { transform: scale(1); opacity: 1; }
                        50% { transform: scale(1.35); opacity: 0.55; }
                    }

                    .sp-draw-headline {
                        margin: 0;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        line-height: 0.98;
                    }
                    .sp-headline-kicker {
                        font-size: clamp(0.74rem, 1.8vw, 0.95rem);
                        font-weight: 800;
                        letter-spacing: 3px;
                        color: #bae6fd;
                        text-transform: uppercase;
                        margin-bottom: 4px;
                    }
                    .sp-headline-main {
                        font-size: clamp(2.4rem, 6.2vw, 3.9rem);
                        font-weight: 900;
                        letter-spacing: -1.5px;
                        background: linear-gradient(180deg, #ffffff 35%, #e0f2fe 100%);
                        -webkit-background-clip: text;
                        -webkit-text-fill-color: transparent;
                        filter: drop-shadow(0 4px 18px rgba(8, 25, 50, 0.45));
                    }
                    .sp-draw-subtitle {
                        margin: 8px 0 0;
                        font-size: 0.72rem;
                        font-weight: 800;
                        letter-spacing: 2px;
                        color: #fde68a;
                        opacity: 0.95;
                        text-transform: uppercase;
                    }

                    /* Courts Grid */
                    .sp-courts-grid {
                        position: relative;
                        z-index: 10;
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(340px, 430px));
                        justify-content: center;
                        gap: 22px;
                        width: 100%;
                        max-width: 1480px;
                        margin: 0 auto;
                    }

                    /* ==========================================================================
                       PADEL CLUB COURT UNIT (MENOS OSCURO, DECORADO DE CÉSPED EXTERIOR Y CRISTAL)
                       ========================================================================== */
                    .sp-court-card {
                        /* Marco exterior tipo moqueta verde/azul del pasillo del club */
                        background: linear-gradient(180deg, #1d4d7a 0%, #153b61 100%);
                        border: 1.5px solid rgba(186, 230, 253, 0.32);
                        border-radius: 22px;
                        overflow: hidden;
                        display: flex;
                        flex-direction: column;
                        box-shadow: 0 18px 42px rgba(7, 22, 42, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.22);
                        opacity: 0;
                        transform: translateY(22px) scale(0.97);
                        transition: all 0.45s cubic-bezier(0.16, 1, 0.3, 1);
                        position: relative;
                    }
                    .sp-court-card.visible {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                    /* Pista 1: ESTADIO CENTRAL ARENA WOW EDITION (PÚBLICO REAL EN GRADAS, TRUSS JUMBOTRON, FOCOS Y VALLAS LED) */
                    .sp-court-card.is-center-court {
                        background:
                            linear-gradient(180deg, rgba(13, 23, 44, 0.82) 0%, rgba(16, 30, 58, 0.90) 45%, rgba(9, 17, 34, 0.94) 100%),
                            url('img/padel-event.jpg') center center / cover no-repeat;
                        border: 2.5px solid #facc15;
                        box-shadow: 0 24px 60px rgba(4, 12, 30, 0.82), 0 0 42px rgba(250, 204, 21, 0.36), inset 0 0 28px rgba(250, 204, 21, 0.14);
                    }
                    .sp-center-arena-beams {
                        position: absolute;
                        inset: 0;
                        pointer-events: none;
                        overflow: hidden;
                        z-index: 1;
                    }
                    .sp-arena-beam {
                        position: absolute;
                        top: -35%;
                        width: 130px;
                        height: 175%;
                        background: linear-gradient(180deg, rgba(254, 240, 138, 0.30) 0%, rgba(56, 189, 248, 0.11) 58%, transparent 100%);
                        filter: blur(8px);
                        transform-origin: top center;
                    }
                    .sp-arena-beam.beam-left {
                        left: 6%;
                        animation: spBeamSweepLeft 3.4s ease-in-out infinite alternate;
                    }
                    .sp-arena-beam.beam-right {
                        right: 6%;
                        animation: spBeamSweepRight 3.4s ease-in-out infinite alternate;
                    }
                    @keyframes spBeamSweepLeft {
                        0% { transform: rotate(-24deg); opacity: 0.55; }
                        100% { transform: rotate(16deg); opacity: 0.98; }
                    }
                    @keyframes spBeamSweepRight {
                        0% { transform: rotate(24deg); opacity: 0.55; }
                        100% { transform: rotate(-16deg); opacity: 0.98; }
                    }

                    /* Marcador Jumbotron Superior de Estadio en Pista 1 */
                    .sp-center-jumbotron {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        padding: 4px 10px;
                        margin-bottom: 6px;
                        border-radius: 8px;
                        background: linear-gradient(90deg, rgba(2, 6, 23, 0.92) 0%, rgba(30, 41, 59, 0.92) 50%, rgba(2, 6, 23, 0.92) 100%);
                        border: 1px solid rgba(250, 204, 21, 0.55);
                        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
                        z-index: 8;
                    }
                    .sp-jumbotron-live {
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                        font-size: 0.52rem;
                        font-weight: 950;
                        color: #fde047;
                        letter-spacing: 1px;
                    }
                    .sp-jumbotron-crowd-count {
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                        font-size: 0.52rem;
                        font-weight: 900;
                        color: #e2e8f0;
                        background: rgba(255, 255, 255, 0.1);
                        padding: 1.5px 7px;
                        border-radius: 999px;
                    }

                    /* Gradas Fotográficas Reales con Público Verdadero + Flashes de Cámara + Valla LED */
                    .sp-stadium-grandstand {
                        position: relative;
                        width: 100%;
                        height: 54px;
                        background: #060d1b;
                        border-radius: 12px 12px 4px 4px;
                        border: 1.5px solid rgba(250, 204, 21, 0.55);
                        overflow: hidden;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        margin-bottom: 6px;
                        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.65), inset 0 0 16px rgba(0, 0, 0, 0.55);
                        z-index: 6;
                    }
                    .sp-stadium-grandstand.stand-bottom {
                        border-radius: 4px 4px 12px 12px;
                        margin-bottom: 0;
                        margin-top: 6px;
                    }
                    /* Fotografía real de grada de pádel repleta de espectadores iluminados (padel-event.jpg) */
                    .sp-real-crowd-photo {
                        flex: 1;
                        width: 100%;
                        position: relative;
                        background-image:
                            linear-gradient(180deg, rgba(6, 12, 26, 0.15) 0%, rgba(6, 12, 26, 0.35) 100%),
                            url('img/padel-event.jpg');
                        background-size: 165% auto;
                        background-position: 12% 52%;
                        background-repeat: no-repeat;
                        filter: contrast(1.18) saturate(1.22) brightness(1.12);
                        animation: spRealCrowdPan 8s ease-in-out infinite alternate;
                    }
                    .sp-stadium-grandstand.stand-bottom .sp-real-crowd-photo {
                        background-position: 82% 54%;
                        animation: spRealCrowdPanBottom 8s ease-in-out infinite alternate;
                    }
                    @keyframes spRealCrowdPan {
                        0% { transform: scale(1.02) translateX(0px); }
                        100% { transform: scale(1.07) translateX(-8px); }
                    }
                    @keyframes spRealCrowdPanBottom {
                        0% { transform: scale(1.02) translateX(0px); }
                        100% { transform: scale(1.07) translateX(8px); }
                    }

                    /* Flashes reales de móviles y cámaras del público en la grada */
                    .sp-camera-flash {
                        position: absolute;
                        width: 6px;
                        height: 6px;
                        border-radius: 50%;
                        background: #ffffff;
                        box-shadow: 0 0 12px 4px #ffffff, 0 0 22px 8px #fef08a;
                        opacity: 0;
                        animation: spFlashPop 2.1s infinite;
                    }
                    .sp-camera-flash.f1 { left: 12%; top: 34%; animation-delay: 0.15s; }
                    .sp-camera-flash.f2 { left: 32%; top: 52%; animation-delay: 0.95s; }
                    .sp-camera-flash.f3 { left: 54%; top: 28%; animation-delay: 1.55s; }
                    .sp-camera-flash.f4 { left: 74%; top: 44%; animation-delay: 0.55s; }
                    .sp-camera-flash.f5 { left: 89%; top: 36%; animation-delay: 1.85s; }
                    @keyframes spFlashPop {
                        0%, 84%, 100% { opacity: 0; transform: scale(0.4); }
                        89% { opacity: 1; transform: scale(1.65); }
                        93% { opacity: 0.25; transform: scale(0.9); }
                    }
                    /* Valla Publicitaria LED Digital animada a pie de cristal */
                    .sp-led-perimeter-board {
                        height: 12px;
                        width: 100%;
                        background: linear-gradient(90deg, #020617 0%, #1e293b 50%, #020617 100%);
                        border-top: 1px solid rgba(250, 204, 21, 0.7);
                        border-bottom: 1px solid rgba(56, 189, 248, 0.45);
                        display: flex;
                        align-items: center;
                        justify-content: space-around;
                        font-size: 0.42rem;
                        font-weight: 950;
                        letter-spacing: 1.6px;
                        color: #fde047;
                        text-shadow: 0 0 8px rgba(250, 204, 21, 0.9);
                        z-index: 3;
                    }
                    /* Tu Pista: Destacado Verde Esmeralda */
                    .sp-court-card.is-my-court {
                        border: 2.5px solid #34d399;
                        background: linear-gradient(180deg, #0d5c46 0%, #0a4636 100%);
                        box-shadow: 0 20px 48px rgba(4, 28, 22, 0.6), 0 0 32px rgba(52, 211, 153, 0.35);
                    }

                    .sp-court-stage {
                        width: 100%;
                        position: relative;
                        display: flex;
                        flex-direction: column;
                        padding: 12px 14px 16px;
                        box-sizing: border-box;
                    }

                    /* Broadcast Scorebug Top Bar of Each Court */
                    .sp-court-header-bar {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        width: 100%;
                        margin-bottom: 10px;
                        z-index: 15;
                        gap: 8px;
                    }
                    .sp-court-title-group {
                        display: flex;
                        align-items: center;
                        gap: 7px;
                    }
                    .sp-court-badge-top {
                        background: linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%);
                        color: #090d16;
                        font-size: 0.74rem;
                        font-weight: 950;
                        padding: 4px 11px;
                        border-radius: 7px;
                        letter-spacing: 0.8px;
                        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                    }
                    .sp-court-card.is-center-court .sp-court-badge-top {
                        background: linear-gradient(135deg, #f6d776 0%, #c99c2c 100%);
                        color: #090d16;
                        box-shadow: 0 2px 14px rgba(212, 175, 55, 0.4);
                    }
                    .sp-court-card.is-my-court .sp-court-badge-top {
                        background: linear-gradient(135deg, #34d399 0%, #059669 100%);
                        color: #021c13;
                        box-shadow: 0 2px 14px rgba(16, 185, 129, 0.45);
                    }
                    .sp-court-sub-badge {
                        font-size: 0.6rem;
                        font-weight: 800;
                        letter-spacing: 0.8px;
                        text-transform: uppercase;
                        color: #e0f2fe;
                    }
                    .sp-court-card.is-center-court .sp-court-sub-badge {
                        color: #f3d474;
                    }
                    .sp-court-card.is-my-court .sp-court-sub-badge {
                        color: #6ee7b7;
                        font-weight: 900;
                    }

                    .sp-court-status-tag {
                        background: rgba(255, 255, 255, 0.06);
                        border: 1px solid rgba(255, 255, 255, 0.14);
                        color: #cbd5e1;
                        font-size: 0.62rem;
                        font-weight: 800;
                        padding: 4px 10px;
                        border-radius: 999px;
                        letter-spacing: 0.9px;
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                        transition: all 0.3s;
                    }
                    .sp-court-status-tag.active {
                        background: rgba(16, 185, 129, 0.16);
                        border-color: rgba(52, 211, 153, 0.55);
                        color: #6ee7b7;
                        box-shadow: 0 0 14px rgba(16, 185, 129, 0.22);
                    }

                    /* ==========================================================================
                       ARQUITECTURA REAL DE PISTA DE PÁDEL 20x10 (CRISTAL, MALLA, FOCOS LED, PUERTAS)
                       ========================================================================== */
                    .sp-padel-enclosure {
                        position: relative;
                        padding: 12px 13px;
                        /* Pasillo exterior de moqueta verde/terracota de club alrededor de la estructura metálica */
                        background:
                            repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 6px),
                            linear-gradient(180deg, #1b6b54 0%, #135240 100%);
                        border-radius: 16px;
                        border: 2px solid rgba(255, 255, 255, 0.35);
                        box-shadow:
                            inset 0 0 18px rgba(0, 0, 0, 0.35),
                            0 12px 28px rgba(5, 18, 36, 0.42);
                    }

                    /* Báculos de Focos LED reales de pista (4 torres de luz proyectando haz hacia el césped) */
                    .sp-led-floodlight {
                        position: absolute;
                        width: 28px;
                        height: 6px;
                        background: #ffffff;
                        border: 1.5px solid #0f172a;
                        border-radius: 3px;
                        z-index: 22;
                        box-shadow: 0 0 14px 4px rgba(255, 255, 255, 0.85), 0 0 26px 8px rgba(186, 230, 253, 0.55);
                        pointer-events: none;
                    }
                    .sp-led-floodlight.fl-tl { top: 4px; left: 26px; }
                    .sp-led-floodlight.fl-tr { top: 4px; right: 26px; }
                    .sp-led-floodlight.fl-bl { bottom: 4px; left: 26px; }
                    .sp-led-floodlight.fl-br { bottom: 4px; right: 26px; }

                    /* Paredes de Cristal Templado de Fondo + Retornos Laterales de 4m con Pilares Negros */
                    .sp-glass-wall-top,
                    .sp-glass-wall-bottom {
                        position: absolute;
                        left: 11px;
                        right: 11px;
                        height: 7px;
                        background: linear-gradient(90deg,
                            #0f172a 0%, #0f172a 2%,
                            rgba(224, 242, 254, 0.78) 2.5%, rgba(186, 230, 253, 0.55) 19.5%,
                            #0f172a 20%, #0f172a 21.5%,
                            rgba(224, 242, 254, 0.82) 22%, rgba(186, 230, 253, 0.6) 39%,
                            #0f172a 39.5%, #0f172a 41%,
                            rgba(240, 249, 255, 0.88) 41.5%, rgba(186, 230, 253, 0.65) 58.5%,
                            #0f172a 59%, #0f172a 60.5%,
                            rgba(224, 242, 254, 0.82) 61%, rgba(186, 230, 253, 0.6) 78%,
                            #0f172a 78.5%, #0f172a 80%,
                            rgba(224, 242, 254, 0.78) 80.5%, rgba(186, 230, 253, 0.55) 97.5%,
                            #0f172a 98%, #0f172a 100%
                        );
                        border: 1px solid rgba(255, 255, 255, 0.55);
                        border-radius: 3px;
                        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
                        pointer-events: none;
                        z-index: 16;
                    }
                    .sp-glass-wall-top { top: 4px; }
                    .sp-glass-wall-bottom { bottom: 4px; }

                    /* Cerramiento Lateral: Cristal en esquinas (U de cristal) + Malla electrosoldada central */
                    .sp-side-fence-left,
                    .sp-side-fence-right {
                        position: absolute;
                        top: 10px;
                        bottom: 10px;
                        width: 6px;
                        background: linear-gradient(180deg,
                            rgba(224, 242, 254, 0.82) 0%,
                            rgba(186, 230, 253, 0.6) 22%,
                            #0f172a 22.5%,
                            #334155 24%,
                            #1e293b 43%,
                            transparent 43.5%,
                            transparent 56.5%,
                            #1e293b 57%,
                            #334155 76%,
                            #0f172a 77.5%,
                            rgba(186, 230, 253, 0.6) 78%,
                            rgba(224, 242, 254, 0.82) 100%
                        );
                        border: 1px solid rgba(255, 255, 255, 0.35);
                        border-radius: 2px;
                        z-index: 15;
                        pointer-events: none;
                    }
                    .sp-side-fence-left { left: 5px; }
                    .sp-side-fence-right { right: 5px; }

                    /* Puertas Abiertas de Acceso Exterior a la altura de la red */
                    .sp-side-door-left,
                    .sp-side-door-right {
                        position: absolute;
                        top: 50%;
                        transform: translateY(-50%);
                        width: 10px;
                        height: 48px;
                        background: linear-gradient(180deg, #166550 0%, #104e3e 100%);
                        border-top: 2.5px solid #0f172a;
                        border-bottom: 2.5px solid #0f172a;
                        z-index: 17;
                        pointer-events: none;
                    }
                    .sp-side-door-left { left: 2px; border-right: 1.5px dashed rgba(255, 255, 255, 0.5); }
                    .sp-side-door-right { right: 2px; border-left: 1.5px dashed rgba(255, 255, 255, 0.5); }

                    /* Postes Metálicos de la Red + Cable Tensor de Acero */
                    .sp-net-post-left,
                    .sp-net-post-right {
                        position: absolute;
                        top: 50%;
                        transform: translateY(-50%);
                        width: 9px;
                        height: 18px;
                        background: linear-gradient(180deg, #f8fafc 0%, #94a3b8 45%, #1e293b 100%);
                        border: 1.5px solid #0f172a;
                        border-radius: 3px;
                        z-index: 24;
                        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.7);
                    }
                    .sp-net-post-left { left: 3px; }
                    .sp-net-post-right { right: 3px; }

                    /* ==========================================================================
                       MOQUETA MONDO AZUL REALISTA CON FIBRA, ARENA DE SÍLICE Y LÍNEAS BLANCAS 5CM
                       ========================================================================== */
                    .sp-padel-court {
                        width: 100%;
                        min-height: 368px;
                        position: relative;
                        background-color: #1363c6;
                        background-image:
                            /* Conos de luz realistas desde los 4 focos LED de las esquinas */
                            radial-gradient(circle at 12% 8%, rgba(255, 255, 255, 0.24) 0%, transparent 38%),
                            radial-gradient(circle at 88% 8%, rgba(255, 255, 255, 0.24) 0%, transparent 38%),
                            radial-gradient(circle at 12% 92%, rgba(255, 255, 255, 0.22) 0%, transparent 38%),
                            radial-gradient(circle at 88% 92%, rgba(255, 255, 255, 0.22) 0%, transparent 38%),
                            /* Iluminación central uniforme */
                            radial-gradient(ellipse at 50% 50%, rgba(96, 185, 255, 0.25) 0%, rgba(16, 84, 175, 0.15) 65%, rgba(8, 46, 104, 0.38) 100%),
                            /* Franjas anchas de corte/peinado real de rollos de moqueta Mondo */
                            repeating-linear-gradient(
                                180deg,
                                rgba(255, 255, 255, 0.05) 0px,
                                rgba(255, 255, 255, 0.05) 28px,
                                rgba(0, 20, 60, 0.045) 28px,
                                rgba(0, 20, 60, 0.045) 56px
                            ),
                            /* Micro-grano fibrilado de césped sintético + sílice */
                            repeating-linear-gradient(
                                90deg,
                                rgba(255, 255, 255, 0.025) 0px,
                                rgba(255, 255, 255, 0.025) 1px,
                                transparent 1px,
                                transparent 3px
                            );
                        border-radius: 6px;
                        border: 2.5px solid #334155;
                        box-shadow:
                            inset 0 0 22px rgba(4, 22, 58, 0.45),
                            0 2px 10px rgba(0, 0, 0, 0.35);
                        overflow: hidden;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                    }

                    /* Laser Light Sweep Scan during Draw */
                    .sp-court-laser-scan {
                        position: absolute;
                        left: 0;
                        right: 0;
                        height: 55px;
                        background: linear-gradient(180deg, transparent 0%, rgba(255, 255, 255, 0.22) 50%, transparent 100%);
                        z-index: 7;
                        pointer-events: none;
                        animation: spCourtScan 1.3s ease-in-out infinite;
                    }
                    .sp-court-card.court-locked .sp-court-laser-scan {
                        opacity: 0;
                        animation: none;
                        transition: opacity 0.35s ease;
                    }
                    @keyframes spCourtScan {
                        0% { top: -55px; opacity: 0.2; }
                        50% { opacity: 0.85; }
                        100% { top: 100%; opacity: 0.2; }
                    }

                    /* Líneas Blancas Reglamentarias de 5 cm (Alta Visibilidad Realista) */
                    .sp-court-lines-wrap {
                        position: absolute;
                        inset: 0;
                        pointer-events: none;
                        z-index: 3;
                    }
                    .sp-court-line-perimeter {
                        position: absolute;
                        inset: 7px;
                        border: 2.5px solid rgba(255, 255, 255, 0.96);
                        box-shadow: 0 0 3px rgba(0, 0, 0, 0.3);
                    }
                    .sp-court-service-top {
                        position: absolute;
                        top: 16%;
                        left: 7px;
                        right: 7px;
                        height: 2.5px;
                        background: rgba(255, 255, 255, 0.96);
                        box-shadow: 0 0 3px rgba(0, 0, 0, 0.25);
                    }
                    .sp-court-service-bottom {
                        position: absolute;
                        bottom: 16%;
                        left: 7px;
                        right: 7px;
                        height: 2.5px;
                        background: rgba(255, 255, 255, 0.96);
                        box-shadow: 0 0 3px rgba(0, 0, 0, 0.25);
                    }
                    .sp-court-center-top {
                        position: absolute;
                        top: 15.5%;
                        bottom: 50%;
                        left: 50%;
                        width: 2.5px;
                        background: rgba(255, 255, 255, 0.96);
                        transform: translateX(-50%);
                        box-shadow: 0 0 3px rgba(0, 0, 0, 0.25);
                    }
                    .sp-court-center-bottom {
                        position: absolute;
                        top: 50%;
                        bottom: 15.5%;
                        left: 50%;
                        width: 2.5px;
                        background: rgba(255, 255, 255, 0.96);
                        transform: translateX(-50%);
                        box-shadow: 0 0 3px rgba(0, 0, 0, 0.25);
                    }

                    /* Subtle Turf Brand Watermark in Back-Glass Zone */
                    .sp-turf-brand-top,
                    .sp-turf-brand-bottom {
                        position: absolute;
                        left: 50%;
                        transform: translateX(-50%);
                        font-size: 0.5rem;
                        font-weight: 900;
                        letter-spacing: 3px;
                        color: rgba(255, 255, 255, 0.24);
                        text-transform: uppercase;
                        white-space: nowrap;
                        pointer-events: none;
                        z-index: 3;
                    }
                    .sp-turf-brand-top { top: 11px; }
                    .sp-turf-brand-bottom { bottom: 11px; }

                    /* ==========================================================================
                       RED DE PÁDEL 3D REALISTA (CINTA BLANCA, POSTE CENTRAL DE TIRA, MALLA Y SOMBRA)
                       ========================================================================== */
                    .sp-court-net-assembly {
                        position: absolute;
                        top: 50%;
                        left: 0;
                        right: 0;
                        transform: translateY(-50%);
                        z-index: 14;
                        pointer-events: none;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                    }
                    .sp-net-turf-shadow {
                        position: absolute;
                        top: 9px;
                        left: 0;
                        right: 0;
                        height: 20px;
                        background: linear-gradient(180deg, rgba(2, 12, 32, 0.62) 0%, rgba(2, 12, 32, 0.18) 55%, transparent 100%);
                        pointer-events: none;
                    }
                    .sp-net-mesh {
                        width: 100%;
                        height: 15px;
                        background-color: rgba(8, 13, 24, 0.82);
                        background-image:
                            /* Tira vertical blanca central reglamentaria de la red */
                            linear-gradient(90deg, transparent calc(50% - 2px), rgba(255,255,255,0.75) calc(50% - 2px), rgba(255,255,255,0.75) calc(50% + 2px), transparent calc(50% + 2px)),
                            repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 4px),
                            repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0 1px, transparent 1px 4px);
                        border-bottom: 1.5px solid rgba(0, 0, 0, 0.95);
                    }
                    .sp-net-white-tape {
                        width: 100%;
                        height: 7px;
                        background: linear-gradient(180deg, #ffffff 0%, #f1f5f9 65%, #cbd5e1 100%);
                        border-top: 1px solid #ffffff;
                        box-shadow: 0 2px 7px rgba(0, 0, 0, 0.65);
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        padding: 0 18px;
                        box-sizing: border-box;
                    }
                    .sp-net-tape-sponsor {
                        font-size: 0.4rem;
                        font-weight: 950;
                        letter-spacing: 1.6px;
                        color: #0f172a;
                    }
                    .sp-court-vs-chip {
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                        border: 2px solid #ffffff;
                        color: #ffffff;
                        font-size: 0.62rem;
                        font-weight: 950;
                        letter-spacing: 1.5px;
                        padding: 2px 11px;
                        border-radius: 999px;
                        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.85);
                        user-select: none;
                    }

                    /* ==========================================================================
                       TACTICAL PLAYER QUADRANTS & CONNECTED PAIR ("BINOMIO") HUD
                       ========================================================================== */
                    .sp-court-quadrants {
                        position: relative;
                        z-index: 10;
                        flex: 1;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        padding: 28px 10px 28px;
                        box-sizing: border-box;
                        gap: 26px;
                    }

                    /* Team Half Container (Groups both partners clearly on their side of the net) */
                    .sp-court-half {
                        flex: 1;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        gap: 5px;
                        position: relative;
                    }

                    /* ==========================================================================
                       DIFERENCIACIÓN TOTAL DE PAREJAS POR COLOR (PAREJA 1 CYAN vs PAREJA 2 ÁMBAR/CORAL)
                       ========================================================================== */
                    .sp-pair-team-bar {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        padding: 3px 10px;
                        border-radius: 8px;
                        align-self: center;
                        min-width: 185px;
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
                    }
                    .sp-pair-team-bar.bar-a {
                        background: linear-gradient(90deg, #0284c7 0%, #0369a1 100%);
                        border: 1.5px solid #7dd3fc;
                    }
                    .sp-pair-team-bar.bar-b {
                        background: linear-gradient(90deg, #ea580c 0%, #d97706 100%);
                        border: 1.5px solid #fde047;
                    }
                    .sp-pair-bar-title {
                        font-size: 0.56rem;
                        font-weight: 950;
                        letter-spacing: 1px;
                        text-transform: uppercase;
                        display: inline-flex;
                        align-items: center;
                        gap: 5px;
                        color: #ffffff !important;
                    }

                    .sp-pair-avg-tag {
                        font-size: 0.56rem;
                        font-weight: 950;
                        color: #0f172a;
                        background: #ffffff;
                        padding: 1px 6px;
                        border-radius: 5px;
                        margin-left: 8px;
                    }

                    /* Two Partner Boxes + Center Link Connector */
                    .sp-pair-row {
                        display: grid;
                        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                        gap: 10px;
                        align-items: stretch;
                        position: relative;
                    }

                    /* Conector Central de Compañeros con Color de su Pareja */
                    .sp-pair-connector {
                        position: absolute;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        width: 20px;
                        height: 20px;
                        border-radius: 50%;
                        font-size: 0.6rem;
                        font-weight: 950;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 15;
                        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.7);
                        pointer-events: none;
                    }
                    .team-a-half .sp-pair-connector {
                        background: #0284c7;
                        border: 2px solid #bae6fd;
                        color: #ffffff;
                    }
                    .team-b-half .sp-pair-connector {
                        background: #ea580c;
                        border: 2px solid #fef08a;
                        color: #ffffff;
                    }

                    /* Tarjetas de Jugador claramente diferenciadas por color de equipo */
                    .sp-court-player-chip {
                        backdrop-filter: blur(8px);
                        -webkit-backdrop-filter: blur(8px);
                        border-radius: 12px;
                        padding: 8px 9px 8px 11px;
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        gap: 5px;
                        position: relative;
                        overflow: hidden;
                        min-height: 82px;
                        box-sizing: border-box;
                        transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    /* PAREJA 1 (NORTE): Azul Cyan / Celeste Deportivo */
                    .sp-court-player-chip.team-a {
                        background: linear-gradient(155deg, rgba(3, 105, 161, 0.94) 0%, rgba(12, 54, 98, 0.96) 100%);
                        border: 2px solid rgba(125, 211, 252, 0.65);
                        box-shadow: 0 8px 18px rgba(4, 24, 54, 0.5);
                    }
                    /* PAREJA 2 (SUR): Naranja Coral / Ámbar Deportivo (contraste 100% con el césped azul y con la Pareja 1) */
                    .sp-court-player-chip.team-b {
                        background: linear-gradient(155deg, rgba(194, 65, 12, 0.94) 0%, rgba(124, 45, 18, 0.96) 100%);
                        border: 2px solid rgba(253, 224, 71, 0.72);
                        box-shadow: 0 8px 18px rgba(45, 14, 4, 0.5);
                    }

                    .sp-court-player-chip::before {
                        content: '';
                        position: absolute;
                        top: 0;
                        bottom: 0;
                        left: 0;
                        width: 5px;
                    }
                    .sp-court-player-chip.team-a::before {
                        background: linear-gradient(180deg, #38bdf8 0%, #bae6fd 100%);
                    }
                    .sp-court-player-chip.team-b::before {
                        background: linear-gradient(180deg, #fde047 0%, #fb923c 100%);
                    }

                    .sp-court-player-chip.team-a.revealed {
                        border-color: #7dd3fc;
                        box-shadow: 0 10px 22px rgba(3, 35, 72, 0.65), 0 0 14px rgba(56, 189, 248, 0.35);
                        animation: spBroadcastLock 0.36s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    .sp-court-player-chip.team-b.revealed {
                        border-color: #fde047;
                        box-shadow: 0 10px 22px rgba(68, 22, 6, 0.65), 0 0 14px rgba(251, 146, 60, 0.35);
                        animation: spBroadcastLock 0.36s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    /* Tu Jugador conserva el color de su pareja pero añade halo blanco/verde y etiqueta TÚ ★ */
                    .sp-court-player-chip.is-current-user {
                        box-shadow: 0 0 0 2.5px #ffffff, 0 10px 26px rgba(16, 185, 129, 0.55) !important;
                    }

                    .sp-court-player-chip.slot-empty {
                        border: 1px dashed rgba(255, 255, 255, 0.22);
                        background: rgba(6, 11, 22, 0.55);
                        box-shadow: none;
                        justify-content: center;
                        align-items: center;
                    }

                    @keyframes spBroadcastLock {
                        0% { transform: translateY(6px) scale(0.95); opacity: 0.6; }
                        60% { transform: translateY(-1px) scale(1.015); }
                        100% { transform: translateY(0) scale(1); opacity: 1; }
                    }

                    /* Top Row of Player Chip: Avatar + Position Side (REVÉS/DRIVE) + Rating Badge */
                    .sp-chip-header {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 6px;
                    }
                    .sp-chip-identity {
                        display: flex;
                        align-items: center;
                        gap: 6px;
                        min-width: 0;
                    }
                    .sp-court-player-chip .sp-player-avatar {
                        width: 26px;
                        height: 26px;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-weight: 900;
                        font-size: 0.62rem;
                        flex-shrink: 0;
                        overflow: hidden;
                        background: #1e293b;
                        color: #f8fafc;
                        border: 1.5px solid rgba(255, 255, 255, 0.35);
                    }
                    .sp-court-player-chip.team-a .sp-player-avatar {
                        border-color: #bae6fd;
                        background: linear-gradient(135deg, #0284c7, #38bdf8);
                        color: #ffffff;
                    }
                    .sp-court-player-chip.team-b .sp-player-avatar {
                        border-color: #fef08a;
                        background: linear-gradient(135deg, #f97316, #facc15);
                        color: #090d16;
                    }
                    .sp-court-player-chip .sp-player-avatar img {
                        width: 100%;
                        height: 100%;
                        object-fit: cover;
                    }

                    .sp-side-pos-tag {
                        font-size: 0.52rem;
                        font-weight: 900;
                        letter-spacing: 0.7px;
                        color: rgba(255, 255, 255, 0.88);
                        text-transform: uppercase;
                    }
                    .sp-you-pill {
                        font-size: 0.5rem;
                        font-weight: 950;
                        background: #10b981;
                        color: #022c22;
                        padding: 1px 5px;
                        border-radius: 4px;
                        letter-spacing: 0.6px;
                    }

                    .sp-player-level-badge {
                        font-size: 0.6rem;
                        font-weight: 950;
                        padding: 1.5px 6px;
                        border-radius: 5px;
                        color: #050b14;
                        flex-shrink: 0;
                        line-height: 1.15;
                        letter-spacing: 0.3px;
                        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
                    }

                    /* Two-Line Full Name Block (Zero Ellipsis on Surnames) */
                    .sp-player-name-block {
                        display: flex;
                        flex-direction: column;
                        justify-content: center;
                        text-align: left;
                        padding-left: 2px;
                        line-height: 1.08;
                    }
                    .sp-player-firstname {
                        font-size: 0.62rem;
                        font-weight: 700;
                        color: #cbd5e1;
                        letter-spacing: 0.5px;
                        text-transform: uppercase;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    .sp-player-lastname {
                        font-size: clamp(0.8rem, 2.1vw, 0.94rem);
                        font-weight: 950;
                        color: #ffffff;
                        letter-spacing: -0.1px;
                        text-transform: uppercase;
                        word-break: break-word;
                        overflow-wrap: anywhere;
                        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
                    }

                    /* Shuffling Roller State */
                    .sp-roller-container {
                        display: flex;
                        flex-direction: column;
                        gap: 2px;
                        padding-left: 2px;
                    }
                    .sp-roller-kicker {
                        font-size: 0.52rem;
                        font-weight: 800;
                        letter-spacing: 1px;
                        color: #64748b;
                    }
                    .sp-roller-text {
                        color: #e2e8f0;
                        font-size: 0.8rem;
                        font-weight: 900;
                        letter-spacing: 0.5px;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                        animation: spRollerFlicker 0.18s infinite alternate ease-in-out;
                    }
                    @keyframes spRollerFlicker {
                        0% { opacity: 0.45; transform: translateY(1px); }
                        100% { opacity: 0.95; transform: translateY(-1px); }
                    }

                    /* Bottom Floating Broadcast Dock */
                    .sp-bottom-dock {
                        position: fixed;
                        bottom: calc(18px + env(safe-area-inset-bottom, 0px));
                        left: 50%;
                        transform: translateX(-50%);
                        width: 94%;
                        max-width: 1080px;
                        background: rgba(9, 14, 26, 0.92);
                        backdrop-filter: blur(24px);
                        -webkit-backdrop-filter: blur(24px);
                        border: 1px solid rgba(255, 255, 255, 0.14);
                        border-radius: 18px;
                        box-shadow: 0 24px 55px rgba(0, 0, 0, 0.85);
                        overflow: hidden;
                        z-index: 1000;
                        display: flex;
                        flex-direction: column;
                        animation: spFadeUp 0.55s 0.15s cubic-bezier(0.16, 1, 0.3, 1) both;
                    }
                    .sp-dock-inner {
                        display: flex;
                        align-items: center;
                        height: 58px;
                        padding: 0 14px;
                        gap: 14px;
                    }
                    .sp-dock-brand {
                        display: flex;
                        align-items: center;
                        gap: 6px;
                        padding-right: 12px;
                        border-right: 1px solid rgba(255, 255, 255, 0.1);
                    }
                    .sp-brand-shield {
                        font-size: 0.72rem;
                        font-weight: 950;
                        background: linear-gradient(135deg, #f3d474, #c59b27);
                        color: #050912;
                        width: 26px;
                        height: 26px;
                        border-radius: 7px;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                    }
                    .sp-brand-tag {
                        font-size: 0.65rem;
                        font-weight: 900;
                        letter-spacing: 0.8px;
                        color: #f8fafc;
                    }

                    .sp-dock-ticker-container {
                        flex: 1;
                        overflow: hidden;
                        white-space: nowrap;
                    }
                    .sp-dock-ticker {
                        display: inline-block;
                        font-size: 0.78rem;
                        font-weight: 700;
                        letter-spacing: 1px;
                        color: #cbd5e1;
                        text-transform: uppercase;
                        animation: spTickerMarquee 22s linear infinite;
                    }
                    @keyframes spTickerMarquee {
                        0% { transform: translateX(0); }
                        100% { transform: translateX(-50%); }
                    }

                    .sp-dock-meta {
                        display: flex;
                        align-items: center;
                        gap: 10px;
                    }
                    .sp-dock-timer {
                        font-family: monospace;
                        font-size: 1rem;
                        font-weight: 800;
                        color: #f3d474;
                        padding: 4px 9px;
                        background: rgba(212, 175, 55, 0.1);
                        border-radius: 8px;
                        border: 1px solid rgba(212, 175, 55, 0.28);
                    }
                    .sp-dock-cta-btn {
                        background: linear-gradient(135deg, #f3d474 0%, #c99c2c 100%);
                        color: #050912;
                        border: none;
                        border-radius: 11px;
                        padding: 9px 16px;
                        font-family: 'Outfit', sans-serif;
                        font-size: 0.78rem;
                        font-weight: 950;
                        letter-spacing: 0.6px;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        gap: 7px;
                        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                        box-shadow: 0 4px 18px rgba(212, 175, 55, 0.32);
                        white-space: nowrap;
                    }
                    .sp-dock-cta-btn:hover {
                        transform: translateY(-1px);
                        filter: brightness(1.08);
                    }

                    .sp-dock-progress-bar {
                        height: 3px;
                        width: 100%;
                        background: rgba(255, 255, 255, 0.06);
                    }
                    .sp-dock-progress-fill {
                        height: 100%;
                        width: 0%;
                        background: linear-gradient(90deg, #38bdf8, #f3d474, #10b981);
                        transition: width 0.1s linear;
                    }

                    @keyframes spFadeDown {
                        from { opacity: 0; transform: translateY(-20px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    @keyframes spFadeUp {
                        from { opacity: 0; transform: translate(-50%, 20px); }
                        to { opacity: 1; transform: translate(-50%, 0); }
                    }

                    /* Mobile Optimization */
                    @media (max-width: 768px) {
                        #shuffle-animator-overlay {
                            padding: 18px 10px calc(135px + env(safe-area-inset-bottom, 0px));
                        }
                        .sp-top-actions {
                            top: 12px;
                            right: 12px;
                        }
                        .sp-skip-btn span {
                            display: none;
                        }
                        .sp-skip-btn {
                            padding: 9px 11px;
                        }
                        .sp-pause-btn {
                            padding: 9px 11px;
                            font-size: 0.7rem;
                        }
                        .sp-share-pro-btn {
                            padding: 9px 11px;
                            font-size: 0.7rem;
                        }
                        .sp-broadcast-top-tag .sp-gold-divider,
                        .sp-broadcast-top-tag .sp-fip-tag {
                            display: none;
                        }
                        .sp-courts-grid {
                            grid-template-columns: 1fr;
                            gap: 16px;
                        }
                        .sp-court-stage {
                            padding: 10px 10px 12px;
                        }
                        .sp-padel-court {
                            min-height: 334px;
                        }
                        .sp-court-quadrants {
                            padding: 24px 8px 24px;
                            gap: 22px;
                        }
                        .sp-pair-row {
                            gap: 8px;
                        }
                        .sp-court-player-chip {
                            padding: 7px 8px;
                            min-height: 76px;
                        }
                        .sp-player-lastname {
                            font-size: 0.82rem;
                        }
                        .sp-bottom-dock {
                            bottom: calc(12px + env(safe-area-inset-bottom, 0px));
                            width: 96%;
                        }
                        .sp-dock-inner {
                            height: 52px;
                            padding: 0 12px;
                            gap: 10px;
                        }
                        .sp-dock-brand {
                            display: none;
                        }
                        .sp-dock-cta-btn span {
                            display: none;
                        }
                        .sp-dock-cta-btn {
                            padding: 8px 12px;
                        }
                    }
                    @media (max-width: 375px) {
                        .sp-court-player-chip {
                            padding: 6px 6px;
                            min-height: 72px;
                        }
                        .sp-court-player-chip .sp-player-avatar {
                            width: 22px;
                            height: 22px;
                            font-size: 0.56rem;
                        }
                        .sp-player-lastname {
                            font-size: 0.76rem;
                        }
                    }
                </style>
            `;

            document.body.appendChild(overlay);
            requestAnimationFrame(() => {
                overlay.style.opacity = '1';
            });

            // 4. Setup Subtle Arena Dust & Confetti Canvas
            this._initCanvas();

            // 5. Setup Clock Timer
            this._startTimer();

            // 6. Populate Panoramic 20x10 Court Cards (Strictly Ordered 1 .. N)
            const container = overlay.querySelector('#shuffle-container');

            for (let i = 1; i <= numCourts; i++) {
                const isCenterCourt = i === 1;
                const isMyCourt = !!myMatchMap.get(i);
                const card = document.createElement('div');
                card.className = `sp-court-card ${isCenterCourt ? 'is-center-court' : ''} ${isMyCourt ? 'is-my-court' : ''}`.trim();
                card.id = `sp-court-card-${i}`;

                const courtSubtitle = isMyCourt
                    ? '⭐ TU PISTA ASIGNADA'
                    : (isCenterCourt ? '🏟️ ESTADIO CENTRAL • ARENA SHOW' : 'ENTRENOS SOMOSPADEL');

                card.innerHTML = `
                    ${isCenterCourt ? `
                        <div class="sp-center-arena-beams">
                            <div class="sp-arena-beam beam-left"></div>
                            <div class="sp-arena-beam beam-right"></div>
                        </div>
                    ` : ''}
                    <div class="sp-court-stage">
                        <!-- BROADCAST COURT SCOREBUG HEADER -->
                        <div class="sp-court-header-bar">
                            <div class="sp-court-title-group">
                                <div class="sp-court-badge-top">${isMyCourt ? '⭐ ' : (isCenterCourt ? '👑 ' : '')}PISTA ${i}</div>
                                <span class="sp-court-sub-badge">${courtSubtitle}</span>
                            </div>
                            <div class="sp-court-status-tag" id="court-status-${i}">SORTEANDO...</div>
                        </div>

                        ${isCenterCourt ? `
                            <!-- MARCADOR JUMBOTRON ARENA CENTRAL -->
                            <div class="sp-center-jumbotron">
                                <span class="sp-jumbotron-live"><span class="sp-live-dot" style="width:6px;height:6px;"></span> PALAU ARENA CENTRAL • SHOW EN VIVO</span>
                                <span class="sp-jumbotron-crowd-count"><i class="fas fa-users" style="color:#fde047;"></i> GRADA COMPLETA • 100%</span>
                            </div>

                            <!-- GRADA NORTE CON PÚBLICO REAL + FLASHES + VALLA LED -->
                            <div class="sp-stadium-grandstand stand-top">
                                <div class="sp-real-crowd-photo">
                                    <span class="sp-camera-flash f1"></span>
                                    <span class="sp-camera-flash f2"></span>
                                    <span class="sp-camera-flash f3"></span>
                                    <span class="sp-camera-flash f4"></span>
                                    <span class="sp-camera-flash f5"></span>
                                </div>
                                <div class="sp-led-perimeter-board">
                                    <span>★ ESTADIO CENTRAL</span>
                                    <span>ENTRENOS SOMOSPADEL</span>
                                    <span>PÚBLICO EN VIVO ★</span>
                                </div>
                            </div>
                        ` : ''}

                        <!-- ARQUITECTURA REAL DE PISTA DE PÁDEL (CRISTALES EN U, MALLA, FOCOS LED, PUERTAS Y POSTES) -->
                        <div class="sp-padel-enclosure">
                            <div class="sp-led-floodlight fl-tl"></div>
                            <div class="sp-led-floodlight fl-tr"></div>
                            <div class="sp-led-floodlight fl-bl"></div>
                            <div class="sp-led-floodlight fl-br"></div>
                            <div class="sp-glass-wall-top"></div>
                            <div class="sp-glass-wall-bottom"></div>
                            <div class="sp-side-fence-left"></div>
                            <div class="sp-side-fence-right"></div>
                            <div class="sp-side-door-left"></div>
                            <div class="sp-side-door-right"></div>
                            <div class="sp-net-post-left"></div>
                            <div class="sp-net-post-right"></div>

                            <!-- MONDO OFFICIAL TURF 20x10 -->
                            <div class="sp-padel-court">
                                <div class="sp-court-laser-scan"></div>

                                <!-- FIP Official 5cm White Court Lines -->
                                <div class="sp-court-lines-wrap">
                                    <div class="sp-court-line-perimeter"></div>
                                    <div class="sp-court-service-top"></div>
                                    <div class="sp-court-service-bottom"></div>
                                    <div class="sp-court-center-top"></div>
                                    <div class="sp-court-center-bottom"></div>
                                </div>

                                <div class="sp-turf-brand-top">ENTRENOS SOMOSPADEL • BCN</div>
                                <div class="sp-turf-brand-bottom">ENTRENOS SOMOSPADEL</div>

                                <!-- REALISTIC CENTRAL NET WITH WHITE HEADBAND & SHADOW -->
                                <div class="sp-court-net-assembly">
                                    <div class="sp-net-turf-shadow"></div>
                                    <div class="sp-net-white-tape">
                                        <span class="sp-net-tape-sponsor">SOMOSPADEL</span>
                                        <span class="sp-net-tape-sponsor">SOMOSPADEL</span>
                                    </div>
                                    <div class="sp-net-mesh"></div>
                                    <div class="sp-court-vs-chip">VS</div>
                                </div>

                                <!-- TACTICAL PLAYER QUADRANTS (CONNECTED PAIRS) -->
                                <div class="sp-court-quadrants">
                                    <!-- LADO SUPERIOR: PAREJA 1 -->
                                    <div class="sp-court-half team-a-half">
                                        <div class="sp-pair-team-bar bar-a">
                                            <span class="sp-pair-bar-title"><i class="fas fa-shield-alt"></i> PAREJA 1 • LADO NORTE</span>
                                            <span class="sp-pair-avg-tag" id="pair-avg-${i}-a">--</span>
                                        </div>
                                        <div class="sp-pair-row">
                                            <div class="sp-pair-connector" title="Compañeros de Pareja">+</div>
                                            <div class="sp-player-slot sp-court-player-chip team-a" id="slot-${i}-p1">
                                                <div class="sp-chip-header">
                                                    <div class="sp-chip-identity">
                                                        <div class="sp-player-avatar">?</div>
                                                        <span class="sp-side-pos-tag">REVÉS</span>
                                                    </div>
                                                </div>
                                                <div class="sp-roller-container">
                                                    <span class="sp-roller-kicker">SORTEANDO</span>
                                                    <div class="sp-roller-text">${this.getRandomName(playerPool)}</div>
                                                </div>
                                            </div>
                                            <div class="sp-player-slot sp-court-player-chip team-a" id="slot-${i}-p2">
                                                <div class="sp-chip-header">
                                                    <div class="sp-chip-identity">
                                                        <div class="sp-player-avatar">?</div>
                                                        <span class="sp-side-pos-tag">DRIVE</span>
                                                    </div>
                                                </div>
                                                <div class="sp-roller-container">
                                                    <span class="sp-roller-kicker">SORTEANDO</span>
                                                    <div class="sp-roller-text">${this.getRandomName(playerPool)}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- LADO INFERIOR: PAREJA 2 -->
                                    <div class="sp-court-half team-b-half">
                                        <div class="sp-pair-row">
                                            <div class="sp-pair-connector" title="Compañeros de Pareja">+</div>
                                            <div class="sp-player-slot sp-court-player-chip team-b" id="slot-${i}-p3">
                                                <div class="sp-chip-header">
                                                    <div class="sp-chip-identity">
                                                        <div class="sp-player-avatar">?</div>
                                                        <span class="sp-side-pos-tag">REVÉS</span>
                                                    </div>
                                                </div>
                                                <div class="sp-roller-container">
                                                    <span class="sp-roller-kicker">SORTEANDO</span>
                                                    <div class="sp-roller-text">${this.getRandomName(playerPool)}</div>
                                                </div>
                                            </div>
                                            <div class="sp-player-slot sp-court-player-chip team-b" id="slot-${i}-p4">
                                                <div class="sp-chip-header">
                                                    <div class="sp-chip-identity">
                                                        <div class="sp-player-avatar">?</div>
                                                        <span class="sp-side-pos-tag">DRIVE</span>
                                                    </div>
                                                </div>
                                                <div class="sp-roller-container">
                                                    <span class="sp-roller-kicker">SORTEANDO</span>
                                                    <div class="sp-roller-text">${this.getRandomName(playerPool)}</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="sp-pair-team-bar bar-b">
                                            <span class="sp-pair-bar-title"><i class="fas fa-shield-alt"></i> PAREJA 2 • LADO SUR</span>
                                            <span class="sp-pair-avg-tag" id="pair-avg-${i}-b">--</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        ${isCenterCourt ? `
                            <!-- GRADA SUR CON PÚBLICO REAL + FLASHES + VALLA LED -->
                            <div class="sp-stadium-grandstand stand-bottom">
                                <div class="sp-led-perimeter-board">
                                    <span>🔥 AFORO COMPLETO</span>
                                    <span>SOMOSPADEL BARCELONA</span>
                                    <span>PISTA REINA 🔥</span>
                                </div>
                                <div class="sp-real-crowd-photo">
                                    <span class="sp-camera-flash f2"></span>
                                    <span class="sp-camera-flash f4"></span>
                                    <span class="sp-camera-flash f1"></span>
                                    <span class="sp-camera-flash f5"></span>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                `;
                container.appendChild(card);

                this._addTimer(() => {
                    if (card && card.isConnected) card.classList.add('visible');
                }, i * 45);
            }

            // Live name cycling while rolling
            this._rollerInterval = setInterval(() => {
                if (this._hasFinished || this.isPaused) return;
                const rollers = overlay.querySelectorAll('.sp-roller-text');
                if (!rollers.length) {
                    clearInterval(this._rollerInterval);
                    this._rollerInterval = null;
                    return;
                }
                rollers.forEach(el => {
                    el.innerText = this.getRandomName(playerPool);
                });
            }, 95);

            // 7. Bind Actions (Share HD + Pause/Play + Skip + Close)
            const closeBtn = overlay.querySelector('#sp-close-btn');
            const skipBtn = overlay.querySelector('#sp-skip-btn');
            const ctaBtn = overlay.querySelector('#sp-goto-courts-btn');
            const pauseBtn = overlay.querySelector('#sp-pause-btn');
            const dockPauseBtn = overlay.querySelector('#sp-dock-pause-btn');
            const shareProBtn = overlay.querySelector('#sp-share-pro-btn');
            const dockShareBtn = overlay.querySelector('#sp-dock-share-btn');

            const openShareStudio = () => {
                if (window.ShuffleShareExporter) {
                    window.ShuffleShareExporter.openShareModal({
                        roundNum,
                        numCourts,
                        matchesData,
                        playerPool
                    });
                }
            };

            closeBtn.onclick = () => this.finishAnimation(overlay, onComplete);
            ctaBtn.onclick = () => this.finishAnimation(overlay, onComplete);
            if (pauseBtn) pauseBtn.onclick = () => this.togglePause();
            if (dockPauseBtn) dockPauseBtn.onclick = () => this.togglePause();
            if (shareProBtn) shareProBtn.onclick = openShareStudio;
            if (dockShareBtn) dockShareBtn.onclick = openShareStudio;
            skipBtn.onclick = () => {
                this.skipAnimation(overlay, matchesData, numCourts, onComplete);
            };

            // 8. Start Synchronized Broadcast Reveal Sequence
            this._addTimer(() => {
                this.revealResults(overlay, matchesData, numCourts, onComplete);
            }, 520);
        }

        /**
         * Reveal results court by court, locking each pair cleanly
         */
        revealResults(overlay, matchesData, numCourts, onComplete) {
            if (this._hasFinished) return;

            const revealedCourts = new Set();
            const courtDelay = 160;
            const pairDelay = 75;

            matchesData.forEach((matchItem, idx) => {
                const c = matchItem.court;
                revealedCourts.add(c);

                this._addTimer(() => {
                    if (this._hasFinished) return;

                    // Lock Pair 1 (Top Half: p1 & p2 together)
                    const slot1 = overlay.querySelector(`#slot-${c}-p1`);
                    const slot2 = overlay.querySelector(`#slot-${c}-p2`);
                    if (slot1) this._renderPlayerSlot(slot1, matchItem.pData[0], 'team-a', 'REVÉS');
                    if (slot2) this._renderPlayerSlot(slot2, matchItem.pData[1], 'team-a', 'DRIVE');
                    this._updatePairAverage(overlay, c, 'a', matchItem.pData[0], matchItem.pData[1]);

                    // Lock Pair 2 (Bottom Half: p3 & p4 together shortly after)
                    this._addTimer(() => {
                        if (this._hasFinished) return;
                        const slot3 = overlay.querySelector(`#slot-${c}-p3`);
                        const slot4 = overlay.querySelector(`#slot-${c}-p4`);
                        if (slot3) this._renderPlayerSlot(slot3, matchItem.pData[2], 'team-b', 'REVÉS');
                        if (slot4) this._renderPlayerSlot(slot4, matchItem.pData[3], 'team-b', 'DRIVE');
                        this._updatePairAverage(overlay, c, 'b', matchItem.pData[2], matchItem.pData[3]);

                        const cardEl = overlay.querySelector(`#sp-court-card-${c}`);
                        if (cardEl) cardEl.classList.add('court-locked');

                        const statusTag = overlay.querySelector(`#court-status-${c}`);
                        if (statusTag) {
                            statusTag.innerHTML = `<i class="fas fa-check-circle"></i> LISTA`;
                            statusTag.classList.add('active');
                        }
                    }, pairDelay);
                }, idx * courtDelay);
            });

            const totalRevealTime = (matchesData.length * courtDelay) + pairDelay + 80;

            this._addTimer(() => {
                if (this._hasFinished) return;
                if (this._rollerInterval) {
                    clearInterval(this._rollerInterval);
                    this._rollerInterval = null;
                }

                this._markEmptyCourts(overlay, numCourts, revealedCourts);
                this._burstConfetti();

                const marquee = overlay.querySelector('#shuffle-status-marquee');
                if (marquee) {
                    marquee.innerText = '✅ ENTRENOS SOMOSPADEL • TODAS LAS PISTAS Y PAREJAS CONFIRMADAS • ¡A JUGAR! • ';
                }

                // Subido a 12 segundos completos para disfrutar las pistas, hacer capturas o compartir con calma
                this._startAutoCloseProgress(overlay, onComplete, 12000);
            }, totalRevealTime);
        }

        _updatePairAverage(overlay, courtNum, side, pA, pB) {
            const el = overlay.querySelector(`#pair-avg-${courtNum}-${side}`);
            if (!el) return;
            const lvA = parseFloat(pA?.level) || 0;
            const lvB = parseFloat(pB?.level) || 0;
            if (lvA > 0 && lvB > 0) {
                el.innerText = `MEDIA ${((lvA + lvB) / 2).toFixed(2)}`;
            } else if (lvA > 0 || lvB > 0) {
                el.innerText = `NV ${(lvA || lvB).toFixed(1)}`;
            } else {
                el.innerText = 'PRO';
            }
        }

        _markEmptyCourts(overlay, numCourts, revealedCourts) {
            for (let i = 1; i <= numCourts; i++) {
                if (!revealedCourts.has(i)) {
                    const cardEl = overlay.querySelector(`#sp-court-card-${i}`);
                    if (cardEl) cardEl.classList.add('court-locked');

                    const statusTag = overlay.querySelector(`#court-status-${i}`);
                    if (statusTag) {
                        statusTag.innerText = 'PISTA LIBRE';
                        statusTag.style.opacity = '0.55';
                    }
                    for (let p = 1; p <= 4; p++) {
                        const slot = overlay.querySelector(`#slot-${i}-p${p}`);
                        if (slot) {
                            slot.classList.add('revealed', 'slot-empty');
                            slot.innerHTML = `
                                <div style="font-size:0.68rem; font-weight:800; color:rgba(255,255,255,0.42); letter-spacing:1px;">LIBRE</div>
                            `;
                        }
                    }
                }
            }
        }

        /**
         * Skip animation immediately: reveals all courts in 0ms and triggers confetti.
         */
        skipAnimation(overlay, matchesData, numCourts, onComplete) {
            if (this._hasFinished) return;

            if (this._timerRecords && this._timerRecords.length) {
                this._timerRecords.forEach(r => { if (r.id) clearTimeout(r.id); });
                this._timerRecords = [];
            }
            if (this._activeTimers && this._activeTimers.length) {
                this._activeTimers.forEach(t => clearTimeout(t));
                this._activeTimers = [];
            }
            if (this._rollerInterval) {
                clearInterval(this._rollerInterval);
                this._rollerInterval = null;
            }
            this._startTimer();

            const closeBtn = overlay.querySelector('#sp-close-btn');
            const ctaBtn = overlay.querySelector('#sp-goto-courts-btn');
            const skipBtn = overlay.querySelector('#sp-skip-btn');
            if (closeBtn) closeBtn.onclick = () => this.finishAnimation(overlay, onComplete);
            if (ctaBtn) ctaBtn.onclick = () => this.finishAnimation(overlay, onComplete);
            if (skipBtn) {
                skipBtn.innerHTML = `<i class="fas fa-check"></i> <span>ENTRAR YA</span>`;
                skipBtn.onclick = () => this.finishAnimation(overlay, onComplete);
            }

            const revealedCourts = new Set();

            for (let i = 1; i <= numCourts; i++) {
                const card = overlay.querySelector(`#sp-court-card-${i}`);
                if (card) card.classList.add('visible', 'court-locked');
            }

            matchesData.forEach((matchItem) => {
                const c = matchItem.court;
                revealedCourts.add(c);

                const statusTag = overlay.querySelector(`#court-status-${c}`);
                if (statusTag) {
                    statusTag.innerHTML = `<i class="fas fa-check-circle"></i> LISTA`;
                    statusTag.classList.add('active');
                }

                const positions = ['REVÉS', 'DRIVE', 'REVÉS', 'DRIVE'];
                for (let i = 1; i <= 4; i++) {
                    const slot = overlay.querySelector(`#slot-${c}-p${i}`);
                    if (slot) {
                        const p = matchItem.pData[i - 1];
                        this._renderPlayerSlot(slot, p, i <= 2 ? 'team-a' : 'team-b', positions[i - 1]);
                    }
                }
                this._updatePairAverage(overlay, c, 'a', matchItem.pData[0], matchItem.pData[1]);
                this._updatePairAverage(overlay, c, 'b', matchItem.pData[2], matchItem.pData[3]);
            });

            this._markEmptyCourts(overlay, numCourts, revealedCourts);
            this._burstConfetti();

            const marquee = overlay.querySelector('#shuffle-status-marquee');
            if (marquee) {
                marquee.innerText = '⚡ PISTAS REVELADAS AL INSTANTE • REVISA TU PISTA Y COMPAÑERO • SOMOSPADEL BCN • ';
            }

            this._startAutoCloseProgress(overlay, onComplete, 12000);
        }

        /**
         * Render a revealed player slot with Premier Padel 2-line full name (no cut surnames)
         */
        _renderPlayerSlot(slot, p, teamSide, posLabel = 'PISTA') {
            slot.classList.add('revealed');
            if (teamSide) {
                slot.classList.remove('team-a', 'team-b');
                slot.classList.add(teamSide);
            }
            if (p.isCurrentUser) {
                slot.classList.add('is-current-user');
            }

            const levelVal = parseFloat(p.level) || 0;
            const levelColor = this.getLevelColor(levelVal);
            const initials = this._getInitials(p.name);
            const { firstName, lastName } = this._splitBroadcastName(p.name);

            slot.innerHTML = `
                <div class="sp-chip-header">
                    <div class="sp-chip-identity">
                        <div class="sp-player-avatar">
                            ${p.photo ? `<img src="${p.photo}" alt="${p.name}" onerror="this.parentElement.innerHTML='${initials}'"/>` : `<span>${initials}</span>`}
                        </div>
                        ${p.isCurrentUser ? `<span class="sp-you-pill">TÚ ★</span>` : `<span class="sp-side-pos-tag">${posLabel}</span>`}
                    </div>
                    ${levelVal > 0 ? `<span class="sp-player-level-badge" style="background:${levelColor};">${p.level}</span>` : ''}
                </div>
                <div class="sp-player-name-block" title="${p.name}">
                    <div class="sp-player-firstname">${firstName}</div>
                    <div class="sp-player-lastname">${lastName}</div>
                </div>
            `;
        }

        /**
         * Auto close progress indicator and safety finish (Respects Pause/Play!)
         */
        _startAutoCloseProgress(overlay, onComplete, durationMs) {
            const fill = overlay.querySelector('#sp-auto-close-bar');
            this._autoCloseElapsed = 0;
            let lastTick = Date.now();

            this._addInterval(() => {
                const now = Date.now();
                if (this.isPaused) {
                    lastTick = now;
                    return;
                }
                this._autoCloseElapsed += (now - lastTick);
                lastTick = now;

                const pct = Math.min(100, (this._autoCloseElapsed / durationMs) * 100);
                if (fill) fill.style.width = `${pct}%`;

                if (this._autoCloseElapsed >= durationMs) {
                    this.finishAnimation(overlay, onComplete);
                }
            }, 60);
        }

        /**
         * Idempotent finish animation
         */
        finishAnimation(overlay, onComplete, forceImmediate = false) {
            if (this._hasFinished && !forceImmediate) return;
            this._hasFinished = true;
            this._clearAllTimers();

            const targetOverlay = overlay || this._overlay;
            let targetOnComplete = onComplete || this._onComplete;

            const finalize = () => {
                if (this._finalizeTimer) {
                    clearTimeout(this._finalizeTimer);
                    this._finalizeTimer = null;
                }
                if (targetOverlay && targetOverlay.parentNode) {
                    targetOverlay.remove();
                }
                const orphan = document.getElementById('shuffle-animator-overlay');
                if (orphan) orphan.remove();

                this.isAnimating = false;
                this._overlay = null;
                this._onComplete = null;

                if (typeof targetOnComplete === 'function') {
                    const cb = targetOnComplete;
                    targetOnComplete = null;
                    try {
                        cb();
                    } catch (e) {
                        console.error('[ShuffleAnimator] onComplete error:', e);
                    }
                }
            };

            if (forceImmediate || !targetOverlay) {
                finalize();
            } else {
                targetOverlay.style.transition = 'opacity 0.25s ease';
                targetOverlay.style.opacity = '0';
                this._finalizeTimer = setTimeout(finalize, 260);
            }
        }

        /**
         * Data preparation & synchronous matching against pool
         */
        _prepareMatchesData(matches, pool, currentUser = null) {
            const normalize = (str) => {
                if (!str) return '';
                return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
            };

            const currentUid = currentUser ? String(currentUser.uid || currentUser.id || '').trim() : '';
            const currentNameNorm = currentUser ? normalize(currentUser.name || currentUser.displayName || '') : '';

            const getP = (id, name) => {
                if (!name || name === '---' || name === 'DISPONIBLE') {
                    return { name: 'DISPONIBLE', level: '0.0', team: 'SOMOSPADEL', photo: null, isCurrentUser: false };
                }

                const searchName = normalize(name);
                const searchId = String(id || '').trim();

                let p = pool.find(item => {
                    const pid = String(item.id || '').trim();
                    const puid = String(item.uid || '').trim();
                    return (pid && searchId && pid === searchId) || (puid && searchId && puid === searchId);
                });

                if (!p) {
                    p = pool.find(item => {
                        const pname = normalize(item.name || item.displayName);
                        if (!pname || !searchName) return false;
                        if (pname === searchName) return true;
                        const parts = searchName.split(' ').filter(x => x.length > 2);
                        const pParts = pname.split(' ').filter(x => x.length > 2);
                        const common = parts.filter(pt => pParts.some(pp => pp.includes(pt) || pt.includes(pp)));
                        return common.length >= Math.min(parts.length, 2);
                    });
                }

                const getLevel = (player) => {
                    if (!player) return 0;
                    const val = player.level || player.self_rate_level || player.rating || player.nivel || player.rank || 0;
                    return parseFloat(val) || 0;
                };

                const getTeam = (player) => {
                    if (!player) return '';
                    const t = player.team_somospadel || player.team || player.equipo || '';
                    return Array.isArray(t) ? t[0] : t;
                };

                const finalName = p ? (p.name || p.displayName) : name;
                const finalNorm = normalize(finalName);
                const finalLevel = getLevel(p).toFixed(1);
                const finalTeam = getTeam(p) || 'SOMOSPADEL TEAM';
                const finalPhoto = p ? (p.photoURL || p.avatar || p.photo || null) : null;

                const isMe = Boolean(
                    (currentUid && searchId && currentUid === searchId) ||
                    (currentNameNorm && finalNorm && (finalNorm === currentNameNorm || finalNorm.includes(currentNameNorm) || currentNameNorm.includes(finalNorm)))
                );

                return {
                    name: String(finalName).toUpperCase(),
                    level: finalLevel,
                    team: String(finalTeam).toUpperCase(),
                    photo: finalPhoto,
                    isCurrentUser: isMe
                };
            };

            return matches.map((m, idx) => {
                if (!m) m = {};
                let val = parseInt(String(m.court || m.pista || '').replace(/\D/g, ''));
                if (isNaN(val) || val <= 0) val = idx + 1;

                const p1_id = m.player1 || (m.team_a_ids && m.team_a_ids[0]) || null;
                const p2_id = m.player2 || (m.team_a_ids && m.team_a_ids[1]) || null;
                const p3_id = m.player3 || (m.team_b_ids && m.team_b_ids[0]) || null;
                const p4_id = m.player4 || (m.team_b_ids && m.team_b_ids[1]) || null;

                const parseSideNames = (arr, fallbackStr) => {
                    if (Array.isArray(arr) && arr.length > 0) return arr;
                    if (typeof fallbackStr === 'string' && fallbackStr.trim()) return fallbackStr.split(/\s*\/\s*/);
                    return [];
                };
                const teamANames = parseSideNames(m.team_a_names, m.teamA);
                const teamBNames = parseSideNames(m.team_b_names, m.teamB);

                const p1_name = m.player1_name || m.p1_name || teamANames[0] || '---';
                const p2_name = m.player2_name || m.p2_name || teamANames[1] || '---';
                const p3_name = m.player3_name || m.p3_name || teamBNames[0] || '---';
                const p4_name = m.player4_name || m.p4_name || teamBNames[1] || '---';

                const pData = [
                    getP(p1_id, p1_name),
                    getP(p2_id, p2_name),
                    getP(p3_id, p3_name),
                    getP(p4_id, p4_name)
                ];

                const isMyMatch = pData.some(p => p.isCurrentUser);

                return { match: m, court: val, pData, idx, isMyMatch };
            });
        }

        /**
         * Backward compatible helper: extracts player data for a match
         */
        async extractPlayerDataFromMatch(m, allPlayers) {
            const pool = allPlayers && allPlayers.length > 0 ? allPlayers : await this.resolvePlayerPool({});
            const prepared = this._prepareMatchesData([m], pool);
            return prepared[0] ? prepared[0].pData : [];
        }

        _getInitials(name) {
            if (!name || name === '---' || name === 'DISPONIBLE') return '?';
            const parts = name.trim().split(/\s+/).filter(Boolean);
            if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }

        getRandomName(pool) {
            if (!pool || pool.length === 0) return 'JUGADOR PRO';
            const sample = pool[Math.floor(Math.random() * pool.length)];
            const raw = sample ? (sample.name || sample.displayName || sample) : 'JUGADOR';
            const { lastName } = this._splitBroadcastName(raw);
            return lastName || String(raw).split(' ')[0].toUpperCase();
        }

        getRandomNamesText(players) {
            return this.getRandomName(players);
        }

        getLevelColor(lv) {
            if (lv >= 5.5) return '#f43f5e'; // Pro / Elite
            if (lv >= 4.5) return '#f59e0b'; // Gold Advanced
            if (lv >= 3.7) return '#38bdf8'; // Broadcast Ice Blue
            if (lv >= 2.8) return '#34d399'; // Emerald
            return '#eab308';
        }

        _startTimer() {
            if (this._clockInterval) return;
            this._elapsedSeconds = 0;
            this._clockInterval = setInterval(() => {
                if (this.isPaused) return;
                this._elapsedSeconds++;
                const m = Math.floor(this._elapsedSeconds / 60).toString().padStart(2, '0');
                const s = (this._elapsedSeconds % 60).toString().padStart(2, '0');
                const clock = document.getElementById('shuffle-timer');
                if (clock) clock.innerText = `${m}:${s}`;
            }, 1000);
            this._activeIntervals.push(this._clockInterval);
        }

        /**
         * Subtle Broadcast Arena Particles & Gold/Silver Championship Confetti
         */
        _initCanvas() {
            const canvas = document.getElementById('shuffle-canvas');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            let w = canvas.width = window.innerWidth;
            let h = canvas.height = window.innerHeight;

            const handleResize = () => {
                if (!canvas.isConnected || this._hasFinished) {
                    if (this._resizeHandler) {
                        window.removeEventListener('resize', this._resizeHandler);
                        this._resizeHandler = null;
                    }
                    return;
                }
                w = canvas.width = window.innerWidth;
                h = canvas.height = window.innerHeight;
            };
            this._resizeHandler = handleResize;
            window.addEventListener('resize', handleResize);

            const dustParticles = [];
            for (let i = 0; i < 32; i++) {
                dustParticles.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    vx: (Math.random() - 0.5) * 0.3,
                    vy: -(Math.random() * 0.6 + 0.15),
                    s: Math.random() * 1.4 + 0.6,
                    o: Math.random() * 0.3 + 0.08
                });
            }

            const render = () => {
                if (!canvas || !canvas.isConnected || this._hasFinished) return;
                if (this.isPaused) {
                    this._animFrame = requestAnimationFrame(render);
                    return;
                }
                ctx.clearRect(0, 0, w, h);

                dustParticles.forEach(p => {
                    p.y += p.vy;
                    p.x += p.vx;
                    if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
                    ctx.fillStyle = `rgba(243, 212, 116, ${p.o})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
                    ctx.fill();
                });

                if (this._confettiParticles && this._confettiParticles.length > 0) {
                    for (let i = this._confettiParticles.length - 1; i >= 0; i--) {
                        const cp = this._confettiParticles[i];
                        cp.x += cp.vx;
                        cp.y += cp.vy;
                        cp.vy += cp.gravity;
                        cp.rotation += cp.vRot;
                        cp.life -= 0.009;

                        if (cp.life <= 0 || cp.y > h + 20) {
                            this._confettiParticles.splice(i, 1);
                            continue;
                        }

                        ctx.save();
                        ctx.translate(cp.x, cp.y);
                        ctx.rotate(cp.rotation);
                        ctx.fillStyle = cp.color;
                        ctx.globalAlpha = Math.max(0, cp.life);
                        ctx.fillRect(-cp.w / 2, -cp.h / 2, cp.w, cp.h);
                        ctx.restore();
                    }
                }

                this._animFrame = requestAnimationFrame(render);
            };

            this._animFrame = requestAnimationFrame(render);
        }

        _burstConfetti() {
            const colors = ['#f3d474', '#ffffff', '#38bdf8', '#34d399', '#e2e8f0'];
            const w = window.innerWidth;
            const h = window.innerHeight;

            for (let i = 0; i < 75; i++) {
                this._confettiParticles.push({
                    x: w * 0.5 + (Math.random() - 0.5) * 220,
                    y: h * 0.32 + (Math.random() - 0.5) * 90,
                    vx: (Math.random() - 0.5) * 13,
                    vy: (Math.random() - 0.72) * 13,
                    gravity: 0.27,
                    rotation: Math.random() * Math.PI,
                    vRot: (Math.random() - 0.5) * 0.18,
                    w: Math.random() * 8 + 4,
                    h: Math.random() * 5 + 3,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    life: 1.0
                });
            }
        }
    }

    window.ShuffleAnimator = new ShuffleAnimator();
})();
