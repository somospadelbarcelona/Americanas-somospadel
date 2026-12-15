/**
 * 🎴 PadelFutCard.js — Cartas Premier Padel Pro / Sports Trading Card 2026
 * Módulo interactivo para "MI CARTA OFICIAL" y "COTILLEAR" jugadores en SomosPadel BCN.
 * Tarjeta deportiva vertical con esquinas redondeadas, foto a sangre con fundido oscuro,
 * 6 métricas 100% reales (NIV, VIC, ATA, SOL, FOR, EXP), panel interactivo de fórmulas,
 * tilt 3D, Story 9:16 HD y widgets promo.
 * SomosPadel BCN — 2026
 */
(function () {
    'use strict';

    const CLUB_LOGO_PNG = 'img/logo_neon.png';
    let _svgUidCounter = 0;

    const CARD_THEMES = {
        icon: {
            key: 'icon',
            label: 'ICON LEYENDA',
            shortLabel: 'ICON',
            tierBadge: 'ICON LEYENDA',
            isLightFace: false,
            borderGradient: 'linear-gradient(145deg, #FFFBEB 0%, #F59E0B 45%, #E2E8F0 78%, #FDE68A 100%)',
            bodyGradTop: '#0a0a0e',
            bodyGradMid: '#191610',
            bodyGradBot: '#08080b',
            textPrimary: '#FFFFFF',
            textMuted: '#E2E8F0',
            labelColor: '#CBD5E1',
            accent: '#FDE68A',
            accentDeep: '#D97706',
            accentSoft: 'rgba(253, 230, 138, 0.16)',
            accentText: '#0a0a0e',
            accentSecondary: '#E2E8F0',
            bannerAccent: '#FDE68A',
            dividerColor: 'rgba(253, 230, 138, 0.35)',
            photoGlow: 'rgba(253, 230, 138, 0.28)',
            glowShadow: 'rgba(245, 158, 11, 0.30)',
            silhouetteTop: '#4A3918',
            silhouetteBot: '#13100a',
            silhouetteRim: 'rgba(253, 230, 138, 0.72)',
            canvasStops: ['#FFFBEB', '#F59E0B', '#E2E8F0']
        },
        toty: {
            key: 'toty',
            label: 'TOTY VOLT',
            shortLabel: 'TOTY',
            tierBadge: 'TOTY VOLT',
            isLightFace: false,
            borderGradient: 'linear-gradient(145deg, #CCFF00 0%, #38BDF8 50%, #FDE047 100%)',
            bodyGradTop: '#060c1d',
            bodyGradMid: '#0c1b3d',
            bodyGradBot: '#050a18',
            textPrimary: '#FFFFFF',
            textMuted: '#BAE6FD',
            labelColor: '#93C5FD',
            accent: '#CCFF00',
            accentDeep: '#38BDF8',
            accentSoft: 'rgba(204, 255, 0, 0.16)',
            accentText: '#050a18',
            accentSecondary: '#38BDF8',
            bannerAccent: '#CCFF00',
            dividerColor: 'rgba(204, 255, 0, 0.38)',
            photoGlow: 'rgba(56, 189, 248, 0.34)',
            glowShadow: 'rgba(204, 255, 0, 0.28)',
            silhouetteTop: '#264E96',
            silhouetteBot: '#091533',
            silhouetteRim: 'rgba(204, 255, 0, 0.78)',
            canvasStops: ['#CCFF00', '#38BDF8', '#FDE047']
        },
        gold: {
            key: 'gold',
            label: 'GOLD RARE',
            shortLabel: 'GOLD',
            tierBadge: 'GOLD RARE',
            isLightFace: false,
            borderGradient: 'linear-gradient(145deg, #FEF08A 0%, #D97706 45%, #78350F 72%, #FDE047 100%)',
            bodyGradTop: '#0a0c12',
            bodyGradMid: '#14120c',
            bodyGradBot: '#090a0f',
            textPrimary: '#FFFFFF',
            textMuted: '#FDE68A',
            labelColor: '#CBD5E1',
            accent: '#FACC15',
            accentDeep: '#D97706',
            accentSoft: 'rgba(250, 204, 21, 0.16)',
            accentText: '#0a0c12',
            accentSecondary: '#FEF08A',
            bannerAccent: '#FACC15',
            dividerColor: 'rgba(250, 204, 21, 0.36)',
            photoGlow: 'rgba(250, 204, 21, 0.28)',
            glowShadow: 'rgba(250, 204, 21, 0.28)',
            silhouetteTop: '#4B3710',
            silhouetteBot: '#151109',
            silhouetteRim: 'rgba(250, 204, 21, 0.72)',
            canvasStops: ['#FEF08A', '#D97706', '#FDE047']
        },
        silver: {
            key: 'silver',
            label: 'SILVER PRO',
            shortLabel: 'SILVER',
            tierBadge: 'SILVER PRO',
            isLightFace: false,
            borderGradient: 'linear-gradient(145deg, #FFFFFF 0%, #94A3B8 50%, #38BDF8 100%)',
            bodyGradTop: '#0b1120',
            bodyGradMid: '#162033',
            bodyGradBot: '#090e1a',
            textPrimary: '#FFFFFF',
            textMuted: '#CBD5E1',
            labelColor: '#94A3B8',
            accent: '#E2E8F0',
            accentDeep: '#94A3B8',
            accentSoft: 'rgba(226, 232, 240, 0.14)',
            accentText: '#090e1a',
            accentSecondary: '#38BDF8',
            bannerAccent: '#E2E8F0',
            dividerColor: 'rgba(226, 232, 240, 0.30)',
            photoGlow: 'rgba(148, 163, 184, 0.30)',
            glowShadow: 'rgba(148, 163, 184, 0.26)',
            silhouetteTop: '#334155',
            silhouetteBot: '#0F172A',
            silhouetteRim: 'rgba(226, 232, 240, 0.74)',
            canvasStops: ['#FFFFFF', '#94A3B8', '#38BDF8']
        },
        bronze: {
            key: 'bronze',
            label: 'RISING BRONZE',
            shortLabel: 'BRONZE',
            tierBadge: 'RISING BRONZE',
            isLightFace: false,
            borderGradient: 'linear-gradient(145deg, #FFEDD5 0%, #EA580C 50%, #7C2D12 100%)',
            bodyGradTop: '#110b09',
            bodyGradMid: '#1f130e',
            bodyGradBot: '#0b0706',
            textPrimary: '#FFFFFF',
            textMuted: '#FED7AA',
            labelColor: '#CBD5E1',
            accent: '#FDBA74',
            accentDeep: '#EA580C',
            accentSoft: 'rgba(253, 186, 116, 0.16)',
            accentText: '#110b09',
            accentSecondary: '#FB923C',
            bannerAccent: '#FDBA74',
            dividerColor: 'rgba(253, 186, 116, 0.32)',
            photoGlow: 'rgba(251, 146, 60, 0.28)',
            glowShadow: 'rgba(234, 88, 12, 0.26)',
            silhouetteTop: '#4A240E',
            silhouetteBot: '#180D07',
            silhouetteRim: 'rgba(253, 186, 116, 0.72)',
            canvasStops: ['#FFEDD5', '#EA580C', '#7C2D12']
        },
        entreno: {
            key: 'entreno',
            label: 'ACADEMY PRO',
            shortLabel: 'ACADEMY',
            tierBadge: 'ACADEMY PRO',
            isLightFace: false,
            borderGradient: 'linear-gradient(145deg, #FF2A85 0%, #A855F7 50%, #00E5FF 100%)',
            bodyGradTop: '#0b0718',
            bodyGradMid: '#1a0b32',
            bodyGradBot: '#080412',
            textPrimary: '#FFFFFF',
            textMuted: '#FBCFE8',
            labelColor: '#F9A8D4',
            accent: '#FF4DA6',
            accentDeep: '#00E5FF',
            accentSoft: 'rgba(255, 77, 166, 0.18)',
            accentText: '#FFFFFF',
            accentSecondary: '#00E5FF',
            bannerAccent: '#FF4DA6',
            dividerColor: 'rgba(255, 77, 166, 0.38)',
            photoGlow: 'rgba(255, 42, 133, 0.34)',
            glowShadow: 'rgba(255, 42, 133, 0.30)',
            silhouetteTop: '#4C1D95',
            silhouetteBot: '#120729',
            silhouetteRim: 'rgba(0, 229, 255, 0.78)',
            canvasStops: ['#FF2A85', '#A855F7', '#00E5FF']
        }
    };

    const PLAYSTYLE_MAP = {
        NIV: { code: 'CLASE+', label: 'NIVEL PRO', icon: '⭐' },
        VIC: { code: 'GANADOR+', label: 'GANADOR', icon: '🏆' },
        ATA: { code: 'ATAQUE+', label: 'OFENSIVO', icon: '⚡' },
        SOL: { code: 'MURO+', label: 'MURO', icon: '🛡️' },
        FOR: { code: 'ONFIRE+', label: 'EN RACHA', icon: '🔥' },
        EXP: { code: 'CLUB+', label: 'VETERANO', icon: '💎' }
    };

    const DEBUT_PLAYSTYLE = { code: 'DEBUT', label: 'SIN PARTIDOS', icon: '🎾' };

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
        _cachedRealStatsByUid: {},
        _inflightStatsByUid: {},
        _cachedPlayerDocByUid: {},
        _inflightPlayerDocByUid: {},

        /**
         * Normaliza un token de lado de juego a Drive, Revés o Polivalente
         */
        _parseSideToken(rawVal) {
            if (rawVal === null || rawVal === undefined) return null;
            const norm = String(rawVal)
                .trim()
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
            if (!norm) return null;

            if (norm.includes('rev') || norm.includes('izq') || norm.includes('left') || norm.includes('backhand')) {
                return { kind: 'REV', code: 'REV', short: 'Revés', full: 'Revés (Izquierda)', adminValue: 'REVES', appValue: 'reves', isDefined: true };
            }
            if (norm.includes('drive') || norm.includes('drv') || norm.includes('der') || norm.includes('right') || norm.includes('forehand')) {
                return { kind: 'DRV', code: 'DRV', short: 'Drive', full: 'Drive (Derecha)', adminValue: 'DRIVE', appValue: 'drive', isDefined: true };
            }
            if (norm.includes('indiff') || norm.includes('indiferent') || norm.includes('ambos') || norm.includes('poli') || norm.includes('both') || norm.includes('cualquiera')) {
                return { kind: 'POL', code: 'POL', short: 'Polivalente', full: 'Polivalente (Ambos lados)', adminValue: 'INDIFF', appValue: 'ambos', isDefined: true };
            }
            return null;
        },

        /**
         * Resuelve el lado habitual de un jugador unificando los campos de BD (Admin + App + Legacy)
         * @param {Object|null} user
         */
        resolvePlayerSide(user) {
            const unknown = { kind: 'UNKNOWN', code: '—', short: 'Sin definir', full: 'Sin definir', adminValue: 'INDIFF', appValue: 'ambos', isDefined: false };
            if (!user || typeof user !== 'object') return unknown;

            const sidePref = this._parseSideToken(user.side_preference);
            if (sidePref && (sidePref.kind === 'DRV' || sidePref.kind === 'REV')) {
                return sidePref;
            }

            let firstPol = (sidePref && sidePref.kind === 'POL') ? sidePref : null;
            const candidates = [
                user.play_preference,
                user.preferred_side,
                user.position,
                user.posicion,
                user.play_side,
                user.lado,
                user.side
            ];

            for (const raw of candidates) {
                const parsed = this._parseSideToken(raw);
                if (!parsed) continue;
                if (parsed.kind === 'DRV' || parsed.kind === 'REV') {
                    return parsed;
                }
                if (parsed.kind === 'POL' && !firstPol) {
                    firstPol = parsed;
                }
            }

            return firstPol || unknown;
        },

        /**
         * Obtiene y cachea el documento autoritativo del jugador desde Firestore (`players/{uid}`)
         * @param {string} userId
         */
        async _fetchAuthoritativePlayerDoc(userId) {
            if (!userId || typeof window === 'undefined') return null;
            const key = String(userId).trim();
            if (!key) return null;

            if (this._cachedPlayerDocByUid[key]) {
                return this._cachedPlayerDocByUid[key];
            }
            if (this._inflightPlayerDocByUid[key]) {
                return await this._inflightPlayerDocByUid[key];
            }

            this._inflightPlayerDocByUid[key] = (async () => {
                try {
                    let docData = null;
                    if (window.FirebaseDB && window.FirebaseDB.players && typeof window.FirebaseDB.players.getById === 'function') {
                        docData = await window.FirebaseDB.players.getById(key);
                    } else if (window.db && typeof window.db.collection === 'function') {
                        const snap = await window.db.collection('players').doc(key).get();
                        if (snap && snap.exists) {
                            docData = { id: snap.id, ...snap.data() };
                        }
                    }
                    if (docData && typeof docData === 'object') {
                        this._cachedPlayerDocByUid[key] = docData;
                        return docData;
                    }
                    return null;
                } catch (_) {
                    return null;
                } finally {
                    delete this._inflightPlayerDocByUid[key];
                }
            })();

            return await this._inflightPlayerDocByUid[key];
        },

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
         * Inyecta estilos CSS globales para la Trading Card 3D, reflejos holográficos y widgets
         */
        _ensureStyles() {
            if (typeof document === 'undefined' || document.getElementById('padel-fut-card-pro-styles')) return;
            const style = document.createElement('style');
            style.id = 'padel-fut-card-pro-styles';
            style.textContent = `
                @keyframes spFutHoloSweep {
                    0% { transform: translateX(-150%) rotate(22deg); opacity: 0; }
                    15% { opacity: 0.65; }
                    45% { transform: translateX(170%) rotate(22deg); opacity: 0; }
                    100% { transform: translateX(170%) rotate(22deg); opacity: 0; }
                }
                @keyframes spFutCardReveal {
                    0% { opacity: 0; transform: scale(0.94) translateY(8px); }
                    100% { opacity: 1; transform: scale(1) translateY(0); }
                }
                .sp-fut-stage {
                    width: 100%;
                    display: flex;
                    justify-content: center;
                    perspective: 1100px;
                    padding: 4px 0 8px;
                    box-sizing: border-box;
                }
                .sp-fut-card-wrap {
                    width: min(322px, 100%);
                    aspect-ratio: 320 / 456;
                    border-radius: 26px;
                    padding: 2.5px;
                    box-sizing: border-box;
                    position: relative;
                    transform-style: preserve-3d;
                    transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
                    transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), filter 0.3s ease;
                    animation: spFutCardReveal 0.36s cubic-bezier(0.16, 1, 0.3, 1) both;
                    touch-action: pan-y;
                    user-select: none;
                    -webkit-user-select: none;
                }
                .sp-fut-card-wrap.is-tilting {
                    transition: transform 0.06s linear;
                }
                .sp-fut-card-inner {
                    width: 100%;
                    height: 100%;
                    border-radius: 23.5px;
                    overflow: hidden;
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    box-sizing: border-box;
                }
                .sp-fut-fx-layer {
                    position: absolute;
                    inset: 0;
                    border-radius: 23.5px;
                    overflow: hidden;
                    pointer-events: none;
                    z-index: 4;
                }
                .sp-fut-holo-sweep {
                    position: absolute;
                    top: -30%;
                    left: -45%;
                    width: 52%;
                    height: 165%;
                    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 45%, rgba(255,255,255,0.34) 50%, rgba(255,255,255,0.10) 55%, transparent 100%);
                    pointer-events: none;
                    animation: spFutHoloSweep 5.2s ease-in-out infinite;
                }
                .sp-fut-specular {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    background: radial-gradient(circle at var(--gx, 50%) var(--gy, 28%), rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 30%, transparent 60%);
                    mix-blend-mode: screen;
                }
                .sp-fut-prism {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    background: linear-gradient(125deg, transparent 15%, rgba(56,189,248,0.14) 34%, rgba(250,204,21,0.12) 50%, rgba(244,114,182,0.14) 68%, transparent 85%);
                    background-position: var(--gx, 50%) var(--gy, 28%);
                    mix-blend-mode: color-dodge;
                    opacity: 0.28;
                }
                .sp-fut-carbon-pattern {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    opacity: 0.055;
                    background-image: linear-gradient(30deg, #ffffff 12%, transparent 12.5%, transparent 87%, #ffffff 87.5%, #ffffff),
                        linear-gradient(150deg, #ffffff 12%, transparent 12.5%, transparent 87%, #ffffff 87.5%, #ffffff),
                        linear-gradient(30deg, #ffffff 12%, transparent 12.5%, transparent 87%, #ffffff 87.5%, #ffffff),
                        linear-gradient(150deg, #ffffff 12%, transparent 12.5%, transparent 87%, #ffffff 87.5%, #ffffff);
                    background-size: 16px 28px;
                    background-position: 0 0, 0 0, 8px 14px, 8px 14px;
                }
                .sp-fut-hero-photo {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    object-position: center 12%;
                    display: block;
                }
                .sp-fut-stat-row {
                    width: 100%;
                    background: transparent;
                    border: none;
                    border-radius: 9px;
                    padding: 4px 6px;
                    display: flex;
                    flex-direction: column;
                    cursor: pointer;
                    transition: background 0.16s ease, transform 0.14s ease;
                    font-family: 'Outfit', sans-serif;
                    box-sizing: border-box;
                    text-align: left;
                }
                .sp-fut-stat-row:hover {
                    background: rgba(255, 255, 255, 0.08);
                }
                .sp-fut-stat-row:active {
                    transform: scale(0.97);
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
                .sp-fut-mini-card {
                    position: relative;
                    flex-shrink: 0;
                    box-sizing: border-box;
                    user-select: none;
                    -webkit-user-select: none;
                }
                .sp-fut-mini-card-inner {
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    box-sizing: border-box;
                }
                @media (prefers-reduced-motion: reduce) {
                    .sp-fut-holo-sweep { animation: none !important; opacity: 0.10 !important; }
                    .sp-fut-card-wrap { animation: none !important; transition: none !important; transform: none !important; }
                }
            `;
            document.head.appendChild(style);
        },

        /**
         * Silueta atlética de jugador de pádel + pala (sin bordes duros) para jugadores sin foto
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
                            <stop offset="0%" stop-color="${t.silhouetteTop}" stop-opacity="0.92" />
                            <stop offset="100%" stop-color="${t.silhouetteBot}" stop-opacity="0.90" />
                        </linearGradient>
                    </defs>

                    <g opacity="0.94">
                        <ellipse cx="156" cy="58" rx="28" ry="34" transform="rotate(24 156 58)" fill="url(#${uid}_sil_racket)" stroke="${t.silhouetteRim}" stroke-width="${rimW}" />
                        <path d="M 142 89 L 132 114 L 142 118 L 154 94 Z" fill="url(#${uid}_sil_racket)" stroke="${t.silhouetteRim}" stroke-width="1" />
                        ${holes}
                    </g>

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
                    " fill="url(#${uid}_sil_body)" />
                    <path d="
                        M 15 214
                        C 17 176, 22 144, 31 130
                        C 44 110, 68 101, 83 95
                        L 84 83
                        C 79 78, 72 68, 72 55
                        C 71 36, 80 24, 94 24
                        C 110 24, 121 36, 120 55
                        C 120 68, 113 78, 108 83
                        L 109 95
                        C 128 101, 152 110, 165 130
                        C 174 144, 179 176, 181 214
                    " fill="none" stroke="${t.silhouetteRim}" stroke-width="${rimW}" stroke-linecap="round" stroke-linejoin="round" opacity="0.82" />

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
            const sil = this._buildPadelSilhouetteSvg(theme, uid, Boolean(compact));
            imgEl.parentElement.innerHTML = compact
                ? `<div style="width: 100%; height: 100%; display: flex; align-items: flex-end; justify-content: center; padding-top: 8px; box-sizing: border-box;">${sil}</div>`
                : `<div style="width: 100%; height: 100%; display: flex; align-items: flex-end; justify-content: center; padding-top: 26px; box-sizing: border-box;">${sil}</div>`;
        },

        /**
         * Calcula los datos 100% reales del jugador para su carta y desglose explicativo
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

            const rawUser = resolvedRaw.user || resolvedRaw || {};
            const userId = rawUser.id || rawUser.uid || rawUser.userId || resolvedRaw.id || resolvedRaw.uid || resolvedRaw.userId || '';
            const dbDoc = (userId && this._cachedPlayerDocByUid[String(userId)]) ? this._cachedPlayerDocByUid[String(userId)] : null;
            const user = { ...rawUser };
            if (dbDoc && typeof dbDoc === 'object') {
                ['side_preference', 'play_preference', 'preferred_side', 'position', 'posicion', 'play_side', 'lado', 'side'].forEach((k) => {
                    if (dbDoc[k] !== undefined && dbDoc[k] !== null && String(dbDoc[k]).trim() !== '') {
                        user[k] = dbDoc[k];
                    }
                });
                if (dbDoc.level !== undefined && dbDoc.level !== null && dbDoc.level !== '') user.level = dbDoc.level;
                if (dbDoc.self_rate_level !== undefined && dbDoc.self_rate_level !== null && dbDoc.self_rate_level !== '') user.self_rate_level = dbDoc.self_rate_level;
                if (dbDoc.photo_url || dbDoc.photoURL) user.photo_url = dbDoc.photo_url || dbDoc.photoURL;
                if (dbDoc.team_somospadel) user.team_somospadel = dbDoc.team_somospadel;
            }

            const rawName = (user.name || user.displayName || 'Jugador SomosPadel').trim();
            const level = parseFloat(user.level || user.nivel || user.self_rate_level || 3.5) || 3.5;
            const photoUrl = user.photo_url || user.photoURL || user.avatar || CLUB_LOGO_PNG;
            const team = (Array.isArray(user.team_somospadel) && user.team_somospadel.length > 0)
                ? user.team_somospadel[0]
                : (user.team || 'SomosPadel BCN');

            const currentUser = this._resolveCurrentUser();
            const myUid = currentUser ? (currentUser.id || currentUser.uid || '') : '';
            const isSubjectCurrentUser = !userId || (myUid && String(userId) === String(myUid));
            const storeState = (isSubjectCurrentUser && typeof window !== 'undefined' && window.Store && typeof window.Store.getState === 'function')
                ? window.Store.getState('playerStats')
                : null;
            const storeStats = storeState?.stats || {};
            const cachedStats = (userId && this._cachedRealStatsByUid[String(userId)]) ? this._cachedRealStatsByUid[String(userId)] : null;
            const stats = resolvedRaw.stats || cachedStats || storeStats || {};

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

            // Posición unificada desde BD: Drive (DRV), Revés (REV), Polivalente (POL) o Sin definir (—)
            const sideInfo = this.resolvePlayerSide(user);
            const position = sideInfo.code;
            const positionShort = sideInfo.short;
            const positionFull = sideInfo.full;
            const positionDefined = sideInfo.isDefined;

            // Partidos, victorias, juegos y forma 100% reales
            const matchesCount = stats.totalMatches !== undefined
                ? Number(stats.totalMatches)
                : (stats.matches !== undefined
                    ? Number(stats.matches)
                    : ((stats.won !== undefined || stats.wins !== undefined)
                        ? Number(stats.won ?? stats.wins ?? 0) + Number(stats.lost ?? stats.losses ?? 0) + Number(stats.ties ?? 0)
                        : Number(user.matches_played || user.total_matches || 0)));

            const winsCount = stats.wins !== undefined
                ? Number(stats.wins)
                : (stats.won !== undefined
                    ? Number(stats.won)
                    : (user.wins !== undefined ? Number(user.wins) : 0));

            const lossesCount = stats.losses !== undefined
                ? Number(stats.losses)
                : (stats.lost !== undefined
                    ? Number(stats.lost)
                    : Math.max(0, matchesCount - winsCount));

            let winRate = null;
            if (matchesCount > 0) {
                if (stats.winRate !== undefined && stats.winRate !== null) {
                    winRate = Math.round(Number(stats.winRate) || 0);
                } else if (user.win_rate !== undefined && user.win_rate !== null) {
                    winRate = Math.round(Number(user.win_rate) || 0);
                } else {
                    winRate = Math.round((winsCount / Math.max(1, matchesCount)) * 100);
                }
                winRate = Math.max(0, Math.min(100, winRate));
            }

            const gamesWon = Number(stats.gamesWon || 0);
            const gamesLost = Number(stats.gamesLost || 0);
            const hasGameScores = matchesCount > 0 && (gamesWon + gamesLost) > 0;
            const avgGamesFor = hasGameScores ? (gamesWon / matchesCount) : null;
            const avgGamesAgainst = hasGameScores ? (gamesLost / matchesCount) : null;

            let recentFormPct = (stats.recentFormPct !== undefined && stats.recentFormPct !== null)
                ? Number(stats.recentFormPct)
                : null;
            let recent5Count = Number(stats.recent5Count || 0);
            if (recentFormPct === null && matchesCount > 0 && isSubjectCurrentUser && storeState) {
                const guide = Array.isArray(storeState.formGuide) && storeState.formGuide.length > 0
                    ? storeState.formGuide.slice(0, 5)
                    : (Array.isArray(storeState.recentMatches) ? storeState.recentMatches.slice(0, 5).map(m => m.result) : []);
                if (guide.length > 0) {
                    recent5Count = guide.length;
                    const pts = guide.reduce((acc, code) => {
                        const c = String(code || '').toUpperCase();
                        if (c === 'W' || c === 'V' || c === 'WON') return acc + 1;
                        if (c === 'D' || c === 'E' || c === 'TIED') return acc + 0.5;
                        return acc;
                    }, 0);
                    recentFormPct = Math.round((pts / recent5Count) * 100);
                }
            }

            const streakCount = Number(stats.streakCount || user.streak || 0);
            const streakType = stats.streakType || (user.streak > 0 ? 'won' : null);
            const streakRaw = stats.streakText || (user.streak > 0 ? `🔥 ${user.streak}V` : '');

            // 6 Métricas 100% reales en escala FUT (0-99) o null si faltan partidos
            const niv = Math.min(99, Math.max(40, Math.round(42 + (level * 10.2))));
            const vic = (matchesCount > 0 && winRate !== null)
                ? Math.min(99, Math.max(35, Math.round(35 + (winRate * 0.64))))
                : null;
            const ata = hasGameScores
                ? Math.min(99, Math.max(40, Math.round(36 + (avgGamesFor * 10))))
                : null;
            const sol = hasGameScores
                ? Math.min(99, Math.max(40, Math.round(99 - (avgGamesAgainst * 8.5))))
                : null;
            const streakBonus = streakType === 'won' ? Math.min(6, (streakCount || 0) * 2) : 0;
            const forVal = (matchesCount > 0 && recentFormPct !== null)
                ? Math.min(99, Math.max(38, Math.round(42 + (recentFormPct * 0.52) + streakBonus)))
                : null;
            const exp = matchesCount > 0
                ? Math.min(99, Math.max(45, Math.round(42 + (Math.log2(matchesCount + 1) * 11))))
                : null;

            // OVR real (nivel base + bonus/ajuste real de winRate cuando existen partidos)
            const wrBonus = (matchesCount > 0 && winRate !== null) ? Math.round((winRate - 50) * 0.12) : 0;
            const ovr = Math.min(99, Math.max(50, niv + wrBonus));

            const levelStr = level.toFixed(2);
            const ovrSign = wrBonus >= 0 ? `+${wrBonus}` : String(wrBonus);
            const ovrFormulaText = (matchesCount > 0 && winRate !== null)
                ? `Parte de tu NIV (${niv}) y ajusta hasta ±6 pts según tu % de victorias frente al 50% (WR ${winRate}% → ${ovrSign} pt).`
                : `Con 0 partidos registrados equivale directamente a tu NIV real (${niv}).`;

            // Rareza automática según OVR
            let autoThemeKey = 'bronze';
            if (ovr >= 90) autoThemeKey = 'icon';
            else if (ovr >= 84) autoThemeKey = 'toty';
            else if (ovr >= 77) autoThemeKey = 'gold';
            else if (ovr >= 70) autoThemeKey = 'silver';

            const requestedTheme = resolvedRaw.themeOverride || (this.selectedTheme && this.selectedTheme !== 'auto' ? this.selectedTheme : null);
            const activeThemeKey = (requestedTheme && CARD_THEMES[requestedTheme]) ? requestedTheme : autoThemeKey;
            const theme = CARD_THEMES[activeThemeKey] || CARD_THEMES.gold;

            const usedRecentCount = recent5Count || Math.min(5, matchesCount);
            const attributes = { NIV: niv, VIC: vic, ATA: ata, SOL: sol, FOR: forVal, EXP: exp };
            const attributeDetails = [
                {
                    key: 'NIV',
                    label: 'Nivel ELO',
                    value: niv,
                    rawText: `Nivel ${levelStr}`,
                    formula: `Nivel oficial ${levelStr} convertido a escala 40–99 (42 + ${levelStr} × 10,2).`
                },
                {
                    key: 'VIC',
                    label: 'Efectividad',
                    value: vic,
                    rawText: vic !== null ? `${winRate}% (${winsCount}V / ${matchesCount}P)` : 'Sin partidos aún',
                    formula: vic !== null
                        ? `${winRate}% de victorias reales (${winsCount}V de ${matchesCount}P) en escala 35–99 (35 + ${winRate} × 0,64).`
                        : 'Sin partidos registrados todavía.'
                },
                {
                    key: 'ATA',
                    label: 'Ataque (J+/P)',
                    value: ata,
                    rawText: ata !== null ? `${avgGamesFor.toFixed(1)} juegos/partido (${gamesWon} total)` : 'Sin marcadores aún',
                    formula: ata !== null
                        ? `Media de ${avgGamesFor.toFixed(1)} juegos ganados por partido (${gamesWon} totales) → 36 + media × 10.`
                        : 'Sin marcadores registrados todavía.'
                },
                {
                    key: 'SOL',
                    label: 'Solidez (J-/P)',
                    value: sol,
                    rawText: sol !== null ? `${avgGamesAgainst.toFixed(1)} encajados/partido (${gamesLost} total)` : 'Sin marcadores aún',
                    formula: sol !== null
                        ? `Media de ${avgGamesAgainst.toFixed(1)} juegos encajados por partido (${gamesLost} totales) → 99 − encajados × 8,5.`
                        : 'Sin marcadores registrados todavía.'
                },
                {
                    key: 'FOR',
                    label: 'Forma Reciente',
                    value: forVal,
                    rawText: forVal !== null ? `${recentFormPct}% últimos ${usedRecentCount}P` : 'Sin partidos recientes',
                    formula: forVal !== null
                        ? `${recentFormPct}% de puntos en tus últimos ${usedRecentCount} partidos` + (streakBonus > 0 ? ` + ${streakBonus} pts por racha activa (${streakRaw}).` : ' (42 + % × 0,52).')
                        : 'Sin partidos recientes todavía.'
                },
                {
                    key: 'EXP',
                    label: 'Experiencia',
                    value: exp,
                    rawText: exp !== null ? `${matchesCount} ${matchesCount === 1 ? 'partido' : 'partidos'}` : '0 partidos',
                    formula: exp !== null
                        ? `${matchesCount} partidos oficiales jugados en el club (escala logarítmica 42 + log₂(partidos + 1) × 11).`
                        : '0 partidos oficiales registrados todavía.'
                }
            ];

            // PlayStyle+ basado en el mejor atributo real (o DEBUT si no tiene partidos)
            let topAttrKey = 'NIV';
            let playStyle = DEBUT_PLAYSTYLE;
            if (matchesCount > 0) {
                let topAttrVal = -1;
                ['VIC', 'ATA', 'SOL', 'FOR', 'EXP', 'NIV'].forEach((k) => {
                    const v = attributes[k];
                    if (v !== null && v !== undefined && v > topAttrVal) {
                        topAttrVal = v;
                        topAttrKey = k;
                    }
                });
                playStyle = PLAYSTYLE_MAP[topAttrKey] || PLAYSTYLE_MAP.NIV;
            }

            const upperName = rawName.toUpperCase();
            const firstName = rawName.split(/\s+/)[0] || 'Jugador';
            const nameFontSize = upperName.length > 18 ? '0.96rem' : (upperName.length > 14 ? '1.12rem' : '1.26rem');
            const cardSubline = (matchesCount > 0 && winRate !== null)
                ? `${theme.tierBadge} · LVL ${levelStr} · WR ${winRate}%`
                : `${theme.tierBadge} · LVL ${levelStr} · 0 PJ`;

            return {
                userId,
                name: upperName,
                displayName: rawName,
                firstName,
                nameFontSize,
                level: levelStr,
                ovr,
                ovrFormulaText,
                position,
                positionShort,
                positionFull,
                positionDefined,
                team,
                photoUrl,
                hasCustomPhoto,
                winRate,
                matchesCount,
                winsCount,
                lossesCount,
                gamesWon,
                gamesLost,
                streakText: streakRaw,
                autoThemeKey,
                themeKey: activeThemeKey,
                theme,
                cardTier: theme.tierBadge,
                cardSubline,
                tierColor: theme.accent,
                tierBorder: theme.borderGradient,
                glowColor: theme.glowShadow,
                playStyle,
                topAttrKey,
                attributes,
                attributeDetails
            };
        },

        /**
         * Genera el HTML del panel desplegable "¿Cómo se calculan mis stats?"
         */
        _buildFormulaPanelHtml(data, highlightKey = null) {
            const resolved = data || this.currentData || this.calculateCardData();
            const t = resolved.theme || CARD_THEMES.gold;
            const details = Array.isArray(resolved.attributeDetails) ? resolved.attributeDetails : [];

            return `
                <div style="
                    background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 16px;
                    padding: 12px; display: flex; flex-direction: column; gap: 8px;
                    box-shadow: inset 0 1px 0 rgba(255,255,255,0.8);
                ">
                    <!-- Resumen OVR -->
                    <div style="
                        background: #0f172a; color: #ffffff; border-radius: 12px;
                        padding: 10px 12px; display: flex; flex-direction: column; gap: 3px;
                        border: 1px solid rgba(255,255,255,0.08);
                    ">
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                            <span style="font-size: 0.68rem; font-weight: 950; color: ${t.bannerAccent || '#FACC15'}; letter-spacing: 0.6px; text-transform: uppercase;">
                                ⚡ Media Global · OVR ${resolved.ovr}
                            </span>
                            <span style="font-size: 0.60rem; font-weight: 850; color: #94a3b8;">
                                ${resolved.matchesCount > 0 ? `${resolved.matchesCount} partidos` : '0 partidos'}
                            </span>
                        </div>
                        <div style="font-size: 0.70rem; font-weight: 600; color: #e2e8f0; line-height: 1.35;">
                            ${_escapeHtml(resolved.ovrFormulaText || '')}
                        </div>
                    </div>

                    <!-- 6 Stats Reales -->
                    <div style="display: flex; flex-direction: column; gap: 6px;">
                        ${details.map((d) => {
                            const isHl = highlightKey && highlightKey === d.key;
                            const hasVal = d.value !== null && d.value !== undefined;
                            return `
                                <div style="
                                    background: ${isHl ? '#fffbeb' : '#ffffff'};
                                    border: 1.5px solid ${isHl ? '#f59e0b' : '#e2e8f0'};
                                    border-radius: 11px; padding: 8px 10px;
                                    display: flex; flex-direction: column; gap: 2px;
                                    transition: all 0.2s ease;
                                ">
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                                        <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                                            <span style="
                                                background: #0f172a; color: ${t.bannerAccent || '#CCFF00'};
                                                font-size: 0.60rem; font-weight: 950; padding: 2px 6px;
                                                border-radius: 6px; letter-spacing: 0.4px;
                                            ">${d.key}</span>
                                            <span style="font-size: 0.74rem; font-weight: 900; color: #0f172a;">${_escapeHtml(d.label)}</span>
                                        </div>
                                        <span style="font-size: 0.96rem; font-weight: 950; color: ${hasVal ? '#0f172a' : '#94a3b8'}; font-variant-numeric: tabular-nums;">
                                            ${hasVal ? d.value : '—'}
                                        </span>
                                    </div>
                                    <div style="font-size: 0.66rem; font-weight: 600; color: #475569; line-height: 1.32;">
                                        ${_escapeHtml(d.formula || d.rawText)}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        },

        /**
         * Abre/cierra el panel explicativo de cómo se calculan las estadísticas
         * @param {string|null} highlightKey
         */
        toggleFormulaInfo(highlightKey = null) {
            try { window.PlayerView?.haptic?.(12); } catch (_) {}
            const panel = document.getElementById('sp-fut-formula-panel');
            const chevron = document.getElementById('sp-fut-formula-chevron');
            if (!panel) return;

            if (highlightKey) {
                panel.innerHTML = this._buildFormulaPanelHtml(this.currentData, highlightKey);
                panel.style.display = 'block';
                if (chevron) chevron.style.transform = 'rotate(180deg)';
                try { panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
                return;
            }

            const isHidden = panel.style.display === 'none' || !panel.style.display;
            if (isHidden) {
                panel.innerHTML = this._buildFormulaPanelHtml(this.currentData, null);
                panel.style.display = 'block';
                if (chevron) chevron.style.transform = 'rotate(180deg)';
            } else {
                panel.style.display = 'none';
                if (chevron) chevron.style.transform = 'rotate(0deg)';
            }
        },

        /**
         * Genera el HTML de la Tarjeta Deportiva Moderna Premier Padel Pro (3D)
         */
        _buildShieldCardHtml(data) {
            const t = data.theme || CARD_THEMES.gold;
            const uid = `spfut_${++_svgUidCounter}`;
            const safeName = _escapeHtml(data.name);
            const safePhoto = _escapeHtml(data.photoUrl);

            const attrsAll = (Array.isArray(data.attributeDetails) && data.attributeDetails.length === 6)
                ? data.attributeDetails.map(d => ({ k: d.key, v: d.value, rawText: d.rawText, label: d.label }))
                : [
                    { k: 'NIV', v: data.attributes.NIV, rawText: `Nivel ${data.level}`, label: 'Nivel ELO' },
                    { k: 'VIC', v: data.attributes.VIC, rawText: 'Sin partidos aún', label: 'Efectividad' },
                    { k: 'ATA', v: data.attributes.ATA, rawText: 'Sin marcadores aún', label: 'Ataque' },
                    { k: 'SOL', v: data.attributes.SOL, rawText: 'Sin marcadores aún', label: 'Solidez' },
                    { k: 'FOR', v: data.attributes.FOR, rawText: 'Sin partidos recientes', label: 'Forma' },
                    { k: 'EXP', v: data.attributes.EXP, rawText: '0 partidos', label: 'Experiencia' }
                ];

            const renderStatRow = (item) => {
                const isMissing = item.v === null || item.v === undefined;
                const isTop = !isMissing && item.k === data.topAttrKey;
                const valColor = isTop ? t.accent : '#FFFFFF';
                const lblColor = isTop ? t.accent : '#94a3b8';
                const displayVal = isMissing ? '—' : String(item.v);
                const valOpacity = isMissing ? '0.38' : '1';
                const barWidth = isMissing ? 0 : Math.max(12, Math.min(100, item.v));
                const accentDeep = t.accentDeep || t.accent;
                const barBg = isTop
                    ? `linear-gradient(90deg, ${accentDeep}, ${t.accent})`
                    : (!isMissing && item.v >= 80 ? t.accent : 'rgba(255,255,255,0.68)');
                const barShadow = isTop ? `0 0 8px ${t.photoGlow}` : 'none';
                const tooltip = `${item.label || item.k}: ${item.rawText || 'Sin datos'} (Toca para ver fórmula)`;
                return `
                    <button type="button"
                        class="sp-fut-stat-row"
                        onclick="event.stopPropagation(); window.PadelFutCard && window.PadelFutCard.toggleFormulaInfo('${item.k}');"
                        title="${_escapeHtml(tooltip)}"
                        style="background: ${isTop ? t.accentSoft : 'transparent'};">
                        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px; width: 100%;">
                            <span style="font-size: 1.24rem; font-weight: 950; color: ${valColor}; opacity: ${valOpacity}; line-height: 1; font-variant-numeric: tabular-nums; text-shadow: ${isTop ? `0 0 10px ${t.photoGlow}` : 'none'};">${displayVal}</span>
                            <span style="font-size: 0.68rem; font-weight: 900; color: ${lblColor}; letter-spacing: 0.9px;">${item.k}${isTop ? ' ★' : ''}</span>
                        </div>
                        <div style="width: 100%; height: 3px; border-radius: 99px; background: rgba(255,255,255,0.10); overflow: hidden; margin-top: 3px;">
                            <div style="width: ${barWidth}%; height: 100%; border-radius: 99px; background: ${barBg}; box-shadow: ${barShadow};"></div>
                        </div>
                    </button>
                `;
            };

            const leftCol = attrsAll.slice(0, 3);
            const rightCol = attrsAll.slice(3, 6);
            const accentDeep = t.accentDeep || t.accent;

            const heroVisual = data.hasCustomPhoto
                ? `<img src="${safePhoto}" alt="${safeName}" class="sp-fut-hero-photo" onerror="window.PadelFutCard && window.PadelFutCard._handlePhotoError(this, '${t.key}', false)">`
                : `<div style="width: 100%; height: 100%; display: flex; align-items: flex-end; justify-content: center; padding-top: 22px; box-sizing: border-box;">
                        <div style="width: 196px; height: 204px;">${this._buildPadelSilhouetteSvg(t, `${uid}_sil`, false)}</div>
                   </div>`;

            return `
                <div class="sp-fut-stage">
                    <div id="padel-fut-card-element" class="sp-fut-card-wrap" style="background: ${t.borderGradient}; box-shadow: 0 22px 44px rgba(0,0,0,0.48), 0 0 32px ${t.glowShadow};">
                        <div class="sp-fut-card-inner" style="background: linear-gradient(180deg, ${t.bodyGradTop} 0%, ${t.bodyGradMid} 54%, ${t.bodyGradBot} 100%);">

                            <!-- Reflejo especular + prisma diagonal + barrido holo -->
                            <div class="sp-fut-fx-layer">
                                <div class="sp-fut-prism"></div>
                                <div class="sp-fut-specular"></div>
                                <div class="sp-fut-holo-sweep"></div>
                            </div>

                            <!-- Marco biselado interior sutil -->
                            <div aria-hidden="true" style="position: absolute; inset: 6px; border-radius: 19px; border: 1px solid rgba(255,255,255,0.11); pointer-events: none; z-index: 6;"></div>

                            <!-- ZONA HERO SUPERIOR (FOTO A SANGRE / SILUETA + RAIL FIFA 27) -->
                            <div style="position: relative; width: 100%; height: 232px; flex-shrink: 0; overflow: hidden;">
                                <!-- Glow radial de fondo detrás del retrato -->
                                <div aria-hidden="true" style="position: absolute; inset: 0; background: radial-gradient(circle at 60% 40%, ${t.photoGlow} 0%, transparent 72%); pointer-events: none;"></div>

                                ${heroVisual}

                                <!-- Viñeta lateral izquierda para rail FIFA 27 sin caja -->
                                <div aria-hidden="true" style="
                                    position: absolute; inset: 0; pointer-events: none;
                                    background: linear-gradient(90deg,
                                        rgba(6,9,18,0.88) 0%,
                                        rgba(6,9,18,0.52) 25%,
                                        rgba(6,9,18,0.08) 54%,
                                        transparent 74%);
                                "></div>

                                <!-- Fundido horizontal inferior hacia el panel de datos -->
                                <div aria-hidden="true" style="
                                    position: absolute; inset: 0; pointer-events: none;
                                    background: linear-gradient(180deg,
                                        rgba(6,9,18,0.26) 0%,
                                        rgba(6,9,18,0.0) 28%,
                                        rgba(6,9,18,0.72) 74%,
                                        ${t.bodyGradMid} 100%);
                                "></div>

                                <!-- RAIL IZQUIERDO CLÁSICO FIFA 27 (OVR metálico + POS + Club + PlayStyle+) -->
                                <div style="
                                    position: absolute; top: 14px; left: 16px; width: 66px; z-index: 5;
                                    display: flex; flex-direction: column; align-items: center;
                                ">
                                    <div style="
                                        font-size: 3.05rem; font-weight: 950; line-height: 0.84;
                                        letter-spacing: -2px; font-variant-numeric: tabular-nums;
                                        background: linear-gradient(180deg, #FFFFFF 8%, ${t.accent} 58%, ${accentDeep} 100%);
                                        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
                                        filter: drop-shadow(0 4px 14px rgba(0,0,0,0.78));
                                    ">${data.ovr}</div>
                                    <div style="
                                        font-size: 0.92rem; font-weight: 950; color: #FFFFFF;
                                        letter-spacing: 2px; text-transform: uppercase; line-height: 1; margin-top: 3px;
                                        text-shadow: 0 2px 8px rgba(0,0,0,0.85);
                                    ">${data.position}</div>
                                    <div style="width: 30px; height: 2px; background: linear-gradient(90deg, transparent, ${t.accent}, transparent); margin: 5px 0 6px;"></div>
                                    <img src="${CLUB_LOGO_PNG}" alt="SomosPadel BCN" style="width: 26px; height: 26px; object-fit: contain; display: block; filter: drop-shadow(0 3px 8px rgba(0,0,0,0.7));">
                                    <div title="Perfil destacado: ${data.playStyle.label}" style="
                                        margin-top: 6px; padding: 2.5px 6px; border-radius: 6px;
                                        background: rgba(6,9,18,0.68); border: 1px solid ${t.dividerColor};
                                        color: ${t.accent}; font-size: 0.46rem; font-weight: 950;
                                        letter-spacing: 0.4px; white-space: nowrap;
                                        backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
                                    ">${data.playStyle.icon} ${data.playStyle.code}</div>
                                </div>

                                <!-- STACK SUPERIOR DERECHO: TIER + RACHA -->
                                <div style="
                                    position: absolute; top: 14px; right: 14px; z-index: 5;
                                    display: flex; flex-direction: column; align-items: flex-end; gap: 5px;
                                ">
                                    <div style="
                                        display: inline-flex; align-items: center; gap: 5px;
                                        padding: 4px 9px; border-radius: 999px;
                                        background: rgba(6, 9, 18, 0.72);
                                        border: 1px solid rgba(255, 255, 255, 0.15);
                                        backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
                                    ">
                                        <span style="width: 6px; height: 6px; border-radius: 50%; background: ${t.accent}; box-shadow: 0 0 8px ${t.accent};"></span>
                                        <span style="font-size: 0.50rem; font-weight: 950; color: #FFFFFF; letter-spacing: 0.6px; text-transform: uppercase;">
                                            ${t.tierBadge}
                                        </span>
                                        <span style="font-size: 0.46rem; font-weight: 900; color: ${t.accent}; opacity: 0.9;">27</span>
                                    </div>
                                    ${data.streakText && data.streakText !== '—' ? `
                                        <span style="
                                            padding: 2px 7px; border-radius: 999px;
                                            background: rgba(16,185,129,0.22); border: 1px solid rgba(16,185,129,0.45);
                                            color: #6ee7b7; font-size: 0.48rem; font-weight: 900; white-space: nowrap;
                                            backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
                                        ">${_escapeHtml(data.streakText)}</span>
                                    ` : ''}
                                </div>
                            </div>

                            <!-- ZONA INFERIOR: TEXTURA CARBONO + NOMBRE HORIZON + PANEL 3x2 FUT 27 -->
                            <div style="
                                position: relative; z-index: 5;
                                flex: 1; display: flex; flex-direction: column; justify-content: space-between;
                                padding: 0 16px 13px; margin-top: -28px; box-sizing: border-box;
                            ">
                                <div class="sp-fut-carbon-pattern"></div>

                                <!-- Placa de nombre Horizon -->
                                <div style="position: relative; z-index: 2; text-align: center;">
                                    <div style="height: 1.5px; background: linear-gradient(90deg, transparent 4%, ${t.accent} 50%, transparent 96%); margin-bottom: 6px; opacity: 0.72;"></div>
                                    <div style="
                                        font-size: ${data.nameFontSize}; font-weight: 950; color: #FFFFFF;
                                        text-transform: uppercase; letter-spacing: 1.1px; line-height: 1.08;
                                        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                                        text-shadow: 0 3px 14px rgba(0,0,0,0.92);
                                    ">${safeName}</div>

                                    <div style="display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 4px; flex-wrap: wrap;">
                                        <span style="background: ${t.accentSoft}; color: ${t.accent}; border: 1px solid ${t.dividerColor}; font-size: 0.53rem; font-weight: 950; padding: 1.5px 7px; border-radius: 6px; letter-spacing: 0.4px;">
                                            LVL ${data.level}
                                        </span>
                                        <span style="font-size: 0.55rem; font-weight: 850; color: #cbd5e1; letter-spacing: 0.35px;">
                                            ${data.matchesCount > 0 && data.winRate !== null ? `WR ${data.winRate}% · ${data.matchesCount} PJ` : '0 PJ'}
                                        </span>
                                        ${data.positionDefined ? `<span style="font-size: 0.53rem; font-weight: 800; color: #94a3b8;">· ${_escapeHtml(data.positionShort)}</span>` : ''}
                                    </div>
                                </div>

                                <!-- PANEL CLÁSICO FIFA 27 3x2 CON ESPINA METÁLICA CENTRAL Y BARRAS DE ENERGÍA -->
                                <div style="
                                    position: relative; z-index: 2;
                                    margin-top: 8px; padding: 10px 11px; border-radius: 16px;
                                    background: linear-gradient(180deg, rgba(255,255,255,0.065) 0%, rgba(255,255,255,0.02) 100%);
                                    border: 1px solid rgba(255,255,255,0.10);
                                    display: grid; grid-template-columns: 1fr 1px 1fr; gap: 10px; align-items: center;
                                ">
                                    <div style="display: flex; flex-direction: column; gap: 5px;">
                                        ${leftCol.map(renderStatRow).join('')}
                                    </div>
                                    <div style="width: 1px; height: 88%; background: linear-gradient(180deg, transparent, ${t.accent}, transparent); opacity: 0.55;"></div>
                                    <div style="display: flex; flex-direction: column; gap: 5px;">
                                        ${rightCol.map(renderStatRow).join('')}
                                    </div>
                                </div>

                                <!-- Pie firma centrado -->
                                <div style="position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; gap: 7px; margin-top: 7px;">
                                    <span style="font-size: 0.46rem; font-weight: 900; color: #94a3b8; letter-spacing: 1.2px; text-transform: uppercase;">SOMOSPADEL BCN</span>
                                    <img src="${CLUB_LOGO_PNG}" alt="SP" style="width: 13px; height: 13px; object-fit: contain; display: block;">
                                    <span style="font-size: 0.46rem; font-weight: 900; color: ${t.accent}; letter-spacing: 1.2px; text-transform: uppercase;">FC 27 PRO</span>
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
         * Re-renderiza el escenario de la carta, chips de tema y el panel de fórmulas si existe
         */
        _refreshCardStage() {
            const stageSlot = document.getElementById('padel-fut-card-stage-slot');
            if (stageSlot && this.currentData) {
                stageSlot.innerHTML = this._buildShieldCardHtml(this.currentData);
                this._bindCardTilt();
            }
            const formulaPanel = document.getElementById('sp-fut-formula-panel');
            if (formulaPanel && this.currentData && formulaPanel.style.display !== 'none') {
                formulaPanel.innerHTML = this._buildFormulaPanelHtml(this.currentData);
            }
            const headerMetaEl = document.getElementById('sp-fut-modal-header-meta');
            if (headerMetaEl && this.currentData) {
                headerMetaEl.innerHTML = `
                    <span style="color: #0f172a; font-weight: 950; background: #f1f5f9; padding: 1px 6px; border-radius: 6px;">LVL ${this.currentData.level}</span>
                    <span>•</span>
                    <span>${_escapeHtml(this.currentData.positionFull)}</span>
                    <span>•</span>
                    <span style="color: #059669; font-weight: 900;">${_escapeHtml(this.currentData.team)}</span>
                `;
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
                position: fixed; inset: 0; z-index: 250000;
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
                            <div id="sp-fut-modal-header-meta" style="font-size: 0.68rem; color: #64748b; font-weight: 800; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 2px;">
                                <span style="color: #0f172a; font-weight: 950; background: #f1f5f9; padding: 1px 6px; border-radius: 6px;">LVL ${data.level}</span>
                                <span>•</span>
                                <span>${_escapeHtml(data.positionFull)}</span>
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

                        <!-- BOTÓN + PANEL EXPLICATIVO DE CÁLCULO DE STATS -->
                        <div style="width: 100%; max-width: 326px; display: flex; flex-direction: column; gap: 8px; margin: 4px 0 6px;">
                            <button type="button" id="sp-fut-formula-toggle-btn" onclick="window.PadelFutCard.toggleFormulaInfo()" style="
                                width: 100%; background: #f8fafc; border: 1.5px solid #e2e8f0; color: #0f172a;
                                border-radius: 12px; padding: 8px 12px; font-size: 0.71rem; font-weight: 900;
                                cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 6px;
                            ">
                                <span>ℹ️ ¿Cómo se calculan mis stats?</span>
                                <i id="sp-fut-formula-chevron" class="fas fa-chevron-down" style="font-size: 0.65rem; color: #64748b; transition: transform 0.2s ease;"></i>
                            </button>
                            <div id="sp-fut-formula-panel" style="display: none; width: 100%;">
                                ${this._buildFormulaPanelHtml(data)}
                            </div>
                        </div>

                        <!-- SELECTOR DE EDICIONES -->
                        <div style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 5px; flex-wrap: wrap; margin: 4px 0 2px;">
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
                                <span>ENVIAR MENSAJE PRIVADO</span>
                            </button>
                            ` : ''}

                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                                <button type="button" id="fut-share-wa-btn" onclick="window.PadelFutCard.shareCardWhatsApp()" style="
                                    background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
                                    border: none; color: #ffffff;
                                    padding: 12px 8px; border-radius: 14px; font-weight: 950; font-size: 0.74rem;
                                    text-transform: uppercase; letter-spacing: 0.35px; cursor: pointer;
                                    display: flex; align-items: center; justify-content: center; gap: 6px;
                                    box-shadow: 0 6px 16px rgba(37, 211, 102, 0.28);
                                ">
                                    <i class="fab fa-whatsapp" style="font-size: 1.05rem;"></i>
                                    <span>WhatsApp (Img)</span>
                                </button>
                                <button type="button" id="fut-share-story-btn" onclick="window.PadelFutCard.generateAndShareStory()" style="
                                    background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
                                    border: none; color: #ffffff;
                                    padding: 12px 8px; border-radius: 14px; font-weight: 950; font-size: 0.74rem;
                                    text-transform: uppercase; letter-spacing: 0.35px; cursor: pointer;
                                    display: flex; align-items: center; justify-content: center; gap: 6px;
                                    box-shadow: 0 6px 16px rgba(220,39,67,0.28);
                                ">
                                    <i class="fab fa-instagram" style="font-size: 1.05rem;"></i>
                                    <span>Story IG (9:16)</span>
                                </button>
                            </div>

                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
                                <button type="button" onclick="window.PadelFutCard.downloadStoryPNG('card')" style="
                                    background: #f8fafc; border: 1.5px solid #cbd5e1;
                                    color: #0f172a; padding: 10px 8px; border-radius: 13px; font-weight: 900; font-size: 0.69rem;
                                    text-transform: uppercase; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;
                                ">
                                    <i class="fas fa-download"></i> Guardar Carta 4:5
                                </button>
                                <button type="button" onclick="window.PadelFutCard.downloadStoryPNG('story')" style="
                                    background: #f8fafc; border: 1.5px solid #cbd5e1;
                                    color: #0f172a; padding: 10px 8px; border-radius: 13px; font-weight: 900; font-size: 0.69rem;
                                    text-transform: uppercase; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 5px;
                                ">
                                    <i class="fas fa-mobile-screen"></i> Guardar Story 9:16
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
                const historyPromise = (userId && window.PlayerHistoryService && typeof window.PlayerHistoryService.getPlayerRecentMatches === 'function')
                    ? window.PlayerHistoryService.getPlayerRecentMatches(userId, 30)
                    : Promise.resolve(null);
                const docPromise = userId ? this._fetchAuthoritativePlayerDoc(userId) : Promise.resolve(null);

                const [historyData, dbPlayerDoc] = await Promise.all([historyPromise, docPromise]);

                // Evitar condiciones de carrera si el usuario cerró el modal o abrió otra carta
                if (!this.currentData || (userId && String(this.currentData.userId || '') !== String(userId))) {
                    return;
                }

                const matches = historyData?.matches || [];
                const stats = historyData?.stats || {
                    totalMatches: matches.length,
                    wins: matches.filter(m => m.isWin).length,
                    losses: matches.filter(m => m.result === 'lost').length,
                    winRate: matches.length > 0 ? Math.round((matches.filter(m => m.isWin).length / matches.length) * 100) : 0
                };

                if (userId) {
                    this._cachedRealStatsByUid[String(userId)] = stats;
                }

                // Fusionar documento autoritativo de Firestore + stats reales y refrescar la Carta
                if (this._lastRawInput) {
                    if (dbPlayerDoc && typeof dbPlayerDoc === 'object') {
                        if (this._lastRawInput.user && typeof this._lastRawInput.user === 'object') {
                            this._lastRawInput = {
                                ...this._lastRawInput,
                                user: { ...this._lastRawInput.user, ...dbPlayerDoc }
                            };
                        } else {
                            this._lastRawInput = { ...this._lastRawInput, ...dbPlayerDoc };
                        }
                    }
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
                    const totalMatches = stats.totalMatches !== undefined ? Number(stats.totalMatches) : (this.currentData.matchesCount || 0);
                    const winRate = totalMatches > 0
                        ? (stats.winRate !== undefined && stats.winRate !== null ? Math.round(Number(stats.winRate)) : (this.currentData.winRate ?? 0))
                        : 0;
                    const wins = stats.wins !== undefined ? Number(stats.wins) : (this.currentData.winsCount || 0);
                    const losses = stats.losses !== undefined ? Number(stats.losses) : Math.max(0, totalMatches - wins);
                    const streakText = stats.streakText || this.currentData.streakText || '—';
                    const detailsList = Array.isArray(this.currentData?.attributeDetails) ? this.currentData.attributeDetails : [];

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
                                <span style="font-size: 1.15rem; color: #0f172a; font-weight: 950;">${totalMatches > 0 ? `${winRate}%` : '—'}</span>
                            </div>
                            <div style="width: 100%; height: 9px; background: #e2e8f0; border-radius: 99px; overflow: hidden; display: flex;">
                                <div style="width: ${totalMatches > 0 ? winRate : 0}%; height: 100%; background: linear-gradient(90deg, #059669, #10b981); border-radius: 99px;"></div>
                            </div>
                        </div>

                        ${detailsList.length > 0 ? `
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 12px; margin-bottom: 10px;">
                            <div style="font-size: 0.65rem; color: #475569; font-weight: 950; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 8px;">
                                DESGLOSE CARTA (DATOS REALES)
                            </div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 7px;">
                                ${detailsList.map(d => `
                                    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 11px; padding: 8px 10px; display: flex; flex-direction: column; gap: 2px;">
                                        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px;">
                                            <span style="font-size: 0.66rem; font-weight: 900; color: #475569; text-transform: uppercase;">${d.key} · ${d.label}</span>
                                            <span style="font-size: 0.98rem; font-weight: 950; color: ${d.value !== null ? '#0f172a' : '#94a3b8'}; font-variant-numeric: tabular-nums;">${d.value !== null ? d.value : '—'}</span>
                                        </div>
                                        <div style="font-size: 0.62rem; font-weight: 700; color: #64748b;">${_escapeHtml(d.rawText)}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        ` : ''}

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
         * Determina si la carta pertenece al jugador actualmente conectado
         */
        _isOwnCard(data) {
            const currentUser = this._resolveCurrentUser();
            const myUid = currentUser ? (currentUser.id || currentUser.uid || '') : '';
            const cardUid = data?.userId || '';
            return Boolean(!cardUid || (myUid && String(cardUid) === String(myUid)));
        },

        /**
         * Dibuja una imagen con recorte proporcional tipo object-fit: cover (sesgo hacia rostro arriba)
         */
        _drawCoverImage(ctx, img, x, y, w, h, focusY = 0.14) {
            const iw = img.naturalWidth || img.width || w;
            const ih = img.naturalHeight || img.height || h;
            const scale = Math.max(w / iw, h / ih);
            const dw = iw * scale;
            const dh = ih * scale;
            const dx = x + (w - dw) / 2;
            const dy = y + (h - dh) * focusY;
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
            const rx = sx(156);
            const ry = sy(58);
            ctx.save();
            ctx.translate(rx, ry);
            ctx.rotate((24 * Math.PI) / 180);
            const rGrad = ctx.createLinearGradient(0, -(34 / 220) * ph, 0, (34 / 220) * ph);
            rGrad.addColorStop(0, t.silhouetteTop);
            rGrad.addColorStop(1, t.silhouetteBot);
            ctx.fillStyle = rGrad;
            ctx.strokeStyle = t.silhouetteRim;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 0, (28 / 200) * pw, (34 / 220) * ph, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = t.silhouetteRim;
            ctx.globalAlpha = 0.55;
            [[-10, -10], [0, -12], [10, -8], [-12, 1], [-1, 0], [10, 3], [-5, 11], [6, 13]].forEach(([hx, hy]) => {
                ctx.beginPath();
                ctx.arc((hx / 200) * pw, (hy / 220) * ph, 4.2, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();

            ctx.beginPath();
            ctx.moveTo(sx(142), sy(89));
            ctx.lineTo(sx(132), sy(114));
            ctx.lineTo(sx(142), sy(118));
            ctx.lineTo(sx(154), sy(94));
            ctx.closePath();
            ctx.fillStyle = t.silhouetteBot;
            ctx.fill();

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

            ctx.beginPath();
            ctx.moveTo(sx(15), sy(214));
            ctx.bezierCurveTo(sx(17), sy(176), sx(22), sy(144), sx(31), sy(130));
            ctx.bezierCurveTo(sx(44), sy(110), sx(68), sy(101), sx(83), sy(95));
            ctx.lineTo(sx(84), sy(83));
            ctx.bezierCurveTo(sx(79), sy(78), sx(72), sy(68), sx(72), sy(55));
            ctx.bezierCurveTo(sx(71), sy(36), sx(80), sy(24), sx(94), sy(24));
            ctx.bezierCurveTo(sx(110), sy(24), sx(121), sy(36), sx(120), sy(55));
            ctx.bezierCurveTo(sx(120), sy(68), sx(113), sy(78), sx(108), sy(83));
            ctx.lineTo(sx(109), sy(95));
            ctx.bezierCurveTo(sx(128), sy(101), sx(152), sy(110), sx(165), sy(130));
            ctx.bezierCurveTo(sx(174), sy(144), sx(179), sy(176), sx(181), sy(214));
            ctx.strokeStyle = t.silhouetteRim;
            ctx.lineWidth = 2.8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.restore();
        },

        /**
         * Dibuja la FC 27 Pro Trading Card dentro de un Canvas 2D con recorte estricto de foto y pie alineado
         */
        async _drawTradingCardOnCanvas(ctx, data, cx, cy, cw, ch, cr) {
            const t = data.theme || CARD_THEMES.gold;
            const s = cw / 750;
            const borderStops = t.canvasStops || ['#FEF08A', '#D97706', '#FDE047'];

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

            ctx.save();
            const borderGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
            borderGrad.addColorStop(0, borderStops[0]);
            borderGrad.addColorStop(0.5, borderStops[1]);
            borderGrad.addColorStop(1, borderStops[2]);

            ctx.shadowColor = t.glowShadow;
            ctx.shadowBlur = 46 * s;
            roundRect(cx, cy, cw, ch, cr);
            const cardInnerGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
            cardInnerGrad.addColorStop(0, t.bodyGradTop);
            cardInnerGrad.addColorStop(0.56, t.bodyGradMid);
            cardInnerGrad.addColorStop(1, t.bodyGradBot);
            ctx.fillStyle = cardInnerGrad;
            ctx.fill();

            ctx.shadowBlur = 0;
            ctx.strokeStyle = borderGrad;
            ctx.lineWidth = Math.max(4, 8 * s);
            ctx.stroke();

            // Clip interior de la Trading Card
            ctx.save();
            roundRect(cx + 3 * s, cy + 3 * s, cw - 6 * s, ch - 6 * s, Math.max(8, cr - 3 * s));
            ctx.clip();

            // 1. ZONA HERO SUPERIOR estrictamente recortada a heroH (cero sangrado hacia stats!)
            const heroH = Math.round(ch * 0.535);
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx, cy, cw, heroH);
            ctx.clip();

            const spotGrad = ctx.createRadialGradient(
                cx + cw * 0.58, cy + heroH * 0.42, 20 * s,
                cx + cw * 0.58, cy + heroH * 0.42, cw * 0.52
            );
            spotGrad.addColorStop(0, t.photoGlow);
            spotGrad.addColorStop(1, 'transparent');
            ctx.fillStyle = spotGrad;
            ctx.fillRect(cx, cy, cw, heroH);

            if (data.hasCustomPhoto) {
                try {
                    const img = await this._loadImage(data.photoUrl);
                    this._drawCoverImage(ctx, img, cx, cy, cw, heroH, 0.12);
                } catch (_) {
                    this._drawCanvasPadelSilhouette(ctx, t, cx + 170 * s, cy + 70 * s, 430 * s, 460 * s);
                }
            } else {
                this._drawCanvasPadelSilhouette(ctx, t, cx + 170 * s, cy + 70 * s, 430 * s, 460 * s);
            }

            // Viñeta lateral izquierda para el rail clásico FIFA 27
            const leftScrim = ctx.createLinearGradient(cx, 0, cx + cw * 0.74, 0);
            leftScrim.addColorStop(0, 'rgba(6,9,18,0.88)');
            leftScrim.addColorStop(0.34, 'rgba(6,9,18,0.52)');
            leftScrim.addColorStop(0.72, 'rgba(6,9,18,0.08)');
            leftScrim.addColorStop(1, 'transparent');
            ctx.fillStyle = leftScrim;
            ctx.fillRect(cx, cy, cw, heroH);

            // Fundido vertical inferior opaco exactamente en cy + heroH
            const scrimGrad = ctx.createLinearGradient(0, cy, 0, cy + heroH);
            scrimGrad.addColorStop(0, 'rgba(6,9,18,0.26)');
            scrimGrad.addColorStop(0.28, 'transparent');
            scrimGrad.addColorStop(0.74, 'rgba(6,9,18,0.78)');
            scrimGrad.addColorStop(1, t.bodyGradMid);
            ctx.fillStyle = scrimGrad;
            ctx.fillRect(cx, cy, cw, heroH);
            ctx.restore(); // fin clip heroH

            // 2. ZONA INFERIOR SÓLIDA (garantiza fondo oscuro limpio tras nombre y stats)
            const lowerY = cy + heroH - 2;
            const lowerH = ch - heroH + 2;
            const lowerGrad = ctx.createLinearGradient(0, lowerY, 0, cy + ch);
            lowerGrad.addColorStop(0, t.bodyGradMid);
            lowerGrad.addColorStop(1, t.bodyGradBot);
            ctx.fillStyle = lowerGrad;
            ctx.fillRect(cx, lowerY, cw, lowerH);

            // Trama geométrica sutil en la mitad inferior
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx, lowerY, cw, lowerH);
            ctx.clip();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
            ctx.lineWidth = Math.max(1, 1.5 * s);
            const step = 44 * s;
            for (let gx = -lowerH; gx < cw + lowerH; gx += step) {
                ctx.beginPath();
                ctx.moveTo(cx + gx, lowerY);
                ctx.lineTo(cx + gx + lowerH * 0.6, cy + ch);
                ctx.moveTo(cx + gx + lowerH * 0.6, lowerY);
                ctx.lineTo(cx + gx, cy + ch);
                ctx.stroke();
            }
            ctx.restore();

            // Marco biselado interior sutil
            ctx.save();
            roundRect(cx + 14 * s, cy + 14 * s, cw - 28 * s, ch - 28 * s, Math.max(12, cr - 12 * s));
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.lineWidth = Math.max(1.5, 2 * s);
            ctx.stroke();
            ctx.restore();

            // 3. RAIL IZQUIERDO CLÁSICO FIFA 27 (OVR metálico + POS + Logo + PlayStyle+)
            const railX = cx + 112 * s;
            ctx.save();
            ctx.textAlign = 'center';
            const ovrGrad = ctx.createLinearGradient(0, cy + 36 * s, 0, cy + 160 * s);
            ovrGrad.addColorStop(0, '#FFFFFF');
            ovrGrad.addColorStop(0.58, t.accent);
            ovrGrad.addColorStop(1, t.accentDeep || t.accent);
            ctx.fillStyle = ovrGrad;
            ctx.font = `950 ${Math.round(116 * s)}px "Outfit", sans-serif`;
            ctx.shadowColor = 'rgba(0,0,0,0.75)';
            ctx.shadowBlur = 18 * s;
            ctx.fillText(String(data.ovr), railX, cy + 144 * s);

            ctx.shadowBlur = 8 * s;
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `950 ${Math.round(38 * s)}px "Outfit", sans-serif`;
            ctx.fillText(data.position, railX, cy + 194 * s);

            ctx.shadowBlur = 0;
            const railDiv = ctx.createLinearGradient(railX - 42 * s, 0, railX + 42 * s, 0);
            railDiv.addColorStop(0, 'transparent');
            railDiv.addColorStop(0.5, t.accent);
            railDiv.addColorStop(1, 'transparent');
            ctx.strokeStyle = railDiv;
            ctx.lineWidth = Math.max(2, 4 * s);
            ctx.beginPath();
            ctx.moveTo(railX - 42 * s, cy + 214 * s);
            ctx.lineTo(railX + 42 * s, cy + 214 * s);
            ctx.stroke();

            let clubImg = null;
            try {
                clubImg = await this._loadImage(CLUB_LOGO_PNG);
                this._drawContainImage(ctx, clubImg, railX - 30 * s, cy + 232 * s, 60 * s, 60 * s);
            } catch (_) {}

            roundRect(railX - 74 * s, cy + 310 * s, 148 * s, 40 * s, 14 * s);
            ctx.fillStyle = 'rgba(6, 9, 18, 0.72)';
            ctx.fill();
            ctx.strokeStyle = t.dividerColor;
            ctx.lineWidth = Math.max(1.5, 2 * s);
            ctx.stroke();

            ctx.fillStyle = t.accent;
            ctx.font = `950 ${Math.round(20 * s)}px "Outfit", sans-serif`;
            ctx.fillText(`${data.playStyle.icon} ${data.playStyle.code}`, railX, cy + 337 * s);
            ctx.restore();

            // 4. STACK SUPERIOR DERECHO: TIER + RACHA
            ctx.save();
            const badgeW = 248 * s;
            const badgeH = 52 * s;
            const badgeX = cx + cw - badgeW - 32 * s;
            const badgeY = cy + 32 * s;
            roundRect(badgeX, badgeY, badgeW, badgeH, 26 * s);
            ctx.fillStyle = 'rgba(6, 9, 18, 0.76)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
            ctx.lineWidth = Math.max(1.5, 2 * s);
            ctx.stroke();

            ctx.fillStyle = t.accent;
            ctx.beginPath();
            ctx.arc(badgeX + 26 * s, badgeY + badgeH / 2, 6.5 * s, 0, Math.PI * 2);
            ctx.fill();

            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `950 ${Math.round(20 * s)}px "Outfit", sans-serif`;
            ctx.fillText(`${t.tierBadge} · 27`, badgeX + 44 * s, badgeY + badgeH / 2 + 1 * s);

            if (data.streakText && data.streakText !== '—') {
                const stW = 104 * s;
                const stH = 36 * s;
                const stX = cx + cw - stW - 32 * s;
                const stY = badgeY + badgeH + 10 * s;
                roundRect(stX, stY, stW, stH, 18 * s);
                ctx.fillStyle = 'rgba(16, 185, 129, 0.24)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(16, 185, 129, 0.50)';
                ctx.lineWidth = Math.max(1.5, 2 * s);
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#6ee7b7';
                ctx.font = `900 ${Math.round(18 * s)}px "Outfit", sans-serif`;
                ctx.fillText(String(data.streakText), stX + stW / 2, stY + stH / 2 + 1 * s);
            }
            ctx.restore();

            // 5. LÍNEA HORIZON + NOMBRE + SUBLÍNEA
            ctx.save();
            const divGrad = ctx.createLinearGradient(cx + 45 * s, 0, cx + cw - 45 * s, 0);
            divGrad.addColorStop(0, 'transparent');
            divGrad.addColorStop(0.5, t.accent);
            divGrad.addColorStop(1, 'transparent');
            ctx.strokeStyle = divGrad;
            ctx.lineWidth = Math.max(2, 3 * s);
            ctx.beginPath();
            ctx.moveTo(cx + 45 * s, cy + 530 * s);
            ctx.lineTo(cx + cw - 45 * s, cy + 530 * s);
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            let namePx = Math.round(56 * s);
            ctx.font = `950 ${namePx}px "Outfit", sans-serif`;
            while (ctx.measureText(data.name).width > cw - 90 * s && namePx > Math.round(30 * s)) {
                namePx -= 2;
                ctx.font = `950 ${namePx}px "Outfit", sans-serif`;
            }
            ctx.fillText(data.name, cx + cw / 2, cy + 592 * s);

            ctx.fillStyle = '#CBD5E1';
            ctx.font = `850 ${Math.round(24 * s)}px "Outfit", sans-serif`;
            ctx.fillText(data.cardSubline || `${t.tierBadge} · LVL ${data.level} · 0 PJ`, cx + cw / 2, cy + 634 * s);
            ctx.restore();

            // 6. PANEL 3x2 CON ESPINA METÁLICA CENTRAL Y BARRAS DE ENERGÍA
            const leftStats = [
                { k: 'NIV', v: data.attributes.NIV },
                { k: 'VIC', v: data.attributes.VIC },
                { k: 'ATA', v: data.attributes.ATA }
            ];
            const rightStats = [
                { k: 'SOL', v: data.attributes.SOL },
                { k: 'FOR', v: data.attributes.FOR },
                { k: 'EXP', v: data.attributes.EXP }
            ];
            ctx.save();
            const panelX = cx + 40 * s;
            const panelY = cy + 662 * s;
            const panelW = cw - 80 * s;
            const panelH = 294 * s;
            roundRect(panelX, panelY, panelW, panelH, 34 * s);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.lineWidth = Math.max(1.5, 2 * s);
            ctx.stroke();

            const spineGrad = ctx.createLinearGradient(0, panelY + 24 * s, 0, panelY + panelH - 24 * s);
            spineGrad.addColorStop(0, 'transparent');
            spineGrad.addColorStop(0.5, t.accent);
            spineGrad.addColorStop(1, 'transparent');
            ctx.strokeStyle = spineGrad;
            ctx.lineWidth = Math.max(1.5, 2.5 * s);
            ctx.beginPath();
            ctx.moveTo(cx + cw / 2, panelY + 24 * s);
            ctx.lineTo(cx + cw / 2, panelY + panelH - 24 * s);
            ctx.stroke();

            const drawCanvasStatRow = (rx, ry, rw, item) => {
                const isMissing = item.v === null || item.v === undefined;
                const isTop = !isMissing && item.k === data.topAttrKey;
                if (isTop) {
                    roundRect(rx - 12 * s, ry - 44 * s, rw + 24 * s, 78 * s, 18 * s);
                    ctx.fillStyle = t.accentSoft;
                    ctx.fill();
                }

                ctx.save();
                if (isMissing) ctx.globalAlpha = 0.38;
                ctx.textAlign = 'left';
                ctx.fillStyle = isTop ? t.accent : '#FFFFFF';
                ctx.font = `950 ${Math.round(52 * s)}px "Outfit", sans-serif`;
                ctx.fillText(isMissing ? '—' : String(item.v), rx, ry);
                ctx.restore();

                ctx.textAlign = 'right';
                ctx.fillStyle = isTop ? t.accent : '#94A3B8';
                ctx.font = `900 ${Math.round(28 * s)}px "Outfit", sans-serif`;
                ctx.fillText(`${item.k}${isTop ? ' ★' : ''}`, rx + rw, ry - 4 * s);

                const barY = ry + 12 * s;
                const barH = Math.max(5, Math.round(7 * s));
                ctx.fillStyle = 'rgba(255,255,255,0.10)';
                roundRect(rx, barY, rw, barH, 4 * s);
                ctx.fill();

                if (!isMissing) {
                    const fillW = Math.round(rw * Math.max(0.12, Math.min(1, item.v / 100)));
                    ctx.fillStyle = isTop || item.v >= 80 ? t.accent : 'rgba(255,255,255,0.68)';
                    roundRect(rx, barY, fillW, barH, 4 * s);
                    ctx.fill();
                }
            };

            const colInnerW = (panelW / 2) - 70 * s;
            const col1X = panelX + 34 * s;
            const col2X = cx + cw / 2 + 36 * s;
            const rowBaseY = panelY + 66 * s;
            const rowGapY = 92 * s;

            leftStats.forEach((st, idx) => drawCanvasStatRow(col1X, rowBaseY + idx * rowGapY, colInnerW, st));
            rightStats.forEach((st, idx) => drawCanvasStatRow(col2X, rowBaseY + idx * rowGapY, colInnerW, st));
            ctx.restore();

            // 7. PIE FIRMA CENTRADO SIN SOLAPES CON LA PELOTITA
            ctx.save();
            const midX = cx + cw / 2;
            const footBaselineY = cy + ch - 31 * s;
            const ballSize = 30 * s;

            ctx.textBaseline = 'middle';
            ctx.textAlign = 'right';
            ctx.fillStyle = '#94A3B8';
            ctx.font = `900 ${Math.round(21 * s)}px "Outfit", sans-serif`;
            ctx.fillText('SOMOSPADEL BCN', midX - 28 * s, footBaselineY);

            if (clubImg) {
                this._drawContainImage(ctx, clubImg, midX - ballSize / 2, footBaselineY - ballSize / 2, ballSize, ballSize);
            }

            ctx.textAlign = 'left';
            ctx.fillStyle = t.accent;
            ctx.font = `900 ${Math.round(21 * s)}px "Outfit", sans-serif`;
            ctx.fillText('FC 27 PRO', midX + 28 * s, footBaselineY);
            ctx.restore();

            ctx.restore(); // end inner clip
            ctx.restore(); // end card shadow
        },

        /**
         * Renderiza la Carta HD en Canvas nativo en formato 'story' (1080x1920) o 'card' (1080x1350 para WhatsApp/Feed)
         * @param {Object} data
         * @param {'story'|'card'} format
         * @returns {Promise<HTMLCanvasElement>}
         */
        async renderCardCanvas(data = this.currentData, format = 'story') {
            data = data || this.currentData || this.calculateCardData();
            const t = data.theme || CARD_THEMES.gold;
            const isCardFormat = format === 'card';
            const isOwn = this._isOwnCard(data);

            const W = 1080;
            const H = isCardFormat ? 1350 : 1920;
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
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
            const bgGrad = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H * 0.5, H * 0.65);
            bgGrad.addColorStop(0, t.bodyGradMid);
            bgGrad.addColorStop(0.55, '#070a12');
            bgGrad.addColorStop(1, '#030407');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, W, H);

            // 2. Líneas de pista de pádel sutiles
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = 4;
            const padCourt = isCardFormat ? 70 : 90;
            const topCourt = isCardFormat ? 85 : 170;
            ctx.strokeRect(padCourt, topCourt, W - padCourt * 2, H - topCourt * 2);
            ctx.beginPath();
            ctx.moveTo(padCourt, H / 2);
            ctx.lineTo(W - padCourt, H / 2);
            ctx.moveTo(W / 2, topCourt + 180);
            ctx.lineTo(W / 2, H - topCourt - 180);
            ctx.stroke();
            ctx.restore();

            // 3. Glow radial acorde al tier
            const glow = ctx.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H * 0.5, 580);
            glow.addColorStop(0, t.glowShadow || t.photoGlow);
            glow.addColorStop(0.6, 'rgba(0,0,0,0.08)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 100, W, H - 200);

            if (isCardFormat) {
                // 4A. Header compacto 4:5 (WhatsApp / IG Feed)
                ctx.save();
                ctx.textAlign = 'center';
                ctx.fillStyle = t.bannerAccent || t.accent;
                ctx.font = '950 28px "Outfit", sans-serif';
                ctx.fillText(isOwn ? 'SOMOSPADEL BCN · MI CARTA OFICIAL' : 'SOMOSPADEL BCN · CARTA OFICIAL', W / 2, 66);
                ctx.restore();

                await this._drawTradingCardOnCanvas(ctx, data, 130, 104, 820, 1142, 56);

                // Firma inferior 4:5
                ctx.save();
                ctx.textAlign = 'center';
                ctx.fillStyle = '#CBD5E1';
                ctx.font = '850 25px "Outfit", sans-serif';
                ctx.fillText('📸 @somospadelbarcelona_  ·  #SomosPadelBCN', W / 2, 1306);
                ctx.restore();
            } else {
                // 4B. Header Story 9:16 (Instagram Stories)
                ctx.save();
                ctx.textAlign = 'center';
                ctx.fillStyle = t.bannerAccent || t.accent;
                ctx.font = '900 34px "Outfit", sans-serif';
                ctx.fillText('SOMOSPADEL BCN · EDICIÓN OFICIAL', W / 2, 185);

                ctx.fillStyle = '#FFFFFF';
                ctx.font = '950 64px "Outfit", sans-serif';
                ctx.fillText(isOwn ? 'MI CARTA OFICIAL' : 'CARTA OFICIAL', W / 2, 267);

                const dateStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
                ctx.fillStyle = '#94A3B8';
                ctx.font = '800 26px "Outfit", sans-serif';
                ctx.fillText(dateStr, W / 2, 319);
                ctx.restore();

                await this._drawTradingCardOnCanvas(ctx, data, 165, 385, 750, 1040, 52);

                // 6. Sello inferior Story 9:16
                ctx.save();
                ctx.textAlign = 'center';
                ctx.fillStyle = t.bannerAccent || t.accent;
                ctx.font = '900 34px "Outfit", sans-serif';
                ctx.fillText('SOMOSPADEL APP • CARTA VERIFICADA', W / 2, 1550);

                ctx.fillStyle = '#FFFFFF';
                ctx.font = '800 28px "Outfit", sans-serif';
                ctx.fillText(isOwn ? 'Comparte tu media en #SomosPadelBCN' : 'Escanea y reta en #SomosPadelBCN', W / 2, 1605);

                ctx.strokeStyle = t.bannerAccent || t.accent;
                ctx.lineWidth = 3;
                roundRect(270, 1650, 540, 78, 39);
                ctx.stroke();

                ctx.fillStyle = t.bannerAccent || t.accent;
                ctx.font = '950 30px "Outfit", sans-serif';
                ctx.fillText('📸 @somospadelbarcelona_', W / 2, 1699);
                ctx.restore();
            }

            return canvas;
        },

        /**
         * Alias retrocompatible para Story 9:16 (1080x1920)
         * @returns {Promise<HTMLCanvasElement>}
         */
        async renderStoryCanvas(data = this.currentData) {
            return this.renderCardCanvas(data, 'story');
        },

        async _loadImage(src) {
            const url = String(src || '').trim();
            if (!url) throw new Error('Empty image src');
            const isLocal = url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('img/') || url.startsWith('/img/');

            const loadEl = (targetUrl, useCrossOrigin) => new Promise((resolve, reject) => {
                const img = new Image();
                if (useCrossOrigin) img.crossOrigin = 'anonymous';
                img.onload = () => resolve(img);
                img.onerror = (err) => reject(err);
                img.src = targetUrl;
            });

            if (isLocal) {
                return loadEl(url, false);
            }

            try {
                return await loadEl(url, true);
            } catch (_) {
                const res = await fetch(url, { mode: 'cors' });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const blob = await res.blob();
                const objUrl = URL.createObjectURL(blob);
                try {
                    const img = await loadEl(objUrl, false);
                    return img;
                } finally {
                    setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
                }
            }
        },

        /**
         * Construye los textos personalizados según si es carta propia o de otro jugador
         */
        _buildShareCopy(data, channel = 'whatsapp') {
            const isOwn = this._isOwnCard(data);
            const fmt = (k) => (data.attributes[k] !== null && data.attributes[k] !== undefined) ? data.attributes[k] : '—';

            if (channel === 'instagram') {
                return isOwn
                    ? `Mi Carta Oficial en @somospadelbarcelona_ 🎾 #SomosPadelBCN`
                    : `Carta Oficial de ${data.displayName} (OVR ${data.ovr}) en @somospadelbarcelona_ 🎾 #SomosPadelBCN`;
            }

            const headline = isOwn ? `🎴 *MI CARTA OFICIAL SOMOSPADEL BCN*` : `🎴 *CARTA OFICIAL · SOMOSPADEL BCN*`;
            const cta = isOwn
                ? `📲 Entra en SomosPadel App y cotillea mi carta o reta mi pareja:`
                : `📲 Entra en SomosPadel App y mira su carta oficial:`;

            return [
                headline,
                ``,
                `👤 *${data.name}* (${data.position})`,
                `⚡ *OVR ${data.ovr}* · 🏆 ${data.cardTier} · Nivel ${data.level}`,
                `📊 NIV ${fmt('NIV')} | VIC ${fmt('VIC')} | ATA ${fmt('ATA')} | SOL ${fmt('SOL')} | FOR ${fmt('FOR')} | EXP ${fmt('EXP')}`,
                `🔥 Perfil: ${data.playStyle.icon} ${data.playStyle.label}`,
                ``,
                cta,
                `https://somospadel.eu/`
            ].join('\n');
        },

        /**
         * Exporta la carta HD como PNG y la comparte con imagen por WhatsApp, Instagram o descarga directa
         */
        async _shareCanvasImage({ format = 'card', channel = 'whatsapp', btnId = null } = {}) {
            try { window.PlayerView?.haptic?.(25); } catch (_) {}
            const data = this.currentData || this.calculateCardData();
            const btn = btnId ? document.getElementById(btnId) : null;
            const originalText = btn ? btn.innerHTML : '';
            if (btn) {
                btn.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i> ${format === 'story' ? 'Generando Story...' : 'Generando Carta...'}`;
                btn.disabled = true;
            }

            const shareText = this._buildShareCopy(data, channel);
            const shareTitle = this._isOwnCard(data)
                ? '¡Mi Carta Oficial en SomosPadel BCN! 🎾'
                : `Carta Oficial de ${data.displayName} · SomosPadel BCN 🎾`;

            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(shareText);
                }
            } catch (_) {}

            try {
                const canvas = await this.renderCardCanvas(data, format);
                const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
                if (!blob) {
                    throw new Error('No se pudo generar el PNG');
                }

                const slug = (data.name || 'jugador').toLowerCase().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
                const filename = `carta_fc27_${slug}_${format}_${Date.now()}.png`;
                const file = new File([blob], filename, { type: 'image/png' });

                if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: shareTitle,
                            text: shareText,
                            files: [file]
                        });
                    } catch (shareErr) {
                        console.log('Share cancelado:', shareErr);
                    }
                } else {
                    this._triggerDownload(blob, filename);
                    if (channel === 'whatsapp') {
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
                    } else if (channel === 'instagram') {
                        if (confirm('✅ ¡Carta HD descargada a tu dispositivo!\n\n¿Quieres abrir Instagram ahora para subirla a tu Historia? (El texto ya está copiado al portapapeles)')) {
                            if (window.SocialChannelsService) {
                                window.SocialChannelsService.openInstagram();
                            } else {
                                window.open('https://www.instagram.com/somospadelbarcelona_/?hl=es', '_blank', 'noopener,noreferrer');
                            }
                        }
                    }
                }

                if (btn) {
                    btn.innerHTML = '✅ ¡Listo!';
                    setTimeout(() => { btn.innerHTML = originalText; btn.disabled = false; }, 1800);
                }
            } catch (err) {
                console.error('Error compartiendo carta HD:', err);
                if (channel === 'whatsapp') {
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
                } else {
                    this.downloadStoryPNG(format);
                }
                if (btn) {
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                }
            }
        },

        /**
         * Comparte la Carta 4:5 HD por WhatsApp (imagen + texto)
         */
        async shareCardWhatsApp() {
            return this._shareCanvasImage({ format: 'card', channel: 'whatsapp', btnId: 'fut-share-wa-btn' });
        },

        /**
         * Comparte la Story 9:16 HD en Instagram
         */
        async generateAndShareStory() {
            return this._shareCanvasImage({ format: 'story', channel: 'instagram', btnId: 'fut-share-story-btn' });
        },

        /**
         * Descarga directa en formato PNG ('card' 4:5 o 'story' 9:16)
         */
        async downloadStoryPNG(format = 'card') {
            try {
                const data = this.currentData || this.calculateCardData();
                const resolvedFormat = format === 'story' ? 'story' : 'card';
                const canvas = await this.renderCardCanvas(data, resolvedFormat);
                const slug = (data.name || 'jugador').toLowerCase().replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '');
                const filename = `carta_fc27_${slug}_${resolvedFormat}_${Date.now()}.png`;
                canvas.toBlob((blob) => {
                    if (blob) this._triggerDownload(blob, filename);
                }, 'image/png');
            } catch (err) {
                console.error('Error generating download:', err);
                alert('Error al generar la imagen para descargar.');
            }
        },

        _triggerDownload(blob, filename = `carta_somospadel_${Date.now()}.png`) {
            const link = document.createElement('a');
            link.download = filename;
            link.href = URL.createObjectURL(blob);
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 3000);
        },

        // ═══════════════════════════════════════════════════════════════════════
        // WIDGETS PROMOCIONALES REUTILIZABLES (INICIO, AMERICANAS Y ENTRENOS)
        // ═══════════════════════════════════════════════════════════════════════

        /**
         * Renderiza una mini Trading Card vertical redondeada para los banners promocionales
         */
        renderMiniShield(data, size = 'md', themeOverride = null) {
            this._ensureStyles();
            const resolvedData = data || this.calculateCardData();
            const t = (themeOverride && CARD_THEMES[themeOverride]) ? CARD_THEMES[themeOverride] : (resolvedData.theme || CARD_THEMES.gold);
            const uid = `spfut_${++_svgUidCounter}`;
            const isSm = size === 'sm';
            const w = isSm ? '56px' : '78px';
            const h = isSm ? '78px' : '108px';
            const outerR = isSm ? '11px' : '14px';
            const innerR = isSm ? '9.5px' : '12.5px';
            const ovrSize = isSm ? '0.92rem' : '1.22rem';
            const posSize = isSm ? '0.35rem' : '0.44rem';
            const nameSize = isSm ? '0.39rem' : '0.48rem';

            const miniVisual = resolvedData.hasCustomPhoto
                ? `<img src="${_escapeHtml(resolvedData.photoUrl)}" alt="${_escapeHtml(resolvedData.firstName)}" class="sp-fut-hero-photo" onerror="window.PadelFutCard && window.PadelFutCard._handlePhotoError(this, '${t.key}', true)">`
                : `<div style="width: 100%; height: 100%; display: flex; align-items: flex-end; justify-content: center; padding-top: ${isSm ? '8px' : '10px'}; box-sizing: border-box;">
                        ${this._buildPadelSilhouetteSvg(t, `${uid}_sil`, true)}
                   </div>`;

            return `
                <div class="sp-fut-mini-card" style="
                    width: ${w}; height: ${h};
                    border-radius: ${outerR};
                    padding: 1.5px;
                    background: ${t.borderGradient};
                    box-shadow: 0 8px 18px rgba(0, 0, 0, 0.36), 0 0 12px ${t.glowShadow};
                    transform: rotate(-3deg);
                ">
                    <div class="sp-fut-mini-card-inner" style="
                        border-radius: ${innerR};
                        background: linear-gradient(180deg, ${t.bodyGradTop} 0%, ${t.bodyGradMid} 62%, ${t.bodyGradBot} 100%);
                    ">
                        <div class="sp-fut-holo-sweep"></div>

                        <!-- Top hero foto/silueta a sangre -->
                        <div style="position: relative; width: 100%; height: 63%; overflow: hidden; flex-shrink: 0;">
                            ${miniVisual}
                            <div aria-hidden="true" style="
                                position: absolute; inset: 0; pointer-events: none;
                                background: linear-gradient(180deg, rgba(8,11,20,0.28) 0%, rgba(8,11,20,0.02) 40%, ${t.bodyGradMid} 100%);
                            "></div>
                            <div style="
                                position: absolute; top: ${isSm ? '3px' : '4px'}; left: ${isSm ? '3px' : '4px'}; z-index: 3;
                                display: flex; flex-direction: column; align-items: center; line-height: 0.88;
                                background: rgba(8, 11, 20, 0.72); border: 1px solid rgba(255,255,255,0.14);
                                border-radius: ${isSm ? '5px' : '6px'}; padding: ${isSm ? '2px 4px' : '3px 5px'};
                            ">
                                <span style="font-size: ${ovrSize}; font-weight: 950; color: ${t.accent}; font-variant-numeric: tabular-nums;">${resolvedData.ovr}</span>
                                <span style="font-size: ${posSize}; font-weight: 900; color: #FFFFFF; margin-top: 1px; letter-spacing: 0.3px;">${resolvedData.position}</span>
                            </div>
                        </div>

                        <!-- Tira inferior con nombre + club PNG + nivel -->
                        <div style="
                            position: relative; z-index: 3;
                            flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
                            padding: 0 ${isSm ? '3px' : '5px'} ${isSm ? '3px' : '4px'};
                            margin-top: -3px; text-align: center;
                        ">
                            <div style="width: 100%; font-size: ${nameSize}; font-weight: 950; color: #FFFFFF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: 0.4px; line-height: 1.08;">
                                ${_escapeHtml(resolvedData.firstName.toUpperCase())}
                            </div>
                            <div style="display: flex; align-items: center; justify-content: center; gap: 3px; margin-top: 1px;">
                                <img src="${CLUB_LOGO_PNG}" alt="SP" style="width: ${isSm ? '8px' : '10px'}; height: ${isSm ? '8px' : '10px'}; object-fit: contain; display: block;">
                                <span style="font-size: ${isSm ? '0.32rem' : '0.38rem'}; font-weight: 900; color: ${t.accent}; letter-spacing: 0.3px;">
                                    LVL ${resolvedData.level}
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

            // Hasta 2 métricas reales de partido (o solo NIV si aún no tiene partidos)
            const promoMatchKeys = ['VIC', 'SOL', 'ATA', 'FOR', 'EXP']
                .filter(k => data.attributes[k] !== null && data.attributes[k] !== undefined)
                .sort((a, b) => data.attributes[b] - data.attributes[a])
                .slice(0, 2);

            const promoStatsPills = data.matchesCount > 0 && promoMatchKeys.length > 0
                ? promoMatchKeys.map(k => `
                    <span style="background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.10); color: #e2e8f0; font-size: 0.61rem; font-weight: 900; padding: 2px 7px; border-radius: 7px; font-variant-numeric: tabular-nums;">
                        ${k} <span style="color: ${bannerAccent};">${data.attributes[k]}</span>
                    </span>
                `).join('')
                : `
                    <span style="background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.10); color: #e2e8f0; font-size: 0.61rem; font-weight: 900; padding: 2px 7px; border-radius: 7px; font-variant-numeric: tabular-nums;">
                        NIV <span style="color: ${bannerAccent};">${data.attributes.NIV}</span>
                    </span>
                    <span style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #94a3b8; font-size: 0.60rem; font-weight: 800; padding: 2px 7px; border-radius: 7px;">
                        Sin partidos aún
                    </span>
                `;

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
                    <!-- Spotlight suave tras la mini carta -->
                    <div aria-hidden="true" style="position: absolute; top: 50%; left: 52px; transform: translate(-50%, -50%); width: 120px; height: 120px; border-radius: 50%; background: radial-gradient(circle, ${t.glowShadow} 0%, transparent 72%); pointer-events: none;"></div>

                    <!-- Mini Trading Card clicable -->
                    <div role="button" tabindex="0" aria-label="Abrir mi Carta FUT"
                         onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_shield' }); window.PadelFutCard && window.PadelFutCard.open();"
                         style="position: relative; z-index: 2; cursor: pointer; padding: 2px; flex-shrink: 0;">
                        ${this.renderMiniShield(data, 'md')}
                    </div>

                    <!-- Copy limpio + stats preview + CTAs -->
                    <div style="position: relative; z-index: 2; flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <span style="background: rgba(255,255,255,0.08); color: ${bannerAccent}; border: 1px solid rgba(255,255,255,0.16); font-size: 0.56rem; font-weight: 950; padding: 2px 7px; border-radius: 6px; letter-spacing: 0.45px; text-transform: uppercase;">
                                CARTA OFICIAL · 26
                            </span>
                            <span style="color: #94a3b8; font-size: 0.56rem; font-weight: 850; letter-spacing: 0.3px;">
                                ${t.tierBadge} · ${data.playStyle.icon} ${data.playStyle.label}
                            </span>
                        </div>

                        <h3 style="margin: 0; font-size: 1.02rem; font-weight: 950; color: #ffffff; line-height: 1.18; letter-spacing: -0.2px;">
                            ${hasUser ? `${_escapeHtml(data.firstName)}, tu media es <span style="color: ${bannerAccent};">OVR ${data.ovr}</span>` : 'Tu Carta Oficial de Pádel'}
                        </h3>

                        <!-- Micro-píldoras de stats reales -->
                        <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                            ${promoStatsPills}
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
                sub: 'Mejora tu Nivel, Solidez y Forma en pista y comparte tu Carta 9:16 en Stories.',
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

            const paint = () => {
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
            };

            paint();

            const uid = resolvedUser ? (resolvedUser.id || resolvedUser.uid || '') : '';
            const key = uid ? String(uid) : '';

            if (key && !this._cachedPlayerDocByUid[key] && !this._inflightPlayerDocByUid[key]) {
                this._fetchAuthoritativePlayerDoc(uid)
                    .then((docData) => {
                        if (docData && typeof docData === 'object') {
                            const latestUser = this._resolveCurrentUser();
                            const latestUid = latestUser ? String(latestUser.id || latestUser.uid || '') : '';
                            if (!latestUid || latestUid === key) {
                                paint();
                            }
                        }
                    })
                    .catch(() => {});
            }

            if (
                key &&
                !this._cachedRealStatsByUid[key] &&
                !this._inflightStatsByUid[key] &&
                typeof window !== 'undefined' &&
                window.PlayerHistoryService &&
                typeof window.PlayerHistoryService.getPlayerRecentMatches === 'function'
            ) {
                this._inflightStatsByUid[key] = true;
                window.PlayerHistoryService.getPlayerRecentMatches(uid, 30)
                    .then((res) => {
                        if (res && res.stats) {
                            this._cachedRealStatsByUid[key] = res.stats;
                            const latestUser = this._resolveCurrentUser();
                            const latestUid = latestUser ? String(latestUser.id || latestUser.uid || '') : '';
                            if (!latestUid || latestUid === key) {
                                paint();
                            }
                        }
                    })
                    .catch(() => {})
                    .finally(() => {
                        delete this._inflightStatsByUid[key];
                    });
            }
        }
    };

    window.PadelFutCard = PadelFutCard;

    if (typeof document !== 'undefined') {
        setTimeout(() => {
            try { PadelFutCard.hydratePromoWidgets(); } catch (_) {}
        }, 0);
    }

    console.log('🎴 [PadelFutCard] Trading Card PRO v2026_6 cargado.');
})();
