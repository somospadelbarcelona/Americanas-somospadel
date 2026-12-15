/**
 * 🎴 PadelFutCard.js — Cartas EA FC 26 / FIFA Ultimate Team PRO de Pádel
 * Módulo interactivo para "MI CARTA OFICIAL" y "COTILLEAR" jugadores en SomosPadel BCN.
 * Silueta escudo SVG esculpida metálica, retrato sin caja (cutout / silueta pádel),
 * tira limpia de 6 atributos, acabados por rareza, tilt 3D, Story 9:16 HD y widgets promo.
 * SomosPadel BCN — 2026
 */
(function () {
    'use strict';

    const CLUB_LOGO_PNG = 'img/logo_neon.png';

    // Coordenadas maestras EA FC 26 (viewBox 0 0 340 480)
    const SHIELD_SVG_OUTER = 'M 170 5 C 138 15, 96 22, 42 26 C 28 27, 20 38, 17 52 C 11 76, 8 104, 10 132 L 18 358 C 20 392, 46 418, 92 436 C 126 449, 154 459, 170 475 C 186 459, 214 449, 248 436 C 294 418, 320 392, 322 358 L 330 132 C 332 104, 329 76, 323 52 C 320 38, 312 27, 298 26 C 244 22, 202 15, 170 5 Z';
    const SHIELD_SVG_INNER = 'M 170 16 C 140 25, 100 32, 48 36 C 37 37, 30 45, 28 57 C 22 80, 19 106, 21 132 L 28 355 C 30 385, 54 409, 97 426 C 129 438, 155 448, 170 462 C 185 448, 211 438, 243 426 C 286 409, 310 385, 312 355 L 319 132 C 321 106, 318 80, 312 57 C 310 45, 303 37, 292 36 C 240 32, 200 25, 170 16 Z';

    // Aproximación poligonal suave para recortar overlays CSS exactamente dentro del escudo SVG
    const SHIELD_CLIP_POLYGON = 'polygon(50% 1%, 36% 3.5%, 12.4% 5.4%, 6.8% 7.8%, 5% 11%, 3% 21%, 3% 28%, 5.3% 74.5%, 8% 81%, 15% 86.5%, 27% 90.8%, 42% 94.6%, 50% 99%, 58% 94.6%, 73% 90.8%, 85% 86.5%, 92% 81%, 94.7% 74.5%, 97% 28%, 97% 21%, 95% 11%, 93.2% 7.8%, 87.6% 5.4%, 64% 3.5%)';

    let _svgUidCounter = 0;

    const CARD_THEMES = {
        icon: {
            key: 'icon',
            label: 'ICON LEYENDA',
            shortLabel: 'ICON',
            tierBadge: 'ICON LEYENDA',
            isLightFace: true,
            faceStops: ['#FAF6EB', '#E7D9B8', '#C7B07F'],
            borderStops: ['#FFFDF5', '#D4A537', '#9A7118'],
            borderGradient: 'linear-gradient(135deg, #FFFDF5 0%, #D4A537 52%, #9A7118 100%)',
            innerBg: 'radial-gradient(circle at 66% 26%, rgba(255,255,255,0.65) 0%, rgba(231,217,184,0.2) 48%, rgba(199,176,127,0.1) 100%)',
            bodyGradTop: '#FAF6EB',
            bodyGradMid: '#E7D9B8',
            bodyGradBot: '#C7B07F',
            textPrimary: '#1F180A',
            textMuted: '#56431E',
            labelColor: '#56431E',
            accent: '#9A7118',
            accentText: '#1F180A',
            accentSecondary: '#D4A537',
            bannerAccent: '#FDE68A',
            filigreeColor: 'rgba(154, 113, 24, 0.55)',
            dividerColor: 'rgba(120, 86, 18, 0.42)',
            beamColor: 'rgba(255, 255, 255, 0.34)',
            photoGlow: 'rgba(255, 255, 255, 0.65)',
            glowShadow: 'rgba(212, 165, 55, 0.36)',
            silhouetteTop: '#4A3918',
            silhouetteBot: '#1F180A',
            silhouetteRim: 'rgba(255, 248, 224, 0.72)',
            ovrGradient: 'linear-gradient(180deg, #2D220D 0%, #1F180A 100%)',
            canvasStops: ['#FFFDF5', '#D4A537', '#9A7118']
        },
        toty: {
            key: 'toty',
            label: 'TOTY VOLT',
            shortLabel: 'TOTY',
            tierBadge: 'TOTY VOLT',
            isLightFace: false,
            faceStops: ['#0B1F4D', '#071330', '#040A1C'],
            borderStops: ['#FDE047', '#CCFF00', '#38BDF8'],
            borderGradient: 'linear-gradient(135deg, #FDE047 0%, #CCFF00 50%, #38BDF8 100%)',
            innerBg: 'radial-gradient(circle at 66% 26%, rgba(56,189,248,0.28) 0%, rgba(204,255,0,0.08) 42%, #040A1C 84%)',
            bodyGradTop: '#0B1F4D',
            bodyGradMid: '#071330',
            bodyGradBot: '#040A1C',
            textPrimary: '#FFFFFF',
            textMuted: '#BAE6FD',
            labelColor: '#93C5FD',
            accent: '#CCFF00',
            accentText: '#040A1C',
            accentSecondary: '#38BDF8',
            bannerAccent: '#CCFF00',
            filigreeColor: 'rgba(204, 255, 0, 0.62)',
            dividerColor: 'rgba(204, 255, 0, 0.48)',
            beamColor: 'rgba(56, 189, 248, 0.18)',
            photoGlow: 'rgba(56, 189, 248, 0.42)',
            glowShadow: 'rgba(204, 255, 0, 0.28)',
            silhouetteTop: '#264E96',
            silhouetteBot: '#091533',
            silhouetteRim: 'rgba(204, 255, 0, 0.78)',
            ovrGradient: 'linear-gradient(180deg, #FFFFFF 0%, #CCFF00 100%)',
            canvasStops: ['#FDE047', '#CCFF00', '#38BDF8']
        },
        gold: {
            key: 'gold',
            label: 'GOLD RARE',
            shortLabel: 'GOLD',
            tierBadge: 'GOLD RARE',
            isLightFace: true,
            faceStops: ['#F7E39C', '#D9AE43', '#9A6E1C'],
            borderStops: ['#FFF7CC', '#E6B83A', '#8C5E10'],
            borderGradient: 'linear-gradient(135deg, #FFF7CC 0%, #E6B83A 50%, #8C5E10 100%)',
            innerBg: 'radial-gradient(circle at 66% 26%, rgba(255,250,210,0.45) 0%, rgba(217,174,67,0.18) 46%, rgba(154,110,28,0.12) 100%)',
            bodyGradTop: '#F7E39C',
            bodyGradMid: '#D9AE43',
            bodyGradBot: '#9A6E1C',
            textPrimary: '#1D1405',
            textMuted: '#4A340B',
            labelColor: '#4A340B',
            accent: '#5E3E07',
            accentText: '#FFFBEB',
            accentSecondary: '#FFF7CC',
            bannerAccent: '#FACC15',
            filigreeColor: 'rgba(255, 248, 205, 0.72)',
            dividerColor: 'rgba(74, 52, 11, 0.45)',
            beamColor: 'rgba(255, 248, 205, 0.28)',
            photoGlow: 'rgba(255, 248, 205, 0.56)',
            glowShadow: 'rgba(230, 184, 58, 0.36)',
            silhouetteTop: '#4B3309',
            silhouetteBot: '#1D1405',
            silhouetteRim: 'rgba(255, 247, 204, 0.78)',
            ovrGradient: 'linear-gradient(180deg, #2D1E06 0%, #1D1405 100%)',
            canvasStops: ['#FFF7CC', '#E6B83A', '#8C5E10']
        },
        silver: {
            key: 'silver',
            label: 'SILVER PRO',
            shortLabel: 'SILVER',
            tierBadge: 'SILVER PRO',
            isLightFace: true,
            faceStops: ['#F1F5F9', '#CBD5E1', '#8A99AC'],
            borderStops: ['#FFFFFF', '#94A3B8', '#475569'],
            borderGradient: 'linear-gradient(135deg, #FFFFFF 0%, #94A3B8 52%, #475569 100%)',
            innerBg: 'radial-gradient(circle at 66% 26%, rgba(255,255,255,0.55) 0%, rgba(203,213,225,0.2) 48%, rgba(138,153,172,0.1) 100%)',
            bodyGradTop: '#F1F5F9',
            bodyGradMid: '#CBD5E1',
            bodyGradBot: '#8A99AC',
            textPrimary: '#0F172A',
            textMuted: '#334155',
            labelColor: '#334155',
            accent: '#1E293B',
            accentText: '#F8FAFC',
            accentSecondary: '#38BDF8',
            bannerAccent: '#E2E8F0',
            filigreeColor: 'rgba(255, 255, 255, 0.78)',
            dividerColor: 'rgba(51, 65, 85, 0.40)',
            beamColor: 'rgba(255, 255, 255, 0.34)',
            photoGlow: 'rgba(255, 255, 255, 0.60)',
            glowShadow: 'rgba(148, 163, 184, 0.34)',
            silhouetteTop: '#334155',
            silhouetteBot: '#0F172A',
            silhouetteRim: 'rgba(255, 255, 255, 0.80)',
            ovrGradient: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
            canvasStops: ['#FFFFFF', '#94A3B8', '#475569']
        },
        bronze: {
            key: 'bronze',
            label: 'RISING BRONZE',
            shortLabel: 'BRONZE',
            tierBadge: 'RISING BRONZE',
            isLightFace: true,
            faceStops: ['#EBC098', '#B97647', '#7A4623'],
            borderStops: ['#FFDFC2', '#C2763E', '#6B3414'],
            borderGradient: 'linear-gradient(135deg, #FFDFC2 0%, #C2763E 52%, #6B3414 100%)',
            innerBg: 'radial-gradient(circle at 66% 26%, rgba(255,223,194,0.45) 0%, rgba(185,118,71,0.18) 48%, rgba(122,70,35,0.12) 100%)',
            bodyGradTop: '#EBC098',
            bodyGradMid: '#B97647',
            bodyGradBot: '#7A4623',
            textPrimary: '#200F05',
            textMuted: '#532A12',
            labelColor: '#532A12',
            accent: '#532A12',
            accentText: '#FFF7ED',
            accentSecondary: '#FDBA74',
            bannerAccent: '#FDBA74',
            filigreeColor: 'rgba(255, 223, 194, 0.65)',
            dividerColor: 'rgba(83, 42, 18, 0.44)',
            beamColor: 'rgba(255, 223, 194, 0.24)',
            photoGlow: 'rgba(255, 223, 194, 0.48)',
            glowShadow: 'rgba(194, 118, 62, 0.34)',
            silhouetteTop: '#4A240E',
            silhouetteBot: '#200F05',
            silhouetteRim: 'rgba(255, 223, 194, 0.72)',
            ovrGradient: 'linear-gradient(180deg, #351908 0%, #200F05 100%)',
            canvasStops: ['#FFDFC2', '#C2763E', '#6B3414']
        },
        entreno: {
            key: 'entreno',
            label: 'ACADEMY PRO',
            shortLabel: 'ACADEMY',
            tierBadge: 'ACADEMY PRO',
            isLightFace: false,
            faceStops: ['#1D0B38', '#0E0720', '#080412'],
            borderStops: ['#FF2A85', '#A855F7', '#00E5FF'],
            borderGradient: 'linear-gradient(135deg, #FF2A85 0%, #A855F7 50%, #00E5FF 100%)',
            innerBg: 'radial-gradient(circle at 66% 26%, rgba(255,42,133,0.28) 0%, rgba(0,229,255,0.12) 44%, #080412 84%)',
            bodyGradTop: '#1D0B38',
            bodyGradMid: '#0E0720',
            bodyGradBot: '#080412',
            textPrimary: '#FFFFFF',
            textMuted: '#FBCFE8',
            labelColor: '#F9A8D4',
            accent: '#FF4DA6',
            accentText: '#FFFFFF',
            accentSecondary: '#00E5FF',
            bannerAccent: '#FF4DA6',
            filigreeColor: 'rgba(0, 229, 255, 0.56)',
            dividerColor: 'rgba(255, 77, 166, 0.48)',
            beamColor: 'rgba(255, 42, 133, 0.18)',
            photoGlow: 'rgba(255, 42, 133, 0.40)',
            glowShadow: 'rgba(255, 42, 133, 0.34)',
            silhouetteTop: '#4C1D95',
            silhouetteBot: '#120729',
            silhouetteRim: 'rgba(0, 229, 255, 0.78)',
            ovrGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FF66B3 100%)',
            canvasStops: ['#FF2A85', '#A855F7', '#00E5FF']
        }
    };

    const PLAYSTYLE_MAP = {
        REM: { code: 'REMATE+', label: 'CAÑONERO', icon: '⚡' },
        VOL: { code: 'VOLEA+', label: 'REDEADOR', icon: '🎯' },
        DEF: { code: 'MURO+', label: 'MURO', icon: '🛡️' },
        FIS: { code: 'MOTOR+', label: 'PULMÓN', icon: '🔥' },
        TAC: { code: 'IQ+', label: 'ESTRATEGA', icon: '🧠' },
        CLU: { code: 'CLUTCH+', label: 'DECISIVO', icon: '💎' }
    };

    function _escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    const PadelFutCard = {
        currentTab: 'card',
        currentData: null,
        selectedTheme: 'auto',
        _lastRawInput: null,

        /**
         * Resuelve el usuario actualmente conectado en la app
         */
        _resolveCurrentUser() {
            if (typeof window === 'undefined') return null;
            return (window.Store && typeof window.Store.getState === 'function' && window.Store.getState('currentUser')) ||
                window.currentUser ||
                (window.EventsController && window.EventsController.state && window.EventsController.state.currentUser) ||
                (window.ChatView && typeof window.ChatView.getCurrentUser === 'function' && window.ChatView.getCurrentUser()) ||
                null;
        },

        /**
         * Inyecta estilos CSS globales para la silueta escudo 3D, reflejos holográficos y retrato sin bordes
         */
        _ensureStyles() {
            if (typeof document === 'undefined' || document.getElementById('padel-fut-card-pro-styles')) return;
            const style = document.createElement('style');
            style.id = 'padel-fut-card-pro-styles';
            style.textContent = `
                @keyframes spFutHoloSweep {
                    0% { transform: translateX(-150%) rotate(22deg); opacity: 0; }
                    15% { opacity: 0.72; }
                    45% { transform: translateX(170%) rotate(22deg); opacity: 0; }
                    100% { transform: translateX(170%) rotate(22deg); opacity: 0; }
                }
                @keyframes spFutCardReveal {
                    0% { opacity: 0; transform: scale(0.92) translateY(8px); }
                    100% { opacity: 1; transform: scale(1) translateY(0); }
                }
                .sp-fut-stage {
                    width: 100%;
                    display: flex;
                    justify-content: center;
                    perspective: 1100px;
                    padding: 4px 0 6px;
                    box-sizing: border-box;
                }
                .sp-fut-shield-wrap {
                    width: min(312px, 100%);
                    aspect-ratio: 340 / 480;
                    position: relative;
                    transform-style: preserve-3d;
                    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
                    transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
                    animation: spFutCardReveal 0.38s cubic-bezier(0.16, 1, 0.3, 1) both;
                    touch-action: pan-y;
                    user-select: none;
                    -webkit-user-select: none;
                }
                .sp-fut-shield-wrap.is-tilting {
                    transition: transform 0.06s linear;
                }
                .sp-fut-svg-frame {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    display: block;
                    pointer-events: none;
                    z-index: 1;
                }
                .sp-fut-fx-layer {
                    position: absolute;
                    inset: 0;
                    clip-path: ${SHIELD_CLIP_POLYGON};
                    -webkit-clip-path: ${SHIELD_CLIP_POLYGON};
                    overflow: hidden;
                    pointer-events: none;
                    z-index: 2;
                }
                .sp-fut-holo-sweep {
                    position: absolute;
                    top: -30%;
                    left: -45%;
                    width: 52%;
                    height: 165%;
                    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 45%, rgba(255,255,255,0.44) 50%, rgba(255,255,255,0.12) 55%, transparent 100%);
                    pointer-events: none;
                    animation: spFutHoloSweep 4.8s ease-in-out infinite;
                }
                .sp-fut-specular {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    background: radial-gradient(circle at var(--gx, 50%) var(--gy, 28%), rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.05) 30%, transparent 60%);
                    mix-blend-mode: screen;
                }
                .sp-fut-cutout-img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: center top;
                    display: block;
                    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 66%, transparent 98%), radial-gradient(ellipse 84% 92% at 50% 42%, #000 68%, transparent 100%);
                    mask-image: linear-gradient(to bottom, #000 0%, #000 66%, transparent 98%), radial-gradient(ellipse 84% 92% at 50% 42%, #000 68%, transparent 100%);
                    -webkit-mask-composite: source-in;
                    mask-composite: intersect;
                }
                .sp-fut-theme-chip {
                    border: 1.5px solid #e2e8f0;
                    background: #f8fafc;
                    color: #475569;
                    border-radius: 999px;
                    padding: 5px 10px;
                    font-size: 0.64rem;
                    font-weight: 900;
                    letter-spacing: 0.3px;
                    cursor: pointer;
                    transition: all 0.18s ease;
                    white-space: nowrap;
                    font-family: 'Outfit', sans-serif;
                }
                .sp-fut-theme-chip.active {
                    background: #0f172a;
                    color: #CCFF00;
                    border-color: #0f172a;
                    box-shadow: 0 3px 10px rgba(15, 23, 42, 0.2);
                }
                .sp-fut-mini-shield {
                    position: relative;
                    flex-shrink: 0;
                    user-select: none;
                    -webkit-user-select: none;
                }
                @media (prefers-reduced-motion: reduce) {
                    .sp-fut-holo-sweep { animation: none !important; opacity: 0.12 !important; }
                    .sp-fut-shield-wrap { animation: none !important; transition: none !important; transform: none !important; }
                }
            `;
            document.head.appendChild(style);
        },

        /**
         * Genera el SVG vectorial del escudo metálico esculpido estilo EA FC 26
         */
        _buildSvgShieldFrame(theme, uid, options = {}) {
            const t = theme || CARD_THEMES.gold;
            const isMini = Boolean(options.mini);
            const faceStops = t.faceStops || [t.bodyGradTop, t.bodyGradMid, t.bodyGradBot];
            const borderStops = t.borderStops || faceStops;
            const strokeW = isMini ? '13' : '10';
            const innerStrokeW = isMini ? '2.2' : '1.5';

            return `
                <svg class="sp-fut-svg-frame" viewBox="0 0 340 480" preserveAspectRatio="none" aria-hidden="true">
                    <defs>
                        <clipPath id="${uid}_clip">
                            <path d="${SHIELD_SVG_OUTER}" />
                        </clipPath>
                        <linearGradient id="${uid}_face" x1="12%" y1="0%" x2="88%" y2="100%">
                            <stop offset="0%" stop-color="${faceStops[0]}" />
                            <stop offset="52%" stop-color="${faceStops[1]}" />
                            <stop offset="100%" stop-color="${faceStops[2]}" />
                        </linearGradient>
                        <linearGradient id="${uid}_bevel" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="${borderStops[0]}" />
                            <stop offset="48%" stop-color="${borderStops[1]}" />
                            <stop offset="100%" stop-color="${borderStops[2]}" />
                        </linearGradient>
                        <radialGradient id="${uid}_spot" cx="62%" cy="30%" r="44%">
                            <stop offset="0%" stop-color="${t.photoGlow}" />
                            <stop offset="58%" stop-color="${t.beamColor}" />
                            <stop offset="100%" stop-color="rgba(0,0,0,0)" />
                        </radialGradient>
                        <linearGradient id="${uid}_foil1" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="${t.beamColor}" stop-opacity="0" />
                            <stop offset="50%" stop-color="${t.beamColor}" stop-opacity="0.9" />
                            <stop offset="100%" stop-color="${t.beamColor}" stop-opacity="0" />
                        </linearGradient>
                        <linearGradient id="${uid}_div" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="${t.dividerColor}" stop-opacity="0" />
                            <stop offset="18%" stop-color="${t.dividerColor}" stop-opacity="1" />
                            <stop offset="82%" stop-color="${t.dividerColor}" stop-opacity="1" />
                            <stop offset="100%" stop-color="${t.dividerColor}" stop-opacity="0" />
                        </linearGradient>
                    </defs>

                    <g clip-path="url(#${uid}_clip)">
                        <rect x="0" y="0" width="340" height="480" fill="url(#${uid}_face)" />
                        <polygon points="0,78 340,22 340,145 0,210" fill="url(#${uid}_foil1)" opacity="0.55" />
                        <polygon points="0,255 340,175 340,275 0,348" fill="url(#${uid}_foil1)" opacity="0.38" />
                        <polygon points="170,18 332,125 170,285 8,125" fill="${t.beamColor}" opacity="0.24" />
                        <ellipse cx="212" cy="148" rx="140" ry="132" fill="url(#${uid}_spot)" />
                        ${!isMini ? `
                            <line x1="28" y1="264" x2="312" y2="264" stroke="url(#${uid}_div)" stroke-width="1.6" />
                            <line x1="36" y1="316" x2="304" y2="316" stroke="url(#${uid}_div)" stroke-width="1.3" />
                        ` : `
                            <line x1="34" y1="274" x2="306" y2="274" stroke="url(#${uid}_div)" stroke-width="2.4" />
                        `}
                    </g>

                    <!-- Bisel metálico exterior + doble línea interior -->
                    <path d="${SHIELD_SVG_OUTER}" fill="none" stroke="url(#${uid}_bevel)" stroke-width="${strokeW}" stroke-linejoin="round" />
                    <path d="${SHIELD_SVG_INNER}" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="${Number(innerStrokeW) + 1.2}" stroke-linejoin="round" />
                    <path d="${SHIELD_SVG_INNER}" fill="none" stroke="${t.filigreeColor}" stroke-width="${innerStrokeW}" stroke-linejoin="round" />

                    <!-- Ornamento diamante en la corona superior -->
                    <polygon points="170,16 177,23 170,30 163,23" fill="${t.filigreeColor}" />
                </svg>
            `;
        },

        /**
         * Silueta atlética de jugador de pádel + pala (sin cajas ni fondo blanco)
         */
        _buildPadelSilhouetteSvg(theme, uid, compact = false) {
            const t = theme || CARD_THEMES.gold;
            const rimW = compact ? '2.2' : '1.45';
            const holes = compact
                ? `
                    <circle cx="151" cy="54" r="2.2" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="162" cy="54" r="2.2" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="156.5" cy="64" r="2.2" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="167" cy="65" r="2.2" fill="${t.silhouetteRim}" opacity="0.55" />
                `
                : `
                    <circle cx="148" cy="49" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="158" cy="47" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="167" cy="51" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="145" cy="59" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="155" cy="57" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="165" cy="60" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="152" cy="67" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                    <circle cx="162" cy="69" r="1.9" fill="${t.silhouetteRim}" opacity="0.55" />
                `;

            return `
                <svg viewBox="0 0 200 220" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" style="display: block; overflow: visible;" aria-hidden="true">
                    <defs>
                        <linearGradient id="${uid}_sil_body" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stop-color="${t.silhouetteTop}" stop-opacity="0.96" />
                            <stop offset="72%" stop-color="${t.silhouetteBot}" stop-opacity="0.95" />
                            <stop offset="92%" stop-color="${t.silhouetteBot}" stop-opacity="0.48" />
                            <stop offset="100%" stop-color="${t.silhouetteBot}" stop-opacity="0" />
                        </linearGradient>
                        <linearGradient id="${uid}_sil_racket" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="${t.silhouetteTop}" stop-opacity="0.9" />
                            <stop offset="100%" stop-color="${t.silhouetteBot}" stop-opacity="0.88" />
                        </linearGradient>
                    </defs>

                    <!-- Pala de pádel en diagonal detrás del hombro derecho -->
                    <g opacity="0.94">
                        <ellipse cx="156" cy="58" rx="28" ry="34" transform="rotate(24 156 58)" fill="url(#${uid}_sil_racket)" stroke="${t.silhouetteRim}" stroke-width="${rimW}" />
                        <path d="M 142 89 L 132 114 L 142 118 L 154 94 Z" fill="url(#${uid}_sil_racket)" stroke="${t.silhouetteRim}" stroke-width="1" />
                        ${holes}
                    </g>

                    <!-- Busto atlético del jugador con fade inferior sin bordes -->
                    <path d="
                        M 94 24
                        C 110 24, 121 36, 120 55
                        C 120 68, 113 78, 108 83
                        L 109 95
                        C 128 101, 152 110, 165 130
                        C 174 144, 179 178, 181 218
                        L 15 218
                        C 17 178, 22 144, 31 130
                        C 44 110, 68 101, 83 95
                        L 84 83
                        C 79 78, 72 68, 72 55
                        C 71 36, 80 24, 94 24 Z
                    " fill="url(#${uid}_sil_body)" stroke="${t.silhouetteRim}" stroke-width="${rimW}" stroke-linejoin="round" />

                    <!-- Detalle de cuello deportivo / dorsal -->
                    <path d="M 79 101 Q 96 116 113 101" fill="none" stroke="${t.silhouetteRim}" stroke-width="1.2" opacity="0.55" />
                    <path d="M 48 134 Q 96 154 146 134" fill="none" stroke="${t.silhouetteRim}" stroke-width="0.9" opacity="0.28" />
                </svg>
            `;
        },

        /**
         * Fallback seguro cuando una foto externa falla al cargar
         */
        _handlePhotoError(imgEl, themeKey, compact = false) {
            if (!imgEl || !imgEl.parentElement) return;
            const theme = CARD_THEMES[themeKey] || CARD_THEMES.gold;
            const uid = `spfut_${++_svgUidCounter}`;
            imgEl.parentElement.innerHTML = this._buildPadelSilhouetteSvg(theme, uid, Boolean(compact));
        },

        /**
         * Calcula o completa los datos del jugador para su carta FUT y perfil
         * @param {Object} rawData
         * @returns {Object} FutData completada
         */
        calculateCardData(rawData = {}) {
            const hasExplicitSubject = Boolean(
                rawData && (
                    rawData.user ||
                    rawData.id ||
                    rawData.uid ||
                    rawData.userId ||
                    rawData.name ||
                    rawData.displayName
                )
            );
            const fallbackUser = hasExplicitSubject ? null : this._resolveCurrentUser();
            const resolvedRaw = hasExplicitSubject ? rawData : (fallbackUser ? { user: fallbackUser, ...(rawData || {}) } : (rawData || {}));

            const user = resolvedRaw.user || resolvedRaw || {};
            const storeStats = (typeof window !== 'undefined' && window.Store && window.Store.getState('playerStats')?.stats) || {};
            const stats = resolvedRaw.stats || storeStats || {};

            const rawName = (user.name || user.displayName || 'Jugador SomosPadel').trim();
            const level = parseFloat(user.level || user.nivel || user.self_rate_level || 3.5) || 3.5;
            const photoUrl = user.photo_url || user.photoURL || user.avatar || CLUB_LOGO_PNG;
            const userId = user.id || user.uid || user.userId || resolvedRaw.id || resolvedRaw.uid || resolvedRaw.userId || '';
            const team = (Array.isArray(user.team_somospadel) && user.team_somospadel.length > 0)
                ? user.team_somospadel[0]
                : (user.team || 'SomosPadel BCN');

            const lowerPhoto = String(photoUrl || '').toLowerCase().trim();
            const hasCustomPhoto = Boolean(
                lowerPhoto &&
                !lowerPhoto.includes('logo_somospadel') &&
                !lowerPhoto.includes('logo-oficial-somospadel') &&
                !lowerPhoto.includes('logo_neon') &&
                !lowerPhoto.includes('official_ball_logo') &&
                !lowerPhoto.includes('ball.png') &&
                !lowerPhoto.includes('badge_somospadel') &&
                !lowerPhoto.includes('default-avatar')
            );

            // Posición: Drive (DRV), Revés (REV) o Polivalente (POL)
            const posRaw = String(user.position || user.preferred_side || user.posicion || 'drive').toLowerCase();
            let position = 'DRV';
            let positionFull = 'Drive (Derecha)';
            if (posRaw.includes('rev') || posRaw.includes('izq') || posRaw.includes('left')) {
                position = 'REV';
                positionFull = 'Revés (Izquierda)';
            } else if (posRaw.includes('poli') || posRaw.includes('ambos')) {
                position = 'POL';
                positionFull = 'Polivalente (Ambos lados)';
            }

            // Win rate y partidos (prioridad: stats reales -> user -> estimación conservadora)
            const hasExplicitMatches = stats.totalMatches !== undefined || stats.matches !== undefined || user.matches_played !== undefined || user.total_matches !== undefined;
            const matchesCount = stats.totalMatches !== undefined
                ? Number(stats.totalMatches)
                : (stats.matches !== undefined
                    ? Number(stats.matches)
                    : ((stats.won !== undefined || stats.wins !== undefined)
                        ? Number(stats.won ?? stats.wins ?? 0) + Number(stats.lost ?? stats.losses ?? 0)
                        : Number(user.matches_played || user.total_matches || 0)));

            const winsCount = stats.wins !== undefined
                ? Number(stats.wins)
                : (stats.won !== undefined
                    ? Number(stats.won)
                    : (user.wins !== undefined ? Number(user.wins) : Math.round(matchesCount * 0.55)));

            let winRate = 55;
            if (stats.winRate !== undefined && (matchesCount > 0 || hasExplicitMatches)) {
                winRate = Math.round(Number(stats.winRate) || 0);
            } else if (user.win_rate !== undefined) {
                winRate = Math.round(Number(user.win_rate) || 0);
            } else if (matchesCount > 0) {
                winRate = Math.round((winsCount / Math.max(1, matchesCount)) * 100);
            }
            winRate = Math.max(0, Math.min(100, winRate));

            // Cálculo del OVR (Overall Rating entre 60 y 99)
            const baseOvrFromLevel = Math.round(42 + (level * 10.2));
            const wrBonus = Math.round((winRate - 50) * 0.12);
            const ovr = Math.min(99, Math.max(60, baseOvrFromLevel + wrBonus));

            // Rareza automática según OVR
            let autoThemeKey = 'bronze';
            if (ovr >= 90) autoThemeKey = 'icon';
            else if (ovr >= 84) autoThemeKey = 'toty';
            else if (ovr >= 77) autoThemeKey = 'gold';
            else if (ovr >= 70) autoThemeKey = 'silver';

            const requestedTheme = resolvedRaw.themeOverride || (this.selectedTheme && this.selectedTheme !== 'auto' ? this.selectedTheme : null);
            const activeThemeKey = (requestedTheme && CARD_THEMES[requestedTheme]) ? requestedTheme : autoThemeKey;
            const theme = CARD_THEMES[activeThemeKey] || CARD_THEMES.gold;

            // 6 Atributos Clave: REM, VOL, DEF, FIS, TAC, CLU
            const seed = (rawName.length * 7 + Math.round(level * 10)) % 10;
            const variance = (offset) => Math.min(99, Math.max(52, Math.round(ovr + ((seed + offset) % 9) - 4)));

            let rem = variance(1);
            let vol = variance(3);
            let def = variance(5);
            let fis = variance(7);
            let tac = variance(2);
            let clu = variance(4);

            if (position === 'REV') {
                rem = Math.min(99, rem + 4);
                vol = Math.min(99, vol + 3);
                def = Math.max(55, def - 2);
            } else if (position === 'DRV') {
                def = Math.min(99, def + 4);
                tac = Math.min(99, tac + 3);
                rem = Math.max(55, rem - 2);
            } else {
                tac = Math.min(99, tac + 2);
                clu = Math.min(99, clu + 2);
            }

            const attributes = { REM: rem, VOL: vol, DEF: def, FIS: fis, TAC: tac, CLU: clu };

            // PlayStyle+ basado en el atributo más alto
            let topAttrKey = 'CLU';
            let topAttrVal = -1;
            Object.keys(attributes).forEach((k) => {
                if (attributes[k] >= topAttrVal) {
                    topAttrVal = attributes[k];
                    topAttrKey = k;
                }
            });
            const playStyle = PLAYSTYLE_MAP[topAttrKey] || PLAYSTYLE_MAP.CLU;

            const upperName = rawName.toUpperCase();
            const firstName = rawName.split(/\s+/)[0] || 'Jugador';
            const nameFontSize = upperName.length > 18 ? '0.94rem' : (upperName.length > 14 ? '1.10rem' : '1.24rem');

            const streakRaw = stats.streakText || (user.streak > 0 ? `🔥 ${user.streak}V` : '');

            return {
                userId,
                name: upperName,
                displayName: rawName,
                firstName,
                nameFontSize,
                level: level.toFixed(2),
                ovr,
                position,
                positionFull,
                team,
                photoUrl,
                hasCustomPhoto,
                winRate,
                matchesCount,
                streakText: streakRaw,
                autoThemeKey,
                themeKey: activeThemeKey,
                theme,
                cardTier: theme.tierBadge,
                tierColor: theme.accent,
                tierBorder: theme.borderGradient,
                glowColor: theme.glowShadow,
                playStyle,
                topAttrKey,
                attributes
            };
        },

        /**
         * Genera el HTML interno de la Carta EA FC 26 Shield 3D
         */
        _buildShieldCardHtml(data) {
            const t = data.theme || CARD_THEMES.gold;
            const uid = `spfut_${++_svgUidCounter}`;
            const safeName = _escapeHtml(data.name);
            const safePhoto = _escapeHtml(data.photoUrl);

            const attrsAll = [
                { k: 'REM', v: data.attributes.REM },
                { k: 'VOL', v: data.attributes.VOL },
                { k: 'DEF', v: data.attributes.DEF },
                { k: 'FIS', v: data.attributes.FIS },
                { k: 'TAC', v: data.attributes.TAC },
                { k: 'CLU', v: data.attributes.CLU }
            ];

            const psPillBg = t.isLightFace ? 'rgba(29, 20, 5, 0.10)' : 'rgba(255, 255, 255, 0.10)';
            const psPillBorder = t.isLightFace ? 'rgba(29, 20, 5, 0.24)' : t.dividerColor;
            const textShadow = t.isLightFace
                ? '0 1px 0 rgba(255,255,255,0.38)'
                : '0 2px 10px rgba(0,0,0,0.65)';

            const renderStatCol = (item) => {
                const isTop = item.k === data.topAttrKey;
                const valColor = isTop && !t.isLightFace ? t.accent : t.textPrimary;
                return `
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 1px;">
                        <span style="font-size: 0.56rem; font-weight: 900; color: ${t.labelColor}; letter-spacing: 0.45px; line-height: 1.05;">${item.k}</span>
                        <span style="font-size: 1.16rem; font-weight: 950; color: ${valColor}; line-height: 1.05; font-variant-numeric: tabular-nums; text-shadow: ${textShadow};">${item.v}</span>
                        <span style="width: 14px; height: 2px; border-radius: 99px; background: ${isTop ? t.accent : 'transparent'}; margin-top: 1px;"></span>
                    </div>
                `;
            };

            const portraitMarkup = data.hasCustomPhoto
                ? `<img src="${safePhoto}" alt="${safeName}" class="sp-fut-cutout-img" onerror="window.PadelFutCard && window.PadelFutCard._handlePhotoError(this, '${t.key}', false)">`
                : this._buildPadelSilhouetteSvg(t, `${uid}_sil`, false);

            return `
                <div class="sp-fut-stage">
                    <div id="padel-fut-card-element" class="sp-fut-shield-wrap" style="filter: drop-shadow(0 18px 26px ${t.glowShadow});">
                        ${this._buildSvgShieldFrame(t, uid)}

                        <div class="sp-fut-fx-layer">
                            <div class="sp-fut-specular"></div>
                            <div class="sp-fut-holo-sweep"></div>
                        </div>

                        <!-- CONTENIDO EA FC 26 -->
                        <div style="
                            position: relative; z-index: 4;
                            width: 100%; height: 100%;
                            padding: 20px 18px 22px;
                            box-sizing: border-box;
                            display: flex; flex-direction: column; justify-content: space-between;
                        ">
                            <!-- ZONA SUPERIOR: OVR/POS (Izq) + RETRATO SIN CAJA (Der) -->
                            <div style="display: flex; align-items: flex-end; justify-content: space-between; height: 214px; padding: 2px 4px 0;">
                                <!-- Columna izquierda: OVR, Posición, Divisor, PlayStyle+ -->
                                <div style="
                                    display: flex; flex-direction: column; align-items: center;
                                    width: 74px; flex-shrink: 0; align-self: flex-start; padding-top: 10px;
                                ">
                                    <div style="
                                        font-size: 2.68rem; font-weight: 950; line-height: 0.86;
                                        letter-spacing: -1.5px; font-variant-numeric: tabular-nums;
                                        color: ${t.textPrimary}; text-shadow: ${textShadow};
                                    ">${data.ovr}</div>
                                    <div style="
                                        font-size: 0.90rem; font-weight: 950; color: ${t.textPrimary};
                                        text-transform: uppercase; letter-spacing: 1.4px; margin-top: 4px;
                                        text-shadow: ${textShadow};
                                    ">${data.position}</div>
                                    <div style="width: 26px; height: 1.5px; background: ${t.dividerColor}; margin: 7px 0; border-radius: 2px;"></div>
                                    <div title="PlayStyle+ destacado: ${data.playStyle.label}" style="
                                        padding: 3px 6px; border-radius: 7px;
                                        background: ${psPillBg}; border: 1px solid ${psPillBorder};
                                        color: ${t.isLightFace ? t.textPrimary : t.accent};
                                        font-size: 0.48rem; font-weight: 950; letter-spacing: 0.35px;
                                        white-space: nowrap;
                                    ">${data.playStyle.icon} ${data.playStyle.code}</div>
                                    ${data.streakText && data.streakText !== '—' ? `
                                        <div style="
                                            margin-top: 5px; padding: 2px 6px; border-radius: 999px;
                                            background: ${t.isLightFace ? 'rgba(29,20,5,0.12)' : 'rgba(16,185,129,0.18)'};
                                            color: ${t.isLightFace ? t.textPrimary : '#6ee7b7'};
                                            font-size: 0.46rem; font-weight: 900; white-space: nowrap;
                                        ">${_escapeHtml(data.streakText)}</div>
                                    ` : ''}
                                </div>

                                <!-- Retrato / Silueta sin caja ni fondo blanco -->
                                <div style="
                                    flex: 1; height: 204px;
                                    display: flex; align-items: flex-end; justify-content: center;
                                    position: relative; margin-left: -4px; overflow: hidden;
                                ">
                                    ${portraitMarkup}
                                </div>
                            </div>

                            <!-- BANDA CENTRAL: NOMBRE + SUBLINEA -->
                            <div style="text-align: center; padding: 6px 6px 5px; margin-top: -2px;">
                                <div style="
                                    font-size: ${data.nameFontSize}; font-weight: 950; color: ${t.textPrimary};
                                    text-transform: uppercase; letter-spacing: 1.1px; line-height: 1.08;
                                    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                                    text-shadow: ${textShadow};
                                ">${safeName}</div>
                                <div style="
                                    margin-top: 4px; font-size: 0.54rem; font-weight: 900;
                                    color: ${t.labelColor}; letter-spacing: 0.75px; text-transform: uppercase;
                                ">
                                    ${t.tierBadge} · LVL ${data.level} · WR ${data.winRate}%
                                </div>
                            </div>

                            <!-- TIRA LIMPIA DE 6 ATRIBUTOS EA FC 26 (SIN CAJA OSCURA) -->
                            <div style="
                                display: grid; grid-template-columns: repeat(6, 1fr); gap: 2px;
                                padding: 4px 10px 2px; align-items: start;
                            ">
                                ${attrsAll.map(renderStatCol).join('')}
                            </div>

                            <!-- TRÍO DE ESCUDOS INFERIOR + GRABADO -->
                            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px; padding-top: 2px;">
                                <div style="display: flex; align-items: center; justify-content: center; gap: 10px;">
                                    <span style="font-size: 0.90rem; line-height: 1; filter: drop-shadow(0 1px 2px rgba(0,0,0,0.28));">🇪🇸</span>
                                    <span style="width: 1px; height: 12px; background: ${t.dividerColor};"></span>
                                    <img src="${CLUB_LOGO_PNG}" alt="SomosPadel BCN" style="width: 24px; height: 24px; object-fit: contain; display: block; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.38));">
                                    <span style="width: 1px; height: 12px; background: ${t.dividerColor};"></span>
                                    <span style="
                                        font-size: 0.56rem; font-weight: 950; color: ${t.textPrimary};
                                        letter-spacing: 0.5px; text-shadow: ${textShadow};
                                    ">LVL ${data.level}</span>
                                </div>
                                <div style="
                                    font-size: 0.44rem; font-weight: 900; color: ${t.labelColor};
                                    letter-spacing: 1.4px; text-transform: uppercase; opacity: 0.85;
                                ">
                                    SOMOSPADEL BCN · 26
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        },

        /**
         * Vincula interacción Tilt 3D (ratón y tacto) en la carta principal
         */
        _bindCardTilt() {
            const card = document.getElementById('padel-fut-card-element');
            if (!card || card.dataset.tiltBound === '1') return;
            card.dataset.tiltBound = '1';

            const updateTilt = (clientX, clientY) => {
                const rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
                const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
                const ry = ((px - 0.5) * 18).toFixed(2);
                const rx = ((0.5 - py) * 16).toFixed(2);
                card.classList.add('is-tilting');
                card.style.setProperty('--rx', `${rx}deg`);
                card.style.setProperty('--ry', `${ry}deg`);
                card.style.setProperty('--gx', `${Math.round(px * 100)}%`);
                card.style.setProperty('--gy', `${Math.round(py * 100)}%`);
            };

            const resetTilt = () => {
                card.classList.remove('is-tilting');
                card.style.setProperty('--rx', '0deg');
                card.style.setProperty('--ry', '0deg');
                card.style.setProperty('--gx', '50%');
                card.style.setProperty('--gy', '28%');
            };

            card.addEventListener('pointermove', (e) => {
                if (e.pointerType === 'mouse' || e.buttons > 0) {
                    updateTilt(e.clientX, e.clientY);
                }
            });
            card.addEventListener('pointerdown', (e) => updateTilt(e.clientX, e.clientY));
            card.addEventListener('pointerleave', resetTilt);
            card.addEventListener('pointercancel', resetTilt);
            card.addEventListener('pointerup', resetTilt);
        },

        /**
         * Cambia la edición/rareza visual de la carta abierta
         */
        setTheme(themeKey = 'auto') {
            try { window.PlayerView?.haptic?.(15); } catch (_) {}
            this.selectedTheme = themeKey || 'auto';
            if (this._lastRawInput) {
                const updated = this.calculateCardData({
                    ...this._lastRawInput,
                    themeOverride: this.selectedTheme === 'auto' ? null : this.selectedTheme
                });
                this.currentData = updated;
            }
            this._refreshCardStage();
        },

        /**
         * Re-renderiza únicamente el escenario de la carta y los chips de tema
         */
        _refreshCardStage() {
            const stageSlot = document.getElementById('padel-fut-card-stage-slot');
            if (stageSlot && this.currentData) {
                stageSlot.innerHTML = this._buildShieldCardHtml(this.currentData);
                this._bindCardTilt();
            }
            const chips = document.querySelectorAll('.sp-fut-theme-chip');
            chips.forEach((chip) => {
                const isActive = chip.dataset.theme === (this.selectedTheme || 'auto');
                chip.classList.toggle('active', isActive);
            });
        },

        /**
         * Abre un chat directo 1 a 1 con el jugador de la carta actual y cierra el modal
         */
        openChatWithThisPlayer() {
            const data = this.currentData;
            const targetId = data?.userId;
            const modal = document.getElementById('padel-fut-card-modal');
            if (modal) modal.remove();

            if (typeof window.openDirectChatWithPlayer === 'function') {
                window.openDirectChatWithPlayer(data || targetId);
            } else if (window.ChatView && typeof window.ChatView.openDirectChat === 'function') {
                window.ChatView.openDirectChat({
                    id: targetId,
                    uid: targetId,
                    name: data?.displayName || data?.name || 'Jugador',
                    photo_url: data?.photoUrl || null,
                    level: data?.level || 3.5
                });
            } else {
                alert('El chat de SomosPadel se está cargando. Inténtalo de nuevo en unos segundos.');
            }
        },

        /**
         * Abre el modal interactivo de Carta FUT / Cotillear Perfil
         * @param {Object|string} playerData
         * @param {Object} options
         */
        async open(playerData = null, options = {}) {
            this._ensureStyles();

            if (typeof playerData === 'string') {
                const pId = playerData;
                const cachedUser = (window._currentInscritosPlayersMap && window._currentInscritosPlayersMap[pId]) ||
                    (window.EventsController?.state?.users?.find?.(u => (u.id === pId || u.uid === pId))) ||
                    { id: pId, uid: pId, name: 'Jugador' };
                playerData = cachedUser;
            }

            if (!playerData || (typeof playerData === 'object' && !playerData.user && !playerData.id && !playerData.uid && !playerData.userId && !playerData.name)) {
                const me = this._resolveCurrentUser();
                if (me) playerData = { user: me };
                else playerData = {};
            }

            this.selectedTheme = options.theme || 'auto';
            this._lastRawInput = { ...playerData };

            const data = this.calculateCardData({
                ...playerData,
                themeOverride: this.selectedTheme === 'auto' ? null : this.selectedTheme
            });
            this.currentData = data;
            this.currentTab = 'card';

            const currentUser = this._resolveCurrentUser();
            const myUid = currentUser ? (currentUser.id || currentUser.uid) : null;
            const isOwnCard = Boolean(!data.userId || (myUid && data.userId === myUid));
            const isNotMe = !isOwnCard;

            const existing = document.getElementById('padel-fut-card-modal');
            if (existing) existing.remove();

            const themeOptions = [
                { key: 'auto', label: '✨ Auto' },
                { key: 'gold', label: '🥇 Gold' },
                { key: 'toty', label: '⚡ TOTY' },
                { key: 'icon', label: '👑 Icon' },
                { key: 'entreno', label: '🔥 Academy' }
            ];

            const headerAvatarHtml = data.hasCustomPhoto
                ? `<img src="${_escapeHtml(data.photoUrl)}" alt="${_escapeHtml(data.name)}" onerror="this.src='${CLUB_LOGO_PNG}'" style="width: 100%; height: 100%; object-fit: cover;">`
                : `<img src="${CLUB_LOGO_PNG}" alt="SomosPadel BCN" style="width: 100%; height: 100%; object-fit: contain; padding: 3px; box-sizing: border-box;">`;

            const modal = document.createElement('div');
            modal.id = 'padel-fut-card-modal';
            modal.style.cssText = `
                position: fixed; inset: 0; z-index: 99999;
                background: rgba(15, 23, 42, 0.76); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
                display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
                font-family: 'Outfit', sans-serif; padding: 14px 12px; overflow-y: auto; box-sizing: border-box;
            `;

            modal.innerHTML = `
                <div style="
                    width: 100%; max-width: 440px; position: relative; display: flex; flex-direction: column; align-items: center;
                    margin: auto 0; padding: 18px 16px 22px; background: #ffffff; border-radius: 28px;
                    box-shadow: 0 25px 60px rgba(0, 0, 0, 0.38), 0 0 1px rgba(0,0,0,0.1); border: 1px solid #e2e8f0;
                    color: #0f172a; box-sizing: border-box;
                ">
                    <!-- BOTÓN CERRAR -->
                    <button type="button" onclick="document.getElementById('padel-fut-card-modal').remove()" aria-label="Cerrar"
                        style="position: absolute; top: 14px; right: 14px; z-index: 10; background: #f1f5f9; border: 1px solid #cbd5e1;
                               color: #0f172a; width: 34px; height: 34px; border-radius: 50%; cursor: pointer;
                               font-size: 0.95rem; font-weight: 900; display: flex; align-items: center; justify-content: center;">
                        ✕
                    </button>

                    <!-- CABECERA DEL JUGADOR -->
                    <div style="width: 100%; display: flex; align-items: center; gap: 12px; margin-bottom: 12px; padding-right: 34px; box-sizing: border-box;">
                        <div style="width: 48px; height: 48px; border-radius: 50%; border: 2px solid #0f172a; overflow: hidden; flex-shrink: 0; background: #0f172a; box-shadow: 0 4px 10px rgba(0,0,0,0.10);">
                            ${headerAvatarHtml}
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-size: 0.62rem; color: ${isOwnCard ? '#059669' : '#0284c7'}; font-weight: 950; letter-spacing: 1.2px; text-transform: uppercase;">
                                ${isOwnCard ? '⚡ TU CARTA OFICIAL · SOMOSPADEL' : '👁️ COTILLEANDO PERFIL'}
                            </div>
                            <div style="font-size: 1.12rem; font-weight: 950; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2;">
                                ${_escapeHtml(data.name)}
                            </div>
                            <div style="font-size: 0.68rem; color: #64748b; font-weight: 800; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px;">
                                <span style="color: #0f172a; font-weight: 950; background: #f1f5f9; padding: 1px 6px; border-radius: 6px;">LVL ${data.level}</span>
                                <span>•</span>
                                <span>${data.positionFull}</span>
                                <span>•</span>
                                <span style="color: #059669; font-weight: 900;">${_escapeHtml(data.team)}</span>
                            </div>
                        </div>
                    </div>

                    <!-- BARRA DE PESTAÑAS -->
                    <div style="width: 100%; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 4px; border-radius: 16px; margin-bottom: 12px; box-sizing: border-box;">
                        <button type="button" id="cotillear-tab-btn-card" onclick="window.PadelFutCard.switchTab('card')" style="
                            background: #0f172a; color: #ffffff; border: none; padding: 9px 4px; border-radius: 12px; font-weight: 950; font-size: 0.72rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.5px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.1);
                        ">
                            <span>🎴 CARTA FUT</span>
                        </button>
                        <button type="button" id="cotillear-tab-btn-matches" onclick="window.PadelFutCard.switchTab('matches')" style="
                            background: transparent; color: #64748b; border: none; padding: 9px 4px; border-radius: 12px; font-weight: 850; font-size: 0.72rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.5px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 4px;
                        ">
                            <span>🎾 PARTIDOS</span>
                        </button>
                        <button type="button" id="cotillear-tab-btn-stats" onclick="window.PadelFutCard.switchTab('stats')" style="
                            background: transparent; color: #64748b; border: none; padding: 9px 4px; border-radius: 12px; font-weight: 850; font-size: 0.72rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.5px; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 4px;
                        ">
                            <span>📊 STATS</span>
                        </button>
                    </div>

                    <!-- CONTENEDOR 1: CARTA FUT -->
                    <div id="cotillear-tab-content-card" style="width: 100%; display: flex; flex-direction: column; align-items: center;">
                        <div id="padel-fut-card-stage-slot" style="width: 100%; display: flex; justify-content: center;">
                            ${this._buildShieldCardHtml(data)}
                        </div>

                        <!-- SELECTOR DE EDICIONES -->
                        <div style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 5px; flex-wrap: wrap; margin: 6px 0 2px;">
                            ${themeOptions.map(opt => `
                                <button type="button"
                                    class="sp-fut-theme-chip ${this.selectedTheme === opt.key ? 'active' : ''}"
                                    data-theme="${opt.key}"
                                    onclick="window.PadelFutCard.setTheme('${opt.key}')">
                                    ${opt.label}
                                </button>
                            `).join('')}
                        </div>

                        <!-- BOTONES DE ACCIÓN -->
                        <div style="display: flex; flex-direction: column; width: 100%; max-width: 326px; gap: 8px; margin-top: 12px;">
                            ${isNotMe ? `
                            <button type="button" onclick="if (window.PadelFutCard && typeof window.PadelFutCard.openChatWithThisPlayer === 'function') { window.PadelFutCard.openChatWithThisPlayer(); } else if (typeof window.openDirectChatWithPlayer === 'function') { window.openDirectChatWithPlayer('${_escapeHtml(data.userId)}'); }" style="
                                background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
                                border: none; color: #ffffff;
                                padding: 12px; border-radius: 14px; font-weight: 950; font-size: 0.8rem;
                                text-transform: uppercase; letter-spacing: 0.5px; cursor: pointer;
                                display: flex; align-items: center; justify-content: center; gap: 8px;
                                box-shadow: 0 4px 14px rgba(2, 132, 199, 0.35); transition: all 0.2s;
                            ">
                                <i class="fas fa-comment-dots" style="font-size: 1rem; color: #7dd3fc;"></i>
                                <span>💬 ENVIAR MENSAJE PRIVADO</span>
                            </button>
                            ` : ''}

                            <button type="button" id="fut-share-story-btn" onclick="window.PadelFutCard.generateAndShareStory()" style="
                                background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
                                border: none; color: #ffffff;
                                padding: 13px; border-radius: 14px; font-weight: 950; font-size: 0.8rem;
                                text-transform: uppercase; letter-spacing: 0.5px; cursor: pointer;
                                display: flex; align-items: center; justify-content: center; gap: 8px;
                                box-shadow: 0 6px 18px rgba(220,39,67,0.32);
                            ">
                                <i class="fab fa-instagram" style="font-size: 1.1rem;"></i>
                                <span>SUBIR A INSTAGRAM STORY (9:16)</span>
                            </button>

                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                                <button type="button" onclick="window.PadelFutCard.downloadStoryPNG()" style="
                                    background: #f8fafc; border: 1.5px solid #cbd5e1;
                                    color: #0f172a; padding: 10px 8px; border-radius: 13px; font-weight: 900; font-size: 0.71rem;
                                    text-transform: uppercase; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;
                                ">
                                    <i class="fas fa-download"></i> Guardar PNG
                                </button>
                                <button type="button" onclick="window.PadelFutCard.shareCardWhatsApp()" style="
                                    background: #f0fdf4; border: 1.5px solid #86efac;
                                    color: #166534; padding: 10px 8px; border-radius: 13px; font-weight: 900; font-size: 0.71rem;
                                    text-transform: uppercase; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;
                                ">
                                    <i class="fab fa-whatsapp" style="color: #16a34a; font-size: 0.9rem;"></i> WhatsApp
                                </button>
                            </div>

                            ${isOwnCard && !data.hasCustomPhoto ? `
                            <button type="button" onclick="document.getElementById('padel-fut-card-modal')?.remove(); window.Router && window.Router.navigate('profile');" style="
                                background: #fffbeb; border: 1px dashed #f59e0b; color: #92400e;
                                padding: 9px 10px; border-radius: 12px; font-weight: 850; font-size: 0.68rem;
                                cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;
                            ">
                                <span>📷 Sube tu foto en Perfil para lucirla en tu Carta</span>
                            </button>
                            ` : ''}
                        </div>
                    </div>

                    <!-- CONTENEDOR 2: ÚLTIMOS PARTIDOS -->
                    <div id="cotillear-tab-content-matches" style="width: 100%; display: none; flex-direction: column; gap: 10px;">
                        <div id="cotillear-matches-list" style="width: 100%; display: flex; flex-direction: column; gap: 10px;">
                            <div style="text-align: center; padding: 35px 10px; color: #64748b;">
                                <i class="fas fa-circle-notch fa-spin" style="font-size: 1.5rem; color: #0284c7; margin-bottom: 8px;"></i>
                                <div style="font-size: 0.82rem; font-weight: 800; color: #0f172a;">Cargando historial de partidos...</div>
                            </div>
                        </div>
                    </div>

                    <!-- CONTENEDOR 3: ESTADÍSTICAS -->
                    <div id="cotillear-tab-content-stats" style="width: 100%; display: none; flex-direction: column; gap: 12px;">
                        <div id="cotillear-stats-container" style="width: 100%;"></div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.remove();
            });

            this._bindCardTilt();
            this._loadPlayerHistory(data.userId);

            if (options.autoStory) {
                setTimeout(() => {
                    this.generateAndShareStory();
                }, 260);
            }
        },

        /**
         * Cambia de pestaña activa adaptando el estilo fondo blanco / botón negro
         * @param {'card'|'matches'|'stats'} tabName
         */
        switchTab(tabName) {
            this.currentTab = tabName;
            const tabs = ['card', 'matches', 'stats'];

            tabs.forEach(t => {
                const btn = document.getElementById(`cotillear-tab-btn-${t}`);
                const content = document.getElementById(`cotillear-tab-content-${t}`);
                if (!btn || !content) return;

                if (t === tabName) {
                    btn.style.background = '#0f172a';
                    btn.style.color = '#ffffff';
                    btn.style.fontWeight = '950';
                    btn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.1)';
                    content.style.display = 'flex';
                } else {
                    btn.style.background = 'transparent';
                    btn.style.color = '#64748b';
                    btn.style.fontWeight = '850';
                    btn.style.boxShadow = 'none';
                    content.style.display = 'none';
                }
            });
        },

        /**
         * Carga los partidos y estadísticas reales del jugador y sincroniza su Carta FUT en vivo
         */
        async _loadPlayerHistory(userId) {
            const matchesContainer = document.getElementById('cotillear-matches-list');
            const statsContainer = document.getElementById('cotillear-stats-container');

            try {
                let historyData = null;

                if (userId && window.PlayerHistoryService && typeof window.PlayerHistoryService.getPlayerRecentMatches === 'function') {
                    historyData = await window.PlayerHistoryService.getPlayerRecentMatches(userId, 15);
                }

                const matches = historyData?.matches || [];
                const stats = historyData?.stats || {
                    totalMatches: matches.length,
                    wins: matches.filter(m => m.isWin).length,
                    losses: matches.filter(m => m.result === 'lost').length,
                    winRate: this.currentData.winRate
                };

                // Sincronizar Carta FUT con stats reales si existen partidos registrados
                if (stats.totalMatches > 0 && this._lastRawInput) {
                    const synced = this.calculateCardData({
                        ...this._lastRawInput,
                        stats,
                        themeOverride: this.selectedTheme === 'auto' ? null : this.selectedTheme
                    });
                    this.currentData = synced;
                    this._refreshCardStage();
                }

                // 1. Renderizar Partidos
                if (matchesContainer) {
                    if (matches.length === 0) {
                        matchesContainer.innerHTML = `
                            <div style="background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 18px; padding: 30px 15px; text-align: center;">
                                <div style="font-size: 2rem; margin-bottom: 6px;">🎾</div>
                                <div style="font-size: 0.9rem; font-weight: 950; color: #0f172a;">Sin partidos registrados todavía</div>
                                <div style="font-size: 0.72rem; color: #64748b; margin-top: 4px; line-height: 1.4;">Los resultados y marcadores oficiales de entrenos y americanas aparecerán aquí.</div>
                            </div>
                        `;
                    } else {
                        matchesContainer.innerHTML = matches.map(m => {
                            const isVictory = m.isWin;
                            const isLoss = m.result === 'lost';
                            const isTie = m.result === 'tied';

                            let cardBg = '#f8fafc', cardBorder = '#e2e8f0', cardBorderLeft = '6px solid #64748b';
                            let badgeBg = '#475569', badgeColor = '#ffffff', badgeText = m.resultLabel || 'EN JUEGO';
                            let icon = '⏱️', headerColor = '#64748b', contentBg = '#ffffff', contentBorder = '#e2e8f0';
                            let scoreBg = '#0f172a', scoreColor = '#ffffff', labelPartnerColor = '#64748b', subtextColor = '#64748b';

                            if (isVictory) {
                                cardBg = '#f0fdf4'; cardBorder = '#86efac'; cardBorderLeft = '6px solid #16a34a';
                                badgeBg = '#16a34a'; badgeText = 'VICTORIA'; icon = '🏆';
                                headerColor = '#15803d'; contentBorder = '#bbf7d0'; scoreBg = '#16a34a';
                                labelPartnerColor = '#166534'; subtextColor = '#166534';
                            } else if (isLoss) {
                                cardBg = '#fef2f2'; cardBorder = '#fca5a5'; cardBorderLeft = '6px solid #dc2626';
                                badgeBg = '#dc2626'; badgeText = 'DERROTA'; icon = '📉';
                                headerColor = '#b91c1c'; contentBorder = '#fecaca'; scoreBg = '#dc2626';
                                labelPartnerColor = '#991b1b'; subtextColor = '#991b1b';
                            } else if (isTie) {
                                cardBg = '#fffbeb'; cardBorder = '#fde68a'; cardBorderLeft = '6px solid #d97706';
                                badgeBg = '#d97706'; badgeText = 'EMPATE'; icon = '🤝';
                                headerColor = '#b45309'; contentBorder = '#fef3c7'; scoreBg = '#d97706';
                                labelPartnerColor = '#92400e'; subtextColor = '#92400e';
                            }

                            return `
                                <div style="background: ${cardBg}; border: 1.5px solid ${cardBorder}; border-left: ${cardBorderLeft}; border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 9px; box-shadow: 0 2px 8px rgba(0,0,0,0.04);">
                                    <div style="display: flex; justify-content: space-between; align-items: center;">
                                        <div style="background: ${badgeBg}; color: ${badgeColor}; padding: 4px 11px; border-radius: 8px; font-size: 0.68rem; font-weight: 950; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 1px 3px rgba(0,0,0,0.12);">
                                            <span>${icon}</span>
                                            <span>${badgeText}</span>
                                        </div>
                                        <div style="font-size: 0.70rem; color: ${headerColor}; font-weight: 900;">
                                            🎾 PISTA ${m.court} • R${m.round} • ${m.dateStr}
                                        </div>
                                    </div>
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; background: ${contentBg}; border: 1.5px solid ${contentBorder}; padding: 10px 12px; border-radius: 12px;">
                                        <div style="flex: 1; min-width: 0;">
                                            <div style="font-size: 0.58rem; color: ${labelPartnerColor}; font-weight: 950; text-transform: uppercase;">SU COMPAÑERO:</div>
                                            <div style="font-size: 0.84rem; font-weight: 950; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                                ${_escapeHtml(m.partnerName)}
                                            </div>
                                        </div>
                                        <div style="background: ${scoreBg}; color: ${scoreColor}; padding: 5px 12px; border-radius: 10px; font-size: 1.15rem; font-weight: 950; letter-spacing: 1px; flex-shrink: 0; box-shadow: 0 2px 6px rgba(0,0,0,0.15);">
                                            ${m.scoreDisplay}
                                        </div>
                                        <div style="flex: 1; min-width: 0; text-align: right;">
                                            <div style="font-size: 0.58rem; color: #64748b; font-weight: 900; text-transform: uppercase;">RIVALES:</div>
                                            <div style="font-size: 0.80rem; font-weight: 850; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                                ${_escapeHtml(m.rivalNamesStr)}
                                            </div>
                                        </div>
                                    </div>
                                    <div style="font-size: 0.64rem; color: ${subtextColor}; font-weight: 850; text-transform: uppercase; letter-spacing: 0.5px;">
                                        ${_escapeHtml(m.eventName)} • ${_escapeHtml(m.eventType)}
                                    </div>
                                </div>
                            `;
                        }).join('');
                    }
                }

                // 2. Renderizar Estadísticas
                if (statsContainer) {
                    const winRate = stats.winRate !== undefined ? stats.winRate : this.currentData.winRate;
                    const totalMatches = stats.totalMatches || ((stats.wins || 0) + (stats.losses || 0)) || this.currentData.matchesCount;
                    const wins = stats.wins !== undefined ? stats.wins : Math.round(totalMatches * (winRate / 100));
                    const losses = stats.losses !== undefined ? stats.losses : Math.max(0, totalMatches - wins);
                    const streakText = stats.streakText || this.currentData.streakText || '—';

                    statsContainer.innerHTML = `
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
                            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; text-align: center;">
                                <div style="font-size: 0.65rem; color: #64748b; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5px;">PARTIDOS JUGADOS</div>
                                <div style="font-size: 2.1rem; font-weight: 950; color: #0f172a; margin-top: 2px;">${totalMatches}</div>
                            </div>
                            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 6px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                                <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 12px; padding: 8px 4px; text-align: center; display: flex; flex-direction: column; justify-content: center;">
                                    <div style="font-size: 0.60rem; color: #166534; font-weight: 950;">VICTORIAS</div>
                                    <div style="font-size: 1.6rem; font-weight: 950; color: #16a34a; line-height: 1.1; margin-top: 2px;">${wins}</div>
                                </div>
                                <div style="background: #fef2f2; border: 1.5px solid #fca5a5; border-radius: 12px; padding: 8px 4px; text-align: center; display: flex; flex-direction: column; justify-content: center;">
                                    <div style="font-size: 0.60rem; color: #991b1b; font-weight: 950;">DERROTAS</div>
                                    <div style="font-size: 1.6rem; font-weight: 950; color: #dc2626; line-height: 1.1; margin-top: 2px;">${losses}</div>
                                </div>
                            </div>
                        </div>

                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; margin-bottom: 10px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-size: 0.72rem; color: #475569; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5px;">EFECTIVIDAD (WIN RATE)</span>
                                <span style="font-size: 1.15rem; color: #0f172a; font-weight: 950;">${winRate}%</span>
                            </div>
                            <div style="width: 100%; height: 9px; background: #e2e8f0; border-radius: 99px; overflow: hidden; display: flex;">
                                <div style="width: ${winRate}%; height: 100%; background: linear-gradient(90deg, #059669, #10b981); border-radius: 99px;"></div>
                            </div>
                        </div>

                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; display: flex; flex-direction: column; gap: 10px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                                <span style="font-size: 0.75rem; color: #64748b; font-weight: 800;">Racha Competitiva:</span>
                                <span style="font-size: 0.88rem; font-weight: 950; color: #059669; background: #ecfdf5; padding: 2px 8px; border-radius: 6px; border: 1px solid #a7f3d0;">${_escapeHtml(streakText)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                                <span style="font-size: 0.75rem; color: #64748b; font-weight: 800;">Lado Habitual:</span>
                                <span style="font-size: 0.82rem; font-weight: 950; color: #0f172a;">${this.currentData.positionFull}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
                                <span style="font-size: 0.75rem; color: #64748b; font-weight: 800;">PlayStyle+:</span>
                                <span style="font-size: 0.82rem; font-weight: 950; color: #0f172a;">${this.currentData.playStyle.icon} ${this.currentData.playStyle.label}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <span style="font-size: 0.75rem; color: #64748b; font-weight: 800;">Club / Liga:</span>
                                <span style="font-size: 0.82rem; font-weight: 950; color: #0284c7;">${_escapeHtml(this.currentData.team)}</span>
                            </div>
                        </div>
                    `;
                }
            } catch (err) {
                console.error('❌ Error cargando historial en PadelFutCard:', err);
                if (matchesContainer) {
                    matchesContainer.innerHTML = '<div style="color: #dc2626; font-size: 0.75rem; text-align: center; padding: 15px;">Error al cargar partidos recientes.</div>';
                }
            }
        },

        /**
         * Traza la silueta curva oficial EA FC 26 (escalada desde viewBox 340x480) en Canvas 2D
         */
        _drawShieldPath(ctx, cx, cy, cw, ch, inset = 0) {
            const w = cw - inset * 2;
            const h = ch - inset * 2;
            const x = cx + inset;
            const y = cy + inset;
            const sx = (vx) => x + (vx / 340) * w;
            const sy = (vy) => y + (vy / 480) * h;

            ctx.beginPath();
            ctx.moveTo(sx(170), sy(5));
            ctx.bezierCurveTo(sx(138), sy(15), sx(96), sy(22), sx(42), sy(26));
            ctx.bezierCurveTo(sx(28), sy(27), sx(20), sy(38), sx(17), sy(52));
            ctx.bezierCurveTo(sx(11), sy(76), sx(8), sy(104), sx(10), sy(132));
            ctx.lineTo(sx(18), sy(358));
            ctx.bezierCurveTo(sx(20), sy(392), sx(46), sy(418), sx(92), sy(436));
            ctx.bezierCurveTo(sx(126), sy(449), sx(154), sy(459), sx(170), sy(475));
            ctx.bezierCurveTo(sx(186), sy(459), sx(214), sy(449), sx(248), sy(436));
            ctx.bezierCurveTo(sx(294), sy(418), sx(320), sy(392), sx(322), sy(358));
            ctx.lineTo(sx(330), sy(132));
            ctx.bezierCurveTo(sx(332), sy(104), sx(329), sy(76), sx(323), sy(52));
            ctx.bezierCurveTo(sx(320), sy(38), sx(312), sy(27), sx(298), sy(26));
            ctx.bezierCurveTo(sx(244), sy(22), sx(202), sy(15), sx(170), sy(5));
            ctx.closePath();
        },

        /**
         * Dibuja una imagen con recorte proporcional tipo object-fit: cover
         */
        _drawCoverImage(ctx, img, x, y, w, h) {
            const iw = img.naturalWidth || img.width || w;
            const ih = img.naturalHeight || img.height || h;
            const scale = Math.max(w / iw, h / ih);
            const dw = iw * scale;
            const dh = ih * scale;
            const dx = x + (w - dw) / 2;
            const dy = y + (h - dh) / 2;
            ctx.drawImage(img, dx, dy, dw, dh);
        },

        /**
         * Dibuja una imagen manteniendo relación de aspecto (object-fit: contain)
         */
        _drawContainImage(ctx, img, x, y, w, h) {
            const iw = img.naturalWidth || img.width || w;
            const ih = img.naturalHeight || img.height || h;
            const scale = Math.min(w / iw, h / ih);
            const dw = iw * scale;
            const dh = ih * scale;
            const dx = x + (w - dw) / 2;
            const dy = y + (h - dh) / 2;
            ctx.drawImage(img, dx, dy, dw, dh);
        },

        /**
         * Dibuja la silueta atlética de jugador de pádel + pala directamente en Canvas 2D
         */
        _drawCanvasPadelSilhouette(ctx, t, px, py, pw, ph) {
            const sx = (vx) => px + (vx / 200) * pw;
            const sy = (vy) => py + (vy / 220) * ph;

            ctx.save();
            // Pala inclinada detrás del hombro derecho
            const rx = sx(156);
            const ry = sy(58);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate((24 * Math.PI) / 180);
            const rGrad = ctx.createLinearGradient(0, -sy(34) + py, 0, sy(34) - py);
            rGrad.addColorStop(0, t.silhouetteTop);
            rGrad.addColorStop(1, t.silhouetteBot);
            ctx.fillStyle = rGrad;
            ctx.strokeStyle = t.silhouetteRim;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, (28 / 200) * pw, (34 / 220) * ph, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Agujeros de la pala
            ctx.fillStyle = t.silhouetteRim;
            ctx.globalAlpha = 0.55;
            [[-10, -10], [0, -12], [10, -8], [-12, 1], [-1, 0], [10, 3], [-5, 11], [6, 13]].forEach(([hx, hy]) => {
                ctx.beginPath();
                ctx.arc((hx / 200) * pw, (hy / 220) * ph, 4.2, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();

            // Mango de la pala
            ctx.beginPath();
            ctx.moveTo(sx(142), sy(89));
            ctx.lineTo(sx(132), sy(114));
            ctx.lineTo(sx(142), sy(118));
            ctx.lineTo(sx(154), sy(94));
            ctx.closePath();
            ctx.fillStyle = t.silhouetteBot;
            ctx.fill();

            // Busto del jugador con fade suave inferior
            const bodyGrad = ctx.createLinearGradient(0, sy(24), 0, sy(218));
            bodyGrad.addColorStop(0, t.silhouetteTop);
            bodyGrad.addColorStop(0.72, t.silhouetteBot);
            bodyGrad.addColorStop(0.94, 'rgba(0,0,0,0.22)');
            bodyGrad.addColorStop(1, 'rgba(0,0,0,0)');

            ctx.beginPath();
            ctx.moveTo(sx(94), sy(24));
            ctx.bezierCurveTo(sx(110), sy(24), sx(121), sy(36), sx(120), sy(55));
            ctx.bezierCurveTo(sx(120), sy(68), sx(113), sy(78), sx(108), sy(83));
            ctx.lineTo(sx(109), sy(95));
            ctx.bezierCurveTo(sx(128), sy(101), sx(152), sy(110), sx(165), sy(130));
            ctx.bezierCurveTo(sx(174), sy(144), sx(179), sy(178), sx(181), sy(218));
            ctx.lineTo(sx(15), sy(218));
            ctx.bezierCurveTo(sx(17), sy(178), sx(22), sy(144), sx(31), sy(130));
            ctx.bezierCurveTo(sx(44), sy(110), sx(68), sy(101), sx(83), sy(95));
            ctx.lineTo(sx(84), sy(83));
            ctx.bezierCurveTo(sx(79), sy(78), sx(72), sy(68), sx(72), sy(55));
            ctx.bezierCurveTo(sx(71), sy(36), sx(80), sy(24), sx(94), sy(24));
            ctx.closePath();

            ctx.fillStyle = bodyGrad;
            ctx.fill();
            ctx.strokeStyle = t.silhouetteRim;
            ctx.lineWidth = 2.8;
            ctx.stroke();
            ctx.restore();
        },

        /**
         * Renderiza la Story en un Canvas nativo 9:16 (1080x1920) con diseño EA FC 26
         * @returns {Promise<HTMLCanvasElement>}
         */
        async renderStoryCanvas(data = this.currentData) {
            data = data || this.currentData || this.calculateCardData();
            const t = data.theme || CARD_THEMES.gold;
            const canvas = document.createElement('canvas');
            canvas.width = 1080;
            canvas.height = 1920;
            const ctx = canvas.getContext('2d');

            const roundRect = (x, y, width, height, r) => {
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + width - r, y);
                ctx.quadraticCurveTo(x + width, y, x + width, y + r);
                ctx.lineTo(x + width, y + height - r);
                ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
                ctx.lineTo(x + r, y + height);
                ctx.quadraticCurveTo(x, y + height, x, y + height - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
            };

            // 1. Fondo Stadium Night
            const bgGrad = ctx.createRadialGradient(540, 760, 80, 540, 960, 1200);
            bgGrad.addColorStop(0, t.isLightFace ? '#1e293b' : t.bodyGradTop);
            bgGrad.addColorStop(0.55, '#070a12');
            bgGrad.addColorStop(1, '#030407');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, 1080, 1920);

            // 2. Líneas de pista de pádel sutiles
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 4;
            ctx.strokeRect(90, 170, 900, 1580);
            ctx.beginPath();
            ctx.moveTo(90, 960);
            ctx.lineTo(990, 960);
            ctx.moveTo(540, 460);
            ctx.lineTo(540, 1460);
            ctx.stroke();
            ctx.restore();

            // 3. Glow radial acorde al tier
            const glow = ctx.createRadialGradient(540, 920, 40, 540, 920, 580);
            glow.addColorStop(0, t.glowShadow || t.photoGlow);
            glow.addColorStop(0.6, 'rgba(0,0,0,0.08)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 260, 1080, 1300);

            // 4. Header de la Story
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = t.bannerAccent || t.accent;
            ctx.font = '900 34px "Outfit", sans-serif';
            ctx.fillText('SOMOSPADEL BCN · EDICIÓN OFICIAL', 540, 180);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '950 64px "Outfit", sans-serif';
            ctx.fillText('MI CARTA EA FC 26', 540, 262);

            const dateStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
            ctx.fillStyle = '#94A3B8';
            ctx.font = '800 26px "Outfit", sans-serif';
            ctx.fillText(dateStr, 540, 314);
            ctx.restore();

            // 5. ESCUDO EA FC 26 EN CANVAS
            const cx = 165, cy = 375, cw = 750, ch = 1060;
            const faceStops = t.faceStops || [t.bodyGradTop, t.bodyGradMid, t.bodyGradBot];
            const borderStops = t.borderStops || t.canvasStops;

            ctx.save();
            const borderGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
            borderGrad.addColorStop(0, borderStops[0]);
            borderGrad.addColorStop(0.5, borderStops[1]);
            borderGrad.addColorStop(1, borderStops[2]);

            ctx.shadowColor = t.glowShadow;
            ctx.shadowBlur = 46;
            this._drawShieldPath(ctx, cx, cy, cw, ch);
            const cardInnerGrad = ctx.createLinearGradient(cx, cy, cx + cw * 0.65, cy + ch);
            cardInnerGrad.addColorStop(0, faceStops[0]);
            cardInnerGrad.addColorStop(0.52, faceStops[1]);
            cardInnerGrad.addColorStop(1, faceStops[2]);
            ctx.fillStyle = cardInnerGrad;
            ctx.fill();

            ctx.shadowBlur = 0;
            ctx.strokeStyle = borderGrad;
            ctx.lineWidth = 14;
            ctx.stroke();

            // Clip interior del escudo: facetas foil, spotlight y filigrana
            ctx.save();
            this._drawShieldPath(ctx, cx, cy, cw, ch);
            ctx.clip();

            const foilGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
            foilGrad.addColorStop(0, 'transparent');
            foilGrad.addColorStop(0.45, t.beamColor);
            foilGrad.addColorStop(1, 'transparent');
            ctx.fillStyle = foilGrad;
            ctx.beginPath();
            ctx.moveTo(cx, cy + ch * 0.16);
            ctx.lineTo(cx + cw, cy + ch * 0.04);
            ctx.lineTo(cx + cw, cy + ch * 0.30);
            ctx.lineTo(cx, cy + ch * 0.44);
            ctx.closePath();
            ctx.fill();

            const spotGrad = ctx.createRadialGradient(cx + cw * 0.62, cy + ch * 0.30, 20, cx + cw * 0.62, cy + ch * 0.30, cw * 0.48);
            spotGrad.addColorStop(0, t.photoGlow);
            spotGrad.addColorStop(1, 'transparent');
            ctx.fillStyle = spotGrad;
            ctx.fillRect(cx, cy, cw, ch);

            // Líneas divisorias horizontales degradadas
            const divGrad = ctx.createLinearGradient(cx + 65, 0, cx + cw - 65, 0);
            divGrad.addColorStop(0, 'transparent');
            divGrad.addColorStop(0.2, t.dividerColor);
            divGrad.addColorStop(0.8, t.dividerColor);
            divGrad.addColorStop(1, 'transparent');
            ctx.strokeStyle = divGrad;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx + 65, cy + ch * 0.55);
            ctx.lineTo(cx + cw - 65, cy + ch * 0.55);
            ctx.moveTo(cx + 80, cy + ch * 0.658);
            ctx.lineTo(cx + cw - 80, cy + ch * 0.658);
            ctx.stroke();
            ctx.restore();

            // Filigrana interior
            this._drawShieldPath(ctx, cx, cy, cw, ch, 16);
            ctx.strokeStyle = t.filigreeColor;
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.restore();

            // Columna izquierda: OVR, POS, divisor, PlayStyle+
            ctx.save();
            ctx.textAlign = 'center';
            const colLeftX = cx + 118;
            ctx.fillStyle = t.textPrimary;
            ctx.font = '950 120px "Outfit", sans-serif';
            ctx.fillText(String(data.ovr), colLeftX, cy + 178);

            ctx.font = '900 42px "Outfit", sans-serif';
            ctx.fillText(data.position, colLeftX, cy + 234);

            ctx.strokeStyle = t.dividerColor;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(colLeftX - 36, cy + 262);
            ctx.lineTo(colLeftX + 36, cy + 262);
            ctx.stroke();

            ctx.fillStyle = t.isLightFace ? 'rgba(29, 20, 5, 0.12)' : 'rgba(255, 255, 255, 0.12)';
            roundRect(colLeftX - 72, cy + 290, 144, 42, 14);
            ctx.fill();
            ctx.strokeStyle = t.dividerColor;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = t.isLightFace ? t.textPrimary : t.accent;
            ctx.font = '900 20px "Outfit", sans-serif';
            ctx.fillText(`${data.playStyle.icon} ${data.playStyle.code}`, colLeftX, cy + 318);
            ctx.restore();

            // Retrato sin caja (feathered cutout si hay foto, o silueta pádel esculpida)
            const imgX = cx + 225, imgY = cy + 62, imgW = 445, imgH = 510;
            if (data.hasCustomPhoto) {
                try {
                    const img = await this._loadImage(data.photoUrl);
                    const off = document.createElement('canvas');
                    off.width = imgW;
                    off.height = imgH;
                    const octx = off.getContext('2d');
                    this._drawCoverImage(octx, img, 0, 0, imgW, imgH);

                    octx.globalCompositeOperation = 'destination-in';
                    const maskGrad = octx.createLinearGradient(0, 0, 0, imgH);
                    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
                    maskGrad.addColorStop(0.68, 'rgba(0,0,0,1)');
                    maskGrad.addColorStop(0.98, 'rgba(0,0,0,0)');
                    octx.fillStyle = maskGrad;
                    octx.fillRect(0, 0, imgW, imgH);

                    const sideMask = octx.createRadialGradient(imgW / 2, imgH * 0.44, imgW * 0.28, imgW / 2, imgH * 0.44, imgW * 0.54);
                    sideMask.addColorStop(0, 'rgba(0,0,0,1)');
                    sideMask.addColorStop(0.78, 'rgba(0,0,0,0.95)');
                    sideMask.addColorStop(1, 'rgba(0,0,0,0)');
                    octx.fillStyle = sideMask;
                    octx.fillRect(0, 0, imgW, imgH);

                    ctx.drawImage(off, imgX, imgY);
                } catch (_) {
                    this._drawCanvasPadelSilhouette(ctx, t, imgX + 20, imgY + 28, imgW - 40, imgH - 28);
                }
            } else {
                this._drawCanvasPadelSilhouette(ctx, t, imgX + 20, imgY + 28, imgW - 40, imgH - 28);
            }

            // Nombre + sublínea
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = t.textPrimary;
            let namePx = 56;
            ctx.font = `950 ${namePx}px "Outfit", sans-serif`;
            while (ctx.measureText(data.name).width > cw - 120 && namePx > 32) {
                namePx -= 2;
                ctx.font = `950 ${namePx}px "Outfit", sans-serif`;
            }
            ctx.fillText(data.name, cx + (cw / 2), cy + 638);

            ctx.fillStyle = t.labelColor;
            ctx.font = '900 24px "Outfit", sans-serif';
            ctx.fillText(`${t.tierBadge} · LVL ${data.level} · WR ${data.winRate}%`, cx + (cw / 2), cy + 680);
            ctx.restore();

            // Tira limpia de 6 stats horizontal (sin caja oscura)
            const statList = [
                { k: 'REM', v: data.attributes.REM },
                { k: 'VOL', v: data.attributes.VOL },
                { k: 'DEF', v: data.attributes.DEF },
                { k: 'FIS', v: data.attributes.FIS },
                { k: 'TAC', v: data.attributes.TAC },
                { k: 'CLU', v: data.attributes.CLU }
            ];
            ctx.save();
            ctx.textAlign = 'center';
            const stripW = cw - 110;
            const colW = stripW / 6;
            const startX = cx + 55 + colW / 2;
            statList.forEach((st, idx) => {
                const sx = startX + idx * colW;
                const isTop = st.k === data.topAttrKey;
                ctx.fillStyle = t.labelColor;
                ctx.font = '900 25px "Outfit", sans-serif';
                ctx.fillText(st.k, sx, cy + 756);

                ctx.fillStyle = isTop && !t.isLightFace ? t.accent : t.textPrimary;
                ctx.font = '950 54px "Outfit", sans-serif';
                ctx.fillText(String(st.v), sx, cy + 818);

                if (isTop) {
                    ctx.fillStyle = t.accent;
                    roundRect(sx - 20, cy + 830, 40, 5, 3);
                    ctx.fill();
                }
            });
            ctx.restore();

            // Trío inferior del escudo: Bandera + Logo PNG transparente + LVL
            ctx.save();
            const crestY = cy + 912;
            ctx.textAlign = 'center';
            ctx.font = '44px sans-serif';
            ctx.fillText('🇪🇸', cx + cw / 2 - 112, crestY + 14);

            try {
                const clubImg = await this._loadImage(CLUB_LOGO_PNG);
                this._drawContainImage(ctx, clubImg, cx + cw / 2 - 32, crestY - 32, 64, 64);
            } catch (_) {
                ctx.font = '42px sans-serif';
                ctx.fillText('🎾', cx + cw / 2, crestY + 14);
            }

            ctx.fillStyle = t.textPrimary;
            ctx.font = '950 26px "Outfit", sans-serif';
            ctx.fillText(`LVL ${data.level}`, cx + cw / 2 + 114, crestY + 10);

            ctx.fillStyle = t.labelColor;
            ctx.font = '900 20px "Outfit", sans-serif';
            ctx.fillText('SOMOSPADEL BCN · 26', cx + cw / 2, cy + 986);
            ctx.restore();

            // 6. Sello inferior de la Story
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = t.bannerAccent || t.accent;
            ctx.font = '900 34px "Outfit", sans-serif';
            ctx.fillText('SOMOSPADEL APP • CARTA VERIFICADA', 540, 1555);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 28px "Outfit", sans-serif';
            ctx.fillText('Comparte tu media en #SomosPadelBCN', 540, 1610);

            ctx.strokeStyle = t.bannerAccent || t.accent;
            ctx.lineWidth = 3;
            roundRect(320, 1655, 440, 78, 26);
            ctx.stroke();

            ctx.fillStyle = t.bannerAccent || t.accent;
            ctx.font = '950 30px "Outfit", sans-serif';
            ctx.fillText('📸 @somospadelbarcelona_', 540, 1705);
            ctx.restore();

            return canvas;
        },

        _loadImage(src) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                if (!String(src).startsWith('data:') && !String(src).startsWith('img/')) {
                    img.crossOrigin = 'anonymous';
                }
                img.onload = () => resolve(img);
                img.onerror = (err) => reject(err);
                img.src = src;
            });
        },

        /**
         * Comparte el resumen de la Carta FUT por WhatsApp
         */
        shareCardWhatsApp() {
            try { window.PlayerView?.haptic?.(20); } catch (_) {}
            const data = this.currentData || this.calculateCardData();
            const msg = [
                `🎴 *MI CARTA FUT SOMOSPADEL BCN*`,
                ``,
                `👤 *${data.name}* (${data.position})`,
                `⚡ *OVR ${data.ovr}* · 🏆 ${data.cardTier} · Nivel ${data.level}`,
                `📊 REM ${data.attributes.REM} | VOL ${data.attributes.VOL} | DEF ${data.attributes.DEF} | FIS ${data.attributes.FIS} | TAC ${data.attributes.TAC} | CLU ${data.attributes.CLU}`,
                `🔥 Estilo: ${data.playStyle.icon} ${data.playStyle.label}`,
                ``,
                `📲 Entra en SomosPadel App y cotillea mi carta o reta mi pareja:`,
                `https://somospadelbarcelona.es/`
            ].join('\n');
            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
        },

        /**
         * Comparte la Story en Instagram
         */
        async generateAndShareStory() {
            if (window.PlayerView?.haptic) window.PlayerView.haptic(25);
            const btn = document.getElementById('fut-share-story-btn');
            const originalText = btn ? btn.innerHTML : '';
            if (btn) {
                btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Generando Story HD...';
                btn.disabled = true;
            }

            const shareMention = 'Mi Carta Oficial en @somospadelbarcelona_ 🎾 #SomosPadelBCN';
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(shareMention);
                }
            } catch (e) {}

            try {
                const canvas = await this.renderStoryCanvas();
                canvas.toBlob(async (blob) => {
                    if (!blob) {
                        this.downloadStoryPNG();
                        if (btn) { btn.innerHTML = originalText; btn.disabled = false; }
                        return;
                    }
                    const playerName = (this.currentData?.name || 'jugador').replace(/\s+/g, '_');
                    const file = new File([blob], `carta_fut_${playerName}_${Date.now()}.png`, { type: 'image/png' });

                    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                        try {
                            await navigator.share({
                                title: '¡Mi Carta Oficial en SomosPadel BCN! 🎾',
                                text: shareMention,
                                files: [file]
                            });
                        } catch (shareErr) {
                            console.log('Share cancelado:', shareErr);
                        }
                    } else {
                        this._triggerDownload(blob);
                        if (confirm('✅ ¡Tu Carta FUT HD se ha descargado a tu galería!\n\n¿Quieres abrir Instagram ahora para subirla a tu Historia? (La mención @somospadelbarcelona_ ya está copiada al portapapeles)')) {
                            if (window.SocialChannelsService) {
                                window.SocialChannelsService.openInstagram();
                            } else {
                                window.open('https://www.instagram.com/somospadelbarcelona_/?hl=es', '_blank');
                            }
                        }
                    }

                    if (btn) {
                        btn.innerHTML = '✅ ¡Listo!';
                        setTimeout(() => { btn.innerHTML = originalText; btn.disabled = false; }, 2000);
                    }
                }, 'image/png');
            } catch (err) {
                console.error('Error sharing story:', err);
                this.downloadStoryPNG();
                if (btn) {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }
            }
        },

        /**
         * Descarga directa en formato PNG
         */
        async downloadStoryPNG() {
            try {
                const canvas = await this.renderStoryCanvas();
                canvas.toBlob((blob) => {
                    if (blob) this._triggerDownload(blob);
                }, 'image/png');
            } catch (err) {
                console.error('Error generating download:', err);
                alert('Error al generar la imagen para descargar.');
            }
        },

        _triggerDownload(blob) {
            const link = document.createElement('a');
            link.download = `story_somospadel_${Date.now()}.png`;
            link.href = URL.createObjectURL(blob);
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 3000);
        },

        // ═══════════════════════════════════════════════════════════════════════
        // WIDGETS PROMOCIONALES REUTILIZABLES (INICIO, AMERICANAS Y ENTRENOS)
        // ═══════════════════════════════════════════════════════════════════════

        /**
         * Renderiza una mini-carta EA FC 26 en silueta escudo SVG para banners promocionales
         */
        renderMiniShield(data, size = 'md', themeOverride = null) {
            this._ensureStyles();
            const resolvedData = data || this.calculateCardData();
            const t = (themeOverride && CARD_THEMES[themeOverride]) ? CARD_THEMES[themeOverride] : (resolvedData.theme || CARD_THEMES.gold);
            const uid = `spfut_${++_svgUidCounter}`;
            const isSm = size === 'sm';
            const w = isSm ? '58px' : '82px';
            const h = isSm ? '82px' : '116px';
            const ovrSize = isSm ? '0.96rem' : '1.36rem';
            const posSize = isSm ? '0.38rem' : '0.48rem';
            const nameSize = isSm ? '0.40rem' : '0.49rem';
            const textShadow = t.isLightFace ? '0 1px 0 rgba(255,255,255,0.35)' : '0 1px 4px rgba(0,0,0,0.6)';

            const miniPortrait = resolvedData.hasCustomPhoto
                ? `<img src="${_escapeHtml(resolvedData.photoUrl)}" alt="${_escapeHtml(resolvedData.firstName)}" class="sp-fut-cutout-img" onerror="window.PadelFutCard && window.PadelFutCard._handlePhotoError(this, '${t.key}', true)">`
                : this._buildPadelSilhouetteSvg(t, `${uid}_sil`, true);

            return `
                <div class="sp-fut-mini-shield" style="
                    width: ${w}; height: ${h};
                    filter: drop-shadow(0 8px 14px ${t.glowShadow});
                    transform: rotate(-3deg);
                ">
                    ${this._buildSvgShieldFrame(t, uid, { mini: true })}
                    <div class="sp-fut-fx-layer">
                        <div class="sp-fut-holo-sweep"></div>
                    </div>

                    <div style="
                        position: relative; z-index: 4;
                        width: 100%; height: 100%;
                        padding: ${isSm ? '6px 5px 5px' : '8px 7px 7px'};
                        box-sizing: border-box;
                        display: flex; flex-direction: column; justify-content: space-between;
                    ">
                        <!-- Zona superior: OVR/POS + silueta/retrato sin caja -->
                        <div style="display: flex; align-items: flex-end; justify-content: space-between; height: ${isSm ? '38px' : '56px'};">
                            <div style="display: flex; flex-direction: column; align-items: center; line-height: 0.88; align-self: flex-start; padding-top: ${isSm ? '2px' : '3px'}; width: ${isSm ? '19px' : '25px'}; flex-shrink: 0;">
                                <span style="font-size: ${ovrSize}; font-weight: 950; color: ${t.textPrimary}; font-variant-numeric: tabular-nums; text-shadow: ${textShadow};">${resolvedData.ovr}</span>
                                <span style="font-size: ${posSize}; font-weight: 900; color: ${t.textPrimary}; margin-top: 1px; letter-spacing: 0.4px;">${resolvedData.position}</span>
                            </div>
                            <div style="flex: 1; height: ${isSm ? '36px' : '53px'}; display: flex; align-items: flex-end; justify-content: center; overflow: hidden; margin-left: -2px;">
                                ${miniPortrait}
                            </div>
                        </div>

                        <!-- Nombre + mini emblema club transparente -->
                        <div style="text-align: center; padding-top: 1px;">
                            <div style="font-size: ${nameSize}; font-weight: 950; color: ${t.textPrimary}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: 0.4px; line-height: 1.05; text-shadow: ${textShadow};">
                                ${_escapeHtml(resolvedData.firstName.toUpperCase())}
                            </div>
                            <div style="display: flex; align-items: center; justify-content: center; gap: 3px; margin-top: ${isSm ? '2px' : '3px'};">
                                <img src="${CLUB_LOGO_PNG}" alt="SP" style="width: ${isSm ? '10px' : '12px'}; height: ${isSm ? '10px' : '12px'}; object-fit: contain; display: block;">
                                <span style="font-size: ${isSm ? '0.33rem' : '0.39rem'}; font-weight: 950; color: ${t.labelColor}; letter-spacing: 0.3px;">
                                    ${resolvedData.level}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        },

        /**
         * Tarjeta Escaparate PRO para la página de INICIO (debajo de Entrenos)
         */
        renderHomePromoCard(user = null) {
            this._ensureStyles();
            const resolvedUser = user || this._resolveCurrentUser();
            const data = this.calculateCardData(resolvedUser ? { user: resolvedUser } : {});
            const t = data.theme || CARD_THEMES.gold;
            const hasUser = Boolean(resolvedUser && (resolvedUser.name || resolvedUser.displayName || resolvedUser.uid || resolvedUser.id));
            const bannerAccent = t.bannerAccent || '#FACC15';

            // Top 2 atributos para mostrar una vista previa limpia y personal
            const sortedStats = Object.entries(data.attributes)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 2);

            return `
                <div id="sp-fut-home-promo-card" style="
                    position: relative;
                    border-radius: 20px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #0b1220 0%, #111c33 58%, #0c1424 100%);
                    border: 1.5px solid rgba(255, 255, 255, 0.14);
                    box-shadow: 0 12px 26px rgba(9, 13, 24, 0.24), 0 0 0 1px rgba(255,255,255,0.04) inset;
                    padding: 14px;
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    box-sizing: border-box;
                    font-family: 'Outfit', sans-serif;
                ">
                    <!-- Acento superior sutil acorde al tier -->
                    <div aria-hidden="true" style="position: absolute; top: 0; left: 0; right: 0; height: 2.5px; background: linear-gradient(90deg, ${bannerAccent}, #CCFF00, transparent); opacity: 0.85; pointer-events: none;"></div>
                    <!-- Spotlight suave tras el mini escudo -->
                    <div aria-hidden="true" style="position: absolute; top: 50%; left: 52px; transform: translate(-50%, -50%); width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle, ${t.glowShadow} 0%, transparent 72%); pointer-events: none;"></div>

                    <!-- Mini Escudo EA FC 26 clicable -->
                    <div role="button" tabindex="0" aria-label="Abrir mi Carta FUT"
                         onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_shield' }); window.PadelFutCard && window.PadelFutCard.open();"
                         style="position: relative; z-index: 2; cursor: pointer; padding: 2px; flex-shrink: 0;">
                        ${this.renderMiniShield(data, 'md')}
                    </div>

                    <!-- Copy limpio + stats preview + CTAs -->
                    <div style="position: relative; z-index: 2; flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <span style="background: rgba(255,255,255,0.08); color: ${bannerAccent}; border: 1px solid rgba(255,255,255,0.16); font-size: 0.56rem; font-weight: 950; padding: 2px 7px; border-radius: 6px; letter-spacing: 0.45px; text-transform: uppercase;">
                                EA FC 26 · CARTA OFICIAL
                            </span>
                            <span style="color: #94a3b8; font-size: 0.56rem; font-weight: 850; letter-spacing: 0.3px;">
                                ${t.tierBadge} · ${data.playStyle.icon} ${data.playStyle.label}
                            </span>
                        </div>

                        <h3 style="margin: 0; font-size: 1.02rem; font-weight: 950; color: #ffffff; line-height: 1.18; letter-spacing: -0.2px;">
                            ${hasUser ? `${_escapeHtml(data.firstName)}, tu media es <span style="color: ${bannerAccent};">OVR ${data.ovr}</span>` : 'Tu Carta FUT Oficial de Pádel'}
                        </h3>

                        <!-- Micro-píldoras de stats reales -->
                        <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                            ${sortedStats.map(([k, v]) => `
                                <span style="background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.10); color: #e2e8f0; font-size: 0.61rem; font-weight: 900; padding: 2px 7px; border-radius: 7px; font-variant-numeric: tabular-nums;">
                                    ${k} <span style="color: ${bannerAccent};">${v}</span>
                                </span>
                            `).join('')}
                            <span style="background: rgba(204,255,0,0.10); border: 1px solid rgba(204,255,0,0.25); color: #CCFF00; font-size: 0.61rem; font-weight: 900; padding: 2px 7px; border-radius: 7px; font-variant-numeric: tabular-nums;">
                                LVL ${data.level}
                            </span>
                        </div>

                        <div style="display: flex; align-items: center; gap: 7px; margin-top: 2px; flex-wrap: wrap;">
                            <button type="button"
                                onclick="window.PlayerView?.haptic?.(25); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_open_btn' }); window.PadelFutCard && window.PadelFutCard.open();"
                                style="
                                    flex: 1; min-width: 112px;
                                    background: linear-gradient(135deg, #CCFF00 0%, #a3e635 100%);
                                    color: #090d16; border: none; border-radius: 10px;
                                    padding: 8px 12px; font-size: 0.74rem; font-weight: 950;
                                    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                                    box-shadow: 0 4px 14px rgba(204, 255, 0, 0.24); white-space: nowrap;
                                ">
                                <i class="fas fa-id-card"></i> Ver mi Carta
                            </button>
                            <button type="button"
                                onclick="window.PlayerView?.haptic?.(25); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_story_btn' }); window.PadelFutCard && window.PadelFutCard.open(null, { autoStory: true });"
                                style="
                                    background: rgba(255, 255, 255, 0.08);
                                    color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 10px;
                                    padding: 8px 11px; font-size: 0.72rem; font-weight: 850;
                                    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                                    white-space: nowrap; backdrop-filter: blur(6px);
                                ">
                                <i class="fab fa-instagram" style="color: #f472b6;"></i> Story 9:16
                            </button>
                        </div>
                    </div>
                </div>
            `;
        },

        /**
         * Banner promocional compacto y contextual para AMERICANAS o ENTRENOS
         * @param {'americanas'|'entrenos'} section
         * @param {Object|null} user
         */
        renderSectionPromoBanner(section = 'americanas', user = null) {
            this._ensureStyles();
            const resolvedUser = user || this._resolveCurrentUser();
            const isEntrenos = section === 'entrenos';
            const data = this.calculateCardData(resolvedUser ? { user: resolvedUser } : {});

            const cfg = isEntrenos ? {
                themeKey: 'entreno',
                bg: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #3b0724 100%)',
                border: 'rgba(255, 0, 127, 0.55)',
                badgeBg: 'rgba(255, 0, 127, 0.22)',
                badgeColor: '#fda4af',
                badgeText: `🎴 CARTA FUT · ACADEMY`,
                title: `Entrena y sube tus Stats · OVR ${data.ovr}`,
                sub: 'Mejora REM, VOL y DEF en pista y comparte tu Carta 9:16 en Stories.',
                btnBg: 'linear-gradient(135deg, #ff007f 0%, #e11d48 100%)',
                btnColor: '#ffffff',
                btnLabel: 'Mi Carta'
            } : {
                themeKey: data.themeKey,
                bg: 'linear-gradient(135deg, #070d18 0%, #0f172a 62%, #1a2408 100%)',
                border: 'rgba(204, 255, 0, 0.48)',
                badgeBg: 'rgba(204, 255, 0, 0.16)',
                badgeColor: '#CCFF00',
                badgeText: `🎴 CARTA FUT · ${data.cardTier}`,
                title: `Tu Carta en Americanas · OVR ${data.ovr}`,
                sub: 'Gana partidos para subir tu media · Toca a cualquier jugador para cotillearla.',
                btnBg: 'linear-gradient(135deg, #CCFF00 0%, #a3e600 100%)',
                btnColor: '#070d18',
                btnLabel: 'Ver Carta'
            };

            return `
                <div role="button" tabindex="0"
                     onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: '${section}_banner' }); window.PadelFutCard && window.PadelFutCard.open(null, { theme: '${isEntrenos ? 'entreno' : 'auto'}' });"
                     style="
                        width: 100%; box-sizing: border-box;
                        background: ${cfg.bg};
                        border: 1.5px solid ${cfg.border};
                        border-radius: 18px;
                        padding: 10px 12px;
                        display: flex; align-items: center; justify-content: space-between; gap: 11px;
                        cursor: pointer; position: relative; overflow: hidden;
                        box-shadow: 0 8px 20px rgba(7, 13, 24, 0.25);
                        font-family: 'Outfit', sans-serif;
                     ">
                    <div style="flex-shrink: 0; padding-left: 2px;">
                        ${this.renderMiniShield(data, 'sm', cfg.themeKey)}
                    </div>

                    <div style="flex: 1; min-width: 0;">
                        <div style="display: inline-flex; align-items: center; gap: 4px; background: ${cfg.badgeBg}; color: ${cfg.badgeColor}; border: 1px solid ${cfg.border}; font-size: 0.54rem; font-weight: 950; padding: 2px 7px; border-radius: 6px; letter-spacing: 0.4px; text-transform: uppercase;">
                            ${cfg.badgeText}
                        </div>
                        <div style="font-size: 0.84rem; font-weight: 950; color: #ffffff; margin-top: 3px; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            ${cfg.title}
                        </div>
                        <div style="font-size: 0.64rem; color: #cbd5e1; font-weight: 600; margin-top: 2px; line-height: 1.25;">
                            ${cfg.sub}
                        </div>
                    </div>

                    <button type="button"
                            onclick="event.stopPropagation(); window.PlayerView?.haptic?.(20); window.PadelFutCard && window.PadelFutCard.open(null, { theme: '${isEntrenos ? 'entreno' : 'auto'}' });"
                            style="
                                background: ${cfg.btnBg}; color: ${cfg.btnColor};
                                border: none; border-radius: 11px; padding: 8px 11px;
                                font-size: 0.68rem; font-weight: 950; cursor: pointer;
                                display: inline-flex; align-items: center; gap: 4px;
                                flex-shrink: 0; white-space: nowrap;
                                box-shadow: 0 4px 12px rgba(0,0,0,0.28);
                            ">
                        <span>${cfg.btnLabel}</span>
                        <i class="fas fa-arrow-right" style="font-size: 0.58rem;"></i>
                    </button>
                </div>
            `;
        },

        /**
         * Hidrata en el DOM los contenedores promocionales de Inicio, Americanas y Entrenos
         */
        hydratePromoWidgets(user = null) {
            if (typeof document === 'undefined') return;
            const resolvedUser = user || this._resolveCurrentUser();

            const homeRoot = document.getElementById('sp-fut-home-promo-root');
            if (homeRoot) {
                homeRoot.innerHTML = this.renderHomePromoCard(resolvedUser);
            }

            const ameRoot = document.getElementById('sp-fut-americanas-promo-root');
            if (ameRoot) {
                ameRoot.innerHTML = this.renderSectionPromoBanner('americanas', resolvedUser);
            }

            const entRoot = document.getElementById('sp-fut-entrenos-promo-root');
            if (entRoot) {
                entRoot.innerHTML = this.renderSectionPromoBanner('entrenos', resolvedUser);
            }

            const pillEl = document.getElementById('sp-greeting-fut-pill');
            if (pillEl) {
                const data = this.calculateCardData(resolvedUser ? { user: resolvedUser } : {});
                pillEl.innerHTML = `🎴 Carta · OVR ${data.ovr}`;
            }
        }
    };

    window.PadelFutCard = PadelFutCard;

    if (typeof document !== 'undefined') {
        setTimeout(() => {
            try { PadelFutCard.hydratePromoWidgets(); } catch (_) {}
        }, 0);
    }

    console.log('🎴 [PadelFutCard] EA FC 26 PRO Shield v2026_4 cargado.');
})();
