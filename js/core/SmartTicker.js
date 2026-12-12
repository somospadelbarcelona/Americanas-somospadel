/**
 * SmartTicker.js - BROADCAST SPORTS BAR & PRO TIPS EDITION
 * Sistema inteligente de ticker estilo Premier Padel / ESPN / DAZN con modal interactivo y animación controlada.
 */

(function () {
    class SmartTickerModal {
        static open(item) {
            if (!item) return;
            this.close(true); // limpiar si hubiera otro abierto

            // Pausar el ticker mientras el modal esté visible
            const container = document.querySelector('.ticker-container');
            if (container) container.classList.add('is-paused');

            // Haptic feedback
            if (window.PlayerView && typeof window.PlayerView.haptic === 'function') {
                try { window.PlayerView.haptic(15); } catch (e) { }
            }

            const overlay = document.createElement('div');
            overlay.id = 'sp-smart-ticker-modal';
            overlay.className = 'sp-ticker-modal-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'ticker-modal-title');

            // Generar lista de consejos tácticos
            let tacticalListHtml = '';
            if (Array.isArray(item.tacticalTip) && item.tacticalTip.length > 0) {
                tacticalListHtml = item.tacticalTip
                    .map(tip => `<li><i class="fas fa-crosshairs"></i> <span>${tip}</span></li>`)
                    .join('');
            } else if (item.tacticalTip) {
                tacticalListHtml = `<li><i class="fas fa-crosshairs"></i> <span>${item.tacticalTip}</span></li>`;
            } else {
                tacticalListHtml = `<li><i class="fas fa-crosshairs"></i> <span>Aplica este concepto en tu próximo partido en SomosPadel.</span></li>`;
            }

            // Botón de acción principal
            let actionBtnHtml = '';
            if (item.action && item.action.label) {
                actionBtnHtml = `
                    <button type="button" class="sp-ticker-btn-action" id="sp-ticker-action-btn">
                        <i class="fas ${item.action.icon || 'fa-arrow-right'}"></i>
                        <span>${item.action.label}</span>
                    </button>
                `;
            }

            overlay.innerHTML = `
                <div class="sp-ticker-modal-backdrop" id="sp-ticker-backdrop"></div>
                <div class="sp-ticker-modal-container">
                    <div class="sp-ticker-modal-card">
                        <!-- Grabber táctil para mobile bottom-sheet -->
                        <div class="sp-ticker-sheet-grabber"></div>

                        <!-- Header con Badge de Categoría y Cerrar -->
                        <div class="sp-ticker-modal-header">
                            <div class="sp-ticker-modal-badge ${item.class || 'tag-protip'}">
                                <i class="fas ${item.icon || 'fa-lightbulb'}"></i>
                                <span>${item.label || 'PRO TIP'}</span>
                            </div>
                            <button type="button" class="sp-ticker-modal-close" id="sp-ticker-close-btn" aria-label="Cerrar modal">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>

                        <!-- Título Deportivo -->
                        <h3 class="sp-ticker-modal-title" id="ticker-modal-title">${item.title || item.text}</h3>

                        <!-- Explicación Detallada -->
                        <div class="sp-ticker-modal-body">
                            <p>${item.detail || item.text}</p>
                        </div>

                        <!-- Caja de Clave Táctica Visual -->
                        <div class="sp-ticker-tactical-box">
                            <div class="sp-ticker-tactical-header">
                                <i class="fas fa-bullseye"></i>
                                <span>CLAVE TÁCTICA SOMOSPADEL</span>
                            </div>
                            <ul class="sp-ticker-tactical-list">
                                ${tacticalListHtml}
                            </ul>
                        </div>

                        <!-- Botones de Acción -->
                        <div class="sp-ticker-modal-footer">
                            ${actionBtnHtml}
                            <button type="button" class="sp-ticker-btn-secondary" id="sp-ticker-dismiss-btn">
                                <span>ENTENDIDO</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);
            document.body.style.overflow = 'hidden';

            // Entrada animada
            requestAnimationFrame(() => {
                overlay.classList.add('sp-ticker-visible');
            });

            // Handlers de cierre y acción
            const close = () => this.close();
            document.getElementById('sp-ticker-backdrop')?.addEventListener('click', close);
            document.getElementById('sp-ticker-close-btn')?.addEventListener('click', close);
            document.getElementById('sp-ticker-dismiss-btn')?.addEventListener('click', close);

            const actionBtn = document.getElementById('sp-ticker-action-btn');
            if (actionBtn && item.action) {
                actionBtn.addEventListener('click', () => {
                    if (item.action.type === 'copy') {
                        const copyText = `🎾 Consejo SomosPadel: ${item.title}\n\n${item.detail}\n\n💡 Clave:\n${Array.isArray(item.tacticalTip) ? item.tacticalTip.map(t => '• ' + t).join('\n') : item.tacticalTip}`;
                        if (navigator.clipboard && navigator.clipboard.writeText) {
                            navigator.clipboard.writeText(copyText).then(() => {
                                if (window.NotificationService && window.NotificationService.showToast) {
                                    window.NotificationService.showToast('¡Consejo copiado al portapapeles! 📋🎾', 'success');
                                }
                            }).catch(() => {
                                if (window.NotificationService && window.NotificationService.showToast) {
                                    window.NotificationService.showToast('Consejo guardado 🎾', 'info');
                                }
                            });
                        }
                        close();
                    } else if (typeof item.action.handler === 'function') {
                        close();
                        item.action.handler();
                    } else if (item.action.route && window.Router) {
                        close();
                        window.Router.navigate(item.action.route);
                    } else {
                        close();
                    }
                });
            }

            // Atajo con tecla Escape
            this._handleKeyDown = (e) => {
                if (e.key === 'Escape') this.close();
            };
            document.addEventListener('keydown', this._handleKeyDown);
        }

        static close(immediate = false) {
            const overlay = document.getElementById('sp-smart-ticker-modal');
            if (overlay) {
                if (immediate) {
                    overlay.remove();
                    document.body.style.overflow = '';
                } else {
                    overlay.classList.remove('sp-ticker-visible');
                    setTimeout(() => {
                        overlay.remove();
                        document.body.style.overflow = '';
                    }, 250);
                }
            }

            // Reanudar ticker
            const container = document.querySelector('.ticker-container');
            if (container) container.classList.remove('is-paused');

            if (this._handleKeyDown) {
                document.removeEventListener('keydown', this._handleKeyDown);
                this._handleKeyDown = null;
            }
        }
    }

    class SmartTicker {
        constructor() {
            this.container = null;
            this.tickerElement = null;
            this.updateInterval = null;
            this.messages = [];
            this.recommendedEvent = (typeof window !== 'undefined' && window._spLastRecommendedEvent) || null;
            this.isInitialized = false;
        }

        init() {
            this.container = document.querySelector('.ticker-container');
            this.tickerElement = document.getElementById('ticker-track');
            if (!this.tickerElement || !this.container) return;

            // Inyectar o actualizar el badge estilo broadcast moderno con indicador LIVE
            this.setupBrandBadge();

            // Inyectar estilos scoped adicionales si faltasen
            this.injectStyles();

            // Configurar controles de pausa por interacción
            this.setupInteractionControls();

            // Primera carga de contenido
            this.update();

            // Actualización periódica cada 4 minutos
            if (this.updateInterval) clearInterval(this.updateInterval);
            this.updateInterval = setInterval(() => this.update(), 240000);

            // Escuchar notificaciones en tiempo real (debounced 2s para evitar parpadeo)
            if (window.NotificationService && typeof window.NotificationService.onUpdate === 'function') {
                let _tickerNotifDebounce = null;
                window.NotificationService.onUpdate(() => {
                    clearTimeout(_tickerNotifDebounce);
                    _tickerNotifDebounce = setTimeout(() => this.update(), 2000);
                });
            }

            // Escuchar el evento de cambio de campaña
            window.addEventListener('sp_campaign_status_changed', () => this.update());
            window.addEventListener('storage', (e) => { if (e.key === 'sp_season_campaign_active') this.update(); });

            this.isInitialized = true;
        }

        setupBrandBadge() {
            let badge = this.container.querySelector('.ticker-brand-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'ticker-brand-badge';
                this.container.appendChild(badge);
            }

            badge.setAttribute('title', 'SomosPadel Live Broadcast Feed');
            badge.setAttribute('role', 'button');
            badge.setAttribute('tabindex', '0');
            badge.innerHTML = `
                <div class="ticker-badge-inner">
                    <span class="ticker-pulse-container">
                        <span class="ticker-pulse-ring"></span>
                        <span class="ticker-pulse-dot"></span>
                    </span>
                    <span class="ticker-badge-text-full"><span class="ticker-badge-accent">SP</span> LIVE</span>
                    <span class="ticker-badge-text-mobile">LIVE</span>
                </div>
            `;

            badge.onclick = (e) => {
                e.stopPropagation();
                if (window.PlayerView && typeof window.PlayerView.haptic === 'function') {
                    try { window.PlayerView.haptic(10); } catch (err) { }
                }
                SmartTickerModal.open({
                    label: 'SOMOSPADEL LIVE',
                    icon: 'fa-broadcast-tower',
                    class: 'tag-live',
                    title: 'Canal Broadcast SomosPadel Barcelona',
                    text: 'Noticias en vivo, avisos de competición, estado de pistas y táctica.',
                    detail: 'Este ticker informativo te mantiene al día en tiempo real sobre los torneos americanos activos, convocatorias de liga por equipos, evolución del ranking y consejos tácticos pro elaborados por nuestros entrenadores.',
                    tacticalTip: [
                        'Toca cualquier consejo o noticia del ticker para abrir su ficha táctica completa.',
                        'Pasa el ratón o mantén pulsado en móvil para pausar la barra y leer cómodamente.',
                        'Guarda los tips tácticos directamente en tu portapapeles con un toque.'
                    ],
                    action: {
                        label: 'EXPLORAR AMERICANAS',
                        icon: 'fa-trophy',
                        handler: () => {
                            if (window.Router) window.Router.navigate('americanas');
                        }
                    }
                });
            };
        }

        setupInteractionControls() {
            if (!this.container) return;

            // Pausar en hover (desktop)
            this.container.addEventListener('mouseenter', () => {
                this.container.classList.add('is-paused');
            });

            this.container.addEventListener('mouseleave', () => {
                if (!document.getElementById('sp-smart-ticker-modal')) {
                    this.container.classList.remove('is-paused');
                }
            });

            // Pausar en touch (mobile)
            this.container.addEventListener('touchstart', () => {
                this.container.classList.add('is-paused');
            }, { passive: true });

            this.container.addEventListener('touchend', () => {
                setTimeout(() => {
                    if (!document.getElementById('sp-smart-ticker-modal')) {
                        this.container.classList.remove('is-paused');
                    }
                }, 1200);
            }, { passive: true });

            // Delegación de clics en el track para abrir el modal o CTA directo WOW
            this.tickerElement.addEventListener('click', (e) => {
                const directCta = e.target.closest('.ticker-wow-cta');
                if (directCta) {
                    e.stopPropagation();
                    const itemEl = directCta.closest('.ticker-item');
                    const idx = itemEl && itemEl.dataset.tickerIndex !== undefined ? parseInt(itemEl.dataset.tickerIndex, 10) : -1;
                    const msg = idx >= 0 ? this.messages[idx] : null;
                    if (msg && msg.evId && window.handleEventCardClick) {
                        window.HomeAnalytics?.track('ticker_wow_cta_click', { evId: msg.evId });
                        window.handleEventCardClick(msg.evId, msg.evType || 'americana', msg.playtomicUrl || '');
                    } else if (window.Router) {
                        window.Router.navigate('americanas');
                    }
                    return;
                }
                const itemEl = e.target.closest('.ticker-item');
                if (itemEl && itemEl.dataset.tickerIndex !== undefined) {
                    const idx = parseInt(itemEl.dataset.tickerIndex, 10);
                    this.openDetailModal(idx);
                }
            });
        }

        injectStyles() {
            const oldStyle = document.getElementById('ticker-style-custom');
            if (oldStyle) oldStyle.remove();

            const style = document.createElement('style');
            style.id = 'ticker-style-custom';
            style.innerHTML = `
                @keyframes ticker-scroll-pro {
                    0% { transform: translate3d(0, 0, 0); }
                    100% { transform: translate3d(-50%, 0, 0); }
                }
                
                .ticker-track {
                    display: flex;
                    align-items: center;
                    width: max-content;
                    animation: ticker-scroll-pro 95s linear infinite !important;
                    position: relative;
                    z-index: 5;
                    height: 100%;
                    will-change: transform;
                }

                .ticker-container:hover .ticker-track,
                .ticker-container.is-paused .ticker-track,
                .ticker-track:hover {
                    animation-play-state: paused !important;
                }

                .ticker-label-tag.tag-shop,
                .sp-ticker-modal-badge.tag-shop {
                    background: linear-gradient(135deg, #059669, #10b981) !important;
                    color: #ffffff !important;
                }

                .ticker-label-tag.tag-partner,
                .sp-ticker-modal-badge.tag-partner {
                    background: linear-gradient(135deg, #0f172a, #334155) !important;
                    color: #ccff00 !important;
                }

                @keyframes spWowTickerGlow {
                    0%, 100% {
                        box-shadow: 0 0 10px rgba(56, 189, 248, 0.35), 0 0 0 1px rgba(204, 255, 0, 0.45) inset;
                    }
                    50% {
                        box-shadow: 0 0 18px rgba(204, 255, 0, 0.55), 0 0 0 1px rgba(56, 189, 248, 0.7) inset;
                    }
                }

                .ticker-item-wow {
                    background: linear-gradient(90deg, rgba(2, 132, 199, 0.92) 0%, rgba(15, 23, 42, 0.95) 60%, rgba(6, 182, 212, 0.88) 100%) !important;
                    border: 1.5px solid rgba(204, 255, 0, 0.88) !important;
                    border-radius: 999px !important;
                    padding: 3px 6px 3px 4px !important;
                    gap: 8px !important;
                    animation: spWowTickerGlow 2.4s ease-in-out infinite;
                }

                .ticker-label-tag.tag-wow-recommend,
                .sp-ticker-modal-badge.tag-wow-recommend {
                    background: linear-gradient(135deg, #CCFF00 0%, #38bdf8 100%) !important;
                    color: #05112b !important;
                    font-weight: 950 !important;
                    box-shadow: 0 2px 8px rgba(204, 255, 0, 0.35);
                }

                .ticker-item-wow .ticker-lead {
                    color: #CCFF00 !important;
                    font-weight: 950 !important;
                }

                .ticker-item-wow .ticker-slash {
                    color: #38bdf8 !important;
                }

                .ticker-item-wow .ticker-body {
                    color: #ffffff !important;
                    font-weight: 800 !important;
                }

                .ticker-wow-cta {
                    background: #CCFF00;
                    color: #05112b;
                    border: none;
                    border-radius: 999px;
                    padding: 3px 9px;
                    font-size: 0.62rem;
                    font-weight: 950;
                    letter-spacing: 0.4px;
                    text-transform: uppercase;
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    cursor: pointer;
                    flex-shrink: 0;
                    box-shadow: 0 2px 8px rgba(204, 255, 0, 0.45);
                }
            `;
            document.head.appendChild(style);
        }

        setRecommendedEvent(rec) {
            this.recommendedEvent = rec || null;
            if (!this.tickerElement) return;
            if (!Array.isArray(this.messages) || this.messages.length === 0) {
                this.update();
                return;
            }
            const filtered = this.messages.filter(m => m && m.id !== 'wow-recommended-event');
            if (this.recommendedEvent) {
                filtered.unshift(this._buildWowEventInsight(this.recommendedEvent));
            }
            this.messages = filtered;
            this.render();
        }

        _buildWowEventInsight(rec) {
            const title = rec.title || 'Americana SomosPadel';
            const subtitle = rec.subtitle || 'Plazas abiertas';
            const eyebrow = rec.eyebrow || 'RECOMENDADO';
            const ctaLabel = rec.ctaLabel || 'APUNTARME';
            return {
                id: 'wow-recommended-event',
                isWow: true,
                category: 'recommend',
                label: eyebrow,
                icon: 'fa-bolt',
                class: 'tag-wow-recommend',
                title,
                text: `${title}: ${subtitle}`,
                ctaLabel,
                evId: rec.evId || '',
                evType: rec.evType || 'americana',
                playtomicUrl: rec.playtomicUrl || '',
                detail: `${title} · ${subtitle}. Seleccionado automáticamente para tu nivel (${(rec.userLevel || 3.5).toFixed(2)}) en SomosPadel Barcelona.`,
                tacticalTip: [
                    'Evento adaptado automáticamente a tu nivel ELO actual.',
                    'Reserva tu plaza en 1 clic antes de que se complete el cuadro.'
                ],
                action: {
                    label: ctaLabel,
                    icon: 'fa-bolt',
                    handler: () => {
                        if (rec.evId && window.handleEventCardClick) {
                            window.handleEventCardClick(rec.evId, rec.evType || 'americana', rec.playtomicUrl || '');
                        } else if (window.Router) {
                            window.Router.navigate(rec.evType === 'entreno' ? 'entrenos' : 'americanas');
                        }
                    }
                }
            };
        }

        _resolveFallbackRecommendedEvent(activeEvents = []) {
            try {
                let pool = Array.isArray(activeEvents) && activeEvents.length > 0 ? activeEvents : [];
                if (pool.length === 0 && typeof localStorage !== 'undefined') {
                    const cachedRaw = localStorage.getItem('sp_cached_active_events_v2');
                    if (cachedRaw) {
                        const parsed = JSON.parse(cachedRaw);
                        if (Array.isArray(parsed)) pool = parsed;
                    }
                }
                if (pool.length === 0) return null;

                const user = window.Store ? window.Store.getState('currentUser') : null;
                const userLevel = user && Number.isFinite(parseFloat(user.level)) ? parseFloat(user.level) : 3.5;

                const openPool = pool.filter(e => {
                    const st = String(e?.status || '').toLowerCase();
                    if (['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(st)) return false;
                    const maxP = parseInt(e.max_players || e.maxPlayers || (parseInt(e.courts || e.max_courts || 4, 10) * 4), 10) || 16;
                    const reg = Array.isArray(e.players) ? e.players.length : (Array.isArray(e.registeredPlayers) ? e.registeredPlayers.length : 0);
                    return reg < maxP;
                });
                if (openPool.length === 0) return null;

                const scored = openPool.map(ev => {
                    const maxP = parseInt(ev.max_players || ev.maxPlayers || (parseInt(ev.courts || ev.max_courts || 4, 10) * 4), 10) || 16;
                    const reg = Array.isArray(ev.players) ? ev.players.length : (Array.isArray(ev.registeredPlayers) ? ev.registeredPlayers.length : 0);
                    const spotsLeft = Math.max(0, maxP - reg);
                    let isMatch = true;
                    if (window.DashboardView && typeof window.DashboardView.evaluateEventLevelMatch === 'function') {
                        isMatch = window.DashboardView.evaluateEventLevelMatch(ev, userLevel);
                    }
                    const score = (isMatch ? 30 : 0) + (spotsLeft <= 3 ? 15 : 5);
                    return { ev, spotsLeft, isMatch, score };
                }).sort((a, b) => b.score - a.score);

                const top = scored[0];
                if (!top) return null;
                const ev = top.ev;
                const evType = ((ev.type || '').toLowerCase() === 'entreno' || (ev.name || '').toLowerCase().includes('entreno')) ? 'entreno' : 'americana';
                const dStr = (window.DashboardView && typeof window.DashboardView.formatDateShort === 'function')
                    ? window.DashboardView.formatDateShort(ev.date)
                    : (ev.date || 'Próximamente');
                const tStr = ev.time || ev.hora || '';

                return {
                    mode: 'recommend',
                    eyebrow: top.isMatch ? `RECOMENDADO NIVEL ${userLevel.toFixed(2)}` : 'PLAZA DISPONIBLE HOY',
                    title: ev.name || ev.title || 'Americana SomosPadel',
                    subtitle: `${dStr}${tStr ? ' · ' + tStr + 'h' : ''} · ${top.spotsLeft === 1 ? '¡Última plaza!' : `Quedan ${top.spotsLeft} plazas`}`,
                    ctaLabel: 'APUNTARME',
                    evId: ev.id || ev.doc_id || '',
                    evType,
                    playtomicUrl: (ev.playtomicUrl || ev.playtomic_url || '').trim(),
                    spotsLeft: top.spotsLeft,
                    userLevel
                };
            } catch (_) {
                return null;
            }
        }

        async update() {
            this.messages = await this.generateMassiveContent();
            this.render();
        }

        async generateMassiveContent() {
            const insights = [];
            let activeEventsCache = [];

            // 1. PULSOS DE LA COMUNIDAD & TORNEOS EN DIRECTO (DYNAMIC)
            try {
                if (window.AmericanaService) {
                    const activeEvents = typeof window.AmericanaService.getAllActiveEvents === 'function'
                        ? await window.AmericanaService.getAllActiveEvents()
                        : await window.AmericanaService.getActiveAmericanas();
                    activeEventsCache = Array.isArray(activeEvents) ? activeEvents : [];
                    const liveEvents = activeEventsCache.filter(a => a.status === 'live');

                    if (liveEvents.length > 0) {
                        liveEvents.forEach(a => {
                            insights.push({
                                id: `live-${a.id}`,
                                category: 'live',
                                label: 'EN DIRECTO',
                                icon: 'fa-video',
                                class: 'tag-live',
                                title: `Torneo en Vivo: ${a.name || 'Americana SomosPadel'}`,
                                text: `Pistas en juego en ${a.name}. ¡Sigue los resultados punto a punto!`,
                                detail: `El torneo ${a.name} se está disputando en directo. La Torre de Control actualiza marcadores, cruces y clasificación de jugadores en tiempo real.`,
                                tacticalTip: [
                                    'Comprueba el estado de tus pistas y tiempo restante.',
                                    'Revisa los cruces de la siguiente ronda en pantalla.'
                                ],
                                action: {
                                    label: 'VER TORNEO EN VIVO',
                                    icon: 'fa-bolt',
                                    handler: () => {
                                        if (window.ControlTowerView) {
                                            window.ControlTowerView.prepareLoad(a.id);
                                            if (window.Router) window.Router.navigate('live');
                                        } else if (window.Router) {
                                            window.Router.navigate('americanas');
                                        }
                                    }
                                }
                            });
                        });
                    }
                }
            } catch (e) { }

            // Si no hay torneos live, destacar próxima americana
            if (!insights.some(i => i.category === 'live')) {
                insights.push({
                    id: 'americanas-hub',
                    category: 'live',
                    label: 'EN DIRECTO',
                    icon: 'fa-bolt',
                    class: 'tag-live',
                    title: 'Americanas y Torneos SomosPadel',
                    text: 'Pistas Centrales preparadas. ¡Reserva tu plaza en los próximos torneos!',
                    detail: 'Las Americanas de SomosPadel reúnen a jugadores de todos los niveles en un formato continuo con rotación de parejas, marcadores dinámicos y tercer tiempo.',
                    tacticalTip: [
                        'Formato dinámico sin eliminación directa: juegas todos los sets.',
                        'Suma puntos para el ranking general en cada juego disputado.'
                    ],
                    action: {
                        label: 'EXPLORAR AMERICANAS',
                        icon: 'fa-calendar-check',
                        handler: () => {
                            if (window.Router) window.Router.navigate('americanas');
                        }
                    }
                });
            }

            // 2. EQUIPOS SOMOSPADEL (CAMPANA DE TEMPORADA)
            let isCampaignActive = false;
            try {
                if (window.SeasonCampaignService) {
                    if (typeof window.SeasonCampaignService.isCampaignActive === 'function') {
                        isCampaignActive = await window.SeasonCampaignService.isCampaignActive();
                    } else if (typeof window.SeasonCampaignService.isCampaignActiveSync === 'function') {
                        isCampaignActive = window.SeasonCampaignService.isCampaignActiveSync();
                    }
                } else {
                    isCampaignActive = localStorage.getItem('sp_season_campaign_active') === 'true';
                }
            } catch (e) {
                isCampaignActive = false;
            }

            if (isCampaignActive === true) {
                insights.push({
                    id: 'equipos-campaign',
                    category: 'equipos',
                    label: 'EQUIPOS',
                    icon: 'fa-fire',
                    class: 'tag-equipos',
                    title: 'Inscripciones Equipos SomosPadel 2027',
                    text: 'Equipos SomosPadel (Fem 2ª-3ª-4ª, Mix 3ª-4ª, Masc 3ª-4ª). ¡Plazas limitadas!',
                    detail: 'Forma parte de los equipos oficiales de SomosPadel Barcelona en ligas federadas y comarcales. Incluye equipación oficial, capitanes experimentados, entrenamientos tácticos previos y gran ambiente de club.',
                    tacticalTip: [
                        'Categorías Femenino (2ª, 3ª y 4ª), Mixto (3ª y 4ª) y Masculino (3ª y 4ª).',
                        'Pruebas de nivel continuas para asignación de escuadras.',
                        'Prioridad de plaza por orden estricto de inscripción.'
                    ],
                    action: {
                        label: 'VER EQUIPOS E INSCRIBIRSE',
                        icon: 'fa-users',
                        handler: () => {
                            if (window.SeasonCampaignView && typeof window.SeasonCampaignView.openModal === 'function') {
                                window.SeasonCampaignView.openModal('equipos');
                            } else if (window.Router) {
                                window.Router.navigate('dashboard');
                            }
                        }
                    }
                });
            }

            // 3. RANKING & LIDERAZGO
            insights.push({
                id: 'ranking-general',
                category: 'ranking',
                label: 'RANKING',
                icon: 'fa-trophy',
                class: 'tag-ranking',
                title: 'Ranking Semanal SomosPadel Barcelona',
                text: 'Alejandro lidera el ranking de esta semana. ¡Suma puntos y escala posiciones!',
                detail: 'El ranking de la comunidad mide tu rendimiento ponderado en cada partido, torneo y liga. Vencer a rivales de mayor nivel otorga bonus de coeficiente ELO.',
                tacticalTip: [
                    'Cada victoria en americana pondera según el nivel de los oponentes.',
                    'Completar partidos limpios sin ceder juegos maximiza tu ratio.',
                    'El Top 8 clasifica automáticamente al Master Final de temporada.'
                ],
                action: {
                    label: 'CONSULTAR RANKING',
                    icon: 'fa-trophy',
                    handler: () => {
                        if (window.Router) window.Router.navigate('ranking');
                    }
                }
            });

            // 4. CLIMA PISTAS (WEATHER & COURT CONDITION - NOVEDAD)
            insights.push({
                id: 'clima-pistas',
                category: 'clima',
                label: '¡NOVEDAD! RADAR & CLIMA',
                icon: 'fa-cloud-sun',
                class: 'tag-clima',
                title: 'Nuevo Radar Táctico y Clima de Pistas en Americanas & Entrenos',
                text: 'Nuevo radar en vivo y telemetría de pistas en El Prat y Cornellà. ¡Toca para explorar!',
                detail: 'Hemos reubicado el radar interactivo de viento y lluvia y la telemetría de pistas a una sección especializada dentro de Americanas y Entrenos, optimizada para consultar las condiciones antes de jugar.',
                tacticalTip: [
                    'Ahora accesible en la pestaña CLIMA & RADAR de Americanas y Entrenos.',
                    'Con humedad >70%: la bola cae pesada en el cristal, usa tiros más planos.',
                    'Con temperatura templada (>20°C): la bola vuela más, aprovecha el remate por 3.',
                    'Telemetría en tiempo real de pistas centrales en El Prat y Cornellà.'
                ],
                action: {
                    label: 'ABRIR RADAR Y CLIMA',
                    icon: 'fa-satellite-dish',
                    handler: () => {
                        if (window.Router) {
                            window.Router.navigate('clima');
                        } else if (window.showWeatherDetails) {
                            window.showWeatherDetails();
                        } else if (window.EventsController) {
                            window.EventsController.setTab('meteo');
                        }
                    }
                }
            });

            // 4.5 PRO SHOP & PARTNERS OFICIALES (PROMOCIÓN NATIVA SIN BOTONES EXTRA)
            try {
                const isStoreActive = !window.TiendaService || typeof window.TiendaService.isStoreActive !== 'function' || window.TiendaService.isStoreActive();
                if (isStoreActive) {
                    const featuredProd = (window.TiendaService && typeof window.TiendaService.getProducts === 'function')
                        ? (window.TiendaService.getProducts() || []).find(p => p && p.active !== false && p.featured)
                        : null;

                    insights.push({
                        id: 'pro-shop-destacado',
                        category: 'shop',
                        label: 'PRO SHOP',
                        icon: 'fa-store',
                        class: 'tag-shop',
                        title: featuredProd ? `Destacado Tienda: ${featuredProd.name}` : 'Tienda Oficial SomosPadel BCN',
                        text: featuredProd
                            ? `${featuredProd.name} con precio club (${Number(featuredProd.promoPrice ?? featuredProd.price ?? 0).toFixed(2).replace('.', ',')} €) · Recogida gratis en pista.`
                            : 'Palas, pelotas oficiales, overgrips y textil con ventajas de club y recogida gratis en tu americana.',
                        detail: 'Equípate con material seleccionado por nuestros entrenadores. Disfruta de precios especiales para jugadores SomosPadel y recogida gratuita en tu club o próxima americana.',
                        tacticalTip: [
                            'Envío 24/48h o recogida gratuita en tu próxima Americana o Entreno.',
                            'Packs ahorro de pelotas y overgrips para tu grupo habitual.'
                        ],
                        action: {
                            label: 'IR A LA TIENDA',
                            icon: 'fa-store',
                            handler: () => {
                                if (window.Router) window.Router.navigate('tienda');
                                if (featuredProd && window.TiendaController && typeof window.TiendaController.openProductModal === 'function') {
                                    setTimeout(() => window.TiendaController.openProductModal(featuredProd.id), 220);
                                }
                            }
                        }
                    });
                }

                insights.push({
                    id: 'partners-oficiales-club',
                    category: 'partner',
                    label: 'PARTNERS',
                    icon: 'fa-handshake',
                    class: 'tag-partner',
                    title: 'Partners Oficiales & Alianzas SomosPadel BCN',
                    text: 'Ventajas exclusivas de nuestras marcas colaboradoras. ¿Quieres patrocinar el club? Consulta el dossier.',
                    detail: 'Colaboramos con marcas líderes del pádel para ofrecer material de test, premios en Americanas y ventajas exclusivas a nuestra comunidad en Barcelona.',
                    tacticalTip: [
                        'Descubre todos los partners oficiales desde el escaparate de la pantalla de Inicio.',
                        'Si representas una marca o empresa, accede al dossier oficial de patrocinio.'
                    ],
                    action: {
                        label: 'VER DOSSIER PARTNERS',
                        icon: 'fa-arrow-up-right-from-square',
                        handler: () => {
                            window.open('dossier_patrocinadores.html', '_blank', 'noopener,noreferrer');
                        }
                    }
                });
            } catch (e) { }

            // 5. BIBLIOTECA PRO: SECRETOS, TÁCTICA & EQUIPAMIENTO
            const proTipsLibrary = [
                {
                    id: 'tip-remate-x3',
                    category: 'protip',
                    label: 'PRO TIP',
                    icon: 'fa-bolt',
                    class: 'tag-protip',
                    title: 'Remate por 3 Metros: Punto de Impacto',
                    text: 'Remate X3: Golpea la bola en su punto más alto y busca el pico del cristal lateral.',
                    detail: 'Para sacar la bola por la valla lateral de 3 metros, el secreto radica en la aceleración de muñeca y la posición corporal. Colócate de lado, impacta la bola en su punto más alto por encima de tu cabeza y cepíllala hacia afuera con efecto liftado.',
                    tacticalTip: [
                        'Pies perpendiculares a la pared de fondo para transferir el peso.',
                        'Impacto a las 12h: acelera el codo y termina la pronación hacia afuera.',
                        'Apunta al segundo cristal lateral para que el rebote vuele fuera de la pista.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'tip-la-chiquita',
                    category: 'protip',
                    label: 'PRO TIP',
                    icon: 'fa-bullseye',
                    class: 'tag-protip',
                    title: 'La Chiquita: Neutraliza la Red Rival',
                    text: 'La Chiquita: Tira suave a los pies del rival cuando suba para forzar un globo cómodo.',
                    detail: 'La chiquita es el golpe táctico por excelencia para recuperar la red sin arriesgar un globo fácil. El objetivo no es hacer punto directo sino obligar al rival a levantar una bola incómoda por debajo del nivel de la red.',
                    tacticalTip: [
                        'No aceleres la pala: amortigua la fuerza de la bola con las piernas flexionadas.',
                        'Busca los pies del jugador que esté más pegado a la red.',
                        'Inmediatamente tras golpear, avanza un paso para cazar la volea flotante.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'tip-bloqueo-red',
                    category: 'protip',
                    label: 'PRO TIP',
                    icon: 'fa-shield-halved',
                    class: 'tag-protip',
                    title: 'Bloqueo en la Red ante Bajadas Fuertes',
                    text: 'Bloqueo Firme: En la red, si te tiran al cuerpo, no muevas la pala: firmeza y bloqueo.',
                    detail: 'Cuando el rival te tira una bola rápida al cuerpo desde el fondo, el error más común es intentar armar un swing completo. Mantén la pala armada por delante del pecho y deja que la velocidad de su propio tiro haga el trabajo.',
                    tacticalTip: [
                        'Agarre firme en el momento del impacto sin retroceder la pala.',
                        'Apunta al centro de la pista rival para no regalar ángulos en el rebote.',
                        'Flexiona las rodillas para bajar tu centro de gravedad.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'tip-doble-pared',
                    category: 'protip',
                    label: 'PRO TIP',
                    icon: 'fa-arrows-split-up-and-left',
                    class: 'tag-protip',
                    title: 'Doble Pared: Acompaña con el Giro Corporal',
                    text: 'Doble Pared: Acompaña la bola con el cuerpo, no solo con el brazo. Sé uno con el cristal.',
                    detail: 'En las dobles paredes que abren o cierran, el secreto es leer la trayectoria antes de que toque el primer cristal y rotar los hombros al compás del rebote.',
                    tacticalTip: [
                        'Mantén una distancia mínima de 1 metro respecto al cristal de fondo.',
                        'Deja pasar la bola por delante de tu cuerpo antes de ejecutar el impacto.',
                        'Asegura un tiro de salida alto y cruzado para recuperar posición.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'tactica-nevera',
                    category: 'tactica',
                    label: 'TÁCTICA ELITE',
                    icon: 'fa-chess',
                    class: 'tag-tactica',
                    title: 'La Nevera Psicológica y el Ritmo del Partido',
                    text: 'Nevera Táctica: Identifica al rival frío o con dudas y aísla al rematador contrario.',
                    detail: 'Jugarle la mayoría de bolas al jugador con menor consistencia desactiva el ritmo competitivo de su compañero. La clave reside en mantener la calma y no apresurarse en definir.',
                    tacticalTip: [
                        'Varía alturas y efectos al jugador en la nevera para desgastarlo mentalmente.',
                        'Si te hacen la nevera a ti: mantén el cuerpo activo dando pequeños saltitos.',
                        'Comunícate constantemente con tu pareja para cerrar huecos en el centro.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'tactica-resto-centro',
                    category: 'tactica',
                    label: 'TÁCTICA ELITE',
                    icon: 'fa-bullseye',
                    class: 'tag-tactica',
                    title: 'Resto al Centro: Anula el Saque Agresivo',
                    text: 'Presión al Saque: Resta cruzado bajo o al centro para anular el ángulo de ataque rival.',
                    detail: 'Restar al centro entre ambos rivales genera dudas sobre quién cubre la volea y evita que el sacador aproveche el ángulo abierto hacia el cristal.',
                    tacticalTip: [
                        'Prioriza profundidad sobre velocidad: el objetivo es que la bola bote detrás de la línea de saque.',
                        'Si el sacador sube muy rápido, busca un tiro raso que le obligue a agacharse.',
                        'Sube a la red únicamente cuando tu globo obligue al rival a retroceder a pared.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'equipamiento-overgrip',
                    category: 'equipamiento',
                    label: 'EQUIPAMIENTO',
                    icon: 'fa-baseball-bat-ball',
                    class: 'tag-science',
                    title: 'Overgrip & Agarre Óptimo en Mano',
                    text: 'Overgrip Pro: Cámbialo cada 3-4 partidos. El control de pala empieza en el mango.',
                    detail: 'Un overgrip desgastado o resbaladizo obliga a apretar la mano con excesiva fuerza involuntaria, provocando fatiga prematura y sobrecargas en el antebrazo y codo.',
                    tacticalTip: [
                        'Utiliza overgrips microperforados si te sudan las manos en indoor.',
                        'El grosor correcto permite que quepa el dedo índice entre los dedos y la palma.',
                        'Revisa el tapón protector y el cordón de seguridad antes de cada torneo.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                },
                {
                    id: 'equipamiento-bolas',
                    category: 'equipamiento',
                    label: 'EQUIPAMIENTO',
                    icon: 'fa-circle-dot',
                    class: 'tag-science',
                    title: 'Presión de Bolas & Rebote en Pista',
                    text: 'Bolas Pro: Una bola nueva bota hasta un 25% más. Ajusta tu potencia en el primer set.',
                    detail: 'En las pistas de pádel la presión interna de las bolas disminuye rápidamente con el uso y el frío. Con bolas usadas deberás aportar mayor aceleración con el brazo en las salidas de pared.',
                    tacticalTip: [
                        'En el calentamiento: mide el bote de la bola en el cristal de fondo.',
                        'Con bolas rápidas: frena los remates y busca bandejas colocadas a la reja.',
                        'Con bolas pesadas: juega más al centro y evita los globos cortos.'
                    ],
                    action: { label: 'GUARDAR CONSEJO', icon: 'fa-copy', type: 'copy' }
                }
            ];

            // Mezclar y añadir una selección de tips
            const shuffledTips = [...proTipsLibrary].sort(() => Math.random() - 0.5);
            shuffledTips.forEach(tip => insights.push(tip));

            // 6. ALERTAS NO LEÍDAS (SI EXISTEN)
            try {
                if (window.NotificationService && Array.isArray(window.NotificationService.notifications)) {
                    const unread = window.NotificationService.notifications.filter(n => !n.read).slice(0, 2);
                    unread.forEach(n => {
                        insights.unshift({
                            id: `notif-${n.id || Math.random()}`,
                            category: 'notif',
                            label: 'AVISO CLUB',
                            icon: 'fa-bell',
                            class: 'tag-breaking',
                            title: n.title || 'Aviso de SomosPadel',
                            text: `${n.title}: ${n.body || ''}`,
                            detail: n.body || n.message || 'Tienes una nueva notificación activa en tu cuenta de SomosPadel.',
                            tacticalTip: [
                                'Consulta el centro de notificaciones en tu panel de control.',
                                'Mantén tus preferencias de contacto actualizadas.'
                            ],
                            action: {
                                label: 'IR AL PANEL',
                                icon: 'fa-house',
                                handler: () => {
                                    if (window.Router) window.Router.navigate('dashboard');
                                }
                            }
                        });
                    });
                }
            } catch (e) { }

            // Branding SomosPadel
            insights.push({
                id: 'branding-somospadel',
                category: 'ranking',
                label: 'SOMOSPADEL BCN',
                icon: 'fa-crown',
                class: 'tag-ranking',
                title: 'SomosPadel Barcelona: La Mayor Comunidad',
                text: 'La mayor comunidad de pádel de Barcelona. ¡Compite, entrena y suma puntos!',
                detail: 'SomosPadel organiza torneos americanos, entrenamientos grupales, ligas por equipos y partidas abiertas en los clubes más destacados de Barcelona y su área metropolitana.',
                tacticalTip: [
                    'Más de 30 sedes premium con pistas de última generación.',
                    'Ranking en tiempo real con estadísticas y coeficiente ELO.',
                    'Torre de Control digital en vivo para todos los torneos.'
                ],
                action: {
                    label: 'VER PRÓXIMOS EVENTOS',
                    icon: 'fa-calendar-days',
                    handler: () => {
                        if (window.Router) window.Router.navigate('americanas');
                    }
                }
            });

            // 0. EVENTO RECOMENDADO EN MODO WOW (ARRIBA DEL TODO EN LA TICKETERA)
            const wowRec = this.recommendedEvent || this._resolveFallbackRecommendedEvent(activeEventsCache);
            if (wowRec) {
                insights.unshift(this._buildWowEventInsight(wowRec));
            }

            return insights;
        }

        render() {
            if (!this.tickerElement || this.messages.length === 0) return;

            // Duplicar el array de mensajes para scroll infinito fluido y perfecto (-50%)
            const duplicateMessages = [...this.messages, ...this.messages];

            const html = duplicateMessages.map((msg, idx) => {
                const originalIndex = idx % this.messages.length;
                const icon = msg.icon || 'fa-circle-info';
                const tagClass = msg.class || 'tag-protip';

                // Separación jerárquica estilo TV Broadcast
                const textStr = msg.text || '';
                let contentHtml = '';
                const colonIdx = textStr.indexOf(': ');
                if (colonIdx > 0 && colonIdx < 35) {
                    const headline = textStr.substring(0, colonIdx).trim();
                    const body = textStr.substring(colonIdx + 2).trim();
                    contentHtml = `
                        <strong class="ticker-lead">${headline}</strong>
                        <span class="ticker-slash">//</span>
                        <span class="ticker-body">${body}</span>
                    `;
                } else {
                    contentHtml = `<span class="ticker-body">${textStr}</span>`;
                }

                return `
                    <div class="ticker-item ${msg.isWow ? 'ticker-item-wow' : ''}" role="button" tabindex="0" data-ticker-index="${originalIndex}">
                        <span class="ticker-label-tag ${tagClass}">
                            <span class="ticker-tag-icon"><i class="fas ${icon}"></i></span>
                            <span class="ticker-tag-label">${msg.label}</span>
                        </span>
                        <span class="ticker-text">
                            ${contentHtml}
                        </span>
                        ${msg.isWow ? `
                            <button type="button" class="ticker-wow-cta" data-wow-direct="1">
                                <span>${msg.ctaLabel || 'APUNTARME'}</span>
                                <i class="fas fa-arrow-right"></i>
                            </button>
                        ` : `
                            <span class="ticker-item-hint" title="Ver clave táctica">
                                <i class="fas fa-arrow-up-right-from-square"></i>
                            </span>
                        `}
                    </div>
                `;
            }).join('');

            this.tickerElement.innerHTML = html;
        }

        openDetailModal(identifier) {
            let item = null;
            if (typeof identifier === 'number') {
                item = this.messages[identifier] || this.messages[0];
            } else if (typeof identifier === 'object' && identifier !== null) {
                item = identifier;
            } else if (typeof identifier === 'string') {
                item = this.messages.find(m => m.id === identifier) || this.messages[0];
            }

            if (item) {
                SmartTickerModal.open(item);
            }
        }
    }

    // Exponer SmartTicker y SmartTickerModal globalmente
    window.SmartTickerModal = SmartTickerModal;
    window.SmartTicker = new SmartTicker();

    // Inicialización automática respetando el ciclo de vida del DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.SmartTicker.init();
        });
    } else {
        window.SmartTicker.init();
    }
})();
