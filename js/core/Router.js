/**
 * Router.js - Enterprise Grade Routing System v2.0
 * Manages view transitions, deep linking, and navigation states.
 */
(function () {
    class Router {
        constructor() {
            this._navSeq = 0;
            this._prefetchStarted = false;

            if (window.LazyLoader && typeof window.LazyLoader.registerGroups === 'function') {
                window.LazyLoader.registerGroups({
                    teams: {
                        styles: ['css/teams-pro.css?v=20261215_PDF_V1'],
                        scripts: [
                            'js/modules/captain/CaptainService.js',
                            'js/modules/captain/CaptainView.js',
                            'js/modules/teams/teams_data_2026.js?v=1',
                            'js/modules/teams/teams_data.js?v=14',
                            'js/modules/teams/TeamSeasonService.js?v=20261215_AUTO_V2',
                            'js/modules/teams/TeamConvocatoriaService.js?v=20261215_DOMAIN_EU',
                            'js/modules/teams/TeamConvocatoriaProUI.js?v=2.2',
                            'js/modules/teams/TeamConvoHubView.js?v=1.0',
                            'js/modules/admin-season-campaign.js?v=2.2',
                            'js/modules/teams/MatchdayPosterEngine.js?v=20261126_REV1',
                            'js/modules/teams/TeamPdfReportService.js?v=20261215_PDF_V1',
                            'js/modules/teams/TeamView.js?v=20261215_PDF_V1',
                            'js/modules/teams/TeamController.js?v=40_SEASONS_PRO'
                        ]
                    },
                    tienda: {
                        styles: ['css/tienda.css?v=20261215_SUBNAV_PRO_V1'],
                        scripts: [
                            'js/modules/tienda/TiendaView.js?v=20261214_LIT_COUPON_V8',
                            'js/modules/tienda/TiendaController.js?v=20261212_STORE_V4'
                        ]
                    },
                    community: {
                        scripts: [
                            'js/modules/community/CommunityHomeView.js',
                            'js/modules/community/CommunityHomeController.js'
                        ]
                    },
                    tournaments: {
                        scripts: [
                            'js/modules/tournaments/TournamentView.js?v=21',
                            'js/modules/tournaments/TournamentController.js?v=21'
                        ]
                    },
                    records: {
                        scripts: [
                            'js/modules/records/RecordsView.js?v=20261215_DOMAIN_EU',
                            'js/modules/records/RecordsController.js?v=4_SUMMAPADEL'
                        ]
                    },
                    agenda: {
                        scripts: [
                            'js/modules/agenda/AgendaView.js',
                            'js/modules/agenda/AgendaController.js?v=20261215_DOMAIN_EU'
                        ]
                    },
                    live: {
                        scripts: [
                            'https://cdn.jsdelivr.net/npm/chart.js',
                            'js/modules/americanas/ControlTowerStandings.js?v=CLEAN_STANDINGS_V2',
                            'js/modules/americanas/ControlTowerBrackets.js?v=5.1_COURT_ORDER',
                            'js/modules/americanas/ControlTowerStats.js?v=5.2',
                            'js/modules/americanas/ControlTowerReport.js',
                            'js/modules/americanas/ControlTowerSummary.js?v=WHITE_FLYER_HD_V3',
                            'js/modules/americanas/ControlTowerView.js?v=4052_GRACE30_PENDING_FIX',
                            'js/modules/americanas/TVView.js?v=2.0',
                            'js/modules/americanas/EntrenoLiveView.js?v=2.1_COURT_COLOR'
                        ]
                    },
                    archive: {
                        scripts: [
                            'js/modules/americanas/ArchiveExportService.js?v=20261214_EXPORT_PRO_V2',
                            'js/modules/americanas/FinishedArchiveView.js?v=20261220_GRACE30_PENDING_FIX',
                            'js/modules/ai/TournamentChronicleService.js?v=2.0_AUTO_BLOG',
                            'js/modules/ai/TournamentChronicleModal.js?v=ATTRACTIVE_CHRONICLE_EMOJIS_V5'
                        ]
                    },
                    stats_charts: {
                        scripts: [
                            'https://cdn.jsdelivr.net/npm/chart.js',
                            'js/modules/stats/StatsView.js?v=1.1',
                            'js/modules/stats/StatsController.js'
                        ]
                    },
                    capture: {
                        scripts: [
                            'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
                            'js/modules/players/MatchStoryCard.js?v=1.4'
                        ]
                    },
                    decorative: {
                        scripts: [
                            'js/modules/ui/PadelMascotBot.js?v=2026.11_NO_BUBBLE',
                            'js/modules/seasonal-engine.js?v=20261207_V8'
                        ]
                    }
                });
            }

            if (!window.ControlTowerView) {
                window.ControlTowerView = {
                    _isStub: true,
                    prepareLoad(id) {
                        window._pendingLiveEventId = id;
                    }
                };
            }

            this.routeLazyGroups = {
                teams: ['teams'],
                equipos: ['teams'],
                my_team: ['teams'],
                convo: ['teams'],
                convocatorias: ['teams'],
                tienda: ['tienda'],
                shop: ['tienda'],
                comunidad: ['community'],
                community: ['community'],
                community_home: ['community'],
                tournaments: ['tournaments'],
                records: ['records'],
                agenda: ['agenda'],
                live: ['live'],
                'live-entreno': ['live'],
                finished: ['archive'],
                finished_americanas: ['archive'],
                results: ['archive'],
                profile: ['stats_charts'],
                ranking: ['stats_charts']
            };

            this.routes = {
                'dashboard': () => this.renderDashboard(),
                'journal': () => this.renderDashboard(),
                'blog': () => this.renderDashboard(),
                'noticias': () => this.renderDashboard(),
                'news': () => this.renderDashboard(),
                'americanas': () => this.handleControllerTab('EventsController', 'events'),
                'events': () => this.handleControllerTab('EventsController', 'events'),
                'finished_americanas': () => this.handleControllerTab('EventsController', 'finished_americanas'),
                'fidelity_americanas': () => this.handleControllerTab('EventsController', 'fidelity_americanas'),
                'fidelidad': () => this.handleControllerTab('EventsController', 'fidelity_americanas'),
                'agenda_americanas': () => this.handleControllerTab('EventsController', 'agenda_americanas'),
                'help_americanas': () => this.handleControllerTab('EventsController', 'help_americanas'),
                'finished': () => this.handleControllerTab('EventsController', 'finished'),
                'profile': () => {
                    if (window.SubnavManager) {
                        const activeSub = (window.PlayerView && window.PlayerView.activeSubnavTab) || 'mi_posicion';
                        window.SubnavManager.renderProfile(activeSub);
                    }
                    this.executeControllerInit('PlayerController', 'profile');
                },
                'live': () => this.executeControllerInit('ControlTowerView', 'live', (c) => {
                    if (window._pendingLiveEventId && typeof c.prepareLoad === 'function' && !c._isStub) {
                        c.prepareLoad(window._pendingLiveEventId);
                        window._pendingLiveEventId = null;
                    }
                    c.handleLiveRoute();
                }),
                'live-entreno': () => this.executeControllerInit('EntrenoLiveView', 'live-entreno', (c) => c.handleRoute()),
                'ranking': () => {
                    if (window.SubnavManager) {
                        const currentMode = window._dashboardRankingMode || (window.RankingView ? window.RankingView.currentView : null) || 'americanas';
                        window.SubnavManager.renderRanking(currentMode);
                    }
                    this.executeControllerInit('RankingController', 'ranking');
                },
                'tienda': () => this.executeControllerInit('TiendaController', 'tienda'),
                'shop': () => this.executeControllerInit('TiendaController', 'tienda'),
                'clima': () => this.handleControllerTab('EventsController', 'meteo'),
                'weather': () => this.handleControllerTab('EventsController', 'meteo'),
                'meteo': () => this.handleControllerTab('EventsController', 'meteo'),
                'comunidad': () => this.handleCommunityRoute('home'),
                'community': () => this.handleCommunityRoute('home'),
                'community_home': () => this.handleCommunityRoute('home'),
                'equipos': () => this.handleCommunityRoute('teams'),
                'teams': () => this.handleCommunityRoute('teams'),
                'tournaments': () => this.handleCommunityRoute('tournaments'),
                'agenda': () => this.handleCommunityRoute('agenda'),
                'results': () => this.handleControllerTab('EventsController', 'results'),
                'entrenos': () => this.handleCommunityRoute('entrenos'),
                'partidas_abiertas': () => this.handleCommunityRoute('entrenos'),
                'my_team': () => this.handleCommunityRoute('my_team'),
                'convo': () => this.handleConvoRoute(),
                'convocatorias': () => this.handleConvoRoute(),
                'records': () => this.handleCommunityRoute('records'),
                'inscriptions': () => this.handleCommunityRoute('inscriptions'),
                'inscripciones': () => this.handleCommunityRoute('inscriptions'),
                'sos': () => this.handleSosRoute()
            };

            // Determinar la ruta inicial desde el hash de la URL o parámetros de consulta (Deep Linking)
            const urlParams = new URLSearchParams(window.location.search);
            const isRsvpAction = urlParams.get('action') === 'rsvp' || (window.location.hash && window.location.hash.includes('rsvp'));
            const cleanHash = (window.location.hash.split(/[?&]/)[0] || '').replace('#', '');
            let targetRoute = this.routes[cleanHash] ? cleanHash : 'dashboard';

            // Detectar si viene un parámetro event o openEvent o id en search o hash
            let targetEventId = urlParams.get('event') || urlParams.get('openEvent') || urlParams.get('id');
            if (!targetEventId && window.location.hash && (window.location.hash.includes('event=') || window.location.hash.includes('openEvent=') || window.location.hash.includes('id='))) {
                const match = window.location.hash.match(/[?&#](?:event|openEvent|id)=([^&/#]+)/);
                if (match) targetEventId = match[1];
            }

            if (targetEventId) {
                // Si viene y no hay hash explícito o es dashboard o ruta no válida, verificar si hay indicio de tipo o mantener una ruta inteligente hacia entrenos o americanas
                if (!cleanHash || cleanHash === 'dashboard' || !this.routes[cleanHash]) {
                    const fullUrlLower = (window.location.search + ' ' + window.location.hash).toLowerCase();
                    const isEntreno = urlParams.get('type') === 'entreno' || 
                                      urlParams.get('section') === 'entrenos' || 
                                      fullUrlLower.includes('entreno');
                    targetRoute = isEntreno ? 'entrenos' : 'americanas';
                }
            }

            if (isRsvpAction) {
                targetRoute = 'equipos';
            }

            this.currentRoute = targetRoute; // Inicializar con la ruta objetivo (nunca null transitorio)

            // Handle browser navigation
            window.onpopstate = (event) => {
                if (event.state && event.state.route) {
                    this.navigate(event.state.route, true);
                } else {
                    const currentHash = (window.location.hash.split(/[?&]/)[0] || '').replace('#', '');
                    const targetRoute = this.routes[currentHash] ? currentHash : 'dashboard';
                    this.navigate(targetRoute, true);
                }
            };

            this.init();

            // Auto-cargar la ruta inicial en cuanto el DOM esté disponible
            const launchInitialRoute = () => {
                this.navigate(targetRoute, false, true);

                if (isRsvpAction) {
                    const checkRsvp = (retries = 0) => {
                        if (window.TeamController && typeof window.TeamController.checkUrlForRsvp === 'function') {
                            window.TeamController.checkUrlForRsvp();
                        } else if (retries < 20) {
                            setTimeout(() => checkRsvp(retries + 1), 150);
                        }
                    };
                    setTimeout(checkRsvp, 100);
                }
            };

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', launchInitialRoute);
            } else {
                setTimeout(launchInitialRoute, 0);
            }
        }

        init() {
            this.initGlobalExceptionHandler();
            console.log("🛣️ Enterprise Router System v2.0 Initialized");

            // Sync role classes dynamically (Todos los jugadores son miembros de SomosPadel)
            const syncRoleClass = () => {
                if (document.body) {
                    document.body.classList.remove('role-americanas-only');
                }
            };
            syncRoleClass();
            if (window.Store && typeof window.Store.subscribe === 'function') {
                window.Store.subscribe('currentUser', syncRoleClass);
            }
        }

        executeControllerInit(controllerName, route, customAction = null, retries = 0) {
            const controller = window[controllerName];
            if (controller && !controller._isStub) {
                try {
                    if (typeof customAction === 'function') {
                        customAction(controller);
                    } else if (typeof controller.init === 'function') {
                        controller.init();
                    }
                } catch (err) {
                    console.error(`[Router] Error ejecutando ${controllerName}:`, err);
                    this.renderError(route, err);
                }
            } else if (retries < 80) {
                if (retries === 4) {
                    const content = document.getElementById('content-area');
                    if (content && !content.querySelector('.sp-skel-wrap') && !content.querySelector('.loader')) {
                        if (window.LazyLoader) {
                            window.LazyLoader.renderSkeleton(content, 'cards');
                        } else {
                            content.innerHTML = '<div class="loader-container" style="display:flex; justify-content:center; align-items:center; height:50vh;"><div class="loader"></div></div>';
                        }
                    }
                }
                setTimeout(() => this.executeControllerInit(controllerName, route, customAction, retries + 1), 50);
            } else {
                console.error(`❌ [Router] Controlador ${controllerName} no encontrado tras varios intentos`);
                this.renderError(route, new Error(`El módulo ${route} tardó demasiado en responder.`));
            }
        }

        handleControllerTab(controllerName, tabName, retries = 0) {
            const controller = window[controllerName];
            if (controller) {
                try {
                    if (controller.state && typeof controller.state === 'object') {
                        controller.state.activeTab = tabName;
                    }
                    if (!controller.state?.viewInitialized && typeof controller.init === 'function') {
                        controller.init();
                    } else if (typeof controller.setTab === 'function') {
                        controller.setTab(tabName);
                    } else if (typeof controller.render === 'function') {
                        controller.render();
                    }
                } catch (err) {
                    console.error(`[Router] Error en handleControllerTab (${controllerName}, ${tabName}):`, err);
                    this.renderError(tabName, err);
                }
            } else if (retries < 80) {
                if (retries === 4) {
                    const content = document.getElementById('content-area');
                    if (content && !content.querySelector('.sp-skel-wrap') && !content.querySelector('.loader')) {
                        if (window.LazyLoader) {
                            window.LazyLoader.renderSkeleton(content, 'cards');
                        } else {
                            content.innerHTML = '<div class="loader-container" style="display:flex; justify-content:center; align-items:center; height:50vh;"><div class="loader"></div></div>';
                        }
                    }
                }
                setTimeout(() => this.handleControllerTab(controllerName, tabName, retries + 1), 50);
            } else {
                console.error(`❌ [Router] Controlador ${controllerName} no listo para pestaña ${tabName}`);
                this.renderError(tabName, new Error(`El módulo de ${tabName} tardó demasiado en cargar.`));
            }
        }

        handleCommunityRoute(subTab = 'home') {
            window.activeCommunitySubTab = subTab;

            const onDone = () => {
                this.attachCommunitySubmenu(subTab);
            };

            if (subTab === 'home') {
                this.executeControllerInit('CommunityHomeController', 'comunidad', (c) => {
                    c.init();
                    setTimeout(onDone, 60);
                    setTimeout(onDone, 200);
                });
            } else if (subTab === 'teams') {
                this.executeControllerInit('TeamController', 'teams', (c) => {
                    c.init();
                    setTimeout(onDone, 60);
                    setTimeout(onDone, 200);
                });
            } else if (subTab === 'entrenos') {
                this.handleControllerTab('EventsController', 'entrenos');
            } else if (subTab === 'my_team') {
                this.executeControllerInit('TeamController', 'my_team', (c) => {
                    if (typeof c.renderMyTeam === 'function') {
                        c.renderMyTeam();
                    } else if (window.TeamView && typeof window.TeamView.renderMyTeam === 'function') {
                        window.TeamView.renderMyTeam(c.teams || window.ClubTeamsData || []);
                    }
                    setTimeout(onDone, 60);
                    setTimeout(onDone, 200);
                });
            } else if (subTab === 'records') {
                this.executeControllerInit('RecordsController', 'records', (c) => {
                    c.init();
                    setTimeout(onDone, 60);
                    setTimeout(onDone, 200);
                });
            } else if (subTab === 'agenda') {
                this.executeControllerInit('AgendaController', 'agenda', (c) => {
                    c.init();
                    setTimeout(onDone, 60);
                    setTimeout(onDone, 200);
                });
            } else if (subTab === 'inscriptions' || subTab === 'inscripciones') {
                // 🔒 BLOQUEADO — En breves estará disponible para la nueva temporada
                setTimeout(() => {
                    if (typeof window.showInscriptionsComingSoon === 'function') {
                        window.showInscriptionsComingSoon();
                    }
                }, 50);
                // Volver a comunidad en lugar de cargar inscripciones
                this.navigate('comunidad', false, true);
                setTimeout(onDone, 60);
            } else if (subTab === 'tournaments') {
                this.executeControllerInit('TournamentController', 'tournaments', (c) => {
                    c.init();
                    setTimeout(onDone, 60);
                    setTimeout(onDone, 200);
                });
            }
        }

        handleConvoRoute() {
            if (window.SubnavManager && typeof window.SubnavManager.renderCommunity === 'function') {
                window.SubnavManager.renderCommunity('convo');
            }
            if (window.TeamConvoHubView && typeof window.TeamConvoHubView.render === 'function') {
                window.TeamConvoHubView.render('content-area');
            } else {
                this.handleCommunityRoute('my_team');
            }
        }

        handleSosRoute() {
            this.navigate('dashboard', false, true);
            setTimeout(() => {
                if (window.SosSubstitutesWidget && typeof window.SosSubstitutesWidget.scrollToWidget === 'function') {
                    window.SosSubstitutesWidget.scrollToWidget();
                }
            }, 350);
        }

        attachCommunitySubmenu(activeSubTab) {
            const content = document.getElementById('content-area');
            if (!content) return;

            // Determinar la subpestaña canónica activa (home, entrenos, teams, my_team, agenda, inscriptions, records)
            let currentTab = activeSubTab || window.activeCommunitySubTab || 'home';
            if (['entrenos', 'partidas_abiertas'].includes(currentTab)) {
                if (window.SubnavManager) window.SubnavManager.hide();
                return;
            }
            if (['comunidad', 'community', 'home', 'community_home'].includes(currentTab)) {
                currentTab = 'home';
            } else if (['equipos', 'teams'].includes(currentTab)) {
                currentTab = 'teams';
            } else if (['my_team'].includes(currentTab)) {
                currentTab = 'my_team';
            } else if (['agenda'].includes(currentTab)) {
                currentTab = 'agenda';
            } else if (['records'].includes(currentTab)) {
                currentTab = 'records';
            } else if (['inscriptions', 'inscripciones'].includes(currentTab)) {
                currentTab = 'inscriptions';
            }

            if (window.SubnavManager) {
                window.SubnavManager.renderCommunity(currentTab);
            }

            const existing = document.getElementById('community-hub-bar');
            if (existing) {
                existing.remove();
            }
        }

        navigate(route, isBack = false, force = false) {
            const cleanRoute = (route ? String(route).split('?')[0] : '').replace('#', '');
            route = cleanRoute || 'dashboard';

            if (typeof window.closeCommunityMenu === 'function') {
                window.closeCommunityMenu();
            }

            // === ROLE ACCESS GUARD ===
            // Todos los jugadores forman parte de SomosPadel BCN.
            // Las rutas públicas y de comunidad son accesibles para todos los perfiles de la plataforma.
            if (document.body) {
                document.body.classList.remove('role-americanas-only');
            }

            const content = document.getElementById('content-area');
            const needsRender = !content || 
                content.querySelector('.match-promo-card') !== null || 
                (route === 'dashboard' && !content.querySelector('.dashboard-v2-container'));

            if (this.currentRoute === route && !isBack && !force && !needsRender) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            console.log(`[Router] Transitioning: ${this.currentRoute} -> ${route} (force: ${force})`);
            const prevRoute = this.currentRoute;
            this.currentRoute = route;

            // === MEMORY & RESOURCE CLEANUP ===
            this.cleanupPreviousRoute(prevRoute, route);

            // Update UI State
            this.updateNavUI(route);

            // 📡 Telemetría Inteligente de Secciones (Lo más visto y lo menos visto)
            this.trackRouteView(route);

            // Execute View Logic (with on-demand LazyLoader support + Skeleton UI)
            const mySeq = ++this._navSeq;
            const viewAction = this.routes[route];
            const lazyGroups = (this.routeLazyGroups && this.routeLazyGroups[route]) || null;
            const needsLazyLoad = Boolean(
                lazyGroups &&
                window.LazyLoader &&
                lazyGroups.some((g) => !window.LazyLoader.isLoaded(g))
            );

            const runView = () => {
                if (this._navSeq !== mySeq) return;
                if (viewAction) {
                    try {
                        viewAction();
                    } catch (error) {
                        console.error(`[Router] Error executing route ${route}:`, error);
                        this.renderError(route, error);
                    }
                } else {
                    this.renderPlaceholder(route);
                }
                if (!this._prefetchStarted && window.LazyLoader) {
                    this._prefetchStarted = true;
                    window.LazyLoader.prefetch(['decorative', 'capture', 'archive', 'community', 'live'], 2200);
                }
            };

            if (needsLazyLoad) {
                const skelVariant = (route === 'live' || route === 'live-entreno') ? 'live'
                    : (route === 'tienda' || route === 'shop') ? 'tienda'
                    : 'cards';
                window.LazyLoader.renderSkeleton('content-area', skelVariant);
                window.LazyLoader.load(lazyGroups)
                    .then(runView)
                    .catch((err) => {
                        if (this._navSeq !== mySeq) return;
                        console.error(`[Router] Error lazy-loading route ${route}:`, err);
                        this.renderError(route, err);
                    });
            } else {
                runView();
            }

            // History Management
            if (!isBack) {
                let search = window.location.search || '';
                // Si search está vacío pero el hash traía parámetros (?event=...), rescatarlos para normalizar y no perder el deep link
                if (!search && window.location.hash && (window.location.hash.includes('?') || window.location.hash.includes('event='))) {
                    const qIdx = window.location.hash.indexOf('?');
                    if (qIdx !== -1) {
                        search = window.location.hash.substring(qIdx);
                    } else if (window.location.hash.includes('event=')) {
                        const m = window.location.hash.match(/[?&#]?(event=[^&#]+)/);
                        if (m) search = `?${m[1]}`;
                    }
                }
                const targetHash = `#${route}`;
                const fullUrl = search ? `${search}${targetHash}` : targetHash;
                window.history.pushState({ route }, '', fullUrl);
            }

            // Global scroll to top on nav
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        cleanupPreviousRoute(prevRoute, newRoute) {
            if (prevRoute && prevRoute === newRoute) return;

            const isEntrenos = ['entrenos', 'partidas_abiertas'].includes(newRoute);
            const isCommunity = ['comunidad', 'community', 'community_home', 'equipos', 'teams', 'agenda', 'tournaments', 'my_team', 'convo', 'convocatorias', 'records', 'inscriptions', 'inscripciones'].includes(newRoute);
            const isAmericanas = ['events', 'americanas', 'finished_americanas', 'agenda_americanas', 'help_americanas', 'meteo', 'clima', 'weather'].includes(newRoute);
            const isRanking = ['ranking'].includes(newRoute);
            const isProfile = ['profile'].includes(newRoute);
            const isTienda = ['tienda', 'shop'].includes(newRoute);

            if (!isEntrenos && !isCommunity && !isAmericanas && !isRanking && !isProfile && !isTienda) {
                if (window.SubnavManager) window.SubnavManager.hide();
                const comBar = document.getElementById('community-hub-bar');
                if (comBar) comBar.remove();
            }

            if (prevRoute === 'convo' || prevRoute === 'convocatorias') {
                if (window.TeamConvoHubView && typeof window.TeamConvoHubView.cleanup === 'function') {
                    window.TeamConvoHubView.cleanup();
                }
            }

            const controllersToCleanup = [
                { name: 'DashboardView', routes: ['dashboard', 'journal', 'blog'] },
                { name: 'DashboardController', routes: ['dashboard', 'journal', 'blog'] },
                { name: 'CommunityHomeController', routes: ['comunidad', 'community', 'community_home'] },
                { name: 'EventsController', routes: ['events', 'americanas', 'finished_americanas', 'agenda_americanas', 'help_americanas', 'finished', 'agenda', 'results', 'entrenos', 'partidas_abiertas', 'meteo', 'clima', 'weather'] },
                { name: 'ControlTowerView', routes: ['live'] },
                { name: 'TVView', routes: ['tv'] },
                { name: 'PlayerController', routes: ['profile'] },
                { name: 'RecordsController', routes: ['records'] },
                { name: 'RankingController', routes: ['ranking'] },
                { name: 'TiendaController', routes: ['tienda', 'shop'] },
                { name: 'TeamController', routes: ['teams', 'equipos', 'my_team'] },
                { name: 'TournamentController', routes: ['tournaments'] }
            ];

            // Asegurar que el polling de EventsController se detiene al navegar a cualquier otra sección (ranking, perfil, etc.)
            const eventsRoutes = ['events', 'americanas', 'finished_americanas', 'agenda_americanas', 'help_americanas', 'finished', 'agenda', 'results', 'entrenos', 'partidas_abiertas', 'meteo', 'clima', 'weather'];
            if (!eventsRoutes.includes(newRoute) && window.EventsController && typeof window.EventsController.stopAutoRefreshPolling === 'function') {
                window.EventsController.stopAutoRefreshPolling();
            }

            controllersToCleanup.forEach(ctrl => {
                if (prevRoute && ctrl.routes.includes(prevRoute) && !ctrl.routes.includes(newRoute)) {
                    // Mantener el servicio de fondo de EventsController activo para transiciones instantáneas
                    if (ctrl.name === 'EventsController') {
                        const instance = window.EventsController;
                        if (instance && typeof instance.stopAutoRefreshPolling === 'function') {
                            instance.stopAutoRefreshPolling();
                        }
                        return;
                    }

                    const instance = window[ctrl.name];
                    if (instance && typeof instance.destroy === 'function') {
                        console.log(`[Router] Cleaning up ${ctrl.name}`);
                        instance.destroy();
                    }
                }
            });
        }

        updateNavUI(route) {
            // Todos los jugadores pertenecen a la comunidad SomosPadel
            if (document.body) {
                document.body.classList.remove('role-americanas-only');
            }

            // 1. Bottom Nav Dock (New System)
            let activeColor = 'rgba(204, 255, 0, 0.15)'; // color por defecto (lime)
            
            document.querySelectorAll('.nav-item').forEach(btn => {
                const navRoute = btn.id.replace('nav-', '');
                let effectiveRoute = route;
                if (['events', 'americanas', 'finished_americanas', 'agenda_americanas', 'help_americanas', 'meteo', 'clima', 'weather'].includes(route)) {
                    effectiveRoute = 'americanas';
                } else if (['entrenos', 'live-entreno'].includes(route)) {
                    effectiveRoute = 'entrenos';
                } else if (['comunidad', 'community', 'agenda', 'help', 'finished', 'partidas_abiertas', 'equipos', 'teams', 'tournaments', 'my_team', 'records', 'inscriptions', 'inscripciones'].includes(route)) {
                    effectiveRoute = 'community';
                } else if (['tienda', 'shop'].includes(route)) {
                    effectiveRoute = 'tienda';
                }
                const isActive = navRoute === effectiveRoute;
                btn.classList.toggle('active', isActive);

                if (isActive) {
                    if (window.PlayerView && typeof window.PlayerView.haptic === 'function') {
                        window.PlayerView.haptic(20);
                    } else if (window.navigator?.vibrate) {
                        window.navigator.vibrate(18);
                    }

                    const icon = btn.querySelector('i');
                    if (icon) {
                        icon.classList.remove('spring-pop');
                        void icon.offsetWidth;
                        icon.classList.add('spring-pop');
                        setTimeout(() => icon.classList.remove('spring-pop'), 580);
                    }
                    
                    // Obtener el color propio del elemento activo para el glow general de la barra
                    const style = getComputedStyle(btn);
                    const itemColorRgb = style.getPropertyValue('--item-color-rgb').trim();
                    if (itemColorRgb) {
                        activeColor = `rgba(${itemColorRgb}, 0.25)`;
                    }
                }
            });

            // Aplicar el color de resplandor dinámico a la barra
            const navBar = document.querySelector('.bottom-nav-bar');
            if (navBar) {
                navBar.style.setProperty('--nav-glow-color', activeColor);
            }

            // Mostrar el HUD flotante con mensajes motivacionales del Asistente
            if (typeof window.showNavHudMessage === 'function') {
                window.showNavHudMessage(route);
            }

            // 2. Legacy Bottom Nav Dock (Support for other views if any)
            document.querySelectorAll('.p-nav-item').forEach(btn => {
                const isActive = btn.dataset.view === route;
                btn.classList.toggle('active', isActive);
            });

            // 3. Top Header Tabs (Smart selection)
            document.querySelectorAll('.header-tab').forEach(tab => {
                const onclickAttr = tab.getAttribute('onclick') || '';
                const match = onclickAttr.match(/'([^']+)'/);
                const view = match ? match[1] : null;
                const isActive = view === route;

                tab.classList.toggle('active', isActive);

                // Styles are now handled via CSS classes to keep JS clean
                // .header-tab.active { font-weight: 900; color: #000; border-bottom: 3px solid #FF9800; }
            });
        }

        renderDashboard(attempts = 0) {
            if (window.DashboardView && window.Store) {
                const data = window.Store.getState('dashboardData');
                window.DashboardView.render(data || { activeCourts: 0 });
            } else {
                if (attempts >= 50) { // 50 intentos * 100ms = 5 segundos
                    console.error("❌ [Router Failsafe] DashboardView o Store no cargaron a tiempo. Abortando reintentos.");
                    this.renderError('dashboard', new Error("No se pudo cargar la vista de inicio a tiempo. Por favor, comprueba tu conexión o recarga la página."));
                    return;
                }
                // Retry with timeout
                setTimeout(() => this.renderDashboard(attempts + 1), 100);
            }
        }

        renderError(route, error) {
            const content = document.getElementById('content-area');
            if (!content) return;
            content.innerHTML = `
                <div class="error-view fade-in">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h2>Error en la Ruta</h2>
                    <p>No pudimos cargar <strong>${route}</strong>.</p>
                    <pre>${error.message}</pre>
                    <button onclick="Router.navigate('dashboard')" class="btn-primary-pro">VOLVER AL PANEL</button>
                </div>
            `;
        }

        renderPlaceholder(name) {
            const content = document.getElementById('content-area');
            if (!content) return;

            content.innerHTML = `
                <div class="placeholder-view fade-in">
                    <div class="icon-circle">
                        <i class="fas fa-rocket"></i>
                    </div>
                    <h2>Sección en Desarrollo</h2>
                    <p>Estamos optimizando <strong>${name}</strong>.</p>
                    <button onclick="Router.navigate('dashboard')" class="btn-primary-pro">VOLVER AL INICIO</button>
                </div>
            `;
        }

        trackRouteView(route) {
            try {
                // 1. Mapeo a secciones principales de negocio
                let section = route;
                if (['events', 'americanas', 'finished_americanas', 'agenda_americanas', 'help_americanas', 'meteo', 'clima', 'weather'].includes(route)) {
                    section = 'americanas';
                } else if (['entrenos', 'agenda', 'help', 'finished', 'partidas_abiertas'].includes(route)) {
                    section = 'entrenos';
                } else if (['equipos', 'teams'].includes(route)) {
                    section = 'teams';
                } else if (['tournaments'].includes(route)) {
                    section = 'tournaments';
                } else if (['ranking', 'records'].includes(route)) {
                    section = 'ranking';
                } else if (['profile'].includes(route)) {
                    section = 'profile';
                } else if (['dashboard'].includes(route)) {
                    section = 'dashboard';
                }

                // 2. Registro local persistente para telemetría
                const viewsKey = 'somospadel_route_telemetry_v1';
                let counts = {};
                try {
                    counts = JSON.parse(localStorage.getItem(viewsKey) || '{}');
                } catch (e) { counts = {}; }
                counts[section] = (counts[section] || 0) + 1;
                counts['_total'] = (counts['_total'] || 0) + 1;
                counts['_lastUpdated'] = new Date().toISOString();
                localStorage.setItem(viewsKey, JSON.stringify(counts));

                // 3. Registro en Firestore (con debounce para eficiencia)
                if (window.db && typeof window.db.collection === 'function') {
                    const now = Date.now();
                    if (!this._lastFirestoreLog || (now - this._lastFirestoreLog > 8000)) {
                        this._lastFirestoreLog = now;
                        const currentUser = window.Store?.getState('currentUser') || 
                            (() => {
                                try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch(e){ return {}; }
                            })();

                        window.db.collection('telemetry_routes').doc(section).set({
                            section: section,
                            views: firebase.firestore.FieldValue.increment(1),
                            lastViewedAt: firebase.firestore.FieldValue.serverTimestamp(),
                            lastRole: currentUser?.role || 'guest'
                        }, { merge: true }).catch(() => {});
                    }
                }
            } catch (e) {
                // Silencioso para garantizar cero impacto en la experiencia
            }
        }

        initGlobalExceptionHandler() {
            window.addEventListener('error', (event) => {
                console.error("[CIBER-AUDIT] Captured potential runtime threat or bug:", event.error);
                // In production, we would log this to a secure server.
            });

            window.addEventListener('unhandledrejection', (event) => {
                console.warn("[CIBER-AUDIT] Unhandled Promise Rejection:", event.reason);
            });
        }
    }

    window.Router = new Router();
})();
