/**
 * ContextualDockNav.js
 * Dock Inferior Contextual Dinámico (Morphing Bottom Bar Pro) para SomosPadel BCN.
 *
 * - En Inicio (dashboard): muestra los 5 accesos principales.
 * - Al entrar en Americanas, Entrenos, Ranking, Equipos, Perfil o Tienda:
 *   fija a la izquierda [Inicio] + [Sección Activa] y despliega a la derecha
 *   los iconos de sus subsecciones reales con scroll táctil suave.
 * - Tocar la cápsula de la sección activa alterna el menú principal para saltar
 *   directo a cualquier otra sección sin tener que volver a Inicio.
 */
(function () {
    const PALA_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" style="display:inline-block;vertical-align:middle;"><g transform="rotate(35, 12, 12)"><path fill-rule="evenodd" d="M 12 1.2 C 6.5 1.2 4.2 4.6 4.2 9.2 C 4.2 12.3 6.3 14.7 9.2 15.6 L 9.2 16.5 L 10.4 16.5 L 10.4 22.0 L 9.6 22.0 C 9.1 22.0 8.8 22.3 8.8 22.8 C 8.8 23.3 9.1 23.7 9.6 23.7 L 14.4 23.7 C 14.9 23.7 15.2 23.3 15.2 22.8 C 15.2 22.3 14.9 22.0 14.4 22.0 L 13.6 22.0 L 13.6 16.5 L 14.8 16.5 L 14.8 15.6 C 17.7 14.7 19.8 12.3 19.8 9.2 C 19.8 4.6 17.5 1.2 12 1.2 Z M 12 13.2 L 10.4 15.4 L 13.6 15.4 Z"/></g></svg>`;

    const SECTIONS = {
        americanas: {
            key: 'americanas',
            label: 'Americanas',
            icon: 'fas fa-trophy',
            route: 'americanas',
            color: '#F59E0B',
            colorSoft: 'rgba(245, 158, 11, 0.22)',
            dockBg: 'linear-gradient(180deg, rgba(33, 28, 20, 0.96) 0%, rgba(22, 19, 14, 0.98) 100%)',
            gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
            defaultSub: 'events',
            subItems: [
                {
                    id: 'events',
                    label: 'Próximas',
                    icon: 'fas fa-bolt',
                    color: '#D97706',
                    action: () => window.EventsController ? window.EventsController.setTab('events') : window.Router?.navigate('americanas')
                },
                {
                    id: 'finished_americanas',
                    label: 'Finalizadas',
                    icon: 'fas fa-history',
                    color: '#64748B',
                    action: () => window.EventsController ? window.EventsController.setTab('finished_americanas') : window.Router?.navigate('finished_americanas')
                },
                {
                    id: 'agenda_americanas',
                    label: 'Agenda',
                    icon: 'fas fa-calendar-check',
                    color: '#2563EB',
                    action: () => window.EventsController ? window.EventsController.setTab('agenda_americanas') : window.Router?.navigate('agenda_americanas')
                },
                {
                    id: 'meteo',
                    label: 'Clima',
                    icon: 'fas fa-cloud-sun',
                    color: '#0284C7',
                    action: () => window.EventsController ? window.EventsController.setTab('meteo') : window.Router?.navigate('clima')
                },
                {
                    id: 'fidelity_americanas',
                    label: 'Top Fidelidad',
                    icon: 'fas fa-gift',
                    color: '#E11D48',
                    action: () => window.EventsController ? window.EventsController.setTab('fidelity_americanas') : window.Router?.navigate('fidelidad')
                }
            ]
        },
        entrenos: {
            key: 'entrenos',
            label: 'Entrenos',
            svg: PALA_SVG,
            route: 'entrenos',
            color: '#38BDF8',
            colorSoft: 'rgba(14, 165, 233, 0.22)',
            dockBg: 'linear-gradient(180deg, rgba(16, 30, 46, 0.96) 0%, rgba(11, 21, 34, 0.98) 100%)',
            gradient: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)',
            defaultSub: 'entrenos',
            subItems: [
                {
                    id: 'entrenos',
                    label: 'Próximas',
                    icon: 'fas fa-bolt',
                    color: '#0284C7',
                    action: () => window.EventsController ? window.EventsController.setTab('entrenos') : window.Router?.navigate('entrenos')
                },
                {
                    id: 'finished',
                    label: 'Finalizadas',
                    icon: 'fas fa-history',
                    color: '#64748B',
                    action: () => window.EventsController ? window.EventsController.setTab('finished') : window.Router?.navigate('entrenos')
                },
                {
                    id: 'agenda',
                    label: 'Agenda',
                    icon: 'fas fa-calendar-check',
                    color: '#2563EB',
                    action: () => window.EventsController ? window.EventsController.setTab('agenda') : window.Router?.navigate('entrenos')
                },
                {
                    id: 'meteo',
                    label: 'Clima',
                    icon: 'fas fa-cloud-sun',
                    color: '#0891B2',
                    action: () => window.EventsController ? window.EventsController.setTab('meteo') : window.Router?.navigate('clima')
                },
                {
                    id: 'fidelity_americanas',
                    label: 'Top Fidelidad',
                    icon: 'fas fa-gift',
                    color: '#E11D48',
                    action: () => window.EventsController ? window.EventsController.setTab('fidelity_americanas') : window.Router?.navigate('fidelidad')
                }
            ]
        },
        ranking: {
            key: 'ranking',
            label: 'Ranking',
            icon: 'fas fa-chart-line',
            route: 'ranking',
            color: '#A78BFA',
            colorSoft: 'rgba(139, 92, 246, 0.22)',
            dockBg: 'linear-gradient(180deg, rgba(28, 22, 44, 0.96) 0%, rgba(19, 15, 32, 0.98) 100%)',
            gradient: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
            defaultSub: 'americanas',
            subItems: [
                {
                    id: 'americanas',
                    label: 'Americanas',
                    icon: 'fas fa-trophy',
                    color: '#D97706',
                    action: () => window.RankingView?.handleSubnavTab ? window.RankingView.handleSubnavTab('americanas') : window.Router?.navigate('ranking')
                },
                {
                    id: 'my_rank',
                    label: 'ELO',
                    icon: 'fas fa-id-card',
                    color: '#2563EB',
                    action: () => window.RankingView?.handleSubnavTab ? window.RankingView.handleSubnavTab('my_rank') : window.Router?.navigate('ranking')
                },
                {
                    id: 'radar',
                    label: 'Top Rachas',
                    icon: 'fas fa-fire',
                    color: '#EA580C',
                    action: () => window.RankingView?.handleSubnavTab ? window.RankingView.handleSubnavTab('radar') : window.Router?.navigate('ranking')
                },
                {
                    id: 'top10',
                    label: 'Top 10 Élite',
                    icon: 'fas fa-crown',
                    color: '#CA8A04',
                    action: () => window.RankingView?.handleSubnavTab ? window.RankingView.handleSubnavTab('top10') : window.Router?.navigate('ranking')
                },
                {
                    id: 'records',
                    label: 'Récords',
                    icon: 'fas fa-medal',
                    color: '#7C3AED',
                    action: () => window.RankingView?.handleSubnavTab ? window.RankingView.handleSubnavTab('records') : window.Router?.navigate('ranking')
                }
            ]
        },
        equipos: {
            key: 'equipos',
            label: 'Equipos',
            icon: 'fas fa-shield-alt',
            route: 'equipos',
            color: '#818CF8',
            colorSoft: 'rgba(99, 102, 241, 0.22)',
            dockBg: 'linear-gradient(180deg, rgba(20, 26, 48, 0.96) 0%, rgba(13, 18, 35, 0.98) 100%)',
            gradient: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
            defaultSub: 'my_team',
            subItems: [
                {
                    id: 'my_team',
                    label: 'Mi Equipo',
                    icon: 'fas fa-user-shield',
                    color: '#4F46E5',
                    action: () => window.Router?.navigate('my_team')
                },
                {
                    id: 'jornada',
                    label: 'Sig. Jornada',
                    icon: 'fas fa-calendar-check',
                    color: '#059669',
                    action: () => {
                        if (window.TeamView && typeof window.TeamView.openNextMatchesSummaryModal === 'function') {
                            window.TeamView.openNextMatchesSummaryModal();
                        } else if (window.LazyLoader) {
                            window.LazyLoader.load('teams')
                                .then(() => {
                                    if (window.TeamView && typeof window.TeamView.openNextMatchesSummaryModal === 'function') {
                                        window.TeamView.openNextMatchesSummaryModal();
                                    } else {
                                        window.Router?.navigate('equipos');
                                    }
                                })
                                .catch(() => window.Router?.navigate('equipos'));
                        } else {
                            window.Router?.navigate('equipos');
                        }
                    }
                },
                {
                    id: 'convo',
                    label: 'Convo',
                    icon: 'fas fa-clipboard-check',
                    color: '#16A34A',
                    action: () => window.Router?.navigate('convo')
                },
                {
                    id: 'records',
                    label: 'Récords & Stats',
                    icon: 'fas fa-trophy',
                    color: '#D97706',
                    action: () => window.Router?.navigate('records')
                }
            ]
        },
        profile: {
            key: 'profile',
            label: 'Perfil',
            icon: 'fas fa-user',
            route: 'profile',
            color: '#FB7185',
            colorSoft: 'rgba(244, 63, 94, 0.22)',
            dockBg: 'linear-gradient(180deg, rgba(38, 22, 30, 0.96) 0%, rgba(25, 14, 20, 0.98) 100%)',
            gradient: 'linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)',
            defaultSub: 'mi_posicion',
            subItems: [
                {
                    id: 'mi_posicion',
                    label: 'Mi Ficha',
                    icon: 'fas fa-user-check',
                    color: '#E11D48',
                    action: () => window.PlayerView?.handleSubnavTab ? window.PlayerView.handleSubnavTab('mi_posicion') : window.Router?.navigate('profile')
                },
                {
                    id: 'fut_card',
                    label: 'Carta FUT',
                    icon: 'fas fa-id-card',
                    color: '#D97706',
                    action: () => window.PlayerView?.handleSubnavTab ? window.PlayerView.handleSubnavTab('fut_card') : window.PadelFutCard?.open?.()
                },
                {
                    id: 'ai_performance',
                    label: 'Estadísticas',
                    icon: 'fas fa-chart-line',
                    color: '#2563EB',
                    action: () => window.PlayerView?.handleSubnavTab ? window.PlayerView.handleSubnavTab('ai_performance') : window.Router?.navigate('profile')
                }
            ]
        },
        tienda: {
            key: 'tienda',
            label: 'Store',
            icon: 'fas fa-store',
            route: 'tienda',
            color: '#A3E635',
            colorSoft: 'rgba(163, 230, 53, 0.2)',
            dockBg: 'linear-gradient(180deg, rgba(21, 36, 26, 0.96) 0%, rgba(14, 25, 18, 0.98) 100%)',
            gradient: 'linear-gradient(135deg, #84CC16 0%, #059669 100%)',
            defaultSub: 'catalogo',
            subItems: [
                {
                    id: 'catalogo',
                    label: 'Catálogo',
                    icon: 'fas fa-th-large',
                    color: '#059669',
                    action: () => window.TiendaController?.switchTab ? window.TiendaController.switchTab('catalogo') : window.Router?.navigate('tienda')
                },
                {
                    id: 'advisor',
                    label: 'Tu Pala',
                    icon: 'fas fa-bullseye',
                    color: '#7C3AED',
                    action: () => window.TiendaController?.switchTab ? window.TiendaController.switchTab('advisor') : window.Router?.navigate('tienda')
                },
                {
                    id: 'partners',
                    label: 'Partners',
                    icon: 'fas fa-handshake',
                    color: '#0284C7',
                    action: () => window.TiendaController?.switchTab ? window.TiendaController.switchTab('partners') : window.Router?.navigate('tienda')
                },
                {
                    id: 'cesta',
                    label: 'Cesta',
                    icon: 'fas fa-bag-shopping',
                    color: '#D97706',
                    isCart: true,
                    action: () => window.TiendaController?.openCart ? window.TiendaController.openCart() : window.Router?.navigate('tienda')
                }
            ]
        }
    };

    const ROOT_ITEMS = [
        { id: 'dashboard', label: 'Inicio', icon: 'fas fa-th-large', navId: 'nav-dashboard', route: 'dashboard', color: '#B4DC36', soft: 'rgba(180, 220, 54, 0.18)', grad: 'linear-gradient(135deg, #B4DC36 0%, #84CC16 100%)', activeText: '#0f172a' },
        { id: 'americanas', label: 'Americanas', icon: 'fas fa-trophy', navId: 'nav-americanas', route: 'americanas', color: '#F59E0B', soft: 'rgba(245, 158, 11, 0.18)', grad: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', activeText: '#ffffff' },
        { id: 'entrenos', label: 'Entrenos', svg: PALA_SVG, navId: 'nav-entrenos', route: 'entrenos', color: '#38BDF8', soft: 'rgba(56, 189, 248, 0.18)', grad: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)', activeText: '#ffffff' },
        { id: 'ranking', label: 'Ranking', icon: 'fas fa-chart-line', navId: 'nav-ranking', route: 'ranking', color: '#A78BFA', soft: 'rgba(167, 139, 250, 0.18)', grad: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)', activeText: '#ffffff' },
        { id: 'equipos', label: 'Equipos', icon: 'fas fa-shield-alt', navId: 'nav-equipos', route: 'equipos', color: '#818CF8', soft: 'rgba(129, 140, 248, 0.18)', grad: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)', activeText: '#ffffff' },
        { id: 'tienda', label: 'Tienda', icon: 'fas fa-store', navId: 'nav-tienda', route: 'tienda', color: '#34D399', soft: 'rgba(52, 211, 153, 0.18)', grad: 'linear-gradient(135deg, #84CC16 0%, #059669 100%)', activeText: '#ffffff' },
        { id: 'profile', label: 'Perfil', icon: 'fas fa-user', navId: 'nav-profile', route: 'profile', color: '#FB7185', soft: 'rgba(251, 113, 133, 0.18)', grad: 'linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)', activeText: '#ffffff' }
    ];

    class ContextualDockNavClass {
        constructor() {
            this.currentSection = 'dashboard';
            this.currentSub = null;
            this.forceRootMenu = false;
            this._stylesInjected = false;
            this._hooksInstalled = false;
            this._lastSignature = '';
        }

        init() {
            this.injectStyles();
            this.installAutoHooks();
            this.syncFromRoute(window.Router ? window.Router.currentRoute : 'dashboard');

            // Actualizar contador de cesta si cambia
            window.addEventListener('sp-tienda-synced', () => {
                if (this.currentSection === 'tienda') this.render(true);
            });
            window.addEventListener('storage', (e) => {
                if (e && e.key && e.key.includes('cart') && this.currentSection === 'tienda') {
                    this.render(true);
                }
            });
        }

        injectStyles() {
            if (this._stylesInjected || document.getElementById('sp-contextual-dock-styles')) {
                this._stylesInjected = true;
                return;
            }
            const style = document.createElement('style');
            style.id = 'sp-contextual-dock-styles';
            style.textContent = `
                nav.bottom-nav-bar.sp-dock-pro {
                    background: var(--dock-bg, linear-gradient(180deg, rgba(18, 23, 34, 0.97) 0%, rgba(11, 15, 25, 0.99) 100%)) !important;
                    backdrop-filter: blur(24px) saturate(165%) !important;
                    -webkit-backdrop-filter: blur(24px) saturate(165%) !important;
                    border-top: 2px solid var(--dock-accent, #A3C928) !important;
                    box-shadow: 0 -10px 32px rgba(2, 6, 23, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;
                    padding: 5px 4px calc(6px + env(safe-area-inset-bottom, 0px)) !important;
                    min-height: 62px !important;
                    height: auto !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    gap: 0 !important;
                    overflow: hidden !important;
                    box-sizing: border-box !important;
                    transition: background 0.35s ease, border-top-color 0.35s ease !important;
                }

                /* Modo Base: LOS 7 ICONOS PRINCIPALES SIEMPRE 100% VISIBLES EN MÓVIL SIN CORTES NI SCROLL */
                .sp-dock-root-row {
                    display: grid !important;
                    grid-template-columns: repeat(7, minmax(0, 1fr)) !important;
                    align-items: stretch !important;
                    width: 100% !important;
                    max-width: 960px !important;
                    margin: 0 auto !important;
                    gap: 2px !important;
                    overflow: visible !important;
                    box-sizing: border-box !important;
                    animation: spDockMorphIn 0.24s cubic-bezier(0.16, 1, 0.3, 1);
                }
                .sp-dock-root-row .sp-dock-btn {
                    min-width: 0 !important;
                    width: 100% !important;
                    padding: 5px 1px 6px !important;
                    gap: 3px !important;
                    border-radius: 12px !important;
                }

                /* Modo Contextual (Fijos a la izquierda + Subsecciones a la derecha) */
                .sp-dock-context-row {
                    display: flex !important;
                    align-items: center !important;
                    width: 100% !important;
                    max-width: 960px !important;
                    margin: 0 auto !important;
                    gap: 4px !important;
                    min-width: 0 !important;
                    box-sizing: border-box !important;
                    animation: spDockMorphIn 0.26s cubic-bezier(0.16, 1, 0.3, 1);
                }

                @keyframes spDockMorphIn {
                    from { opacity: 0; transform: translateY(6px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .sp-dock-pinned {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    flex-shrink: 0;
                }

                .sp-dock-divider {
                    width: 1.5px;
                    height: 30px;
                    background: linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 100%);
                    flex-shrink: 0;
                    margin: 0 1px;
                }

                .sp-dock-sub-scroll {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    flex: 1;
                    min-width: 0;
                    overflow-x: auto;
                    overflow-y: hidden;
                    scrollbar-width: none;
                    scroll-snap-type: x proximity;
                    -webkit-overflow-scrolling: touch;
                    padding: 2px 10px 2px 2px;
                    mask-image: linear-gradient(90deg, #000 0%, #000 92%, transparent 100%);
                    -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 92%, transparent 100%);
                }
                .sp-dock-sub-scroll::-webkit-scrollbar { display: none; }

                /* Botón base luminoso con color propio */
                .sp-dock-btn {
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 3px;
                    background: transparent;
                    border: 1px solid transparent;
                    border-radius: 12px;
                    padding: 5px 2px;
                    min-height: 48px;
                    color: #94a3b8;
                    cursor: pointer;
                    box-sizing: border-box;
                    transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'Outfit', 'Inter', sans-serif;
                    -webkit-tap-highlight-color: transparent;
                }

                .sp-dock-btn .sp-dock-icon-wrap {
                    width: 28px;
                    height: 24px;
                    border-radius: 9px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    background: var(--item-soft, rgba(255,255,255,0.08));
                    color: var(--item-color, #94a3b8);
                    transition: all 0.18s ease;
                }

                .sp-dock-btn i,
                .sp-dock-btn svg {
                    font-size: 0.94rem;
                    width: 17px;
                    height: 17px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    line-height: 1;
                    transition: transform 0.18s ease;
                }

                .sp-dock-btn > span:not(.sp-dock-icon-wrap):not(.sp-dock-cart-badge) {
                    font-size: clamp(0.47rem, 1.9vw, 0.58rem);
                    font-weight: 850;
                    letter-spacing: -0.15px;
                    text-transform: uppercase;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    max-width: 100%;
                    display: block;
                    text-align: center;
                    line-height: 1.08;
                    color: #cbd5e1;
                }

                .sp-dock-btn:active {
                    transform: scale(0.93);
                }

                .sp-dock-btn.is-active {
                    background: var(--item-soft, rgba(180, 220, 54, 0.16));
                    border-color: rgba(255, 255, 255, 0.14);
                }

                .sp-dock-btn.is-active::after {
                    content: '';
                    position: absolute;
                    bottom: 2px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 14px;
                    height: 2.5px;
                    border-radius: 999px;
                    background: var(--item-color, #B4DC36);
                    box-shadow: 0 0 8px var(--item-color, #B4DC36);
                }

                .sp-dock-btn.is-active .sp-dock-icon-wrap {
                    background: var(--item-grad, #B4DC36);
                    color: var(--item-active-text, #ffffff);
                    box-shadow: 0 4px 12px -2px var(--item-soft, rgba(180, 220, 54, 0.45));
                    transform: translateY(-1px);
                }

                .sp-dock-btn.is-active > span:not(.sp-dock-icon-wrap):not(.sp-dock-cart-badge) {
                    color: var(--item-color, #ffffff);
                    font-weight: 950;
                }

                /* Botón Inicio anclado */
                .sp-dock-home-btn {
                    min-width: 44px;
                    padding: 5px 5px;
                    background: rgba(255, 255, 255, 0.07);
                    border-color: rgba(255, 255, 255, 0.12);
                }
                .sp-dock-home-btn .sp-dock-icon-wrap {
                    background: rgba(180, 220, 54, 0.18);
                    color: #B4DC36;
                }
                .sp-dock-home-btn:hover {
                    background: rgba(255, 255, 255, 0.14);
                }

                /* Cápsula de Sección Activa anclada (en su color vibrante) */
                .sp-dock-section-pill {
                    min-width: 58px;
                    padding: 5px 8px;
                    background: var(--sec-grad, linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%));
                    border-color: transparent;
                    box-shadow: 0 5px 14px -3px var(--sec-soft, rgba(15, 23, 42, 0.25));
                }
                .sp-dock-section-pill .sp-dock-icon-wrap {
                    background: rgba(255, 255, 255, 0.22);
                    color: #ffffff;
                }
                .sp-dock-section-pill i,
                .sp-dock-section-pill svg,
                .sp-dock-section-pill span {
                    color: #ffffff !important;
                }
                .sp-dock-section-pill .sp-dock-switch-hint {
                    position: absolute;
                    top: 3px;
                    right: 4px;
                    font-size: 0.46rem;
                    opacity: 0.85;
                }

                /* Subsecciones a la derecha */
                .sp-dock-sub-btn {
                    min-width: 56px;
                    padding: 5px 7px;
                    flex-shrink: 0;
                    scroll-snap-align: center;
                    animation: spDockSubPop 0.26s cubic-bezier(0.16, 1, 0.3, 1) both;
                }
                .sp-dock-sub-btn:hover {
                    background: rgba(255, 255, 255, 0.07);
                }
                .sp-dock-sub-btn.is-active {
                    background: var(--item-soft, rgba(255, 255, 255, 0.12));
                    border-color: rgba(255, 255, 255, 0.14);
                }

                @keyframes spDockSubPop {
                    from { opacity: 0; transform: translateX(10px) scale(0.94); }
                    to { opacity: 1; transform: translateX(0) scale(1); }
                }

                .sp-dock-cart-badge {
                    position: absolute;
                    top: 3px;
                    right: 6px;
                    min-width: 16px;
                    height: 16px;
                    padding: 0 4px;
                    border-radius: 999px;
                    background: #0f172a;
                    color: #ccff00;
                    font-size: 0.56rem;
                    font-weight: 950;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    line-height: 1;
                    z-index: 3;
                }

                /* Ajuste ultra-preciso para móviles muy estrechos (< 380px: iPhone SE, Galaxy Mini) */
                @media (max-width: 379px) {
                    nav.bottom-nav-bar.sp-dock-pro {
                        padding: 4px 2px calc(5px + env(safe-area-inset-bottom, 0px)) !important;
                    }
                    .sp-dock-root-row {
                        gap: 1px !important;
                    }
                    .sp-dock-btn .sp-dock-icon-wrap {
                        width: 24px;
                        height: 22px;
                        border-radius: 7px;
                    }
                    .sp-dock-btn i,
                    .sp-dock-btn svg {
                        font-size: 0.84rem;
                        width: 15px;
                        height: 15px;
                    }
                    .sp-dock-btn > span:not(.sp-dock-icon-wrap):not(.sp-dock-cart-badge) {
                        font-size: 0.44rem;
                        letter-spacing: -0.3px;
                    }
                    .sp-dock-home-btn {
                        min-width: 40px;
                        padding: 5px 3px;
                    }
                    .sp-dock-section-pill {
                        min-width: 52px;
                        padding: 5px 5px;
                    }
                }

                @media (min-width: 640px) {
                    nav.bottom-nav-bar.sp-dock-pro {
                        padding: 6px 14px calc(7px + env(safe-area-inset-bottom, 0px)) !important;
                    }
                    .sp-dock-root-row {
                        gap: 6px !important;
                    }
                    .sp-dock-btn .sp-dock-icon-wrap {
                        width: 32px;
                        height: 26px;
                    }
                    .sp-dock-btn > span:not(.sp-dock-icon-wrap):not(.sp-dock-cart-badge) {
                        font-size: 0.62rem;
                        letter-spacing: 0.2px;
                    }
                    .sp-dock-sub-scroll {
                        justify-content: flex-start;
                        gap: 8px;
                        mask-image: none;
                        -webkit-mask-image: none;
                    }
                    .sp-dock-sub-btn {
                        min-width: 78px;
                        padding: 6px 12px;
                    }
                }
            `;
            document.head.appendChild(style);
            this._stylesInjected = true;
        }

        haptic(ms = 14) {
            try {
                if (window.PlayerView && typeof window.PlayerView.haptic === 'function') {
                    window.PlayerView.haptic(ms);
                } else if (navigator.vibrate) {
                    navigator.vibrate(ms);
                }
            } catch (_) {}
        }

        mapRouteToSection(route) {
            const r = String(route || 'dashboard').toLowerCase();
            if (['events', 'americanas', 'finished_americanas', 'agenda_americanas', 'help_americanas', 'fidelity_americanas', 'fidelidad', 'meteo', 'clima', 'weather'].includes(r)) {
                const subMap = {
                    events: 'events',
                    americanas: 'events',
                    finished_americanas: 'finished_americanas',
                    agenda_americanas: 'agenda_americanas',
                    meteo: 'meteo',
                    clima: 'meteo',
                    weather: 'meteo',
                    fidelity_americanas: 'fidelity_americanas',
                    fidelidad: 'fidelity_americanas'
                };
                return { section: 'americanas', sub: subMap[r] || 'events' };
            }
            if (['entrenos', 'partidas_abiertas'].includes(r)) {
                return { section: 'entrenos', sub: 'entrenos' };
            }
            if (['ranking'].includes(r)) {
                const sub = window._dashboardRankingMode || (window.RankingView && window.RankingView.currentView) || 'americanas';
                return { section: 'ranking', sub };
            }
            if (['equipos', 'teams', 'my_team', 'convo', 'convocatorias', 'records', 'comunidad', 'community', 'community_home'].includes(r)) {
                const sub = r === 'records' ? 'records' : ((r === 'convo' || r === 'convocatorias') ? 'convo' : 'my_team');
                return { section: 'equipos', sub };
            }
            if (['profile'].includes(r)) {
                return { section: 'profile', sub: 'mi_posicion' };
            }
            if (['tienda', 'shop'].includes(r)) {
                const sub = (window.TiendaView && window.TiendaView.activeTab) || 'catalogo';
                return { section: 'tienda', sub };
            }
            return { section: 'dashboard', sub: null };
        }

        syncFromRoute(route) {
            const mapped = this.mapRouteToSection(route);
            this.currentSection = mapped.section;
            this.currentSub = mapped.sub;
            this.forceRootMenu = false;
            this.render();
        }

        setSubActive(sectionKey, subId) {
            if (SECTIONS[sectionKey]) {
                this.currentSection = sectionKey;
                this.currentSub = subId;
                this.forceRootMenu = false;
                this.render();
            }
        }

        goHome() {
            this.haptic(18);
            this.currentSection = 'dashboard';
            this.currentSub = null;
            this.forceRootMenu = false;
            this.render();
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate('dashboard', false, true);
            }
        }

        toggleRootSwitcher() {
            this.haptic(15);
            this.forceRootMenu = !this.forceRootMenu;
            this.render(true);
        }

        navigateRoot(route) {
            this.haptic(18);
            this.forceRootMenu = false;
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate(route, false, route === 'dashboard');
            }
            this.syncFromRoute(route);
        }

        triggerSub(sectionKey, subId) {
            const sec = SECTIONS[sectionKey];
            if (!sec) return;
            const item = sec.subItems.find(i => i.id === subId);
            if (!item) return;

            this.haptic(14);
            this.currentSection = sectionKey;
            this.currentSub = subId;
            this.render(true);

            try {
                if (typeof item.action === 'function') item.action();
            } catch (e) {
                console.warn('[ContextualDockNav] Error ejecutando subsección:', e);
            }

            // Auto-centrar botón activo en scroll móvil
            setTimeout(() => {
                const activeBtn = document.querySelector('.sp-dock-sub-scroll .sp-dock-sub-btn.is-active');
                if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
                    try { activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (_) {}
                }
            }, 60);
        }

        getCartCount() {
            try {
                if (window.TiendaService && typeof window.TiendaService.getCartSummary === 'function') {
                    return window.TiendaService.getCartSummary().count || 0;
                }
            } catch (_) {}
            return 0;
        }

        render(force = false) {
            const nav = document.querySelector('nav.bottom-nav-bar');
            if (!nav) return;

            nav.classList.add('sp-dock-pro');
            const isContextual = !this.forceRootMenu && this.currentSection !== 'dashboard' && !!SECTIONS[this.currentSection];
            const cartCount = this.currentSection === 'tienda' ? this.getCartCount() : 0;
            const sig = `${isContextual ? 'ctx' : 'root'}|${this.currentSection}|${this.currentSub}|${cartCount}`;
            if (!force && this._lastSignature === sig) return;
            this._lastSignature = sig;

            if (!isContextual) {
                nav.style.setProperty('--dock-bg', 'linear-gradient(180deg, rgba(26, 30, 38, 0.96) 0%, rgba(18, 21, 28, 0.98) 100%)');
                nav.style.setProperty('--dock-accent', '#A3C928');
                nav.innerHTML = `
                    <div class="sp-dock-root-row" role="menubar" aria-label="Navegación principal">
                        ${ROOT_ITEMS.map(item => {
                            const isActive = this.currentSection === item.id;
                            const iconHtml = item.svg ? item.svg : `<i class="${item.icon}"></i>`;
                            return `
                                <button type="button" id="${item.navId}"
                                    class="sp-dock-btn ${isActive ? 'is-active' : ''}"
                                    style="--item-color:${item.color}; --item-soft:${item.soft}; --item-grad:${item.grad}; --item-active-text:${item.activeText || '#ffffff'};"
                                    aria-current="${isActive ? 'page' : 'false'}"
                                    onclick="window.ContextualDockNav && window.ContextualDockNav.navigateRoot('${item.route}')">
                                    <span class="sp-dock-icon-wrap">${iconHtml}</span>
                                    <span>${item.label}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                `;
                return;
            }

            const sec = SECTIONS[this.currentSection];
            const secIconHtml = sec.svg ? sec.svg : `<i class="${sec.icon}"></i>`;
            nav.style.setProperty('--dock-bg', sec.dockBg || 'linear-gradient(180deg, rgba(26, 30, 38, 0.96) 0%, rgba(18, 21, 28, 0.98) 100%)');
            nav.style.setProperty('--dock-accent', sec.color || '#A3C928');

            nav.innerHTML = `
                <div class="sp-dock-context-row" role="navigation" aria-label="Subsecciones de ${sec.label}">
                    <div class="sp-dock-pinned">
                        <button type="button" id="nav-dashboard" class="sp-dock-btn sp-dock-home-btn"
                            title="Volver a Inicio" aria-label="Volver a Inicio"
                            onclick="window.ContextualDockNav && window.ContextualDockNav.goHome()">
                            <span class="sp-dock-icon-wrap"><i class="fas fa-th-large"></i></span>
                            <span>Inicio</span>
                        </button>

                        <button type="button" class="sp-dock-btn sp-dock-section-pill"
                            style="--sec-grad:${sec.gradient}; --sec-soft:${sec.colorSoft};"
                            title="Cambiar de sección principal" aria-label="Sección activa ${sec.label}. Toca para cambiar de sección"
                            onclick="window.ContextualDockNav && window.ContextualDockNav.toggleRootSwitcher()">
                            <i class="fas fa-arrows-left-right sp-dock-switch-hint" aria-hidden="true"></i>
                            <span class="sp-dock-icon-wrap">${secIconHtml}</span>
                            <span>${sec.label}</span>
                        </button>
                    </div>

                    <div class="sp-dock-divider" aria-hidden="true"></div>

                    <div class="sp-dock-sub-scroll">
                        ${sec.subItems.map((sub, idx) => {
                            const isActive = this.currentSub === sub.id;
                            const subColor = sub.color || sec.color || '#2563EB';
                            const subSoft = `${subColor}1F`;
                            const badgeHtml = sub.isCart && cartCount > 0
                                ? `<span class="sp-dock-cart-badge">${cartCount}</span>`
                                : '';
                            return `
                                <button type="button"
                                    class="sp-dock-btn sp-dock-sub-btn ${isActive ? 'is-active' : ''}"
                                    style="animation-delay: ${idx * 35}ms; --item-color:${subColor}; --item-soft:${subSoft}; --item-grad:${subColor};"
                                    aria-current="${isActive ? 'page' : 'false'}"
                                    onclick="window.ContextualDockNav && window.ContextualDockNav.triggerSub('${sec.key}', '${sub.id}')">
                                    ${badgeHtml}
                                    <span class="sp-dock-icon-wrap"><i class="${sub.icon}"></i></span>
                                    <span>${sub.label}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        installAutoHooks() {
            if (this._hooksInstalled) return;
            this._hooksInstalled = true;

            const tryWrap = () => {
                // 1. Enganchar Router.navigate
                if (window.Router && typeof window.Router.navigate === 'function' && !window.Router._dockWrapped) {
                    const origNav = window.Router.navigate.bind(window.Router);
                    window.Router.navigate = (...args) => {
                        const res = origNav(...args);
                        if (args[0]) this.syncFromRoute(args[0]);
                        return res;
                    };
                    window.Router._dockWrapped = true;
                }

                // 2. Enganchar SubnavManager para reflejar cambios de pestaña hechos desde arriba o controllers
                if (window.SubnavManager && !window.SubnavManager._dockWrapped) {
                    const wrapSubnav = (method, sectionKey) => {
                        if (typeof window.SubnavManager[method] !== 'function') return;
                        const orig = window.SubnavManager[method].bind(window.SubnavManager);
                        window.SubnavManager[method] = (activeTab, ...rest) => {
                            const out = orig(activeTab, ...rest);
                            if (sectionKey === 'equipos' && (activeTab === 'entrenos' || activeTab === 'partidas_abiertas')) {
                                this.setSubActive('entrenos', 'entrenos');
                            } else {
                                this.setSubActive(sectionKey, activeTab || SECTIONS[sectionKey]?.defaultSub);
                            }
                            return out;
                        };
                    };
                    wrapSubnav('renderAmericanas', 'americanas');
                    wrapSubnav('renderEntrenos', 'entrenos');
                    wrapSubnav('renderRanking', 'ranking');
                    wrapSubnav('renderProfile', 'profile');
                    wrapSubnav('renderCommunity', 'equipos');
                    window.SubnavManager._dockWrapped = true;
                }

                // 3. Enganchar TiendaController.switchTab y addToCart/openCart
                if (window.TiendaController && !window.TiendaController._dockWrapped) {
                    const origSwitch = window.TiendaController.switchTab?.bind(window.TiendaController);
                    if (origSwitch) {
                        window.TiendaController.switchTab = (tab) => {
                            const r = origSwitch(tab);
                            this.setSubActive('tienda', tab || 'catalogo');
                            return r;
                        };
                    }
                    const origCart = window.TiendaController.openCart?.bind(window.TiendaController);
                    if (origCart) {
                        window.TiendaController.openCart = (...a) => {
                            const r = origCart(...a);
                            this.setSubActive('tienda', 'cesta');
                            return r;
                        };
                    }
                    const origBadge = window.TiendaController.updateHeaderCartBadge?.bind(window.TiendaController);
                    if (origBadge) {
                        window.TiendaController.updateHeaderCartBadge = (...a) => {
                            const r = origBadge(...a);
                            if (this.currentSection === 'tienda') this.render(true);
                            return r;
                        };
                    }
                    window.TiendaController._dockWrapped = true;
                }
            };

            tryWrap();
            setTimeout(tryWrap, 400);
            setTimeout(tryWrap, 1400);
        }
    }

    window.ContextualDockNav = new ContextualDockNavClass();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.ContextualDockNav.init());
    } else {
        window.ContextualDockNav.init();
    }
})();
