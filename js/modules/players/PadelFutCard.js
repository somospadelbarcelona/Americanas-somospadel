/**
 * 🎴 PadelFutCard.js — Cartas EA FC / FIFA Ultimate Team PRO de Pádel
 * Módulo interactivo para "MI CARTA OFICIAL" y "COTILLEAR" jugadores en SomosPadel BCN.
 * Silueta escudo real, acabados metálicos/holográficos por rareza, tilt 3D,
 * selector de ediciones, sincronización con datos reales, Story 9:16 HD y widgets promo.
 * SomosPadel BCN — 2026
 */
(function () {
    'use strict';

    const SHIELD_CLIP_PATH = 'polygon(10% 3.5%, 36% 1.2%, 50% 0%, 64% 1.2%, 90% 3.5%, 97% 8.5%, 100% 15%, 97.5% 76%, 86% 89%, 50% 100%, 14% 89%, 2.5% 76%, 0% 15%, 3% 8.5%)';

    const CARD_THEMES = {
        icon: {
            key: 'icon',
            label: 'ICON LEYENDA',
            shortLabel: 'ICON',
            tierBadge: 'ICON LEYENDA',
            borderGradient: 'linear-gradient(135deg, #FEF9C3 0%, #F59E0B 28%, #38BDF8 62%, #FDE68A 100%)',
            innerBg: 'radial-gradient(circle at 68% 24%, rgba(56,189,248,0.22) 0%, rgba(253,230,138,0.08) 38%, #090d16 78%)',
            bodyGradTop: '#161b26',
            bodyGradMid: '#0b101b',
            bodyGradBot: '#1b160c',
            accent: '#FDE68A',
            accentSecondary: '#38BDF8',
            ovrGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FDE68A 48%, #D97706 100%)',
            textPrimary: '#FFFFFF',
            textMuted: '#CBD5E1',
            dividerColor: 'rgba(253, 230, 138, 0.36)',
            photoGlow: 'rgba(56, 189, 248, 0.35)',
            beamColor: 'rgba(253, 230, 138, 0.14)',
            glowShadow: 'rgba(245, 158, 11, 0.34)',
            canvasStops: ['#FEF9C3', '#F59E0B', '#38BDF8']
        },
        toty: {
            key: 'toty',
            label: 'TOTY VOLT',
            shortLabel: 'TOTY',
            tierBadge: 'TOTY VOLT',
            borderGradient: 'linear-gradient(135deg, #CCFF00 0%, #38BDF8 45%, #FACC15 80%, #CCFF00 100%)',
            innerBg: 'radial-gradient(circle at 68% 24%, rgba(204,255,0,0.20) 0%, rgba(14,165,233,0.14) 38%, #071024 80%)',
            bodyGradTop: '#0b1b3a',
            bodyGradMid: '#071127',
            bodyGradBot: '#0e1b12',
            accent: '#CCFF00',
            accentSecondary: '#38BDF8',
            ovrGradient: 'linear-gradient(180deg, #FFFFFF 0%, #CCFF00 58%, #84CC16 100%)',
            textPrimary: '#FFFFFF',
            textMuted: '#BAE6FD',
            dividerColor: 'rgba(204, 255, 0, 0.36)',
            photoGlow: 'rgba(204, 255, 0, 0.32)',
            beamColor: 'rgba(204, 255, 0, 0.14)',
            glowShadow: 'rgba(204, 255, 0, 0.30)',
            canvasStops: ['#CCFF00', '#38BDF8', '#FACC15']
        },
        gold: {
            key: 'gold',
            label: 'GOLD RARE',
            shortLabel: 'GOLD',
            tierBadge: 'GOLD RARE',
            borderGradient: 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 48%, #B45309 78%, #FDE047 100%)',
            innerBg: 'radial-gradient(circle at 68% 24%, rgba(250,204,21,0.22) 0%, rgba(180,83,9,0.10) 42%, #0c0904 82%)',
            bodyGradTop: '#241b07',
            bodyGradMid: '#120d04',
            bodyGradBot: '#1f1605',
            accent: '#FACC15',
            accentSecondary: '#FEF08A',
            ovrGradient: 'linear-gradient(180deg, #FFFBEB 0%, #FDE047 52%, #D97706 100%)',
            textPrimary: '#FFFFFF',
            textMuted: '#FDE68A',
            dividerColor: 'rgba(250, 204, 21, 0.36)',
            photoGlow: 'rgba(250, 204, 21, 0.32)',
            beamColor: 'rgba(250, 204, 21, 0.13)',
            glowShadow: 'rgba(245, 158, 11, 0.30)',
            canvasStops: ['#FEF08A', '#F59E0B', '#B45309']
        },
        silver: {
            key: 'silver',
            label: 'SILVER PRO',
            shortLabel: 'SILVER',
            tierBadge: 'SILVER PRO',
            borderGradient: 'linear-gradient(135deg, #F8FAFC 0%, #94A3B8 46%, #38BDF8 78%, #E2E8F0 100%)',
            innerBg: 'radial-gradient(circle at 68% 24%, rgba(148,163,184,0.22) 0%, rgba(56,189,248,0.08) 42%, #0b1120 82%)',
            bodyGradTop: '#1e293b',
            bodyGradMid: '#0f172a',
            bodyGradBot: '#172133',
            accent: '#E2E8F0',
            accentSecondary: '#38BDF8',
            ovrGradient: 'linear-gradient(180deg, #FFFFFF 0%, #E2E8F0 55%, #94A3B8 100%)',
            textPrimary: '#FFFFFF',
            textMuted: '#CBD5E1',
            dividerColor: 'rgba(226, 232, 240, 0.30)',
            photoGlow: 'rgba(148, 163, 184, 0.34)',
            beamColor: 'rgba(226, 232, 240, 0.12)',
            glowShadow: 'rgba(148, 163, 184, 0.28)',
            canvasStops: ['#F8FAFC', '#94A3B8', '#38BDF8']
        },
        bronze: {
            key: 'bronze',
            label: 'RISING BRONZE',
            shortLabel: 'BRONZE',
            tierBadge: 'RISING BRONZE',
            borderGradient: 'linear-gradient(135deg, #FED7AA 0%, #EA580C 48%, #7C2D12 80%, #FDBA74 100%)',
            innerBg: 'radial-gradient(circle at 68% 24%, rgba(251,146,60,0.22) 0%, rgba(154,52,18,0.12) 42%, #110a06 82%)',
            bodyGradTop: '#261409',
            bodyGradMid: '#130b06',
            bodyGradBot: '#1e1008',
            accent: '#FDBA74',
            accentSecondary: '#FB923C',
            ovrGradient: 'linear-gradient(180deg, #FFF7ED 0%, #FDBA74 52%, #C2410C 100%)',
            textPrimary: '#FFFFFF',
            textMuted: '#FED7AA',
            dividerColor: 'rgba(253, 186, 116, 0.34)',
            photoGlow: 'rgba(251, 146, 60, 0.30)',
            beamColor: 'rgba(251, 146, 60, 0.12)',
            glowShadow: 'rgba(234, 88, 12, 0.28)',
            canvasStops: ['#FED7AA', '#EA580C', '#7C2D12']
        },
        entreno: {
            key: 'entreno',
            label: 'ACADEMY PINK',
            shortLabel: 'ACADEMY',
            tierBadge: 'ACADEMY PRO',
            borderGradient: 'linear-gradient(135deg, #FF007F 0%, #A855F7 50%, #00E5FF 100%)',
            innerBg: 'radial-gradient(circle at 68% 24%, rgba(255,0,127,0.22) 0%, rgba(0,229,255,0.12) 42%, #0a0616 82%)',
            bodyGradTop: '#1a0a2e',
            bodyGradMid: '#0d071b',
            bodyGradBot: '#180820',
            accent: '#FF4DA6',
            accentSecondary: '#00E5FF',
            ovrGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FF66B3 52%, #00E5FF 100%)',
            textPrimary: '#FFFFFF',
            textMuted: '#FBCFE8',
            dividerColor: 'rgba(255, 77, 166, 0.36)',
            photoGlow: 'rgba(255, 0, 127, 0.35)',
            beamColor: 'rgba(255, 0, 127, 0.14)',
            glowShadow: 'rgba(255, 0, 127, 0.34)',
            canvasStops: ['#FF007F', '#A855F7', '#00E5FF']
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
         * Inyecta estilos CSS globales para la silueta escudo 3D, reflejos holográficos y banners promo
         */
        _ensureStyles() {
            if (typeof document === 'undefined' || document.getElementById('padel-fut-card-pro-styles')) return;
            const style = document.createElement('style');
            style.id = 'padel-fut-card-pro-styles';
            style.textContent = `
                @keyframes spFutHoloSweep {
                    0% { transform: translateX(-140%) rotate(22deg); opacity: 0; }
                    15% { opacity: 0.75; }
                    45% { transform: translateX(160%) rotate(22deg); opacity: 0; }
                    100% { transform: translateX(160%) rotate(22deg); opacity: 0; }
                }
                @keyframes spFutFloatIdle {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-4px); }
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
                    width: min(318px, 100%);
                    aspect-ratio: 330 / 475;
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
                .sp-fut-shield-outer {
                    width: 100%;
                    height: 100%;
                    padding: 3.5px;
                    box-sizing: border-box;
                    clip-path: ${SHIELD_CLIP_PATH};
                    -webkit-clip-path: ${SHIELD_CLIP_PATH};
                    position: relative;
                }
                .sp-fut-shield-inner {
                    width: 100%;
                    height: 100%;
                    clip-path: ${SHIELD_CLIP_PATH};
                    -webkit-clip-path: ${SHIELD_CLIP_PATH};
                    position: relative;
                    overflow: hidden;
                    box-sizing: border-box;
                    padding: 18px 18px 24px;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                }
                .sp-fut-holo-sweep {
                    position: absolute;
                    top: -30%;
                    left: -40%;
                    width: 55%;
                    height: 165%;
                    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 45%, rgba(255,255,255,0.42) 50%, rgba(255,255,255,0.12) 55%, transparent 100%);
                    pointer-events: none;
                    z-index: 6;
                    animation: spFutHoloSweep 4.6s ease-in-out infinite;
                }
                .sp-fut-specular {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    z-index: 5;
                    background: radial-gradient(circle at var(--gx, 50%) var(--gy, 28%), rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 28%, transparent 58%);
                    mix-blend-mode: screen;
                }
                .sp-fut-beams {
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    z-index: 1;
                    opacity: 0.7;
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
                    clip-path: ${SHIELD_CLIP_PATH};
                    -webkit-clip-path: ${SHIELD_CLIP_PATH};
                    padding: 2px;
                    box-sizing: border-box;
                }
                .sp-fut-mini-shield-inner {
                    width: 100%;
                    height: 100%;
                    clip-path: ${SHIELD_CLIP_PATH};
                    -webkit-clip-path: ${SHIELD_CLIP_PATH};
                    position: relative;
                    overflow: hidden;
                    box-sizing: border-box;
                }
                @media (prefers-reduced-motion: reduce) {
                    .sp-fut-holo-sweep { animation: none !important; opacity: 0.12 !important; }
                    .sp-fut-shield-wrap { animation: none !important; transition: none !important; transform: none !important; }
                }
            `;
            document.head.appendChild(style);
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
            const photoUrl = user.photo_url || user.photoURL || user.avatar || 'img/logo-oficial-somospadel.jpg';
            const userId = user.id || user.uid || user.userId || resolvedRaw.id || resolvedRaw.uid || resolvedRaw.userId || '';
            const team = (Array.isArray(user.team_somospadel) && user.team_somospadel.length > 0)
                ? user.team_somospadel[0]
                : (user.team || 'SomosPadel BCN');

            const lowerPhoto = String(photoUrl || '').toLowerCase();
            const hasCustomPhoto = Boolean(
                photoUrl &&
                !lowerPhoto.includes('logo_somospadel') &&
                !lowerPhoto.includes('logo-oficial-somospadel') &&
                !lowerPhoto.includes('ball.png')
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
            const nameFontSize = upperName.length > 18 ? '0.96rem' : (upperName.length > 14 ? '1.12rem' : '1.26rem');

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
                attributes
            };
        },

        /**
         * Genera el HTML interno de la Carta FUT Shield 3D
         */
        _buildShieldCardHtml(data) {
            const t = data.theme || CARD_THEMES.gold;
            const safeName = _escapeHtml(data.name);
            const safePhoto = _escapeHtml(data.photoUrl);
            const attrsLeft = [
                { k: 'REM', v: data.attributes.REM },
                { k: 'VOL', v: data.attributes.VOL },
                { k: 'DEF', v: data.attributes.DEF }
            ];
            const attrsRight = [
                { k: 'FIS', v: data.attributes.FIS },
                { k: 'TAC', v: data.attributes.TAC },
                { k: 'CLU', v: data.attributes.CLU }
            ];

            const renderAttrRow = (item) => {
                const isElite = item.v >= 85 || item.k === 'CLU';
                const valColor = isElite ? t.accent : '#FFFFFF';
                const barWidth = Math.max(28, Math.min(100, item.v));
                const barColor = isElite ? t.accent : 'rgba(255,255,255,0.65)';
                return `
                    <div style="display: flex; flex-direction: column; gap: 2px;">
                        <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 6px;">
                            <span style="font-size: 1.02rem; font-weight: 950; color: ${valColor}; line-height: 1; font-variant-numeric: tabular-nums; text-shadow: ${isElite ? `0 0 10px ${t.photoGlow}` : 'none'};">${item.v}</span>
                            <span style="font-size: 0.66rem; font-weight: 850; color: rgba(255,255,255,0.72); letter-spacing: 0.7px;">${item.k}</span>
                        </div>
                        <div style="width: 100%; height: 2.5px; background: rgba(255,255,255,0.10); border-radius: 99px; overflow: hidden;">
                            <div style="width: ${barWidth}%; height: 100%; background: ${barColor}; border-radius: 99px;"></div>
                        </div>
                    </div>
                `;
            };

            return `
                <div class="sp-fut-stage">
                    <div id="padel-fut-card-element" class="sp-fut-shield-wrap" style="filter: drop-shadow(0 18px 28px ${t.glowShadow});">
                        <div class="sp-fut-shield-outer" style="background: ${t.borderGradient};">
                            <div class="sp-fut-shield-inner" style="background: ${t.innerBg}, linear-gradient(175deg, ${t.bodyGradTop} 0%, ${t.bodyGradMid} 56%, ${t.bodyGradBot} 100%);">

                                <!-- Haces de estadio diagonales -->
                                <div class="sp-fut-beams" style="background:
                                    linear-gradient(125deg, transparent 15%, ${t.beamColor} 28%, transparent 42%),
                                    linear-gradient(55deg, transparent 58%, ${t.beamColor} 72%, transparent 86%);"></div>

                                <!-- Micro-trama geométrica -->
                                <div style="position: absolute; inset: 0; opacity: 0.06; background-image: radial-gradient(${t.accent} 1px, transparent 1px); background-size: 14px 14px; pointer-events: none; z-index: 1;"></div>

                                <!-- Reflejo especular + barrido holo -->
                                <div class="sp-fut-specular"></div>
                                <div class="sp-fut-holo-sweep"></div>

                                <!-- ZONA SUPERIOR: OVR/POS (Izq) + RETRATO (Der) -->
                                <div style="position: relative; z-index: 4; display: flex; align-items: flex-start; justify-content: space-between; min-height: 192px; padding-top: 4px;">
                                    <!-- Columna izquierda: OVR, Posición, Escudo, Bandera, PlayStyle+ -->
                                    <div style="display: flex; flex-direction: column; align-items: center; width: 72px; flex-shrink: 0; padding-top: 4px;">
                                        <div style="
                                            font-size: 2.55rem; font-weight: 950; line-height: 0.88;
                                            letter-spacing: -1.5px; font-variant-numeric: tabular-nums;
                                            background: ${t.ovrGradient}; -webkit-background-clip: text; -webkit-text-fill-color: transparent;
                                            filter: drop-shadow(0 2px 10px ${t.photoGlow});
                                        ">${data.ovr}</div>
                                        <div style="font-size: 0.88rem; font-weight: 950; color: #FFFFFF; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 3px;">
                                            ${data.position}
                                        </div>
                                        <div style="width: 28px; height: 2px; background: ${t.dividerColor}; margin: 6px 0; border-radius: 2px;"></div>
                                        <div style="width: 28px; height: 28px; border-radius: 50%; overflow: hidden; border: 1.5px solid ${t.accent}; box-shadow: 0 2px 10px ${t.photoGlow}; margin-bottom: 4px; background: #090d16;">
                                            <img src="img/logo-oficial-somospadel.jpg" alt="SomosPadel BCN" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                                        </div>
                                        <span style="font-size: 0.78rem; line-height: 1;">🇪🇸</span>
                                        <div title="PlayStyle+ destacado: ${data.playStyle.label}" style="
                                            margin-top: 7px; padding: 2px 6px; border-radius: 7px;
                                            background: rgba(255,255,255,0.09); border: 1px solid ${t.dividerColor};
                                            color: ${t.accent}; font-size: 0.50rem; font-weight: 950; letter-spacing: 0.35px;
                                            white-space: nowrap; backdrop-filter: blur(4px);
                                        ">${data.playStyle.icon} ${data.playStyle.code}</div>
                                    </div>

                                    <!-- Retrato del jugador con halo radial y fade inferior -->
                                    <div style="flex: 1; display: flex; justify-content: center; align-items: center; position: relative; height: 188px; margin-left: 4px;">
                                        <div style="position: absolute; width: 168px; height: 168px; border-radius: 50%; background: radial-gradient(circle, ${t.photoGlow} 0%, transparent 72%); filter: blur(6px); pointer-events: none;"></div>
                                        <div style="
                                            width: 166px; height: 176px; border-radius: 24px; position: relative; overflow: hidden;
                                            border: 1.5px solid ${t.dividerColor};
                                            box-shadow: 0 12px 26px rgba(0,0,0,0.55);
                                            background: linear-gradient(180deg, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.28) 100%);
                                        ">
                                            <img src="${safePhoto}" alt="${safeName}"
                                                 onerror="this.src='img/logo-oficial-somospadel.jpg'"
                                                 style="width: 100%; height: 100%; object-fit: cover; display: block;">
                                            <div style="position: absolute; inset: auto 0 0 0; height: 42%; background: linear-gradient(180deg, transparent 0%, rgba(7,10,18,0.82) 100%); pointer-events: none;"></div>
                                        </div>
                                    </div>
                                </div>

                                <!-- BANDA CENTRAL: NOMBRE + TIER + LVL + WR -->
                                <div style="position: relative; z-index: 4; text-align: center; padding: 4px 4px 8px; border-bottom: 1.5px solid ${t.dividerColor};">
                                    <div style="
                                        font-size: ${data.nameFontSize}; font-weight: 950; color: #FFFFFF;
                                        text-transform: uppercase; letter-spacing: 1px; line-height: 1.08;
                                        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                                        text-shadow: 0 3px 12px rgba(0,0,0,0.85);
                                    ">${safeName}</div>
                                    <div style="display: flex; justify-content: center; align-items: center; gap: 6px; margin-top: 5px; flex-wrap: wrap;">
                                        <span style="
                                            background: rgba(255,255,255,0.08); color: ${t.accent};
                                            border: 1px solid ${t.dividerColor}; padding: 2px 8px; border-radius: 999px;
                                            font-size: 0.52rem; font-weight: 950; letter-spacing: 0.8px;
                                        ">${t.tierBadge}</span>
                                        <span style="color: ${t.textMuted}; font-size: 0.58rem; font-weight: 850; letter-spacing: 0.3px;">
                                            LVL ${data.level} • WR ${data.winRate}%
                                        </span>
                                        ${data.streakText && data.streakText !== '—' ? `
                                            <span style="background: rgba(16,185,129,0.16); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.35); padding: 1.5px 6px; border-radius: 999px; font-size: 0.50rem; font-weight: 900;">${_escapeHtml(data.streakText)}</span>
                                        ` : ''}
                                    </div>
                                </div>

                                <!-- BLOQUE INFERIOR: 6 ATRIBUTOS CON DIVISOR CENTRAL -->
                                <div style="
                                    position: relative; z-index: 4;
                                    display: grid; grid-template-columns: 1fr 1px 1fr; gap: 12px; align-items: center;
                                    padding: 10px 14px; margin-top: 6px;
                                    background: rgba(0,0,0,0.38); border-radius: 16px;
                                    border: 1px solid rgba(255,255,255,0.09);
                                    backdrop-filter: blur(6px);
                                ">
                                    <div style="display: flex; flex-direction: column; gap: 7px;">
                                        ${attrsLeft.map(renderAttrRow).join('')}
                                    </div>
                                    <div style="width: 1px; height: 84%; background: linear-gradient(180deg, transparent, ${t.dividerColor}, transparent);"></div>
                                    <div style="display: flex; flex-direction: column; gap: 7px;">
                                        ${attrsRight.map(renderAttrRow).join('')}
                                    </div>
                                </div>

                                <!-- PIE DEL ESCUDO -->
                                <div style="position: relative; z-index: 4; display: flex; justify-content: center; align-items: center; gap: 8px; margin-top: 4px; font-size: 0.46rem; font-weight: 900; color: rgba(255,255,255,0.44); letter-spacing: 1.2px; text-transform: uppercase;">
                                    <span>SOMOSPADEL BCN</span>
                                    <span style="color: ${t.accent};">★</span>
                                    <span>OFFICIAL 26</span>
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
                        <div style="width: 48px; height: 48px; border-radius: 50%; border: 2.5px solid #0f172a; overflow: hidden; flex-shrink: 0; background: #f8fafc; box-shadow: 0 4px 10px rgba(0,0,0,0.08);">
                            <img src="${_escapeHtml(data.photoUrl)}" alt="${_escapeHtml(data.name)}" onerror="this.src='img/logo-oficial-somospadel.jpg'" style="width: 100%; height: 100%; object-fit: cover;">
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
         * Traza la silueta oficial de escudo EA FC en un contexto Canvas 2D
         */
        _drawShieldPath(ctx, cx, cy, cw, ch) {
            const pts = [
                [0.10, 0.035], [0.36, 0.012], [0.50, 0.0], [0.64, 0.012], [0.90, 0.035],
                [0.97, 0.085], [1.0, 0.15], [0.975, 0.76], [0.86, 0.89], [0.50, 1.0],
                [0.14, 0.89], [0.025, 0.76], [0.0, 0.15], [0.03, 0.085]
            ];
            ctx.beginPath();
            pts.forEach(([px, py], i) => {
                const x = cx + px * cw;
                const y = cy + py * ch;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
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
         * Renderiza la Story en un Canvas nativo 9:16 (1080x1920)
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
            bgGrad.addColorStop(0, t.bodyGradTop);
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
            const glow = ctx.createRadialGradient(540, 920, 40, 540, 920, 560);
            glow.addColorStop(0, t.photoGlow);
            glow.addColorStop(0.6, 'rgba(0,0,0,0.08)');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 260, 1080, 1300);

            // 4. Header de la Story
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = t.accent;
            ctx.font = '900 34px "Outfit", sans-serif';
            ctx.fillText('SOMOSPADEL BCN · EDICIÓN OFICIAL', 540, 180);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '950 64px "Outfit", sans-serif';
            ctx.fillText('MI CARTA FUT 26', 540, 262);

            const dateStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
            ctx.fillStyle = '#94A3B8';
            ctx.font = '800 26px "Outfit", sans-serif';
            ctx.fillText(dateStr, 540, 314);
            ctx.restore();

            // 5. ESCUDO FUT EN CANVAS
            const cx = 165, cy = 375, cw = 750, ch = 1090;

            ctx.save();
            const borderGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
            borderGrad.addColorStop(0, t.canvasStops[0]);
            borderGrad.addColorStop(0.5, t.canvasStops[1]);
            borderGrad.addColorStop(1, t.canvasStops[2]);

            ctx.shadowColor = t.glowShadow;
            ctx.shadowBlur = 46;
            this._drawShieldPath(ctx, cx, cy, cw, ch);
            const cardInnerGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
            cardInnerGrad.addColorStop(0, t.bodyGradTop);
            cardInnerGrad.addColorStop(0.58, t.bodyGradMid);
            cardInnerGrad.addColorStop(1, t.bodyGradBot);
            ctx.fillStyle = cardInnerGrad;
            ctx.fill();

            ctx.shadowBlur = 0;
            ctx.strokeStyle = borderGrad;
            ctx.lineWidth = 11;
            ctx.stroke();

            // Clip interior del escudo para haces de luz
            ctx.save();
            this._drawShieldPath(ctx, cx + 8, cy + 8, cw - 16, ch - 16);
            ctx.clip();
            const beamGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
            beamGrad.addColorStop(0.15, 'transparent');
            beamGrad.addColorStop(0.32, t.beamColor);
            beamGrad.addColorStop(0.48, 'transparent');
            ctx.fillStyle = beamGrad;
            ctx.fillRect(cx, cy, cw, ch);
            ctx.restore();
            ctx.restore();

            // OVR, Posición, Logo Club, Bandera y PlayStyle+
            ctx.save();
            ctx.textAlign = 'center';
            const colLeftX = cx + 118;
            ctx.fillStyle = t.accent;
            ctx.font = '950 116px "Outfit", sans-serif';
            ctx.shadowColor = t.photoGlow;
            ctx.shadowBlur = 24;
            ctx.fillText(String(data.ovr), colLeftX, cy + 160);

            ctx.shadowBlur = 0;
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '900 42px "Outfit", sans-serif';
            ctx.fillText(data.position, colLeftX, cy + 218);

            ctx.strokeStyle = t.accent;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(colLeftX - 38, cy + 245);
            ctx.lineTo(colLeftX + 38, cy + 245);
            ctx.stroke();

            // Escudo circular oficial
            try {
                const clubImg = await this._loadImage('img/logo-oficial-somospadel.jpg');
                ctx.save();
                ctx.beginPath();
                ctx.arc(colLeftX, cy + 298, 32, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();
                this._drawCoverImage(ctx, clubImg, colLeftX - 32, cy + 266, 64, 64);
                ctx.restore();
                ctx.strokeStyle = t.accent;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(colLeftX, cy + 298, 32, 0, Math.PI * 2);
                ctx.stroke();
            } catch (_) {
                ctx.font = '38px sans-serif';
                ctx.fillText('🎾', colLeftX, cy + 312);
            }

            ctx.font = '34px sans-serif';
            ctx.fillText('🇪🇸', colLeftX, cy + 365);

            // PlayStyle+ badge
            ctx.fillStyle = 'rgba(255,255,255,0.10)';
            roundRect(colLeftX - 72, cy + 392, 144, 42, 14);
            ctx.fill();
            ctx.strokeStyle = t.accent;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = t.accent;
            ctx.font = '900 21px "Outfit", sans-serif';
            ctx.fillText(`${data.playStyle.icon} ${data.playStyle.code}`, colLeftX, cy + 420);
            ctx.restore();

            // Foto del jugador con recorte cover
            const imgX = cx + 248, imgY = cy + 68, imgW = 420, imgH = 440, imgR = 46;
            try {
                const img = await this._loadImage(data.photoUrl);
                ctx.save();
                roundRect(imgX, imgY, imgW, imgH, imgR);
                ctx.clip();
                this._drawCoverImage(ctx, img, imgX, imgY, imgW, imgH);
                const fadeGrad = ctx.createLinearGradient(0, imgY + imgH * 0.58, 0, imgY + imgH);
                fadeGrad.addColorStop(0, 'transparent');
                fadeGrad.addColorStop(1, 'rgba(7, 10, 18, 0.86)');
                ctx.fillStyle = fadeGrad;
                ctx.fillRect(imgX, imgY, imgW, imgH);
                ctx.restore();

                ctx.save();
                roundRect(imgX, imgY, imgW, imgH, imgR);
                ctx.strokeStyle = t.accent;
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.restore();
            } catch (e) {
                ctx.save();
                ctx.fillStyle = '#1e293b';
                roundRect(imgX, imgY, imgW, imgH, imgR);
                ctx.fill();
                ctx.fillStyle = t.accent;
                ctx.font = '950 130px "Outfit", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(data.name.substring(0, 1), imgX + imgW / 2, imgY + imgH / 2 + 45);
                ctx.restore();
            }

            // Nombre con autoajuste de tamaño
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFFFFF';
            let namePx = 56;
            ctx.font = `950 ${namePx}px "Outfit", sans-serif`;
            while (ctx.measureText(data.name).width > cw - 110 && namePx > 32) {
                namePx -= 2;
                ctx.font = `950 ${namePx}px "Outfit", sans-serif`;
            }
            ctx.shadowColor = 'rgba(0,0,0,0.8)';
            ctx.shadowBlur = 16;
            ctx.fillText(data.name, cx + (cw / 2), cy + 575);

            ctx.shadowBlur = 0;
            ctx.fillStyle = t.accent;
            ctx.font = '900 28px "Outfit", sans-serif';
            ctx.fillText(`${t.tierBadge} • NIVEL ${data.level} • WR ${data.winRate}%`, cx + (cw / 2), cy + 628);

            ctx.strokeStyle = t.dividerColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx + 80, cy + 662);
            ctx.lineTo(cx + cw - 80, cy + 662);
            ctx.stroke();
            ctx.restore();

            // Caja de 6 atributos con divisor central y barras
            ctx.save();
            roundRect(cx + 75, cy + 690, cw - 150, 290, 30);
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.12)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Divisor vertical central
            ctx.strokeStyle = t.dividerColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx + cw / 2, cy + 720);
            ctx.lineTo(cx + cw / 2, cy + 950);
            ctx.stroke();

            const col1X = cx + 115, col2X = cx + cw / 2 + 45;
            const startY = cy + 755, gapY = 86;

            const drawAttr = (x, y, val, label, highlight = false) => {
                const isElite = highlight || val >= 85;
                ctx.textAlign = 'left';
                ctx.fillStyle = isElite ? t.accent : '#FFFFFF';
                ctx.font = '950 48px "Outfit", sans-serif';
                ctx.fillText(String(val), x, y);

                ctx.fillStyle = '#94A3B8';
                ctx.font = '800 30px "Outfit", sans-serif';
                ctx.fillText(label, x + 84, y - 4);

                ctx.fillStyle = 'rgba(255,255,255,0.10)';
                roundRect(x, y + 10, 195, 7, 4);
                ctx.fill();

                ctx.fillStyle = isElite ? t.accent : 'rgba(255,255,255,0.68)';
                roundRect(x, y + 10, Math.round(195 * Math.min(100, val) / 100), 7, 4);
                ctx.fill();
            };

            drawAttr(col1X, startY, data.attributes.REM, 'REM');
            drawAttr(col1X, startY + gapY, data.attributes.VOL, 'VOL');
            drawAttr(col1X, startY + gapY * 2, data.attributes.DEF, 'DEF');

            drawAttr(col2X, startY, data.attributes.FIS, 'FIS');
            drawAttr(col2X, startY + gapY, data.attributes.TAC, 'TAC');
            drawAttr(col2X, startY + gapY * 2, data.attributes.CLU, 'CLU', true);
            ctx.restore();

            // Sello inferior de la Story
            ctx.save();
            ctx.textAlign = 'center';
            ctx.fillStyle = t.accent;
            ctx.font = '900 34px "Outfit", sans-serif';
            ctx.fillText('SOMOSPADEL APP • CARTA VERIFICADA', 540, 1555);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 28px "Outfit", sans-serif';
            ctx.fillText('Comparte tu media en #SomosPadelBCN', 540, 1610);

            ctx.strokeStyle = t.accent;
            ctx.lineWidth = 3;
            roundRect(320, 1655, 440, 78, 26);
            ctx.stroke();

            ctx.fillStyle = t.accent;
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
                `📲 Entra en SomosPadel App y cotillea mi carta o reta mi pareja:` ,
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
         * Renderiza una mini-carta FUT en silueta escudo para banners promocionales
         */
        renderMiniShield(data, size = 'md', themeOverride = null) {
            this._ensureStyles();
            const resolvedData = data || this.calculateCardData();
            const t = (themeOverride && CARD_THEMES[themeOverride]) ? CARD_THEMES[themeOverride] : (resolvedData.theme || CARD_THEMES.gold);
            const isSm = size === 'sm';
            const w = isSm ? '56px' : '74px';
            const h = isSm ? '78px' : '104px';
            const ovrSize = isSm ? '1.0rem' : '1.32rem';
            const posSize = isSm ? '0.42rem' : '0.50rem';
            const photoDim = isSm ? '28px' : '38px';
            const nameSize = isSm ? '0.42rem' : '0.48rem';

            return `
                <div class="sp-fut-mini-shield" style="
                    width: ${w}; height: ${h};
                    background: ${t.borderGradient};
                    box-shadow: 0 8px 18px ${t.glowShadow};
                    transform: rotate(-4deg);
                ">
                    <div class="sp-fut-mini-shield-inner" style="
                        background: ${t.innerBg}, linear-gradient(175deg, ${t.bodyGradTop} 0%, ${t.bodyGradMid} 65%, ${t.bodyGradBot} 100%);
                        padding: ${isSm ? '6px 5px 7px' : '8px 7px 9px'};
                        display: flex; flex-direction: column; justify-content: space-between;
                    ">
                        <div class="sp-fut-holo-sweep"></div>
                        <div style="display: flex; align-items: flex-start; justify-content: space-between; position: relative; z-index: 2;">
                            <div style="display: flex; flex-direction: column; align-items: center; line-height: 0.9;">
                                <span style="font-size: ${ovrSize}; font-weight: 950; color: ${t.accent}; font-variant-numeric: tabular-nums;">${resolvedData.ovr}</span>
                                <span style="font-size: ${posSize}; font-weight: 900; color: #fff; margin-top: 1px;">${resolvedData.position}</span>
                            </div>
                            <div style="width: ${photoDim}; height: ${photoDim}; border-radius: 9px; overflow: hidden; border: 1px solid ${t.dividerColor}; background: #090d16; flex-shrink: 0;">
                                <img src="${_escapeHtml(resolvedData.photoUrl)}" alt="${_escapeHtml(resolvedData.firstName)}" onerror="this.src='img/logo-oficial-somospadel.jpg'" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                            </div>
                        </div>
                        <div style="position: relative; z-index: 2; text-align: center; border-top: 1px solid ${t.dividerColor}; padding-top: 3px;">
                            <div style="font-size: ${nameSize}; font-weight: 950; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: 0.4px;">
                                ${_escapeHtml(resolvedData.firstName.toUpperCase())}
                            </div>
                            <div style="font-size: ${isSm ? '0.36rem' : '0.40rem'}; font-weight: 900; color: ${t.accent}; letter-spacing: 0.4px;">
                                LVL ${resolvedData.level}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        },

        /**
         * Tarjeta Escaparate PRO para la página de INICIO
         */
        renderHomePromoCard(user = null) {
            this._ensureStyles();
            const resolvedUser = user || this._resolveCurrentUser();
            const data = this.calculateCardData(resolvedUser ? { user: resolvedUser } : {});
            const t = data.theme || CARD_THEMES.gold;
            const hasUser = Boolean(resolvedUser && (resolvedUser.name || resolvedUser.displayName || resolvedUser.uid || resolvedUser.id));

            return `
                <div id="sp-fut-home-promo-card" style="
                    position: relative;
                    border-radius: 20px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #090d18 0%, #131b2e 55%, #1c1507 100%);
                    border: 1.5px solid ${t.dividerColor};
                    box-shadow: 0 12px 26px rgba(9, 13, 24, 0.24), 0 0 0 1px rgba(255,255,255,0.06) inset;
                    padding: 13px 14px;
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    box-sizing: border-box;
                    font-family: 'Outfit', sans-serif;
                ">
                    <!-- Halo decorativo -->
                    <div aria-hidden="true" style="position: absolute; top: -36px; right: -28px; width: 150px; height: 150px; border-radius: 50%; background: radial-gradient(circle, ${t.photoGlow} 0%, transparent 70%); pointer-events: none;"></div>

                    <!-- Mini Escudo FUT clicable -->
                    <div role="button" tabindex="0" aria-label="Abrir mi Carta FUT"
                         onclick="window.PlayerView?.haptic?.(20); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_shield' }); window.PadelFutCard && window.PadelFutCard.open();"
                         style="cursor: pointer; padding: 2px 4px; flex-shrink: 0;">
                        ${this.renderMiniShield(data, 'md')}
                    </div>

                    <!-- Copy + CTAs -->
                    <div style="position: relative; z-index: 2; flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <span style="background: ${t.accent}; color: #090d16; font-size: 0.58rem; font-weight: 950; padding: 2px 7px; border-radius: 6px; letter-spacing: 0.45px; text-transform: uppercase;">
                                🎴 NUEVA CARTA FUT 26
                            </span>
                            <span style="background: rgba(255,255,255,0.10); color: ${t.accent}; border: 1px solid ${t.dividerColor}; font-size: 0.56rem; font-weight: 900; padding: 2px 7px; border-radius: 6px; letter-spacing: 0.35px;">
                                ${t.tierBadge} · ${data.playStyle.icon} ${data.playStyle.label}
                            </span>
                        </div>

                        <div>
                            <h3 style="margin: 0; font-size: 1.0rem; font-weight: 950; color: #ffffff; line-height: 1.18; letter-spacing: -0.2px;">
                                ${hasUser ? `${_escapeHtml(data.firstName)}, tu media es <span style="color: ${t.accent};">OVR ${data.ovr}</span>` : 'Tu Carta FUT Oficial de Pádel'}
                            </h3>
                            <p style="margin: 3px 0 0; font-size: 0.69rem; color: #cbd5e1; font-weight: 600; line-height: 1.32;">
                                Escudo 3D holográfico con tus 6 stats reales y Story 9:16 lista para Instagram.
                            </p>
                        </div>

                        <div style="display: flex; align-items: center; gap: 6px; margin-top: 2px; flex-wrap: wrap;">
                            <button type="button"
                                onclick="window.PlayerView?.haptic?.(25); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_open_btn' }); window.PadelFutCard && window.PadelFutCard.open();"
                                style="
                                    flex: 1; min-width: 112px;
                                    background: linear-gradient(135deg, ${t.accent} 0%, #CCFF00 100%);
                                    color: #090d16; border: none; border-radius: 10px;
                                    padding: 8px 11px; font-size: 0.74rem; font-weight: 950;
                                    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                                    box-shadow: 0 4px 14px ${t.glowShadow}; white-space: nowrap;
                                ">
                                <i class="fas fa-id-card"></i> Ver mi Carta
                            </button>
                            <button type="button"
                                onclick="window.PlayerView?.haptic?.(25); window.HomeAnalytics?.track?.('fut_card_promo_click', { source: 'home_story_btn' }); window.PadelFutCard && window.PadelFutCard.open(null, { autoStory: true });"
                                style="
                                    background: linear-gradient(45deg, #f09433 0%, #dc2743 55%, #bc1888 100%);
                                    color: #ffffff; border: none; border-radius: 10px;
                                    padding: 8px 11px; font-size: 0.72rem; font-weight: 900;
                                    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
                                    white-space: nowrap; box-shadow: 0 4px 12px rgba(220,39,67,0.3);
                                ">
                                <i class="fab fa-instagram"></i> Story IG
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

    console.log('🎴 [PadelFutCard] EA FC PRO Shield v2026_3 cargado.');
})();
