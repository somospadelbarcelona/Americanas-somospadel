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
    let touchBursts = [];
    let rafId = null;
    let isPaused = false;
    let firestoreUnsub = null;
    let firestoreRetryTimer = null;
    let isPreviewing = false;
    let sleighStartTimer = null;
    let sleighLoopTimer = null;
    let toastTimer = null;
    let lastSparkleTs = 0;
    let homeObserver = null;

    const HOME_BANNERS = {
        christmas: {
            icon: '🎄',
            kicker: 'EDICIÓN NAVIDAD • SOMOSPADEL BCN',
            title: '¡Felices Fiestas en pista!',
            sub: 'Disfruta las Americanas y entrenos navideños con la comunidad ❄️',
            badge: 'Navidad 2026'
        },
        summer: {
            icon: '☀️',
            kicker: 'SUMMER PADEL EDITION • BCN',
            title: '¡Verano a tope en pista!',
            sub: 'Atardeceres, americanas de verano y buen rollo en cada partido 🎾',
            badge: 'Verano'
        },
        sant_jordi: {
            icon: '🌹',
            kicker: 'ESPECIAL SANT JORDI • BARCELONA',
            title: '¡Feliç Diada de Sant Jordi!',
            sub: 'Rosas, pádel y ambiente top en nuestras pistas 🎾',
            badge: 'Sant Jordi'
        },
        sant_joan: {
            icon: '🔥',
            kicker: 'REVETLLA DE SANT JOAN • BCN',
            title: '¡Bona Revetlla de Sant Joan!',
            sub: 'Arranca el verano jugando con Somospadel ✨',
            badge: 'Sant Joan'
        },
        halloween: {
            icon: '🎃',
            kicker: 'HALLOWEEN NIGHT • SOMOSPADEL',
            title: '¡Especial Halloween en pista!',
            sub: 'Partidos de miedo y puntos de infarto esta semana 🎾',
            badge: 'Halloween'
        },
        gala: {
            icon: '🏆',
            kicker: 'EDICIÓN GALA VIP • SOMOSPADEL BCN',
            title: '¡Noche de Gala y Gran Final!',
            sub: 'Momento especial para los mejores jugadores del club ✨',
            badge: 'VIP'
        }
    };

    const SEASON_GREETINGS = {
        christmas: '🎄 ¡Felices Fiestas, Somospadel BCN! Nos vemos en pista ✨',
        summer: '☀️ ¡Modo Verano Somospadel BCN! A darlo todo en pista 🎾',
        sant_jordi: '🌹 ¡Feliç Sant Jordi, Somospadel BCN! 🎾',
        sant_joan: '🔥 ¡Bona Revetlla de Sant Joan! ✨',
        halloween: '🎃 ¡Especial Halloween en pista! 🎾',
        gala: '✨ ¡Edición Gala VIP Somospadel BCN! 🏆'
    };

    const ORNAMENT_RUBY_SVG = `<svg viewBox="0 0 36 105" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <line x1="18" y1="0" x2="18" y2="62" stroke="#D97706" stroke-width="1.6"/>
        <rect x="13.5" y="61" width="9" height="6" rx="1.8" fill="#F59E0B" stroke="#B45309" stroke-width="0.8"/>
        <circle cx="18" cy="83" r="15.5" fill="url(#spRubyGrad)" stroke="#991B1B" stroke-width="0.9"/>
        <ellipse cx="12.5" cy="77" rx="4.2" ry="6.2" transform="rotate(-24 12.5 77)" fill="rgba(255,255,255,0.42)"/>
        <path d="M18 76L19.4 80.2L23.6 81.5L19.4 82.8L18 87L16.6 82.8L12.4 81.5L16.6 80.2L18 76Z" fill="#FEF08A" opacity="0.9"/>
        <defs>
            <radialGradient id="spRubyGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(13 76) rotate(50) scale(24)">
                <stop stop-color="#FB7185"/>
                <stop offset="0.5" stop-color="#DC2626"/>
                <stop offset="1" stop-color="#991B1B"/>
            </radialGradient>
        </defs>
    </svg>`;

    const ORNAMENT_GOLD_SVG = `<svg viewBox="0 0 36 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <line x1="18" y1="0" x2="18" y2="54" stroke="#B45309" stroke-width="1.6"/>
        <rect x="13.5" y="53" width="9" height="6" rx="1.8" fill="#EAB308" stroke="#A16207" stroke-width="0.8"/>
        <circle cx="18" cy="74" r="14.5" fill="url(#spGoldGrad)" stroke="#B45309" stroke-width="0.9"/>
        <ellipse cx="13" cy="68.5" rx="3.8" ry="5.5" transform="rotate(-24 13 68.5)" fill="rgba(255,255,255,0.52)"/>
        <circle cx="18" cy="74" r="7" stroke="#CCFF00" stroke-width="1.2" stroke-dasharray="2.5 2.5" opacity="0.85"/>
        <defs>
            <radialGradient id="spGoldGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(13 68) rotate(50) scale(23)">
                <stop stop-color="#FEF08A"/>
                <stop offset="0.55" stop-color="#F59E0B"/>
                <stop offset="1" stop-color="#B45309"/>
            </radialGradient>
        </defs>
    </svg>`;

    const SANTA_SLEIGH_SVG = `<svg viewBox="0 0 220 62" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M4 38 Q26 30 48 36" stroke="#F59E0B" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round" opacity="0.75"/>
        <circle cx="12" cy="30" r="2.2" fill="#FDE047"/>
        <circle cx="24" cy="43" r="1.8" fill="#38BDF8"/>
        <circle cx="36" cy="27" r="2" fill="#F59E0B"/>
        <path d="M46 44 C56 46 84 46 96 38" stroke="#F59E0B" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M54 44 L56 38 M84 43 L85 37" stroke="#F59E0B" stroke-width="2"/>
        <path d="M50 28 C52 38 60 40 86 38 C90 38 92 34 90 29 L82 31 C76 33 66 32 60 25 L50 28 Z" fill="#DC2626" stroke="#991B1B" stroke-width="1"/>
        <circle cx="60" cy="26" r="6" fill="#15803D"/>
        <circle cx="72" cy="25" r="5" fill="#DC2626"/>
        <circle cx="73" cy="18.5" r="3.4" fill="#FDE68A"/>
        <path d="M69 17.5 C71 12.5 76 12.5 78 16.5 Z" fill="#DC2626"/>
        <circle cx="68.5" cy="16" r="1.4" fill="#FFFFFF"/>
        <path d="M77 24 Q112 31 142 26 M77 24 Q132 34 182 24" stroke="#B45309" stroke-width="1.1" opacity="0.8"/>
        <g transform="translate(124, 16)">
            <ellipse cx="14" cy="16" rx="9.5" ry="4.6" fill="#78350F"/>
            <path d="M21 14 L26 7 L31 8 L29 12 L24 16 Z" fill="#78350F"/>
            <path d="M25 7 L23 2 M25 6 L28 3 M27 7 L29 2" stroke="#451A03" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M8 19 L5 26 M12 20 L13 27 M19 19 L22 26 M21 18 L27 23" stroke="#78350F" stroke-width="2" stroke-linecap="round"/>
        </g>
        <g transform="translate(168, 12)">
            <ellipse cx="14" cy="16" rx="10" ry="4.8" fill="#92400E"/>
            <path d="M22 14 L27 7 L33 8 L31 12 L25 16 Z" fill="#92400E"/>
            <path d="M26 7 L24 1.5 M26 6 L29 2.5 M28 7 L31 2" stroke="#451A03" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M8 19 L4 26 M12 20 L14 27 M19 19 L23 26 M22 18 L28 23" stroke="#92400E" stroke-width="2" stroke-linecap="round"/>
            <circle cx="33.5" cy="9.5" r="2.5" fill="#EF4444"/>
            <circle cx="33.5" cy="9.5" r="4.5" fill="rgba(239,68,68,0.35)"/>
        </g>
    </svg>`;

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
        clearTimeout(sleighStartTimer);
        clearInterval(sleighLoopTimer);
        clearTimeout(toastTimer);
        sleighStartTimer = null;
        sleighLoopTimer = null;
        toastTimer = null;

        particles = [];
        touchBursts = [];
        if (canvasEl && canvasEl.parentNode) {
            canvasEl.parentNode.removeChild(canvasEl);
        }
        canvasEl = null;
        ctx = null;

        const oldGarland = document.getElementById('sp-seasonal-garland');
        if (oldGarland) oldGarland.remove();
        const oldSleigh = document.getElementById('sp-santa-sleigh');
        if (oldSleigh) oldSleigh.remove();
        const oldToast = document.getElementById('sp-seasonal-toast');
        if (oldToast) oldToast.remove();

        document.querySelectorAll('.sp-seasonal-corner, .sp-ornament-drop, .sp-seasonal-logo-accent, .sp-seasonal-brand-pill, .sp-seasonal-home-banner').forEach((el) => el.remove());
        document.querySelectorAll('.sp-seasonal-brand-text-col').forEach((col) => {
            const parent = col.parentNode;
            if (!parent) return;
            while (col.firstChild) parent.insertBefore(col.firstChild, col);
            col.remove();
        });
        document.documentElement.removeAttribute('data-sp-season');
        document.documentElement.classList.remove('sp-seasonal-ready');
    }

    const CHRISTMAS_CORNER_SVG = `<svg viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <!-- Ramas de abeto verde pino -->
        <path d="M-4 6C22 10 48 6 74 2" stroke="#15803D" stroke-width="5" stroke-linecap="round"/>
        <path d="M4 -4C8 24 10 50 4 76" stroke="#166534" stroke-width="5" stroke-linecap="round"/>
        <path d="M6 8C24 22 42 36 58 44" stroke="#15803D" stroke-width="4" stroke-linecap="round"/>
        <path d="M12 6C24 14 32 18 44 16" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M8 18C16 28 20 38 18 52" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M36 6C44 12 52 14 62 11" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M18 26C28 24 38 28 46 34" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round"/>
        <!-- Hoja de acebo -->
        <path d="M16 14C24 8 34 10 38 18C30 22 22 22 16 14Z" fill="#166534"/>
        <path d="M14 18C22 24 24 34 16 40C10 32 10 24 14 18Z" fill="#15803D"/>
        <!-- Bayas rojas brillantes -->
        <circle cx="18" cy="18" r="5" fill="#DC2626"/>
        <circle cx="16.5" cy="16.5" r="1.5" fill="#FCA5A5"/>
        <circle cx="27" cy="21" r="4.5" fill="#EF4444"/>
        <circle cx="25.5" cy="19.8" r="1.3" fill="#FCA5A5"/>
        <circle cx="20" cy="27" r="4.2" fill="#B91C1C"/>
        <circle cx="18.8" cy="25.8" r="1.2" fill="#FCA5A5"/>
        <!-- Estrellitas / destellos dorados -->
        <circle cx="48" cy="12" r="2.6" fill="#F59E0B"/>
        <circle cx="38" cy="30" r="2.4" fill="#FBBF24"/>
        <circle cx="12" cy="48" r="2.4" fill="#F59E0B"/>
    </svg>`;

    function renderGarland(season) {
        const garland = document.createElement('div');
        garland.id = 'sp-seasonal-garland';
        garland.className = 'sp-garland-' + season;
        garland.setAttribute('aria-hidden', 'true');

        if (season === 'christmas') {
            const isMobile = window.innerWidth < 640;
            const arches = isMobile ? 4 : 8;
            const totalW = arches * 160;
            const palette = ['#EF4444', '#F59E0B', '#10B981', '#0EA5E9', '#84CC16'];

            let paths = '';
            let bulbs = '';
            let bulbIdx = 0;

            for (let a = 0; a < arches; a++) {
                const x0 = a * 160;
                const xMid = x0 + 80;
                const x1 = x0 + 160;
                paths += `<path d="M${x0} 2 Q${xMid} 24 ${x1} 2" stroke="rgba(15,23,42,0.45)" stroke-width="2" fill="none"/>`;

                // 3 bombillas colgando por cada arco
                const pts = [
                    { x: x0 + 40, y: 11 },
                    { x: xMid, y: 13.5 },
                    { x: x0 + 120, y: 11 }
                ];
                pts.forEach((pt) => {
                    const color = palette[bulbIdx % palette.length];
                    const delayClass = 'd' + ((bulbIdx % 5) + 1);
                    bulbIdx++;
                    bulbs += `
                        <g class="sp-svg-bulb ${delayClass}" style="color:${color}">
                            <rect x="${pt.x - 2.2}" y="${pt.y - 1}" width="4.4" height="4" rx="1" fill="#334155"/>
                            <path d="M${pt.x - 4} ${pt.y + 6} C${pt.x - 4} ${pt.y + 2.5}, ${pt.x + 4} ${pt.y + 2.5}, ${pt.x + 4} ${pt.y + 6} C${pt.x + 4} ${pt.y + 11.5}, ${pt.x + 1.5} ${pt.y + 14}, ${pt.x} ${pt.y + 14.5} C${pt.x - 1.5} ${pt.y + 14}, ${pt.x - 4} ${pt.y + 11.5}, ${pt.x - 4} ${pt.y + 6} Z" fill="${color}"/>
                            <circle cx="${pt.x - 1.2}" cy="${pt.y + 6.5}" r="1.2" fill="rgba(255,255,255,0.85)"/>
                        </g>
                    `;
                });
            }

            garland.innerHTML = `<svg class="sp-garland-svg" viewBox="0 0 ${totalW} 38" preserveAspectRatio="none">${paths}${bulbs}</svg>`;

            // Esquinas discretas de abeto y acebo + 1. Bolas colgantes
            ['left', 'right'].forEach((side) => {
                const corner = document.createElement('div');
                corner.className = 'sp-seasonal-corner sp-corner-' + side;
                corner.setAttribute('aria-hidden', 'true');
                corner.innerHTML = CHRISTMAS_CORNER_SVG;
                document.body.appendChild(corner);

                const ornament = document.createElement('div');
                ornament.className = 'sp-ornament-drop sp-orn-' + side;
                ornament.setAttribute('aria-hidden', 'true');
                ornament.innerHTML = side === 'left' ? ORNAMENT_RUBY_SVG : ORNAMENT_GOLD_SVG;
                document.body.appendChild(ornament);
            });
        }

        document.body.appendChild(garland);
    }

    // Inyecta la tarjeta festiva dentro de la interfaz Home del jugador (.sp-home-top-surface / #content-area)
    function injectPlayerHomeBanner(season) {
        const data = HOME_BANNERS[season];
        if (!data) return;

        // Evitar duplicados
        if (document.querySelector('.sp-seasonal-home-banner')) return;

        const topSurface = document.querySelector('.sp-home-top-surface');
        const contentArea = document.getElementById('content-area');
        if (!topSurface && !contentArea) return;

        const banner = document.createElement('div');
        banner.className = 'sp-seasonal-home-banner banner-' + season;
        banner.innerHTML = `
            <div class="sp-seasonal-home-banner-deco" aria-hidden="true"></div>
            <div class="sp-seasonal-home-banner-left">
                <div class="sp-seasonal-home-banner-icon">${data.icon}</div>
                <div class="sp-seasonal-home-banner-text">
                    <span class="sp-seasonal-home-banner-kicker">${data.kicker}</span>
                    <h4 class="sp-seasonal-home-banner-title">${data.title}</h4>
                    <p class="sp-seasonal-home-banner-sub">${data.sub}</p>
                </div>
            </div>
            <span class="sp-seasonal-home-banner-badge">${data.badge}</span>
        `;

        if (topSurface) {
            const greetingRow = topSurface.querySelector('.sp-greeting-row');
            if (greetingRow && greetingRow.nextSibling) {
                topSurface.insertBefore(banner, greetingRow.nextSibling);
            } else {
                topSurface.insertBefore(banner, topSurface.firstChild);
            }
        } else if (contentArea && contentArea.firstElementChild) {
            contentArea.firstElementChild.insertBefore(banner, contentArea.firstElementChild.firstChild);
        }
    }

    function ensureHomeObserver() {
        if (homeObserver) return;
        const contentArea = document.getElementById('content-area');
        if (!contentArea || typeof MutationObserver !== 'function') return;

        homeObserver = new MutationObserver(() => {
            if (activeSeason === 'off') return;
            if (isUserMuted() && !isPreviewing) return;
            if (currentConfig.header === false) return;
            if (document.querySelector('.sp-home-top-surface') && !document.querySelector('.sp-seasonal-home-banner')) {
                injectPlayerHomeBanner(activeSeason);
            }
        });
        homeObserver.observe(contentArea, { childList: true, subtree: true });
    }
    // 3. Saludo festivo tipo Dynamic Island (1 vez por sesión o al previsualizar)
    function showSeasonalToast(season, forceShow) {
        const message = SEASON_GREETINGS[season];
        if (!message) return;

        const sessionKey = 'sp_seasonal_greeted_' + season;
        if (!forceShow) {
            try {
                if (sessionStorage.getItem(sessionKey) === '1') return;
                sessionStorage.setItem(sessionKey, '1');
            } catch (e) { /* noop */ }
        }

        const existing = document.getElementById('sp-seasonal-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'sp-seasonal-toast';
        toast.setAttribute('role', 'status');
        toast.textContent = message;
        toast.title = 'Toca para cerrar';

        function dismiss() {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 450);
        }
        toast.addEventListener('click', dismiss);
        document.body.appendChild(toast);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => toast.classList.add('visible'));
        });

        clearTimeout(toastTimer);
        toastTimer = setTimeout(dismiss, 5500);
    }

    // 4. Easter Egg: Trineo de Papá Noel cruzando suavemente
    function launchSantaSleigh() {
        if (isPaused || prefersReducedMotion() || activeSeason !== 'christmas') return;
        const old = document.getElementById('sp-santa-sleigh');
        if (old) old.remove();

        const sleigh = document.createElement('div');
        sleigh.id = 'sp-santa-sleigh';
        sleigh.setAttribute('aria-hidden', 'true');
        sleigh.innerHTML = SANTA_SLEIGH_SVG;
        document.body.appendChild(sleigh);

        requestAnimationFrame(() => sleigh.classList.add('flying'));
        setTimeout(() => {
            if (sleigh.parentNode) sleigh.remove();
        }, 8600);
    }

    function scheduleSantaSleigh() {
        if (prefersReducedMotion()) return;
        clearTimeout(sleighStartTimer);
        clearInterval(sleighLoopTimer);
        sleighStartTimer = setTimeout(() => {
            launchSantaSleigh();
            sleighLoopTimer = setInterval(launchSantaSleigh, 52000);
        }, 6000);
    }

    // 2. Chispas mágicas al tocar/hacer clic en la pantalla
    function handlePointerSparkle(e) {
        if (!ctx || !canvasEl || isPaused || activeSeason === 'off' || prefersReducedMotion()) return;
        const now = Date.now();
        if (now - lastSparkleTs < 140) return;
        lastSparkleTs = now;

        const x = e.clientX;
        const y = e.clientY;
        if (typeof x !== 'number' || typeof y !== 'number') return;

        const count = 6;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
            const speed = 1.1 + Math.random() * 1.9;
            touchBursts.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 0.4,
                r: 2.6 + Math.random() * 2.6,
                life: 1,
                decay: 0.028 + Math.random() * 0.015,
                rot: Math.random() * Math.PI,
                hueIdx: i % 3
            });
        }
        if (touchBursts.length > 48) {
            touchBursts.splice(0, touchBursts.length - 48);
        }
    }

    function attachBrandPill(season) {
        const meta = SEASONS_META[season];
        if (!meta || season === 'off') return;
        document.querySelectorAll('.header-brand-title-text').forEach((el) => {
            let textCol = el.parentElement;
            if (!textCol) return;

            // Agrupamos título y píldora estacional en una columna limpia al lado de la pelota
            if (!textCol.classList.contains('sp-seasonal-brand-text-col')) {
                const wrap = document.createElement('div');
                wrap.className = 'sp-seasonal-brand-text-col';
                textCol.insertBefore(wrap, el);
                wrap.appendChild(el);
                textCol = wrap;
            }

            if (textCol.querySelector('.sp-seasonal-brand-pill')) return;
            const pill = document.createElement('span');
            pill.className = 'sp-seasonal-brand-pill pill-' + season;
            pill.textContent = `${meta.emoji} ${meta.name}`;
            textCol.appendChild(pill);
        });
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
            christmas: isMobile ? 34 : 56,
            summer: isMobile ? 18 : 30,
            sant_jordi: isMobile ? 10 : 16,
            sant_joan: isMobile ? 20 : 32,
            halloween: isMobile ? 16 : 26,
            gala: isMobile ? 20 : 34
        };
        const total = counts[season] || 20;
        const arr = [];

        for (let i = 0; i < total; i++) {
            const rnd = Math.random();
            // En Navidad: 45% cristal 6 puntas, 35% copo hielo suave, 20% estrella dorada
            const kind = season === 'christmas'
                ? (rnd < 0.45 ? 'crystal' : (rnd < 0.8 ? 'soft' : 'star'))
                : 'dot';
            arr.push({
                kind,
                x: Math.random() * width,
                y: Math.random() * height,
                r: season === 'christmas'
                    ? (kind === 'crystal' ? 5 + Math.random() * 5.5 : (kind === 'star' ? 3.5 + Math.random() * 3 : 2.2 + Math.random() * 2.8))
                    : (season === 'sant_jordi' ? 3 + Math.random() * 2.5 : 1.8 + Math.random() * 2.4),
                vy: season === 'christmas'
                    ? 0.4 + Math.random() * 0.85
                    : (season === 'sant_jordi'
                        ? 0.45 + Math.random() * 0.6
                        : -(0.24 + Math.random() * 0.55)),
                vx: (Math.random() - 0.5) * 0.4,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.018,
                phase: Math.random() * Math.PI * 2,
                alpha: season === 'christmas' ? 0.55 + Math.random() * 0.35 : 0.4 + Math.random() * 0.48,
                hueIdx: i % 3
            });
        }
        return arr;
    }

    function drawSnowCrystal(context, x, y, radius, rotation, alpha) {
        context.save();
        context.translate(x, y);
        context.rotate(rotation);
        context.strokeStyle = `rgba(14, 165, 233, ${alpha.toFixed(3)})`;
        context.lineWidth = Math.max(1.1, radius * 0.16);
        context.lineCap = 'round';

        for (let b = 0; b < 6; b++) {
            context.rotate(Math.PI / 3);
            context.beginPath();
            context.moveTo(0, 0);
            context.lineTo(0, -radius);
            // Pequeñas ramitas en V del cristal de nieve
            context.moveTo(0, -radius * 0.58);
            context.lineTo(-radius * 0.26, -radius * 0.82);
            context.moveTo(0, -radius * 0.58);
            context.lineTo(radius * 0.26, -radius * 0.82);
            context.stroke();
        }
        context.beginPath();
        context.arc(0, 0, Math.max(1.2, radius * 0.2), 0, Math.PI * 2);
        context.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, alpha + 0.15).toFixed(3)})`;
        context.fill();
        context.restore();
    }

    function drawGoldStar(context, x, y, radius, rotation, alpha) {
        context.save();
        context.translate(x, y);
        context.rotate(rotation);
        context.beginPath();
        for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI) / 2;
            const nextAngle = angle + Math.PI / 4;
            const ox = Math.cos(angle) * radius;
            const oy = Math.sin(angle) * radius;
            const ix = Math.cos(nextAngle) * (radius * 0.32);
            const iy = Math.sin(nextAngle) * (radius * 0.32);
            if (i === 0) context.moveTo(ox, oy);
            else context.lineTo(ox, oy);
            context.lineTo(ix, iy);
        }
        context.closePath();
        context.fillStyle = `rgba(245, 158, 11, ${alpha.toFixed(3)})`;
        context.fill();
        context.restore();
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
                    p.rot += p.vRot;
                    if (p.kind === 'crystal') {
                        drawSnowCrystal(ctx, p.x, p.y, p.r, p.rot, a * 0.82);
                    } else if (p.kind === 'star') {
                        drawGoldStar(ctx, p.x, p.y, p.r, p.rot, a * 0.85);
                    } else {
                        // Copo suave azul glaciar visible sobre blanco y oscuro
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.r + 1.1, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(56, 189, 248, ${(a * 0.42).toFixed(3)})`;
                        ctx.fill();

                        ctx.beginPath();
                        ctx.arc(p.x, p.y, p.r * 0.75, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, a + 0.1).toFixed(3)})`;
                        ctx.fill();
                    }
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

            // 2. Renderizado de chispas táctiles mágicas (0 nodos DOM)
            for (let j = touchBursts.length - 1; j >= 0; j--) {
                const b = touchBursts[j];
                b.x += b.vx;
                b.y += b.vy;
                b.vx *= 0.94;
                b.vy = b.vy * 0.94 + 0.03;
                b.life -= b.decay;
                b.rot += 0.08;

                if (b.life <= 0) {
                    touchBursts.splice(j, 1);
                    continue;
                }

                if (season === 'christmas') {
                    if (b.hueIdx === 0) {
                        drawGoldStar(ctx, b.x, b.y, b.r * 1.25, b.rot, b.life);
                    } else if (b.hueIdx === 1) {
                        drawSnowCrystal(ctx, b.x, b.y, b.r * 1.15, b.rot, b.life * 0.9);
                    } else {
                        ctx.beginPath();
                        ctx.arc(b.x, b.y, b.r * 0.65, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(204, 255, 0, ${b.life.toFixed(3)})`;
                        ctx.fill();
                    }
                } else {
                    drawGoldStar(ctx, b.x, b.y, b.r * 1.1, b.rot, b.life);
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
                document.querySelectorAll('.sp-seasonal-corner, .sp-ornament-drop').forEach((el) => el.remove());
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
            // Banner interno en Inicio ("¡Felices Fiestas en pista!") desactivado:
            // el saludo estacional permanece únicamente en la ticketera/cabecera superior.
        }
        if (effectiveCfg.logo !== false) {
            attachLogoAccents(activeSeason);
            attachBrandPill(activeSeason);
        }
        if (effectiveCfg.particles !== false) {
            startCanvas(activeSeason);
            if (activeSeason === 'christmas') {
                scheduleSantaSleigh();
            }
        }

        // Saludo festivo tipo Dynamic Island
        showSeasonalToast(activeSeason, !!opts.preview);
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
    document.addEventListener('pointerdown', handlePointerSparkle, { passive: true });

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
