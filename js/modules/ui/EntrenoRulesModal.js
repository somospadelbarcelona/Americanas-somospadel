/**
 * EntrenoRulesModal.js
 * Modal visual, gráfico y sencillo con la Normativa Oficial de Entrenos
 * (Resumen rápido, dinámica de pistas P1-P4, formatos Twister / Pareja Fija / Suizo 3ª opción y baremo 1:1).
 * Tema claro (fondo blanco + tipografía negra de máximo contraste).
 * SomosPadel BCN
 */
(function () {
    'use strict';

    const POINTS_TABLE = [
        { rank: '1º', pts: 100, icon: '👑', color: '#854d0e', bg: '#fef9c3', border: '#eab308' },
        { rank: '2º', pts: 80,  icon: '🥈', color: '#334155', bg: '#f1f5f9', border: '#94a3b8' },
        { rank: '3º', pts: 65,  icon: '🥉', color: '#9a3412', bg: '#ffedd5', border: '#f97316' },
        { rank: '4º', pts: 55 },
        { rank: '5º', pts: 45 },
        { rank: '6º', pts: 38 },
        { rank: '7º', pts: 32 },
        { rank: '8º', pts: 28 },
        { rank: '9º', pts: 24 },
        { rank: '10º', pts: 20 },
        { rank: '11º', pts: 16 },
        { rank: '12º', pts: 12 },
        { rank: '13º+', pts: 10 }
    ];

    class EntrenoRulesModal {
        constructor() {
            this.activeTab = 'pozo';
            this._escHandler = null;
        }

        _normalizeTab(tab) {
            if (tab === 'suizo' || tab === 'modos') return 'modos';
            if (tab === 'puntos') return 'puntos';
            return 'pozo';
        }

        open(initialTab = 'pozo') {
            if (typeof document === 'undefined') return;
            this.activeTab = this._normalizeTab(initialTab);

            let overlay = document.getElementById('sp-entreno-rules-overlay');
            if (overlay) overlay.remove();

            overlay = document.createElement('div');
            overlay.id = 'sp-entreno-rules-overlay';
            overlay.onclick = (e) => {
                if (e.target === overlay) this.close();
            };

            document.body.appendChild(overlay);
            this._bindEsc();
            this.render();
        }

        close() {
            this._unbindEsc();
            const overlay = document.getElementById('sp-entreno-rules-overlay');
            if (overlay) overlay.remove();
        }

        setTab(tab) {
            this.activeTab = this._normalizeTab(tab);
            this.render();
            const scrollEl = document.querySelector('#sp-entreno-rules-overlay .sp-er-scroll');
            if (scrollEl) scrollEl.scrollTop = 0;
        }

        openPointsSimulator() {
            this.close();
            if (typeof window.showPointsPolicyModal === 'function') {
                window.showPointsPolicyModal();
            }
        }

        _bindEsc() {
            this._unbindEsc();
            if (typeof document === 'undefined') return;
            this._escHandler = (e) => {
                if (e.key === 'Escape') this.close();
            };
            document.addEventListener('keydown', this._escHandler);
        }

        _unbindEsc() {
            if (this._escHandler && typeof document !== 'undefined') {
                document.removeEventListener('keydown', this._escHandler);
            }
            this._escHandler = null;
        }

        _renderPozoTab() {
            const tiebreakers = [
                {
                    num: '1º',
                    title: 'Más partidos ganados',
                    desc: 'Es lo que más vale en todo el entreno.',
                    badge: 'LO PRINCIPAL',
                    bg: '#f7fee7',
                    border: '#84cc16',
                    numBg: '#4d7c0f',
                    numColor: '#ffffff',
                    badgeColor: '#365314'
                },
                {
                    num: '2º',
                    title: 'Ganar el último partido en Pista 1',
                    desc: 'Quien gana la ronda final en 👑 P1 va por delante.',
                    badge: '👑 FINAL P1',
                    bg: '#fefce8',
                    border: '#eab308',
                    numBg: '#ca8a04',
                    numColor: '#ffffff',
                    badgeColor: '#713f12'
                },
                {
                    num: '3º',
                    title: 'En qué pista terminaste',
                    desc: 'Acabar en P1 vale más que P2, P2 más que P3 y P3 más que P4.',
                    badge: 'PISTA FINAL',
                    bg: '#fff1f2',
                    border: '#f43f5e',
                    numBg: '#e11d48',
                    numColor: '#ffffff',
                    badgeColor: '#9f1239'
                },
                {
                    num: '4º',
                    title: 'Ganar tu último partido',
                    desc: 'Si terminasteis en la misma pista, va delante quien ganó esa última ronda (✓).',
                    badge: 'ÚLTIMO DUELO',
                    bg: '#f0f9ff',
                    border: '#0ea5e9',
                    numBg: '#0284c7',
                    numColor: '#ffffff',
                    badgeColor: '#075985'
                },
                {
                    num: '5º',
                    title: 'Más rondas en Pista 1',
                    desc: 'Quien jugó más veces en la pista principal.',
                    badge: 'VECES EN P1',
                    bg: '#f5f3ff',
                    border: '#8b5cf6',
                    numBg: '#7c3aed',
                    numColor: '#ffffff',
                    badgeColor: '#5b21b6'
                },
                {
                    num: '6º',
                    title: 'Mejor diferencia de juegos',
                    desc: 'Juegos ganados menos perdidos (ej. +8 mejor que −1).',
                    badge: 'DIF. JUEGOS',
                    bg: '#ecfdf5',
                    border: '#10b981',
                    numBg: '#059669',
                    numColor: '#ffffff',
                    badgeColor: '#065f46'
                },
                {
                    num: '7º',
                    title: 'Más juegos ganados en total',
                    desc: 'Último desempate si todo lo anterior es idéntico.',
                    badge: 'DESEMPATE FINAL',
                    bg: '#f1f5f9',
                    border: '#94a3b8',
                    numBg: '#334155',
                    numColor: '#ffffff',
                    badgeColor: '#0f172a'
                }
            ];

            return `
                <div class="sp-er-stack">
                    <!-- 1. LO ESENCIAL EN 10 SEGUNDOS -->
                    <div class="sp-er-panel" style="background:#fff1f2; border-color:#fda4af;">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker" style="color:#be123c;">1. LO ESENCIAL EN 10 SEGUNDOS</span>
                            <span class="sp-er-chip-pink">FÁCIL</span>
                        </div>
                        <h4 class="sp-er-h4">3 ideas rápidas para entender tu puesto</h4>
                        <div class="sp-er-tldr-list">
                            <div class="sp-er-tldr-item">
                                <span class="sp-er-tldr-num">1️⃣</span>
                                <span><strong>Gana partidos:</strong> cuantas más victorias, mejor puesto.</span>
                            </div>
                            <div class="sp-er-tldr-item">
                                <span class="sp-er-tldr-num">2️⃣</span>
                                <span><strong>Si empatas a victorias, manda la pista final:</strong> acabar en Pista 1 vale más que Pista 2, 3 o 4.</span>
                            </div>
                            <div class="sp-er-tldr-item">
                                <span class="sp-er-tldr-num">3️⃣</span>
                                <span><strong>Los juegos van al final:</strong> la diferencia de juegos solo desempata si seguís igualados en victorias y pista.</span>
                            </div>
                        </div>
                    </div>

                    <!-- 2. DIAGRAMA ESCALERA DE PISTAS -->
                    <div class="sp-er-panel">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker">2. CÓMO SE SUBE Y BAJA DE PISTA</span>
                            <span class="sp-er-chip-pink">▲ SUBES · ▼ BAJAS</span>
                        </div>
                        <h4 class="sp-er-h4">Sube hacia la Pista 1 en cada ronda</h4>

                        <div class="sp-er-ladder-wrap">
                            <div class="sp-er-courts-col">
                                <div class="sp-er-court is-p1">
                                    <div class="sp-er-court-left">
                                        <span class="sp-er-court-badge">👑 PISTA 1</span>
                                        <span class="sp-er-court-sub">LA MÁS ALTA</span>
                                    </div>
                                    <span class="sp-er-court-rule">Si ganas te quedas</span>
                                </div>
                                <div class="sp-er-court is-p2">
                                    <div class="sp-er-court-left">
                                        <span class="sp-er-court-badge">🎾 PISTA 2</span>
                                        <span class="sp-er-court-sub">NIVEL ALTO</span>
                                    </div>
                                    <span class="sp-er-court-rule">Ganas ▲ P1 · Pierdes ▼ P3</span>
                                </div>
                                <div class="sp-er-court is-p3">
                                    <div class="sp-er-court-left">
                                        <span class="sp-er-court-badge">🎾 PISTA 3</span>
                                        <span class="sp-er-court-sub">NIVEL MEDIO</span>
                                    </div>
                                    <span class="sp-er-court-rule">Ganas ▲ P2 · Pierdes ▼ P4</span>
                                </div>
                                <div class="sp-er-court is-p4">
                                    <div class="sp-er-court-left">
                                        <span class="sp-er-court-badge">🎾 PISTA 4</span>
                                        <span class="sp-er-court-sub">PISTA BASE</span>
                                    </div>
                                    <span class="sp-er-court-rule">Ganas ▲ P3 · Pierdes te quedas</span>
                                </div>
                            </div>

                            <div class="sp-er-flow-legend">
                                <div class="sp-er-flow-pill is-up">
                                    <span>▲</span>
                                    <span><strong>Ganadores</strong> suben de pista</span>
                                </div>
                                <div class="sp-er-flow-pill is-down">
                                    <span>▼</span>
                                    <span><strong>Perdedores</strong> bajan de pista</span>
                                </div>
                                <div class="sp-er-flow-pill is-twist">
                                    <span>🔄</span>
                                    <span><strong>🌪️ Twister:</strong> cambias de pareja · <strong>🔒 Pareja Fija:</strong> misma pareja</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 3. CASCADA OFICIAL DE 7 DESEMPATES -->
                    <div class="sp-er-panel">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker">3. SI HAY EMPATE, ¿QUÉ SE MIRA PRIMERO?</span>
                            <span class="sp-er-chip-gold">EN ORDEN 1º → 7º</span>
                        </div>
                        <h4 class="sp-er-h4">Se comprueba de arriba a abajo hasta desempatar</h4>

                        <div class="sp-er-steps">
                            ${tiebreakers.map(t => `
                                <div class="sp-er-step" style="background:${t.bg}; border-color:${t.border};">
                                    <div class="sp-er-step-num" style="background:${t.numBg}; color:${t.numColor};">${t.num}</div>
                                    <div class="sp-er-step-body">
                                        <div class="sp-er-step-top">
                                            <strong class="sp-er-step-title">${t.title}</strong>
                                            <span class="sp-er-step-badge" style="color:${t.badgeColor}; border-color:${t.border}; background:#ffffff;">${t.badge}</span>
                                        </div>
                                        <div class="sp-er-step-desc">${t.desc}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- 4. EJEMPLO RÁPIDO VS -->
                    <div class="sp-er-example-box">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker" style="color:#be123c;">4. EJEMPLO RÁPIDO</span>
                            <span class="sp-er-chip-pink">EMPATADOS A 3 VICTORIAS</span>
                        </div>
                        <h4 class="sp-er-h4" style="margin-bottom:8px;">Ejemplo rápido: empatados a 3 victorias</h4>

                        <div class="sp-er-vs-grid">
                            <div class="sp-er-vs-card is-ahead">
                                <div class="sp-er-vs-rank">5º PUESTO · VA DELANTE</div>
                                <div class="sp-er-vs-name">Jugador A</div>
                                <div class="sp-er-vs-stats">
                                    <span class="sp-er-stat-pill">3 victorias</span>
                                    <span class="sp-er-stat-pill is-gold">Terminó en 👑 Pista 1</span>
                                    <span class="sp-er-stat-pill is-neg">Dif. −1</span>
                                </div>
                                <div class="sp-er-vs-why">Va delante porque terminó en mejor pista (<strong>P1 &gt; P3</strong>).</div>
                            </div>

                            <div class="sp-er-vs-badge">VS</div>

                            <div class="sp-er-vs-card is-behind">
                                <div class="sp-er-vs-rank">6º PUESTO · VA DETRÁS</div>
                                <div class="sp-er-vs-name">Jugador B</div>
                                <div class="sp-er-vs-stats">
                                    <span class="sp-er-stat-pill">3 victorias</span>
                                    <span class="sp-er-stat-pill">Terminó en Pista 3</span>
                                    <span class="sp-er-stat-pill is-pos">Dif. +8</span>
                                </div>
                                <div class="sp-er-vs-why">Su <strong>+8</strong> solo cuenta si también empataran en pista.</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        _renderModosTab() {
            return `
                <div class="sp-er-stack">
                    <!-- 1ª Y 2ª OPCIÓN: FORMATOS PRINCIPALES -->
                    <div class="sp-er-panel">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker">FORMATOS PRINCIPALES DEL CLUB</span>
                            <span class="sp-er-chip-pink">LOS MÁS USADOS</span>
                        </div>
                        <h4 class="sp-er-h4">¿Cómo se juega cada formato?</h4>

                        <div class="sp-er-modes-list">
                            <div class="sp-er-mode-card is-primary-pink">
                                <div class="sp-er-mode-head">
                                    <span>🌪️ <strong>TWISTER</strong></span>
                                    <span class="sp-er-mode-tag" style="color:#ffffff; background:#e11d48;">1ª OPCIÓN · MÁS USADO</span>
                                </div>
                                <p>
                                    Te apuntas <strong>solo/a</strong>. En cada ronda cambias de compañero y subes o bajas de pista según el resultado. Tu clasificación es <strong>individual</strong> usando la regla de <strong>Victorias + Pista final</strong>.
                                </p>
                            </div>

                            <div class="sp-er-mode-card is-primary-blue">
                                <div class="sp-er-mode-head">
                                    <span>🔒 <strong>PAREJA FIJA</strong></span>
                                    <span class="sp-er-mode-tag" style="color:#ffffff; background:#0284c7;">2ª OPCIÓN · HABITUAL</span>
                                </div>
                                <p>
                                    Te apuntas <strong>con tu pareja</strong> y jugáis juntos todas las rondas. Subís y bajáis de pista juntos y <strong>los dos recibís el mismo puesto y puntos</strong>.
                                </p>
                            </div>
                        </div>
                    </div>

                    <!-- 3ª OPCIÓN: SUIZO -->
                    <div class="sp-er-panel sp-er-swiss-secondary">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker" style="color:#475569;">3ª OPCIÓN · PRÓXIMAMENTE</span>
                            <span class="sp-er-chip-muted">AÚN POR ESTRENAR</span>
                        </div>
                        <div class="sp-er-mode-head" style="margin-bottom:6px;">
                            <span>✚ <strong>SUIZO (6 Rondas Express)</strong></span>
                        </div>
                        <p class="sp-er-lead" style="margin-bottom:8px;">
                            Modalidad aún por estrenar en el club. Son 6 rondas cortas donde cada juego ganado suma 1 punto y tras cada ronda se reagrupan las pistas por puntos totales (Top 4 → P1, 5º–8º → P2, 9º–12º → P3).
                        </p>
                        <div class="sp-er-swiss-cascade">
                            <div class="sp-er-swiss-cascade-title">Desempate cuando se juegue en Suizo:</div>
                            <div class="sp-er-cascade-pills">
                                <span class="is-main">Juegos ganados</span>
                                <span>→</span>
                                <span>Diferencia</span>
                                <span>→</span>
                                <span>Victorias</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        _renderPuntosTab() {
            const podium = POINTS_TABLE.slice(0, 3);
            const rest = POINTS_TABLE.slice(3);

            return `
                <div class="sp-er-stack">
                    <!-- PESO 1:1 -->
                    <div class="sp-er-panel" style="background: #f7fee7; border-color: #84cc16;">
                        <div class="sp-er-weight-row">
                            <span class="sp-er-weight-emoji">🤝</span>
                            <div>
                                <div class="sp-er-weight-title">Vale lo mismo que una Americana (1:1)</div>
                                <div class="sp-er-weight-sub">
                                    Tu puesto final en el entreno suma <strong>exactamente los mismos puntos</strong> al Ranking General que una Americana.
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- FÓRMULA ARRIBA DEL TODO -->
                    <div class="sp-er-formula-box">
                        <div class="sp-er-formula-top">
                            <span class="sp-er-kicker" style="color:#0369a1;">1. ASÍ SE CALCULAN TUS PUNTOS</span>
                            <span class="sp-er-bonus-pill">+2 PTS POR VICTORIA</span>
                        </div>
                        <div class="sp-er-formula-eq">
                            Tus puntos = <strong>Puesto final</strong> + (<strong>2 pts por cada victoria</strong>)
                        </div>
                        <div class="sp-er-formula-ex">
                            Ejemplo: quedar <strong>6º (+38)</strong> con <strong>3 victorias (+6)</strong> = <strong style="color:#15803d;">+44 pts</strong>.
                        </div>
                        ${typeof window.showPointsPolicyModal === 'function' ? `
                            <button type="button" class="sp-er-sim-btn" onclick="window.EntrenoRulesModal.openPointsSimulator()">
                                <span>🧮 Abrir Simulador de Puntos</span>
                                <i class="fas fa-arrow-right"></i>
                            </button>
                        ` : ''}
                    </div>

                    <!-- PODIO + TABLA BAREMO -->
                    <div class="sp-er-panel">
                        <div class="sp-er-section-head">
                            <span class="sp-er-kicker">2. PUNTOS POR PUESTO FINAL</span>
                            <span class="sp-er-chip-gold">TODOS SUMAN</span>
                        </div>

                        <div class="sp-er-podium-grid">
                            ${podium.map(item => `
                                <div class="sp-er-podium-card" style="background:${item.bg}; border-color:${item.border};">
                                    <span class="sp-er-podium-icon">${item.icon}</span>
                                    <span class="sp-er-podium-rank" style="color:${item.color};">${item.rank}</span>
                                    <span class="sp-er-podium-pts">+${item.pts} pts</span>
                                </div>
                            `).join('')}
                        </div>

                        <div class="sp-er-ranks-grid">
                            ${rest.map(item => `
                                <div class="sp-er-rank-cell">
                                    <span class="sp-er-rank-pos">${item.rank}</span>
                                    <span class="sp-er-rank-pts">+${item.pts}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        }

        render() {
            const overlay = document.getElementById('sp-entreno-rules-overlay');
            if (!overlay) return;

            let tabContent = '';
            if (this.activeTab === 'modos') tabContent = this._renderModosTab();
            else if (this.activeTab === 'puntos') tabContent = this._renderPuntosTab();
            else tabContent = this._renderPozoTab();

            overlay.innerHTML = `
                <style>
                    #sp-entreno-rules-overlay {
                        position: fixed;
                        inset: 0;
                        z-index: 9999999;
                        background: rgba(15, 23, 42, 0.72);
                        backdrop-filter: blur(8px);
                        -webkit-backdrop-filter: blur(8px);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 12px;
                        box-sizing: border-box;
                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                        animation: spErFadeIn 0.2s ease-out;
                    }
                    #sp-entreno-rules-overlay *, #sp-entreno-rules-overlay *::before, #sp-entreno-rules-overlay *::after {
                        box-sizing: border-box;
                    }
                    @keyframes spErFadeIn { from { opacity: 0; } to { opacity: 1; } }
                    @keyframes spErSlideUp { from { opacity: 0; transform: translateY(16px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }

                    #sp-entreno-rules-overlay .sp-er-card {
                        width: 100%;
                        max-width: min(680px, calc(100vw - 16px));
                        max-height: 92vh;
                        max-height: 92dvh;
                        background: #ffffff;
                        border: 2px solid #f43f5e;
                        border-radius: 24px;
                        display: flex;
                        flex-direction: column;
                        overflow: hidden;
                        color: #0f172a;
                        box-shadow: 0 24px 55px rgba(15, 23, 42, 0.35);
                        animation: spErSlideUp 0.24s cubic-bezier(0.16, 1, 0.3, 1);
                    }
                    #sp-entreno-rules-overlay .sp-er-header {
                        padding: 16px 18px 12px;
                        background: #ffffff;
                        border-bottom: 1.5px solid #e2e8f0;
                        color: #0f172a;
                        flex-shrink: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-header-top {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        margin-bottom: 8px;
                    }
                    #sp-entreno-rules-overlay .sp-er-pill {
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        background: #fff1f2;
                        border: 1px solid #fda4af;
                        color: #be123c;
                        padding: 3px 10px;
                        border-radius: 999px;
                        font-size: 0.62rem;
                        font-weight: 950;
                        letter-spacing: 0.6px;
                        text-transform: uppercase;
                    }
                    #sp-entreno-rules-overlay .sp-er-close {
                        width: 32px;
                        height: 32px;
                        border-radius: 50%;
                        border: 1px solid #cbd5e1;
                        background: #f1f5f9;
                        color: #0f172a;
                        font-size: 0.9rem;
                        font-weight: 900;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        flex-shrink: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-title {
                        margin: 0;
                        font-size: 1.24rem;
                        font-weight: 950;
                        color: #0f172a;
                        line-height: 1.15;
                        letter-spacing: -0.3px;
                    }
                    #sp-entreno-rules-overlay .sp-er-sub {
                        margin: 4px 0 12px;
                        font-size: 0.74rem;
                        color: #334155;
                        font-weight: 600;
                    }
                    #sp-entreno-rules-overlay .sp-er-tabs {
                        display: grid;
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                        gap: 6px;
                        background: #f1f5f9;
                        border: 1px solid #cbd5e1;
                        padding: 4px;
                        border-radius: 13px;
                    }
                    #sp-entreno-rules-overlay .sp-er-tab-btn {
                        border: none;
                        border-radius: 9px;
                        padding: 8px 6px;
                        font-family: inherit;
                        font-size: 0.7rem;
                        font-weight: 950;
                        cursor: pointer;
                        color: #0f172a;
                        background: transparent;
                        transition: all 0.18s;
                        text-align: center;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    #sp-entreno-rules-overlay .sp-er-tab-btn.active {
                        background: linear-gradient(135deg, #ff007f 0%, #e11d48 100%);
                        color: #ffffff;
                        box-shadow: 0 4px 12px rgba(255, 0, 127, 0.28);
                    }
                    #sp-entreno-rules-overlay .sp-er-scroll {
                        flex: 1;
                        overflow-y: auto;
                        overflow-x: hidden;
                        padding: 14px 18px 18px;
                        background: #f8fafc;
                        color: #0f172a;
                        -webkit-overflow-scrolling: touch;
                    }
                    #sp-entreno-rules-overlay .sp-er-stack {
                        display: flex;
                        flex-direction: column;
                        gap: 14px;
                    }
                    #sp-entreno-rules-overlay .sp-er-panel {
                        background: #ffffff;
                        border: 1.5px solid #cbd5e1;
                        border-radius: 18px;
                        padding: 14px;
                        color: #0f172a;
                        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
                    }
                    #sp-entreno-rules-overlay .sp-er-section-head {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        flex-wrap: wrap;
                        margin-bottom: 6px;
                    }
                    #sp-entreno-rules-overlay .sp-er-kicker {
                        font-size: 0.62rem;
                        font-weight: 950;
                        letter-spacing: 0.7px;
                        color: #334155;
                        text-transform: uppercase;
                    }
                    #sp-entreno-rules-overlay .sp-er-chip-pink,
                    #sp-entreno-rules-overlay .sp-er-chip-gold,
                    #sp-entreno-rules-overlay .sp-er-chip-muted {
                        font-size: 0.58rem;
                        font-weight: 950;
                        padding: 2px 8px;
                        border-radius: 999px;
                        letter-spacing: 0.4px;
                    }
                    #sp-entreno-rules-overlay .sp-er-chip-pink {
                        background: #ffe4e6;
                        color: #9f1239;
                        border: 1px solid #fda4af;
                    }
                    #sp-entreno-rules-overlay .sp-er-chip-gold {
                        background: #fef3c7;
                        color: #92400e;
                        border: 1px solid #f59e0b;
                    }
                    #sp-entreno-rules-overlay .sp-er-chip-muted {
                        background: #e2e8f0;
                        color: #334155;
                        border: 1px solid #cbd5e1;
                    }
                    #sp-entreno-rules-overlay .sp-er-h4 {
                        margin: 0 0 8px;
                        font-size: 0.96rem;
                        font-weight: 950;
                        color: #0f172a;
                        line-height: 1.25;
                    }
                    #sp-entreno-rules-overlay .sp-er-lead {
                        margin: 0 0 10px;
                        font-size: 0.75rem;
                        color: #1e293b;
                        line-height: 1.42;
                    }

                    /* TLDR 10s */
                    #sp-entreno-rules-overlay .sp-er-tldr-list {
                        display: flex;
                        flex-direction: column;
                        gap: 7px;
                    }
                    #sp-entreno-rules-overlay .sp-er-tldr-item {
                        background: #ffffff;
                        border: 1px solid #fecdd3;
                        border-radius: 11px;
                        padding: 8px 10px;
                        display: flex;
                        align-items: flex-start;
                        gap: 8px;
                        font-size: 0.76rem;
                        color: #0f172a;
                        line-height: 1.38;
                    }
                    #sp-entreno-rules-overlay .sp-er-tldr-num {
                        font-size: 0.95rem;
                        line-height: 1.1;
                        flex-shrink: 0;
                    }

                    /* Ladder P1-P4 */
                    #sp-entreno-rules-overlay .sp-er-ladder-wrap {
                        display: grid;
                        grid-template-columns: 1.25fr 1fr;
                        gap: 10px;
                        align-items: stretch;
                    }
                    #sp-entreno-rules-overlay .sp-er-courts-col {
                        display: flex;
                        flex-direction: column;
                        gap: 6px;
                        min-width: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-court {
                        border-radius: 11px;
                        padding: 7px 10px;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 6px;
                        border: 1px solid #cbd5e1;
                        background: #f8fafc;
                    }
                    #sp-entreno-rules-overlay .sp-er-court.is-p1 {
                        background: #fef9c3;
                        border-color: #eab308;
                    }
                    #sp-entreno-rules-overlay .sp-er-court-left {
                        display: flex;
                        flex-direction: column;
                        min-width: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-court-badge {
                        font-size: 0.74rem;
                        font-weight: 950;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-court.is-p1 .sp-er-court-badge {
                        color: #854d0e;
                    }
                    #sp-entreno-rules-overlay .sp-er-court-sub {
                        font-size: 0.56rem;
                        font-weight: 800;
                        color: #475569;
                        letter-spacing: 0.4px;
                    }
                    #sp-entreno-rules-overlay .sp-er-court-rule {
                        font-size: 0.62rem;
                        font-weight: 850;
                        color: #0f172a;
                        white-space: nowrap;
                    }
                    #sp-entreno-rules-overlay .sp-er-flow-legend {
                        display: flex;
                        flex-direction: column;
                        justify-content: space-between;
                        gap: 6px;
                        min-width: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-flow-pill {
                        border-radius: 11px;
                        padding: 8px 9px;
                        font-size: 0.68rem;
                        line-height: 1.3;
                        display: flex;
                        align-items: center;
                        gap: 7px;
                        border: 1px solid #cbd5e1;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-flow-pill.is-up {
                        background: #dcfce7;
                        border-color: #4ade80;
                        color: #14532d;
                    }
                    #sp-entreno-rules-overlay .sp-er-flow-pill.is-down {
                        background: #ffe4e6;
                        border-color: #fb7185;
                        color: #881337;
                    }
                    #sp-entreno-rules-overlay .sp-er-flow-pill.is-twist {
                        background: #e0f2fe;
                        border-color: #38bdf8;
                        color: #0c4a6e;
                    }

                    /* 7 Tiebreaker Steps */
                    #sp-entreno-rules-overlay .sp-er-steps {
                        display: flex;
                        flex-direction: column;
                        gap: 7px;
                    }
                    #sp-entreno-rules-overlay .sp-er-step {
                        display: flex;
                        align-items: flex-start;
                        gap: 10px;
                        padding: 9px 10px;
                        border-radius: 12px;
                        border: 1.5px solid;
                    }
                    #sp-entreno-rules-overlay .sp-er-step-num {
                        min-width: 28px;
                        height: 24px;
                        border-radius: 8px;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 0.7rem;
                        font-weight: 950;
                        flex-shrink: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-step-body {
                        min-width: 0;
                        flex: 1;
                    }
                    #sp-entreno-rules-overlay .sp-er-step-top {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 6px;
                        flex-wrap: wrap;
                    }
                    #sp-entreno-rules-overlay .sp-er-step-title {
                        font-size: 0.8rem;
                        font-weight: 900;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-step-badge {
                        font-size: 0.56rem;
                        font-weight: 950;
                        padding: 1.5px 6px;
                        border-radius: 6px;
                        border: 1px solid;
                        background: #ffffff;
                        white-space: nowrap;
                    }
                    #sp-entreno-rules-overlay .sp-er-step-desc {
                        font-size: 0.7rem;
                        color: #1e293b;
                        line-height: 1.35;
                        margin-top: 2px;
                    }

                    /* Example VS */
                    #sp-entreno-rules-overlay .sp-er-example-box {
                        background: #fff1f2;
                        border: 1.5px solid #fda4af;
                        border-radius: 18px;
                        padding: 14px;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-grid {
                        display: grid;
                        grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
                        gap: 8px;
                        align-items: center;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-card {
                        background: #ffffff;
                        border: 1.5px solid #cbd5e1;
                        border-radius: 13px;
                        padding: 9px;
                        min-width: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-card.is-ahead {
                        background: #fefce8;
                        border: 2px solid #eab308;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-rank {
                        font-size: 0.56rem;
                        font-weight: 950;
                        color: #854d0e;
                        letter-spacing: 0.4px;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-card.is-behind .sp-er-vs-rank {
                        color: #475569;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-name {
                        font-size: 0.84rem;
                        font-weight: 950;
                        color: #0f172a;
                        margin: 2px 0 6px;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-stats {
                        display: flex;
                        flex-direction: column;
                        gap: 4px;
                    }
                    #sp-entreno-rules-overlay .sp-er-stat-pill {
                        background: #f1f5f9;
                        border: 1px solid #cbd5e1;
                        border-radius: 7px;
                        padding: 3px 6px;
                        font-size: 0.65rem;
                        font-weight: 850;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-stat-pill.is-gold {
                        background: #fef08a;
                        border-color: #eab308;
                        color: #713f12;
                    }
                    #sp-entreno-rules-overlay .sp-er-stat-pill.is-pos {
                        background: #dcfce7;
                        border-color: #4ade80;
                        color: #166534;
                    }
                    #sp-entreno-rules-overlay .sp-er-stat-pill.is-neg {
                        background: #fee2e2;
                        border-color: #fca5a5;
                        color: #991b1b;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-why {
                        margin-top: 6px;
                        font-size: 0.66rem;
                        color: #0f172a;
                        line-height: 1.32;
                    }
                    #sp-entreno-rules-overlay .sp-er-vs-badge {
                        width: 28px;
                        height: 28px;
                        border-radius: 50%;
                        background: #e11d48;
                        color: #ffffff;
                        font-size: 0.64rem;
                        font-weight: 950;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        flex-shrink: 0;
                    }

                    /* Formatos */
                    #sp-entreno-rules-overlay .sp-er-modes-list {
                        display: flex;
                        flex-direction: column;
                        gap: 10px;
                    }
                    #sp-entreno-rules-overlay .sp-er-mode-card {
                        background: #f8fafc;
                        border: 1.5px solid #cbd5e1;
                        border-radius: 14px;
                        padding: 12px;
                    }
                    #sp-entreno-rules-overlay .sp-er-mode-card.is-primary-pink {
                        background: #fff1f2;
                        border-color: #fb7185;
                        border-left: 5px solid #e11d48;
                    }
                    #sp-entreno-rules-overlay .sp-er-mode-card.is-primary-blue {
                        background: #f0f9ff;
                        border-color: #38bdf8;
                        border-left: 5px solid #0284c7;
                    }
                    #sp-entreno-rules-overlay .sp-er-mode-head {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        flex-wrap: wrap;
                        font-size: 0.86rem;
                        color: #0f172a;
                        margin-bottom: 5px;
                    }
                    #sp-entreno-rules-overlay .sp-er-mode-tag {
                        font-size: 0.58rem;
                        font-weight: 950;
                        padding: 3px 8px;
                        border-radius: 7px;
                        flex-shrink: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-mode-card p {
                        margin: 0;
                        font-size: 0.74rem;
                        color: #0f172a;
                        line-height: 1.44;
                    }
                    #sp-entreno-rules-overlay .sp-er-swiss-secondary {
                        background: #f8fafc;
                        border-color: #cbd5e1;
                        border-style: dashed;
                    }
                    #sp-entreno-rules-overlay .sp-er-swiss-cascade {
                        background: #ffffff;
                        border: 1px solid #cbd5e1;
                        border-radius: 11px;
                        padding: 8px 10px;
                    }
                    #sp-entreno-rules-overlay .sp-er-swiss-cascade-title {
                        font-size: 0.66rem;
                        font-weight: 900;
                        color: #334155;
                        margin-bottom: 5px;
                    }
                    #sp-entreno-rules-overlay .sp-er-cascade-pills {
                        display: flex;
                        align-items: center;
                        gap: 5px;
                        flex-wrap: wrap;
                        font-size: 0.65rem;
                        font-weight: 850;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-cascade-pills span:not(:nth-child(even)) {
                        background: #f1f5f9;
                        border: 1px solid #cbd5e1;
                        color: #0f172a;
                        padding: 3px 7px;
                        border-radius: 7px;
                    }
                    #sp-entreno-rules-overlay .sp-er-cascade-pills span.is-main {
                        background: #334155;
                        color: #ffffff;
                        border: 1px solid #334155;
                    }

                    /* Puntos */
                    #sp-entreno-rules-overlay .sp-er-weight-row {
                        display: flex;
                        align-items: center;
                        gap: 11px;
                    }
                    #sp-entreno-rules-overlay .sp-er-weight-emoji {
                        font-size: 1.65rem;
                        line-height: 1;
                        flex-shrink: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-weight-title {
                        font-size: 0.9rem;
                        font-weight: 950;
                        color: #365314;
                    }
                    #sp-entreno-rules-overlay .sp-er-weight-sub {
                        font-size: 0.72rem;
                        color: #1e293b;
                        line-height: 1.38;
                        margin-top: 2px;
                    }
                    #sp-entreno-rules-overlay .sp-er-podium-grid {
                        display: grid;
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                        gap: 7px;
                        margin: 8px 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-podium-card {
                        border: 1.5px solid;
                        border-radius: 13px;
                        padding: 9px 6px;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        text-align: center;
                        gap: 2px;
                    }
                    #sp-entreno-rules-overlay .sp-er-podium-icon { font-size: 1.15rem; }
                    #sp-entreno-rules-overlay .sp-er-podium-rank { font-size: 0.76rem; font-weight: 950; }
                    #sp-entreno-rules-overlay .sp-er-podium-pts { font-size: 0.84rem; font-weight: 950; color: #0f172a; }

                    #sp-entreno-rules-overlay .sp-er-ranks-grid {
                        display: grid;
                        grid-template-columns: repeat(5, minmax(0, 1fr));
                        gap: 6px;
                    }
                    #sp-entreno-rules-overlay .sp-er-rank-cell {
                        background: #f8fafc;
                        border: 1px solid #cbd5e1;
                        border-radius: 10px;
                        padding: 6px 4px;
                        text-align: center;
                        display: flex;
                        flex-direction: column;
                        gap: 1px;
                    }
                    #sp-entreno-rules-overlay .sp-er-rank-pos {
                        font-size: 0.64rem;
                        font-weight: 850;
                        color: #475569;
                    }
                    #sp-entreno-rules-overlay .sp-er-rank-pts {
                        font-size: 0.76rem;
                        font-weight: 950;
                        color: #0f172a;
                    }

                    #sp-entreno-rules-overlay .sp-er-formula-box {
                        background: #f0f9ff;
                        border: 1.5px solid #38bdf8;
                        border-radius: 18px;
                        padding: 13px 14px;
                        color: #0f172a;
                    }
                    #sp-entreno-rules-overlay .sp-er-formula-top {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        flex-wrap: wrap;
                        margin-bottom: 6px;
                    }
                    #sp-entreno-rules-overlay .sp-er-bonus-pill {
                        background: #0284c7;
                        border: 1px solid #0284c7;
                        color: #ffffff;
                        font-size: 0.58rem;
                        font-weight: 950;
                        padding: 2px 8px;
                        border-radius: 999px;
                    }
                    #sp-entreno-rules-overlay .sp-er-formula-eq {
                        font-size: 0.86rem;
                        color: #0f172a;
                        font-weight: 700;
                        margin-bottom: 4px;
                    }
                    #sp-entreno-rules-overlay .sp-er-formula-ex {
                        font-size: 0.72rem;
                        color: #1e293b;
                        line-height: 1.38;
                    }
                    #sp-entreno-rules-overlay .sp-er-sim-btn {
                        margin-top: 10px;
                        width: 100%;
                        border: none;
                        background: #0f172a;
                        color: #CCFF00;
                        border-radius: 11px;
                        padding: 9px 12px;
                        font-family: inherit;
                        font-size: 0.74rem;
                        font-weight: 950;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 7px;
                    }

                    /* Footer */
                    #sp-entreno-rules-overlay .sp-er-footer {
                        padding: 11px 16px;
                        background: #ffffff;
                        border-top: 1.5px solid #e2e8f0;
                        flex-shrink: 0;
                    }
                    #sp-entreno-rules-overlay .sp-er-cta-close {
                        width: 100%;
                        background: linear-gradient(135deg, #ff007f 0%, #e11d48 100%);
                        color: #ffffff;
                        border: none;
                        border-radius: 13px;
                        padding: 11px 16px;
                        font-family: inherit;
                        font-size: 0.84rem;
                        font-weight: 950;
                        cursor: pointer;
                        box-shadow: 0 6px 18px rgba(255, 0, 127, 0.28);
                    }

                    @media (max-width: 640px) {
                        #sp-entreno-rules-overlay {
                            padding: 8px;
                        }
                        #sp-entreno-rules-overlay .sp-er-card {
                            border-radius: 20px;
                        }
                        #sp-entreno-rules-overlay .sp-er-header {
                            padding: 12px 13px 10px;
                        }
                        #sp-entreno-rules-overlay .sp-er-title {
                            font-size: 1.05rem;
                        }
                        #sp-entreno-rules-overlay .sp-er-sub {
                            font-size: 0.69rem;
                            margin: 3px 0 9px;
                        }
                        #sp-entreno-rules-overlay .sp-er-tab-btn {
                            font-size: 0.63rem;
                            padding: 7px 4px;
                        }
                        #sp-entreno-rules-overlay .sp-er-scroll {
                            padding: 11px 11px 14px;
                        }
                        #sp-entreno-rules-overlay .sp-er-panel,
                        #sp-entreno-rules-overlay .sp-er-example-box,
                        #sp-entreno-rules-overlay .sp-er-formula-box {
                            padding: 11px;
                            border-radius: 15px;
                        }
                        #sp-entreno-rules-overlay .sp-er-ladder-wrap {
                            grid-template-columns: 1fr;
                        }
                        #sp-entreno-rules-overlay .sp-er-flow-legend {
                            display: grid;
                            grid-template-columns: 1fr;
                            gap: 5px;
                        }
                        #sp-entreno-rules-overlay .sp-er-vs-grid {
                            grid-template-columns: 1fr;
                            gap: 6px;
                        }
                        #sp-entreno-rules-overlay .sp-er-vs-badge {
                            margin: 0 auto;
                        }
                        #sp-entreno-rules-overlay .sp-er-ranks-grid {
                            grid-template-columns: repeat(2, minmax(0, 1fr));
                        }
                        #sp-entreno-rules-overlay .sp-er-footer {
                            padding: 10px 12px;
                        }
                    }
                </style>

                <div class="sp-er-card" role="dialog" aria-modal="true" aria-label="Normativa Oficial de Entrenos">
                    <div class="sp-er-header">
                        <div class="sp-er-header-top">
                            <span class="sp-er-pill">⚖️ NORMATIVA OFICIAL · ENTRENOS</span>
                            <button type="button" class="sp-er-close" onclick="window.EntrenoRulesModal.close()" aria-label="Cerrar normativa">✕</button>
                        </div>
                        <h3 class="sp-er-title">¿Cómo se deciden las posiciones?</h3>
                        <p class="sp-er-sub">Reglas claras para Twister, Pareja Fija y Ranking</p>

                        <div class="sp-er-tabs" role="tablist" aria-label="Apartados de normativa">
                            <button type="button" role="tab" aria-selected="${this.activeTab === 'pozo'}"
                                    class="sp-er-tab-btn ${this.activeTab === 'pozo' ? 'active' : ''}"
                                    onclick="window.EntrenoRulesModal.setTab('pozo')">
                                🏆 POSICIONES
                            </button>
                            <button type="button" role="tab" aria-selected="${this.activeTab === 'modos'}"
                                    class="sp-er-tab-btn ${this.activeTab === 'modos' ? 'active' : ''}"
                                    onclick="window.EntrenoRulesModal.setTab('modos')">
                                🎾 FORMATOS
                            </button>
                            <button type="button" role="tab" aria-selected="${this.activeTab === 'puntos'}"
                                    class="sp-er-tab-btn ${this.activeTab === 'puntos' ? 'active' : ''}"
                                    onclick="window.EntrenoRulesModal.setTab('puntos')">
                                ⚡ RANKING
                            </button>
                        </div>
                    </div>

                    <div class="sp-er-scroll">
                        ${tabContent}
                    </div>

                    <div class="sp-er-footer">
                        <button type="button" class="sp-er-cta-close" onclick="window.EntrenoRulesModal.close()">
                            Entendido, ¡a pista! 🎾
                        </button>
                    </div>
                </div>
            `;
        }
    }

    const instance = new EntrenoRulesModal();
    window.EntrenoRulesModal = instance;
    window.showEntrenoRulesModal = (tab = 'pozo') => instance.open(tab);
})();
