// ============================================================================
// SOMOSPADEL BCN — SEASONAL OVERLAY ENGINE v1.0
// Motor estacional ligero, no invasivo, automático por fechas y sincronizado
// en tiempo real con Firestore (system_config/seasonal_theme).
// ============================================================================
(function () {
    'use strict';

    const STORAGE_CONFIG_KEY = 'sp_seasonal_config_v1';
    const STORAGE_USER_MUTE_KEY = 'sp_seasonal_user_muted';
    const FIRESTORE_COLLECTION = 'system_config';
    const FIRESTORE_DOC = 'seasonal_theme';

    const DEFAULT_CONFIG = {
        mode: 'auto', // 'auto' | 'christmas' | 'summer' | 'sant_jordi' | 'sant_joan' | 'halloween' | 'gala' | 'off'
        particles: true,
        header: true,
        logo: true,
        updatedAt: null
    };

    const SEASONS_META = {
        auto: { id: 'auto', name: 'Automático', emoji: '🗓️', dates: 'Según fecha real', shortBadge: 'AUTO' },
        christmas: { id: 'christmas', name: 'Navidad', emoji: '🎄', dates: '1 dic – 7 ene', shortBadge: 'NAVIDAD' },
        summer: { id: 'summer', name: 'Verano', emoji: '☀️', dates: '21 jun – 15 sep', shortBadge: 'VERANO' },
        sant_jordi: { id: 'sant_jordi', name: 'Sant Jordi', emoji: '🌹', dates: '21 – 24 abr', shortBadge: 'SANT JORDI' },
        sant_joan: { id: 'sant_joan', name: 'Sant Joan', emoji: '🔥', dates: '22 – 24 jun', shortBadge: 'SANT JOAN' },
        halloween: { id: 'halloween', name: 'Halloween', emoji: '🎃', dates: '26 oct – 2 nov', shortBadge: 'HALLOWEEN' },
        gala: { id: 'gala', name: 'Gala / Final', emoji: '✨', dates: 'Torneos VIP', shortBadge: 'GALA VIP' },
        off: { id: 'off', name: 'Sin decorado', emoji: '⚪', dates: 'App 100% limpia', shortBadge: 'OFF' }
    };

    // SVGs vectoriales limpios para el accesorio posado en la pelota del logo
    const LOGO_SVGS = {
        christmas: `<svg viewBox="0 0 64 46" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <!-- Sombra sutil del gorro sobre la pelota -->
            <ellipse cx="30" cy="36.5" rx="22" ry="4.5" fill="rgba(15,23,42,0.22)"/>
            <!-- Copa principal roja con caída hacia la derecha -->
            <path d="M11 33C13 15 24 5 41 7C49 8 54 13 56 21C50 17 45 18 44 25C43.5 28 45 31 46 33H11Z" fill="#DC2626"/>
            <!-- Brillo volumen de la tela roja -->
            <path d="M14 31C16 17 25 9 39 9.5C30 12 24 19 22 31H14Z" fill="#EF4444"/>
            <!-- Pompón blanco colgando -->
            <circle cx="56.5" cy="23.5" r="5.5" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>
            <!-- Borde mullido blanco curvado abrazando la pelota -->
            <path d="M7.5 34.5C7.5 30.8 10.5 28.5 14.5 28.2C23.5 27.4 34.5 27.4 44.5 28.8C48.2 29.3 50.5 31.4 50.5 34.6C50.5 37.8 47.8 39.8 44.2 39.4C34.5 38.2 23.5 38.2 13.8 39.2C10.2 39.6 7.5 37.6 7.5 34.5Z" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2"/>
        </svg>`,
        summer: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="18" cy="18" r="7.5" fill="#FBBF24" stroke="#F59E0B" stroke-width="1.2"/>
            <g stroke="#FDE047" stroke-width="2.2" stroke-linecap="round">
                <line x1="18" y1="3.5" x2="18" y2="7.5"/>
                <line x1="18" y1="28.5" x2="18" y2="32.5"/>
                <line x1="3.5" y1="18" x2="7.5" y2="18"/>
                <line x1="28.5" y1="18" x2="32.5" y2="18"/>
                <line x1="7.8" y1="7.8" x2="10.6" y2="10.6"/>
                <line x1="25.4" y1="25.4" x2="28.2" y2="28.2"/>
                <line x1="28.2" y1="7.8" x2="25.4" y2="10.6"/>
                <line x1="10.6" y1="25.4" x2="7.8" y2="28.2"/>
            </g>
        </svg>`,
        sant_jordi: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M18 22V33" stroke="#16A34A" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M18 27C14 27 11.5 25 11 22.5C14 22.5 16.5 24 18 27Z" fill="#22C55E"/>
            <circle cx="18" cy="14" r="7.5" fill="#E11D48"/>
            <path d="M14 14C14 11.5 16 10 18 10C20.5 10 22 12 21.5 14.5C21 16.5 19 17.5 17 17" stroke="#FDA4AF" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`,
        sant_joan: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M18 4C18 4 27 12.5 27 20.5C27 25.5 23 29.5 18 29.5C13 29.5 9 25.5 9 20.5C9 15.5 13 11.5 14.5 9.5C14.5 12.5 16 14 16 14C16 14 15.5 8.5 18 4Z" fill="#F97316"/>
            <path d="M18 13C18 13 23 17.5 23 22C23 24.8 20.8 27 18 27C15.2 27 13 24.8 13 22C13 18.8 16 15.5 18 13Z" fill="#FDE047"/>
        </svg>`,
        halloween: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M4 18C7.5 14.5 11.5 15 14 17.5C15.2 15.5 16.5 14.5 18 14.5C19.5 14.5 20.8 15.5 22 17.5C24.5 15 28.5 14.5 32 18C29 19.5 26.5 21.5 25 24C22.5 21.5 20 21.5 18 23.5C16 21.5 13.5 21.5 11 24C9.5 21.5 7 19.5 4 18Z" fill="#7C3AED" stroke="#CCFF00" stroke-width="1"/>
        </svg>`,
        gala: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M6 25L9 12L15 17L18 9L21 17L27 12L30 25H6Z" fill="#FBBF24" stroke="#FEF08A" stroke-width="1.2" stroke-linejoin="round"/>
            <rect x="6" y="25" width="24" height="3.2" rx="1.5" fill="#F59E0B"/>
        </svg>`
    };

    let currentConfig = loadCachedConfig();
    let activeSeason = 'off';
    let canvasEl = null;
    let ctx = null;
    let particles = [];
    let rafId = null;
    let isPaused = false;
    let firestoreUnsub = null;
    let firestoreRetryTimer = null;
    let isPreviewing = false;

    function loadCachedConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_CONFIG_KEY);
            if (raw) {
                return Object.assign({}, DEFAULT_CONFIG, JSON.parse(raw));
            }
        } catch (e) { /* noop */ }
        return Object.assign({}, DEFAULT_CONFIG);
    }

    function saveCachedConfig(cfg) {
        try {
            localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(cfg));
        } catch (e) { /* noop */ }
    }

    function isUserMuted() {
        try {
            return localStorage.getItem(STORAGE_USER_MUTE_KEY) === '1';
        } catch (e) {
            return false;
        }
    }

    function prefersReducedMotion() {
        return typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // Calendario automático oficial de Somospadel BCN
    function detectAutoSeason(date) {
        const now = date || new Date();
        const m = now.getMonth() + 1; // 1..12
        const d = now.getDate();      // 1..31

        if (m === 12 || (m === 1 && d <= 7)) return 'christmas';
        if (m === 4 && d >= 21 && d <= 24) return 'sant_jordi';
        if (m === 6 && d >= 22 && d <= 24) return 'sant_joan';
        if ((m === 6 && d >= 21) || m === 7 || m === 8 || (m === 9 && d <= 15)) return 'summer';
        if ((m === 10 && d >= 26) || (m === 11 && d <= 2)) return 'halloween';
        return 'off';
    }

    function resolveSeason(cfg) {
        if (!cfg || cfg.mode === 'off') return 'off';
        if (cfg.mode === 'auto') return detectAutoSeason();
        return SEASONS_META[cfg.mode] ? cfg.mode : 'off';
    }

    // =========================================================================
    // RENDERIZADO DE CAPAS (CANVAS + CABECERA + LOGO)
    // =========================================================================
    function cleanupLayers() {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        particles = [];
        if (canvasEl && canvasEl.parentNode) {
            canvasEl.parentNode.removeChild(canvasEl);
        }
        canvasEl = null;
        ctx = null;

        const oldGarland = document.getElementById('sp-seasonal-garland');
        if (oldGarland) oldGarland.remove();

        document.querySelectorAll('.sp-seasonal-logo-accent').forEach((el) => el.remove());
        document.documentElement.removeAttribute('data-sp-season');
        document.documentElement.classList.remove('sp-seasonal-ready');
    }

    function renderGarland(season) {
        const garland = document.createElement('div');
        garland.id = 'sp-seasonal-garland';
        garland.className = 'sp-garland-' + season;
        garland.setAttribute('aria-hidden', 'true');

        if (season === 'christmas') {
            const count = window.innerWidth < 640 ? 10 : 18;
            const palette = ['c-gold', 'c-ice', 'c-lime', 'c-ruby', 'c-emerald'];
            for (let i = 0; i < count; i++) {
                const bulb = document.createElement('span');
                bulb.className = 'sp-led-bulb ' + palette[i % palette.length];
                bulb.style.animationDelay = ((i % 5) * 0.55).toFixed(2) + 's';
                garland.appendChild(bulb);
            }
        }

        document.body.appendChild(garland);
    }

    function attachLogoAccents(season) {
        const svg = LOGO_SVGS[season];
        if (!svg) return;

        const selectors = [
            '#header-somospadel-ball-logo',
            '.brand-logo-main',
            '#admin-auth-modal img[src*="logo_somospadel"]'
        ];

        selectors.forEach((sel) => {
            document.querySelectorAll(sel).forEach((img) => {
                let wrap = img.parentElement;
                if (!wrap) return;

                // Envolvemos únicamente la imagen de la pelota para que el sombrero
                // se ancle exactamente sobre la pelota y no al contenedor con texto
                if (!wrap.classList.contains('sp-seasonal-ball-wrap')) {
                    const span = document.createElement('span');
                    span.className = 'sp-seasonal-ball-wrap';
                    wrap.insertBefore(span, img);
                    span.appendChild(img);
                    wrap = span;
                }

                if (wrap.querySelector('.sp-seasonal-logo-accent')) return;

                const badge = document.createElement('span');
                badge.className = 'sp-seasonal-logo-accent sp-season-' + season;
                badge.setAttribute('aria-hidden', 'true');
                badge.innerHTML = svg;
                wrap.appendChild(badge);
            });
        });
    }

    function createParticles(season, width, height) {
        const isMobile = width < 768;
        const counts = {
            christmas: isMobile ? 22 : 38,
            summer: isMobile ? 16 : 28,
            sant_jordi: isMobile ? 9 : 15,
            sant_joan: isMobile ? 18 : 30,
            halloween: isMobile ? 14 : 24,
            gala: isMobile ? 18 : 32
        };
        const total = counts[season] || 20;
        const arr = [];

        for (let i = 0; i < total; i++) {
            arr.push({
                x: Math.random() * width,
                y: Math.random() * height,
                r: season === 'christmas'
                    ? 1.5 + Math.random() * 2.6
                    : (season === 'sant_jordi' ? 3 + Math.random() * 2.5 : 1.4 + Math.random() * 2.2),
                vy: season === 'christmas'
                    ? 0.35 + Math.random() * 0.75
                    : (season === 'sant_jordi'
                        ? 0.45 + Math.random() * 0.6
                        : -(0.22 + Math.random() * 0.55)), // summer, sant_joan, halloween, gala flotan suave hacia arriba
                vx: (Math.random() - 0.5) * 0.35,
                phase: Math.random() * Math.PI * 2,
                alpha: 0.35 + Math.random() * 0.5,
                hueIdx: i % 3
            });
        }
        return arr;
    }

    function startCanvas(season) {
        if (prefersReducedMotion()) return;

        canvasEl = document.createElement('canvas');
        canvasEl.id = 'sp-seasonal-canvas';
        canvasEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvasEl);
        ctx = canvasEl.getContext('2d');
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            if (!canvasEl) return;
            canvasEl.width = Math.floor(width * dpr);
            canvasEl.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            particles = createParticles(season, width, height);
        }

        resize();
        window.removeEventListener('resize', handleResize);
        window.addEventListener('resize', handleResize, { passive: true });
        canvasEl._resizeFn = resize;

        let tick = 0;
        function frame() {
            if (!ctx || !canvasEl) return;
            if (isPaused) {
                rafId = requestAnimationFrame(frame);
                return;
            }
            tick += 0.014;
            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.y += p.vy;
                p.x += p.vx + Math.sin(tick + p.phase) * 0.28;

                if (p.vy > 0 && p.y > height + 10) {
                    p.y = -10;
                    p.x = Math.random() * width;
                } else if (p.vy < 0 && p.y < -10) {
                    p.y = height + 10;
                    p.x = Math.random() * width;
                }
                if (p.x > width + 10) p.x = -10;
                if (p.x < -10) p.x = width + 10;

                const twinkle = 0.7 + 0.3 * Math.sin(tick * 2 + p.phase);
                const a = Math.min(0.9, p.alpha * twinkle);

                if (season === 'christmas') {
                    // Copo de nieve visible tanto sobre blanco como sobre oscuro
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r + 0.8, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(148, 184, 218, ${(a * 0.45).toFixed(3)})`;
                    ctx.fill();

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
                    ctx.fill();
                } else if (season === 'summer') {
                    const colors = [
                        `rgba(251, 191, 36, ${a.toFixed(3)})`,
                        `rgba(204, 255, 0, ${(a * 0.8).toFixed(3)})`,
                        `rgba(253, 224, 71, ${a.toFixed(3)})`
                    ];
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fillStyle = colors[p.hueIdx];
                    ctx.fill();
                } else if (season === 'sant_jordi') {
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(tick + p.phase);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(225, 29, 72, ${(a * 0.72).toFixed(3)})`;
                    ctx.fill();
                    ctx.restore();
                } else if (season === 'sant_joan') {
                    const colors = [
                        `rgba(253, 224, 71, ${a.toFixed(3)})`,
                        `rgba(249, 115, 22, ${a.toFixed(3)})`,
                        `rgba(255, 247, 237, ${(a * 0.85).toFixed(3)})`
                    ];
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fillStyle = colors[p.hueIdx];
                    ctx.fill();
                } else if (season === 'halloween') {
                    const colors = [
                        `rgba(147, 51, 234, ${(a * 0.85).toFixed(3)})`,
                        `rgba(204, 255, 0, ${(a * 0.75).toFixed(3)})`,
                        `rgba(192, 132, 252, ${(a * 0.8).toFixed(3)})`
                    ];
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fillStyle = colors[p.hueIdx];
                    ctx.fill();
                } else if (season === 'gala') {
                    const colors = [
                        `rgba(253, 224, 71, ${a.toFixed(3)})`,
                        `rgba(255, 255, 255, ${(a * 0.85).toFixed(3)})`,
                        `rgba(245, 158, 11, ${a.toFixed(3)})`
                    ];
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fillStyle = colors[p.hueIdx];
                    ctx.fill();
                }
            }
            rafId = requestAnimationFrame(frame);
        }

        rafId = requestAnimationFrame(frame);
        requestAnimationFrame(() => document.documentElement.classList.add('sp-seasonal-ready'));
    }

    let resizeTimeout = null;
    function handleResize() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (canvasEl && typeof canvasEl._resizeFn === 'function') {
                canvasEl._resizeFn();
            }
            if (activeSeason === 'christmas') {
                const oldG = document.getElementById('sp-seasonal-garland');
                if (oldG) {
                    oldG.remove();
                    renderGarland('christmas');
                }
            }
        }, 180);
    }

    function applyConfig(cfg, options) {
        const opts = options || {};
        const effectiveCfg = Object.assign({}, DEFAULT_CONFIG, cfg || {});
        if (!opts.preview) {
            currentConfig = effectiveCfg;
            saveCachedConfig(effectiveCfg);
        }

        cleanupLayers();
        activeSeason = resolveSeason(effectiveCfg);
        updateAdminBadge(effectiveCfg, activeSeason);

        if (activeSeason === 'off') return;
        if (!opts.preview && isUserMuted()) return;

        document.documentElement.setAttribute('data-sp-season', activeSeason);

        if (effectiveCfg.header !== false) {
            renderGarland(activeSeason);
        }
        if (effectiveCfg.logo !== false) {
            attachLogoAccents(activeSeason);
        }
        if (effectiveCfg.particles !== false) {
            startCanvas(activeSeason);
        }
    }

    function updateAdminBadge(cfg, resolved) {
        const badge = document.getElementById('sp-admin-season-badge');
        if (!badge) return;
        const meta = SEASONS_META[resolved] || SEASONS_META.off;
        badge.textContent = cfg.mode === 'auto'
            ? `${meta.emoji} AUTO (${meta.shortBadge})`
            : `${meta.emoji} ${meta.shortBadge}`;
    }

    // =========================================================================
    // SINCRONIZACIÓN FIRESTORE EN TIEMPO REAL
    // =========================================================================
    function getFirestoreInstance() {
        if (window.db && typeof window.db.collection === 'function') return window.db;
        if (window.firebase && typeof window.firebase.firestore === 'function') {
            try { return window.firebase.firestore(); } catch (e) { return null; }
        }
        return null;
    }

    function connectFirestoreSync(attempt) {
        const tries = attempt || 0;
        const db = getFirestoreInstance();
        if (!db) {
            if (tries < 20) {
                firestoreRetryTimer = setTimeout(() => connectFirestoreSync(tries + 1), 600);
            }
            return;
        }
        if (firestoreUnsub) return;

        try {
            firestoreUnsub = db.collection(FIRESTORE_COLLECTION).doc(FIRESTORE_DOC).onSnapshot(
                (doc) => {
                    if (isPreviewing) return;
                    if (doc && doc.exists) {
                        applyConfig(doc.data());
                    } else {
                        applyConfig(currentConfig);
                    }
                },
                (err) => {
                    console.warn('[SeasonalEngine] Firestore sync fallback local:', err && err.message ? err.message : err);
                }
            );
        } catch (e) {
            console.warn('[SeasonalEngine] No se pudo suscribir a Firestore:', e);
        }
    }

    // =========================================================================
    // MODAL DE CONTROL EN ADMIN.HTML
    // =========================================================================
    function buildAdminModal() {
        let modal = document.getElementById('sp-seasonal-admin-modal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'sp-seasonal-admin-modal';
        modal.innerHTML = `
            <div class="sp-seasonal-modal-card" role="dialog" aria-modal="true" aria-label="Control de Decorado Estacional">
                <div class="sp-seasonal-modal-header">
                    <div class="sp-seasonal-modal-title">
                        <span style="font-size:1.5rem;">✨</span>
                        <div>
                            <h3>DECORADO ESTACIONAL DE LA APP</h3>
                            <p>Capa no invasiva sincronizada en vivo para todos los jugadores y el panel Admin</p>
                        </div>
                    </div>
                    <button type="button" class="sp-seasonal-close-btn" id="sp-seasonal-close-btn" aria-label="Cerrar">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="sp-seasonal-status-banner">
                    <div>
                        <span style="color:#94a3b8; font-weight:700;">TEMPORADA ACTIVA AHORA:</span>
                        <strong id="sp-seasonal-live-label" style="color:#ccff00; margin-left:6px;">--</strong>
                    </div>
                    <span id="sp-seasonal-auto-hint" style="font-size:0.72rem; color:#cbd5e1;"></span>
                </div>

                <div class="sp-seasonal-grid" id="sp-seasonal-options-grid"></div>

                <div class="sp-seasonal-toggles">
                    <label class="sp-seasonal-toggle-item">
                        <span>❄️ Partículas (Nieve / Luz)</span>
                        <input type="checkbox" id="sp-toggle-particles">
                    </label>
                    <label class="sp-seasonal-toggle-item">
                        <span>💡 Guirnalda / Halo Cabecera</span>
                        <input type="checkbox" id="sp-toggle-header">
                    </label>
                    <label class="sp-seasonal-toggle-item">
                        <span>🎅 Detalle en Logo</span>
                        <input type="checkbox" id="sp-toggle-logo">
                    </label>
                </div>

                <div class="sp-seasonal-modal-actions">
                    <div class="sp-seasonal-feedback" id="sp-seasonal-feedback"></div>
                    <div style="display:flex; gap:10px; align-items:center;">
                        <button type="button" class="sp-seasonal-close-btn" id="sp-seasonal-cancel-btn" style="width:auto; padding:0 14px; font-size:0.78rem; font-weight:700;">
                            Cancelar
                        </button>
                        <button type="button" class="sp-seasonal-save-btn" id="sp-seasonal-save-btn">
                            <i class="fas fa-cloud-arrow-up"></i>
                            <span>GUARDAR Y PUBLICAR</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeAdminModal(true);
        });
        modal.querySelector('#sp-seasonal-close-btn').addEventListener('click', () => closeAdminModal(true));
        modal.querySelector('#sp-seasonal-cancel-btn').addEventListener('click', () => closeAdminModal(true));

        return modal;
    }

    function openAdminModal() {
        const modal = buildAdminModal();
        const draft = Object.assign({}, currentConfig);
        isPreviewing = true;

        const grid = modal.querySelector('#sp-seasonal-options-grid');
        const autoDetected = SEASONS_META[detectAutoSeason()] || SEASONS_META.off;
        modal.querySelector('#sp-seasonal-auto-hint').textContent = `Fecha actual → ${autoDetected.emoji} ${autoDetected.name}`;

        const particlesCb = modal.querySelector('#sp-toggle-particles');
        const headerCb = modal.querySelector('#sp-toggle-header');
        const logoCb = modal.querySelector('#sp-toggle-logo');
        const feedbackEl = modal.querySelector('#sp-seasonal-feedback');
        feedbackEl.textContent = '';

        particlesCb.checked = draft.particles !== false;
        headerCb.checked = draft.header !== false;
        logoCb.checked = draft.logo !== false;

        function refreshPreview() {
            const resolved = resolveSeason(draft);
            const meta = SEASONS_META[resolved] || SEASONS_META.off;
            modal.querySelector('#sp-seasonal-live-label').textContent =
                draft.mode === 'auto' ? `${meta.emoji} ${meta.name} (Automático)` : `${meta.emoji} ${meta.name}`;
            grid.querySelectorAll('.sp-season-option').forEach((btn) => {
                btn.classList.toggle('selected', btn.dataset.mode === draft.mode);
            });
            applyConfig(draft, { preview: true });
        }

        const orderedModes = ['auto', 'christmas', 'summer', 'sant_jordi', 'sant_joan', 'halloween', 'gala', 'off'];
        grid.innerHTML = orderedModes.map((key) => {
            const m = SEASONS_META[key];
            return `
                <button type="button" class="sp-season-option" data-mode="${m.id}">
                    <span class="sp-opt-emoji">${m.emoji}</span>
                    <span class="sp-opt-name">${m.name}</span>
                    <span class="sp-opt-dates">${m.dates}</span>
                </button>
            `;
        }).join('');

        grid.querySelectorAll('.sp-season-option').forEach((btn) => {
            btn.addEventListener('click', () => {
                draft.mode = btn.dataset.mode;
                feedbackEl.textContent = 'Vista previa en vivo aplicada (sin guardar aún)';
                feedbackEl.style.color = '#fbbf24';
                refreshPreview();
            });
        });

        particlesCb.onchange = () => { draft.particles = particlesCb.checked; refreshPreview(); };
        headerCb.onchange = () => { draft.header = headerCb.checked; refreshPreview(); };
        logoCb.onchange = () => { draft.logo = logoCb.checked; refreshPreview(); };

        const saveBtn = modal.querySelector('#sp-seasonal-save-btn');
        saveBtn.onclick = async () => {
            saveBtn.disabled = true;
            feedbackEl.textContent = 'Guardando configuración...';
            feedbackEl.style.color = '#38bdf8';

            const payload = {
                mode: draft.mode,
                particles: !!draft.particles,
                header: !!draft.header,
                logo: !!draft.logo,
                updatedAt: new Date().toISOString()
            };

            isPreviewing = false;
            applyConfig(payload);

            const db = getFirestoreInstance();
            if (db) {
                try {
                    await db.collection(FIRESTORE_COLLECTION).doc(FIRESTORE_DOC).set(payload, { merge: true });
                    feedbackEl.textContent = '✅ Publicado en tiempo real para toda la app.';
                    feedbackEl.style.color = '#34d399';
                    setTimeout(() => closeAdminModal(false), 900);
                } catch (err) {
                    console.warn('[SeasonalEngine] Error guardando en Firestore:', err);
                    feedbackEl.textContent = '⚠️ Guardado en este dispositivo (requiere sesión Staff Firestore para global).';
                    feedbackEl.style.color = '#fbbf24';
                }
            } else {
                feedbackEl.textContent = '✅ Guardado localmente (sin conexión Firestore).';
                feedbackEl.style.color = '#34d399';
                setTimeout(() => closeAdminModal(false), 900);
            }
            saveBtn.disabled = false;
        };

        refreshPreview();
        modal.classList.add('open');
    }

    function closeAdminModal(restoreSaved) {
        const modal = document.getElementById('sp-seasonal-admin-modal');
        if (modal) modal.classList.remove('open');
        if (restoreSaved && isPreviewing) {
            isPreviewing = false;
            applyConfig(currentConfig);
        } else {
            isPreviewing = false;
        }
    }

    // =========================================================================
    // CICLO DE VIDA Y API PÚBLICA
    // =========================================================================
    document.addEventListener('visibilitychange', () => {
        isPaused = document.hidden;
    });

    function init() {
        applyConfig(currentConfig);
        connectFirestoreSync(0);
    }

    // Arranque diferido para no penalizar First Contentful Paint
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            if ('requestIdleCallback' in window) {
                requestIdleCallback(init, { timeout: 600 });
            } else {
                setTimeout(init, 120);
            }
        });
    } else {
        setTimeout(init, 80);
    }

    window.SeasonalEngine = {
        getConfig: () => Object.assign({}, currentConfig),
        getActiveSeason: () => activeSeason,
        detectAutoSeason,
        openAdminModal,
        closeAdminModal,
        preview: (mode) => applyConfig(Object.assign({}, currentConfig, { mode }), { preview: true }),
        toggleUserMute: () => {
            const next = !isUserMuted();
            try { localStorage.setItem(STORAGE_USER_MUTE_KEY, next ? '1' : '0'); } catch (e) { /* noop */ }
            applyConfig(currentConfig);
            return next;
        },
        isUserMuted
    };
})();
