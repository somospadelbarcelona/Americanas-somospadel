/**
 * ShuffleShareExporter.js
 * Motor nativo 4K / Full HD (1080x1920) para compartir el Sorteo Oficial de Pistas
 * en WhatsApp e Instagram Stories / Reels sin pérdida de resolución.
 * Incluye:
 *  - Póster HD 1080x1920 PNG (WhatsApp / IG Story instantáneo con foto real de grada en Pista 1)
 *  - Vídeo Animado Pro 12 Segundos 1080x1920 @ 30fps (MP4/WebM de alta tasa de bits 8 Mbps)
 */
(function () {
    'use strict';

    class ShuffleShareExporter {
        constructor() {
            this._crowdImg = null;
            this._logoImg = null;
            this._isExporting = false;
        }

        async _loadImage(src) {
            return new Promise((resolve) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = src;
            });
        }

        async _ensureAssets() {
            if (!this._crowdImg) {
                this._crowdImg = await this._loadImage('img/padel-event.jpg');
            }
            if (!this._logoImg) {
                this._logoImg = await this._loadImage('img/logo_somospadel.png');
            }
        }

        _roundRect(ctx, x, y, w, h, r) {
            const radius = Math.min(r, w / 2, h / 2);
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.arcTo(x + w, y, x + w, y + h, radius);
            ctx.arcTo(x + w, y + h, x, y + h, radius);
            ctx.arcTo(x, y + h, x, y, radius);
            ctx.arcTo(x, y, x + w, y, radius);
            ctx.closePath();
        }

        _splitName(rawName) {
            if (!rawName || rawName === '---' || rawName === 'DISPONIBLE') {
                return { first: 'PLAZA', last: 'LIBRE' };
            }
            const parts = String(rawName).trim().replace(/\s+/g, ' ').toUpperCase().split(' ');
            if (parts.length === 1) return { first: 'JUGADOR', last: parts[0] };
            if (parts.length === 2) return { first: parts[0], last: parts[1] };
            const compound = ['JUAN', 'JOSE', 'JOSÉ', 'MARIA', 'MARÍA', 'MIGUEL', 'FRANCISCO', 'CARLOS', 'LUIS', 'VICTOR', 'VÍCTOR'];
            if (compound.includes(parts[0]) && parts.length >= 3) {
                return { first: `${parts[0]} ${parts[1]}`, last: parts[2] };
            }
            if (parts[1] === 'DE' && parts[2]) {
                return { first: parts[0], last: `DE ${parts[2]}` };
            }
            return { first: parts[0], last: parts[1] };
        }

        /**
         * Abre el Estudio Modal de Compartición Pro encima del sorteo (y pausa automáticamente la animación)
         */
        openShareModal(contextData = {}) {
            if (window.ShuffleAnimator && !window.ShuffleAnimator.isPaused) {
                window.ShuffleAnimator.togglePause();
            }

            const existing = document.getElementById('sp-shuffle-share-modal');
            if (existing) existing.remove();

            const modal = document.createElement('div');
            modal.id = 'sp-shuffle-share-modal';
            modal.style.cssText = `
                position: fixed; inset: 0; z-index: 1000005;
                background: rgba(4, 10, 22, 0.86);
                backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
                display: flex; align-items: center; justify-content: center;
                padding: 16px; box-sizing: border-box;
                font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                animation: spModalIn 0.25s ease-out;
            `;

            const roundNum = contextData.roundNum || 1;

            modal.innerHTML = `
                <style>
                    @keyframes spModalIn {
                        from { opacity: 0; transform: scale(0.95); }
                        to { opacity: 1; transform: scale(1); }
                    }
                    .sp-share-studio-card {
                        width: 100%; max-width: 430px;
                        background: linear-gradient(180deg, #13294b 0%, #0b192f 100%);
                        border: 1.5px solid rgba(250, 204, 21, 0.45);
                        border-radius: 24px;
                        padding: 22px 20px;
                        color: #ffffff;
                        box-shadow: 0 28px 70px rgba(0,0,0,0.85), 0 0 40px rgba(56, 189, 248, 0.18);
                        position: relative;
                    }
                    .sp-share-opt-btn {
                        width: 100%;
                        border: none;
                        border-radius: 16px;
                        padding: 14px 16px;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 12px;
                        font-family: 'Outfit', sans-serif;
                        text-align: left;
                        transition: transform 0.16s ease, filter 0.16s ease;
                        margin-bottom: 10px;
                    }
                    .sp-share-opt-btn:hover { transform: translateY(-2px); filter: brightness(1.06); }
                    .sp-share-opt-btn:active { transform: scale(0.98); }
                    .sp-share-opt-btn:disabled { opacity: 0.6; cursor: wait; transform: none; }
                </style>

                <div class="sp-share-studio-card">
                    <button id="sp-close-share-studio" type="button" style="position:absolute; top:14px; right:14px; width:34px; height:34px; border-radius:50%; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.08); color:#fff; cursor:pointer; font-size:0.95rem;">✕</button>

                    <div style="display:inline-flex; align-items:center; gap:6px; background:rgba(250,204,21,0.15); border:1px solid rgba(250,204,21,0.45); color:#fde047; padding:4px 11px; border-radius:999px; font-size:0.64rem; font-weight:900; letter-spacing:1px; margin-bottom:10px;">
                        <i class="fas fa-sparkles"></i> CALIDAD PRO 1080×1920 FULL HD
                    </div>

                    <h3 style="margin:0 0 6px; font-size:1.32rem; font-weight:950; letter-spacing:-0.3px;">Compartir Pistas • Ronda ${roundNum}</h3>
                    <p style="margin:0 0 18px; font-size:0.78rem; color:#bae6fd; line-height:1.45;">
                        Exportación directa en resolución nativa vertical 9:16 para que en <b>WhatsApp</b> e <b>Instagram Stories / Reels</b> se vea ultra nítido.
                    </p>

                    <!-- OPCIÓN 1: VÍDEO ANIMADO 12 SEGUNDOS PRO (WHATSAPP / IG REELS & STORIES) -->
                    <button id="sp-btn-export-video12" type="button" class="sp-share-opt-btn" style="background: linear-gradient(135deg, #25D366 0%, #059669 100%); color: #022c22; box-shadow: 0 10px 25px rgba(16, 185, 129, 0.35);">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:42px; height:42px; border-radius:12px; background:rgba(2,44,34,0.16); display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
                                <i class="fas fa-video"></i>
                            </div>
                            <div>
                                <div style="font-weight:950; font-size:0.9rem; line-height:1.15;">VÍDEO ANIMADO PRO (12 SEG)</div>
                                <div style="font-weight:700; font-size:0.68rem; opacity:0.88; margin-top:2px;">1080×1920 HD • WhatsApp & Instagram Story</div>
                            </div>
                        </div>
                        <i class="fas fa-chevron-right"></i>
                    </button>

                    <!-- OPCIÓN 2: PÓSTER HD INSTANTÁNEO 4K -->
                    <button id="sp-btn-export-poster" type="button" class="sp-share-opt-btn" style="background: linear-gradient(135deg, #facc15 0%, #eab308 100%); color: #090d16; box-shadow: 0 10px 25px rgba(250, 204, 21, 0.28);">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:42px; height:42px; border-radius:12px; background:rgba(9,13,22,0.12); display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
                                <i class="fas fa-image"></i>
                            </div>
                            <div>
                                <div style="font-weight:950; font-size:0.9rem; line-height:1.15;">IMAGEN PÓSTER FULL HD (0 SEG)</div>
                                <div style="font-weight:700; font-size:0.68rem; opacity:0.85; margin-top:2px;">PNG Sin Compresión • Ideal Grupo WhatsApp</div>
                            </div>
                        </div>
                        <i class="fas fa-chevron-right"></i>
                    </button>

                    <!-- OPCIÓN 3: RESUMEN TEXTO WHATSAPP OFICIAL -->
                    <button id="sp-btn-export-watext" type="button" class="sp-share-opt-btn" style="background: rgba(255,255,255,0.09); color: #ffffff; border: 1px solid rgba(255,255,255,0.18); margin-bottom: 4px;">
                        <div style="display:flex; align-items:center; gap:12px;">
                            <div style="width:42px; height:42px; border-radius:12px; background:rgba(37,211,102,0.18); color:#4ade80; display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
                                <i class="fab fa-whatsapp"></i>
                            </div>
                            <div>
                                <div style="font-weight:900; font-size:0.86rem; line-height:1.15;">ENVIAR CUADRO EN TEXTO A WHATSAPP</div>
                                <div style="font-weight:600; font-size:0.67rem; color:#cbd5e1; margin-top:2px;">Mensaje formateado con todas las pistas</div>
                            </div>
                        </div>
                        <i class="fas fa-paper-plane" style="color:#4ade80;"></i>
                    </button>

                    <!-- PROGRESS STATUS -->
                    <div id="sp-export-progress-wrap" style="display:none; margin-top:14px; background:rgba(0,0,0,0.35); border:1px solid rgba(125,211,252,0.3); border-radius:14px; padding:12px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.73rem; font-weight:800; margin-bottom:7px;">
                            <span id="sp-export-status-label">Renderizando vídeo 1080×1920 HD...</span>
                            <span id="sp-export-status-pct" style="color:#fde047;">0%</span>
                        </div>
                        <div style="height:7px; width:100%; background:rgba(255,255,255,0.1); border-radius:999px; overflow:hidden;">
                            <div id="sp-export-progress-fill" style="height:100%; width:0%; background:linear-gradient(90deg, #38bdf8, #34d399, #facc15); transition:width 0.15s linear;"></div>
                        </div>
                        <div style="font-size:0.63rem; color:#94a3b8; margin-top:7px;">
                            💡 Consejo Pro: En WhatsApp o Instagram se abrirá el menú nativo con máxima nitidez 8 Mbps.
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            modal.querySelector('#sp-close-share-studio').onclick = () => modal.remove();
            modal.addEventListener('click', (e) => {
                if (e.target === modal && !this._isExporting) modal.remove();
            });

            modal.querySelector('#sp-btn-export-poster').onclick = () => this.sharePosterHD(contextData, modal);
            modal.querySelector('#sp-btn-export-video12').onclick = () => this.shareAnimatedVideo12s(contextData, modal);
            modal.querySelector('#sp-btn-export-watext').onclick = () => this.shareWhatsAppText(contextData);
        }

        /**
         * Dibuja un fotograma completo 1080x1920 Ultra-Sharp del sorteo de pistas
         * @param {CanvasRenderingContext2D} ctx
         * @param {Object} contextData
         * @param {number} tSec - Tiempo actual de la animación en segundos (0..12). Si tSec >= 12 muestra estado final completo.
         * @param {Array} playerPool
         */
        _drawBroadcastFrame(ctx, contextData, tSec, playerPool = []) {
            const W = 1080;
            const H = 1920;
            const matchesData = contextData.matchesData || [];
            const roundNum = contextData.roundNum || 1;
            const numCourts = Math.min(6, Math.max(matchesData.length || 1, Math.min(contextData.numCourts || 4, 4)));

            // 1. FONDO LUMINOSO DE CLUB DE PÁDEL (1080x1920)
            const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
            bgGrad.addColorStop(0, '#184775');
            bgGrad.addColorStop(0.5, '#13385e');
            bgGrad.addColorStop(1, '#0c2540');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, W, H);

            // Cono de iluminación cenital LED
            const topGlow = ctx.createRadialGradient(W * 0.5, 80, 20, W * 0.5, 220, 720);
            topGlow.addColorStop(0, 'rgba(186, 230, 253, 0.36)');
            topGlow.addColorStop(1, 'rgba(186, 230, 253, 0)');
            ctx.fillStyle = topGlow;
            ctx.fillRect(0, 0, W, 900);

            // Malla arquitectónica sutil del club
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 54) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
            }
            for (let y = 0; y < H; y += 54) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
            }

            // 2. HEADER OFICIAL ENTRENOS SOMOSPADEL
            this._roundRect(ctx, W / 2 - 265, 44, 530, 44, 22);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Punto rojo en vivo pulsante
            const pulse = 0.65 + 0.35 * Math.sin(tSec * 5);
            ctx.beginPath();
            ctx.arc(W / 2 - 232, 66, 7, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
            ctx.fill();

            ctx.fillStyle = '#f8fafc';
            ctx.font = '800 20px Outfit, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('ENTRENOS SOMOSPADEL • BARCELONA', W / 2 + 12, 73);

            ctx.fillStyle = '#bae6fd';
            ctx.font = '800 24px Outfit, Arial, sans-serif';
            ctx.fillText('SORTEO DE PISTAS EN VIVO', W / 2, 126);

            ctx.fillStyle = '#ffffff';
            ctx.font = '900 84px Outfit, Arial, sans-serif';
            ctx.fillText(`RONDA ${roundNum}`, W / 2, 202);

            ctx.fillStyle = '#fde68a';
            ctx.font = '800 21px Outfit, Arial, sans-serif';
            ctx.fillText('ENTRENOS SOMOSPADEL • PAREJAS Y PISTAS CONFIRMADAS', W / 2, 238);

            // 3. LAYOUT DINÁMICO DE PISTAS (Soporta 1..6 pistas en 1080x1920 con máxima legibilidad)
            const topArea = 266;
            const bottomFooter = 100;
            const availH = H - topArea - bottomFooter;
            const cols = numCourts <= 3 ? 1 : 2;
            const rows = Math.ceil(numCourts / cols);
            const padX = cols === 1 ? 74 : 34;
            const gapX = 24;
            const gapY = rows >= 3 ? 18 : 24;
            const cardW = (W - padX * 2 - (cols - 1) * gapX) / cols;
            const cardH = Math.min(cols === 1 ? 495 : 720, (availH - (rows - 1) * gapY) / rows);

            for (let idx = 0; idx < numCourts; idx++) {
                const courtNum = idx + 1;
                const matchItem = matchesData.find(m => m.court === courtNum) || null;
                const isCenter = courtNum === 1;
                const isMine = !!(matchItem && matchItem.isMyMatch);

                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const x = padX + col * (cardW + gapX);
                const y = topArea + row * (cardH + gapY);

                // Timing de revelación progresiva a lo largo de los primeros 6.5s (y de 6.5s a 12s queda todo revelado brillando para leerlo en WhatsApp/IG)
                const revealStart = 0.8 + idx * (4.6 / Math.max(1, numCourts));
                const pair1Locked = tSec >= revealStart;
                const pair2Locked = tSec >= (revealStart + 0.55);

                this._drawSingleCourtCard(ctx, {
                    x, y, w: cardW, h: cardH,
                    courtNum, matchItem, isCenter, isMine,
                    pair1Locked, pair2Locked, tSec, playerPool,
                    compact: cols === 2
                });
            }

            // 4. FOOTER BRANDING BAR (1080x1920)
            this._roundRect(ctx, 36, H - 82, W - 72, 58, 18);
            ctx.fillStyle = 'rgba(9, 16, 30, 0.92)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = '#fde047';
            ctx.font = '900 22px Outfit, Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('🎾 SOMOSPADEL BCN', 64, H - 45);

            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 20px Outfit, Arial, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText('@somospadelbarcelona_ • somospadel.eu', W - 64, H - 45);
        }

        _drawSingleCourtCard(ctx, opts) {
            const { x, y, w, h, courtNum, matchItem, isCenter, isMine, pair1Locked, pair2Locked, tSec, playerPool, compact } = opts;

            ctx.save();
            this._roundRect(ctx, x, y, w, h, 26);
            if (isMine) {
                const g = ctx.createLinearGradient(x, y, x, y + h);
                g.addColorStop(0, '#0d5c46'); g.addColorStop(1, '#083b2d');
                ctx.fillStyle = g;
            } else if (isCenter) {
                const g = ctx.createLinearGradient(x, y, x, y + h);
                g.addColorStop(0, '#223357'); g.addColorStop(1, '#0f1b33');
                ctx.fillStyle = g;
            } else {
                const g = ctx.createLinearGradient(x, y, x, y + h);
                g.addColorStop(0, '#1d4d7a'); g.addColorStop(1, '#14385c');
                ctx.fillStyle = g;
            }
            ctx.fill();
            ctx.lineWidth = isMine ? 4 : (isCenter ? 3.5 : 2);
            ctx.strokeStyle = isMine ? '#34d399' : (isCenter ? '#facc15' : 'rgba(186,230,253,0.38)');
            ctx.stroke();
            ctx.clip();

            // Haces de focos móviles en Pista 1 Central
            if (isCenter) {
                const sway = Math.sin(tSec * 1.8) * 35;
                const beamGrad = ctx.createLinearGradient(x, y, x, y + h * 0.85);
                beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
                beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
                ctx.fillStyle = beamGrad;
                ctx.beginPath();
                ctx.moveTo(x + w * 0.18, y);
                ctx.lineTo(x + w * 0.35 + sway, y + h);
                ctx.lineTo(x + w * 0.05 + sway, y + h);
                ctx.closePath();
                ctx.fill();

                ctx.beginPath();
                ctx.moveTo(x + w * 0.82, y);
                ctx.lineTo(x + w * 0.95 - sway, y + h);
                ctx.lineTo(x + w * 0.65 - sway, y + h);
                ctx.closePath();
                ctx.fill();
            }

            // Cabecera de Pista
            const pad = compact ? 16 : 22;
            const headerH = compact ? 42 : 48;
            const badgeW = compact ? 124 : 148;
            this._roundRect(ctx, x + pad, y + 12, badgeW, headerH - 12, 10);
            ctx.fillStyle = isMine ? '#34d399' : (isCenter ? '#facc15' : '#f8fafc');
            ctx.fill();

            ctx.fillStyle = '#090d16';
            ctx.font = `900 ${compact ? 20 : 23}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(`${isMine ? '⭐ ' : (isCenter ? '👑 ' : '')}PISTA ${courtNum}`, x + pad + badgeW / 2, y + 36);

            ctx.fillStyle = isMine ? '#6ee7b7' : (isCenter ? '#fde047' : '#e0f2fe');
            ctx.font = `800 ${compact ? 14 : 18}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'left';
            const subLabel = isMine ? 'TU PISTA ASIGNADA' : (isCenter ? '🏟️ ESTADIO CENTRAL • PÚBLICO EN VIVO' : 'ENTRENOS SOMOSPADEL');
            ctx.fillText(subLabel, x + pad + badgeW + 12, y + 35);

            // Estado derecha
            const statusText = pair2Locked ? '✓ LISTA' : 'SORTEANDO...';
            ctx.fillStyle = pair2Locked ? '#6ee7b7' : '#fde68a';
            ctx.font = `800 ${compact ? 15 : 17}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'right';
            ctx.fillText(statusText, x + w - pad, y + 35);

            let turfTop = y + headerH + 8;
            let turfBottom = y + h - 14;

            // GRADAS CON PÚBLICO REAL EN PISTA 1 CENTRAL
            if (isCenter) {
                const standH = compact ? 42 : 52;
                this._drawRealCrowdStand(ctx, x + pad, turfTop, w - pad * 2, standH, tSec, true);
                this._drawRealCrowdStand(ctx, x + pad, turfBottom - standH, w - pad * 2, standH, tSec, false);
                turfTop += standH + 6;
                turfBottom -= (standH + 6);
            }

            // Cerramiento verde exterior + Cristal + Césped Mondo Azul
            const encX = x + pad;
            const encY = turfTop;
            const encW = w - pad * 2;
            const encH = turfBottom - turfTop;

            this._roundRect(ctx, encX, encY, encW, encH, 16);
            ctx.fillStyle = '#155e4b';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 2;
            ctx.stroke();

            const courtX = encX + 12;
            const courtY = encY + 10;
            const courtW = encW - 24;
            const courtH = encH - 20;

            this._roundRect(ctx, courtX, courtY, courtW, courtH, 10);
            const turfGrad = ctx.createLinearGradient(courtX, courtY, courtX, courtY + courtH);
            turfGrad.addColorStop(0, '#1464c4');
            turfGrad.addColorStop(0.5, '#1971d8');
            turfGrad.addColorStop(1, '#1259b0');
            ctx.fillStyle = turfGrad;
            ctx.fill();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Focos LED en las 4 esquinas
            const spots = [
                [courtX + 26, encY + 4], [courtX + courtW - 56, encY + 4],
                [courtX + 26, encY + encH - 9], [courtX + courtW - 56, encY + encH - 9]
            ];
            ctx.fillStyle = '#ffffff';
            spots.forEach(([sx, sy]) => {
                ctx.fillRect(sx, sy, 30, 5);
            });

            // Líneas Blancas Reglamentarias 5cm
            ctx.strokeStyle = 'rgba(255,255,255,0.92)';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(courtX + 10, courtY + 10, courtW - 20, courtH - 20);

            const srvTop = courtY + courtH * 0.16;
            const srvBot = courtY + courtH * 0.84;
            const midY = courtY + courtH * 0.5;
            const midX = courtX + courtW * 0.5;

            ctx.beginPath();
            ctx.moveTo(courtX + 10, srvTop); ctx.lineTo(courtX + courtW - 10, srvTop);
            ctx.moveTo(courtX + 10, srvBot); ctx.lineTo(courtX + courtW - 10, srvBot);
            ctx.moveTo(midX, srvTop); ctx.lineTo(midX, srvBot);
            ctx.stroke();

            // Red Central con Cinta Blanca + Sombra + VS
            ctx.fillStyle = 'rgba(2, 12, 32, 0.45)';
            ctx.fillRect(courtX, midY + 2, courtW, 14);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(courtX - 4, midY - 4, courtW + 8, 7);

            this._roundRect(ctx, midX - 28, midY - 14, 56, 28, 14);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 16px Outfit, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('VS', midX, midY + 6);

            // Tarjetas de Pareja 1 (Azul Cyan) y Pareja 2 (Naranja Coral)
            const pData = matchItem ? matchItem.pData : [
                { name: 'DISPONIBLE', level: '0.0' }, { name: 'DISPONIBLE', level: '0.0' },
                { name: 'DISPONIBLE', level: '0.0' }, { name: 'DISPONIBLE', level: '0.0' }
            ];

            const halfH = (courtH / 2) - 20;
            this._drawPairHalf(ctx, {
                x: courtX + 16, y: courtY + 14, w: courtW - 32, h: halfH,
                pLeft: pData[0], pRight: pData[1],
                isTop: true, locked: pair1Locked, tSec, playerPool, compact
            });
            this._drawPairHalf(ctx, {
                x: courtX + 16, y: midY + 12, w: courtW - 32, h: halfH,
                pLeft: pData[2], pRight: pData[3],
                isTop: false, locked: pair2Locked, tSec, playerPool, compact
            });

            ctx.restore();
        }

        _drawRealCrowdStand(ctx, x, y, w, h, tSec, isTop) {
            ctx.save();
            this._roundRect(ctx, x, y, w, h, 10);
            ctx.fillStyle = '#0a1222';
            ctx.fill();
            ctx.clip();

            // Fotografía real del estadio con público (padel-event.jpg recorte panorámico de gradas)
            if (this._crowdImg) {
                const iw = this._crowdImg.width;
                const ih = this._crowdImg.height;
                // La franja central-izquierda de padel-event.jpg contiene las gradas llenas de público real iluminado
                const sx = 0;
                const sy = ih * 0.36;
                const sw = iw;
                const sh = ih * 0.30;
                ctx.drawImage(this._crowdImg, sx, sy, sw, sh, x, y, w, h);
                ctx.fillStyle = 'rgba(8, 18, 38, 0.28)';
                ctx.fillRect(x, y, w, h);
            }

            // Flashes vivos del público en la grada
            const flashPositions = [0.14, 0.31, 0.52, 0.73, 0.88];
            flashPositions.forEach((fx, i) => {
                const wave = Math.sin(tSec * 4.5 + i * 2.1);
                if (wave > 0.72) {
                    const cx = x + w * fx;
                    const cy = y + h * (0.35 + (i % 2) * 0.25);
                    const rg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 16);
                    rg.addColorStop(0, 'rgba(255,255,255,0.98)');
                    rg.addColorStop(0.4, 'rgba(254,240,138,0.65)');
                    rg.addColorStop(1, 'rgba(254,240,138,0)');
                    ctx.fillStyle = rg;
                    ctx.beginPath();
                    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
                    ctx.fill();
                }
            });

            // Valla LED digital perimetral a pie de pista
            const ledH = 14;
            const ledY = isTop ? (y + h - ledH) : y;
            ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
            ctx.fillRect(x, ledY, w, ledH);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 10px Outfit, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★ ARENA CENTRAL • PÚBLICO EN DIRECTO • ENTRENOS SOMOSPADEL BCN ★', x + w / 2, ledY + 10.5);

            ctx.restore();
            this._roundRect(ctx, x, y, w, h, 10);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        _drawPairHalf(ctx, opts) {
            const { x, y, w, h, pLeft, pRight, isTop, locked, tSec, playerPool, compact } = opts;
            const pillH = compact ? 22 : 26;
            const pillW = Math.min(w - 20, compact ? 250 : 320);
            const pillX = x + (w - pillW) / 2;
            const pillY = isTop ? y : (y + h - pillH);

            // Barra de Pareja
            this._roundRect(ctx, pillX, pillY, pillW, pillH, 7);
            ctx.fillStyle = isTop ? '#0284c7' : '#ea580c';
            ctx.fill();
            ctx.strokeStyle = isTop ? '#7dd3fc' : '#fde047';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            const lv1 = parseFloat(pLeft?.level) || 0;
            const lv2 = parseFloat(pRight?.level) || 0;
            const avgTxt = (locked && lv1 > 0 && lv2 > 0) ? ` • MEDIA ${((lv1 + lv2) / 2).toFixed(2)}` : '';
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${compact ? 12 : 14}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(`${isTop ? 'PAREJA 1 • NORTE' : 'PAREJA 2 • SUR'}${avgTxt}`, pillX + pillW / 2, pillY + pillH - 6);

            // 2 Fichas de Jugador Conectadas
            const cardsY = isTop ? (y + pillH + 6) : y + 2;
            const cardsH = Math.max(54, h - pillH - 8);
            const gap = 12;
            const chipW = (w - gap) / 2;

            this._drawPlayerChip(ctx, x, cardsY, chipW, cardsH, pLeft, isTop, 'REVÉS', locked, tSec, playerPool, compact);
            this._drawPlayerChip(ctx, x + chipW + gap, cardsY, chipW, cardsH, pRight, isTop, 'DRIVE', locked, tSec, playerPool, compact);

            // Conector +
            const cx = x + w / 2;
            const cy = cardsY + cardsH / 2;
            ctx.beginPath();
            ctx.arc(cx, cy, compact ? 11 : 13, 0, Math.PI * 2);
            ctx.fillStyle = isTop ? '#0284c7' : '#ea580c';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${compact ? 14 : 16}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('+', cx, cy + 5);
        }

        _drawPlayerChip(ctx, x, y, w, h, p, isTeamA, posLabel, locked, tSec, playerPool, compact) {
            this._roundRect(ctx, x, y, w, h, 12);
            ctx.fillStyle = isTeamA ? 'rgba(3, 105, 161, 0.95)' : 'rgba(194, 65, 12, 0.95)';
            ctx.fill();
            ctx.strokeStyle = p?.isCurrentUser ? '#ffffff' : (isTeamA ? '#7dd3fc' : '#fde047');
            ctx.lineWidth = p?.isCurrentUser ? 3 : 2;
            ctx.stroke();

            if (!locked) {
                ctx.fillStyle = 'rgba(255,255,255,0.75)';
                ctx.font = `800 ${compact ? 11 : 13}px Outfit, Arial, sans-serif`;
                ctx.textAlign = 'left';
                ctx.fillText('SORTEANDO...', x + 14, y + 24);

                const idx = Math.floor(tSec * 11 + x) % Math.max(1, playerPool.length);
                const sample = playerPool[idx];
                const sampleRaw = sample ? (sample.name || sample.displayName || 'JUGADOR') : 'SORTEO';
                const { last } = this._splitName(sampleRaw);
                ctx.fillStyle = '#ffffff';
                ctx.font = `900 ${compact ? 18 : 22}px Outfit, Arial, sans-serif`;
                ctx.fillText(last, x + 14, y + h - 14);
                return;
            }

            const { first, last } = this._splitName(p?.name);
            const lv = parseFloat(p?.level) || 0;

            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.font = `800 ${compact ? 11 : 13}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'left';
            ctx.fillText(p?.isCurrentUser ? '★ TÚ' : posLabel, x + 14, y + (compact ? 20 : 23));

            if (lv > 0) {
                const bw = compact ? 40 : 46;
                const bh = compact ? 18 : 21;
                this._roundRect(ctx, x + w - bw - 10, y + 8, bw, bh, 5);
                ctx.fillStyle = lv >= 4.2 ? '#facc15' : '#34d399';
                ctx.fill();
                ctx.fillStyle = '#090d16';
                ctx.font = `900 ${compact ? 12 : 14}px Outfit, Arial, sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillText(lv.toFixed(1), x + w - bw / 2 - 10, y + 8 + bh - 4);
            }

            ctx.fillStyle = '#e0f2fe';
            ctx.font = `700 ${compact ? 13 : 15}px Outfit, Arial, sans-serif`;
            ctx.textAlign = 'left';
            ctx.fillText(first.substring(0, 16), x + 14, y + h - (compact ? 26 : 31));

            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${compact ? 18 : 23}px Outfit, Arial, sans-serif`;
            ctx.fillText(last.substring(0, 15), x + 14, y + h - (compact ? 8 : 9));
        }

        /**
         * Exporta Póster PNG Full HD 1080x1920 sin compresión y abre menú nativo WhatsApp / Instagram
         */
        async sharePosterHD(contextData, modalEl) {
            if (this._isExporting) return;
            this._isExporting = true;

            try {
                await this._ensureAssets();
                const canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1920;
                const ctx = canvas.getContext('2d');
                this._drawBroadcastFrame(ctx, contextData, 12.0, contextData.playerPool || []);

                const blob = await new Promise(res => canvas.toBlob(res, 'image/png', 1.0));
                const roundNum = contextData.roundNum || 1;
                const fileName = `SomosPadel_Pistas_Ronda_${roundNum}_HD.png`;
                const file = new File([blob], fileName, { type: 'image/png' });

                await this._deliverFileOrDownload(file, blob, fileName, `🎾 *ENTRENOS SOMOSPADEL BCN* • Cuadro Oficial Ronda ${roundNum}`);
                if (modalEl) modalEl.remove();
            } catch (err) {
                console.error('[ShuffleShareExporter] Poster HD error:', err);
                alert('No se pudo generar la imagen HD.');
            } finally {
                this._isExporting = false;
            }
        }

        /**
         * Graba un Vídeo Real de 12 Segundos en 1080x1920 @ 30fps (8 Mbps High Bitrate)
         * listo para WhatsApp Status/Grupos e Instagram Stories/Reels manteniendo nitidez Pro.
         */
        async shareAnimatedVideo12s(contextData, modalEl) {
            if (this._isExporting) return;
            this._isExporting = true;

            const progWrap = modalEl?.querySelector('#sp-export-progress-wrap');
            const progFill = modalEl?.querySelector('#sp-export-progress-fill');
            const progPct = modalEl?.querySelector('#sp-export-status-pct');
            const progLbl = modalEl?.querySelector('#sp-export-status-label');
            const btns = modalEl ? Array.from(modalEl.querySelectorAll('.sp-share-opt-btn')) : [];
            btns.forEach(b => b.disabled = true);
            if (progWrap) progWrap.style.display = 'block';

            try {
                await this._ensureAssets();

                if (typeof MediaRecorder === 'undefined') {
                    if (progLbl) progLbl.innerText = 'Dispositivo sin grabador MP4: exportando Póster 4K...';
                    this._isExporting = false;
                    return this.sharePosterHD(contextData, modalEl);
                }

                const canvas = document.createElement('canvas');
                canvas.width = 1080;
                canvas.height = 1920;
                const ctx = canvas.getContext('2d');

                // Priorizar MP4 H.264 (máxima compatibilidad directa con WhatsApp e Instagram iOS/Android)
                const mimeCandidates = [
                    'video/mp4;codecs=avc1.42E01E',
                    'video/mp4',
                    'video/webm;codecs=vp9',
                    'video/webm;codecs=vp8',
                    'video/webm'
                ];
                const selectedMime = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || '';
                const isMp4 = selectedMime.includes('mp4');
                const ext = isMp4 ? 'mp4' : 'webm';

                const stream = canvas.captureStream(30);
                const recorder = new MediaRecorder(stream, {
                    ...(selectedMime ? { mimeType: selectedMime } : {}),
                    videoBitsPerSecond: 8000000 // 8 Mbps Full HD Pro Quality (evita pixelado en Instagram y WhatsApp)
                });

                const chunks = [];
                recorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) chunks.push(e.data);
                };

                const durationSec = 12.0;
                const recordingDone = new Promise((resolve) => {
                    recorder.onstop = () => resolve();
                });

                recorder.start(250);
                const startMs = performance.now();

                await new Promise((resolve) => {
                    const step = (now) => {
                        const elapsedSec = (now - startMs) / 1000;
                        const pct = Math.min(100, Math.round((elapsedSec / durationSec) * 100));
                        if (progFill) progFill.style.width = `${pct}%`;
                        if (progPct) progPct.innerText = `${pct}%`;
                        if (progLbl) {
                            progLbl.innerText = elapsedSec < 6.5
                                ? `Grabando sorteo en vivo 1080p (${Math.ceil(durationSec - elapsedSec)}s)...`
                                : `Fijando pistas en HD para lectura clara (${Math.ceil(durationSec - elapsedSec)}s)...`;
                        }

                        this._drawBroadcastFrame(ctx, contextData, elapsedSec, contextData.playerPool || []);

                        if (elapsedSec < durationSec) {
                            requestAnimationFrame(step);
                        } else {
                            resolve();
                        }
                    };
                    requestAnimationFrame(step);
                });

                recorder.stop();
                await recordingDone;

                const finalType = isMp4 ? 'video/mp4' : 'video/webm';
                const blob = new Blob(chunks, { type: finalType });
                const roundNum = contextData.roundNum || 1;
                const fileName = `SomosPadel_Sorteo_Ronda_${roundNum}_1080p.${ext}`;
                const file = new File([blob], fileName, { type: finalType });

                await this._deliverFileOrDownload(file, blob, fileName, `🎾 *ENTRENOS SOMOSPADEL BCN* • Sorteo Oficial Ronda ${roundNum}`);
                if (modalEl) modalEl.remove();
            } catch (err) {
                console.error('[ShuffleShareExporter] Video 12s export error:', err);
                alert('Error generando el vídeo HD. Se descargará el Póster Full HD como respaldo.');
                this._isExporting = false;
                await this.sharePosterHD(contextData, modalEl);
            } finally {
                this._isExporting = false;
                btns.forEach(b => b.disabled = false);
            }
        }

        async _deliverFileOrDownload(file, blob, fileName, captionText) {
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        files: [file],
                        title: 'Entrenos SomosPadel BCN',
                        text: captionText
                    });
                    return;
                } catch (shareErr) {
                    if (shareErr && shareErr.name === 'AbortError') return;
                }
            }

            // Fallback en PC / navegadores sin Web Share de archivos: descarga directa en calidad 100% original
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        }

        shareWhatsAppText(contextData) {
            const roundNum = contextData.roundNum || 1;
            const matchesData = contextData.matchesData || [];
            const lines = [
                `🎾 *ENTRENOS SOMOSPADEL BCN*`,
                `🏟️ *CUADRO DE PISTAS • RONDA ${roundNum}*`,
                `━━━━━━━━━━━━━━━━━━━━`
            ];

            matchesData.forEach(m => {
                const p = m.pData || [];
                const cTag = m.court === 1 ? `👑 *PISTA 1 (ESTADIO CENTRAL)*` : `🔹 *PISTA ${m.court}*`;
                const pair1 = `${p[0]?.name || '---'} & ${p[1]?.name || '---'}`;
                const pair2 = `${p[2]?.name || '---'} & ${p[3]?.name || '---'}`;
                lines.push(`${cTag}`);
                lines.push(`🔵 ${pair1}`);
                lines.push(`⚡ *VS*`);
                lines.push(`🟠 ${pair2}`);
                lines.push(``);
            });

            lines.push(`📲 En vivo en: https://somospadel.eu`);
            const waUrl = `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
            window.open(waUrl, '_blank');
        }
    }

    window.ShuffleShareExporter = new ShuffleShareExporter();
})();
