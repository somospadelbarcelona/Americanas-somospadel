/**
 * EventsController_V6.js
 * Optimized version: Removed embedded views and added listener cleanup.
 */
(function () {
    console.log("🔥 [EventsController_V6] SCRIPT LOADED AND EXECUTING!");

    // Global handler for results navigation - USE PREMIUM CONTROLTOWER VIEW OR ENTRENO LIVE VIEW
    window.openResultsView = (id, type, initialTab = null) => {
        if (!type && window.EventsController?.state) {
            const isEnt = (window.EventsController.state.entrenos || []).some(e => e.id === id);
            const isAme = (window.EventsController.state.americanas || []).some(e => e.id === id);
            if (isEnt && !isAme) type = 'entreno';
            else if (isAme) type = 'americana';
        }
        console.log("🚀 [EventsController] Opening Results for:", id, "Type:", type, "InitialTab:", initialTab);

        // For Americanas & Entrenos (Unified Pro View): Wait for ControlTowerView to be ready
        const waitForControlTower = (attempts = 0) => {
            if (window.ControlTowerView && typeof window.ControlTowerView.prepareLoad === 'function') {
                console.log("✅ ControlTowerView ready, loading event");
                window.ControlTowerView.prepareLoad(id, type, null, initialTab);
                window.Router.navigate('live');
            } else if (attempts < 20) {
                console.log(`⏳ Waiting for ControlTowerView... (attempt ${attempts + 1})`);

                // NEW: Last ditch effort if instance missing but class exists
                if (!window.ControlTowerView && window.ControlTowerViewClass) {
                    try {
                        window.ControlTowerView = new window.ControlTowerViewClass();
                        console.log("⚠️ Force-Instantiated ControlTowerView from exported class in openResultsView");
                    } catch (e) { console.error("Error force-instantiating:", e); }
                }

                setTimeout(() => waitForControlTower(attempts + 1), 150);
            } else {
                console.error("❌ ControlTowerView not available, using fallback");
                window.location.href = `resultados.html?id=${id}`;
            }
        };

        waitForControlTower();
    };

    // Global handler for live event navigation
    window.openLiveEvent = async (id, type = 'americana') => {
        if (window.EventsController) {
            return await window.EventsController.openLiveEvent(id, type);
        } else {
            console.error("❌ EventsController not initialized");
        }
    };

    // Global handler for inspecting a player profile (Cotillear Jugador / FutCard)

    window.openPlaytomicInfoModal = (playerId) => {
        let modal = document.getElementById('playtomic-player-info-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'playtomic-player-info-modal';
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.8); backdrop-filter:blur(8px); z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px;';
            document.body.appendChild(modal);
        }

        const currentEvent = window.currentActiveEvent || window._currentEvent || null;
        const playerObj = (currentEvent?.players || []).find(p => (p.id === playerId || p.uid === playerId || String(p.id).includes(String(playerId))));
        const pName = playerObj?.name || playerObj?.display_name || 'Inscrito Playtomic';
        const pPhoto = playerObj?.photoURL || playerObj?.photo_url || playerObj?.picture || '';
        const isP2 = String(playerId).endsWith('2') || String(playerId).includes('_2');
        const pos = playerObj?.position || (isP2 ? '⚡ Revés' : '🛡️ Drive');

        modal.innerHTML = `
            <div style="background:#ffffff; border-radius:24px; max-width:420px; width:100%; overflow:hidden; box-shadow:0 25px 50px -12px rgba(0,0,0,0.35); border:1px solid #e2e8f0; font-family:'Outfit', sans-serif; animation:modalPopIn 0.25s cubic-bezier(0.16,1,0.3,1);">
                <!-- Header con degradado Playtomic Oficial -->
                <div style="background:linear-gradient(135deg, #00C6FF 0%, #0072FF 100%); padding:24px 20px; text-align:center; position:relative; color:#ffffff;">
                    <button onclick="document.getElementById('playtomic-player-info-modal').style.display='none'" 
                            style="position:absolute; top:14px; right:14px; background:rgba(0,0,0,0.2); border:none; color:#ffffff; width:30px; height:30px; border-radius:50%; font-size:1rem; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                        ✕
                    </button>
                    <div style="width:68px; height:68px; border-radius:20px; background:${pPhoto ? `#ffffff url('${pPhoto}') center/cover` : '#ffffff'}; margin:0 auto 12px; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 16px rgba(0,0,0,0.15); border:3px solid rgba(255,255,255,0.8);">
                        ${pPhoto ? '' : '<i class="fas fa-table-tennis" style="font-size:2rem; color:#0072FF;"></i>'}
                    </div>
                    <span style="background:rgba(255,255,255,0.25); color:#ffffff; font-size:0.65rem; font-weight:900; letter-spacing:1px; padding:3px 10px; border-radius:20px; text-transform:uppercase; border:1px solid rgba(255,255,255,0.4);">
                        🎾 PLAYTOMIC OFICIAL
                    </span>
                    <h2 style="margin:10px 0 2px; font-size:1.35rem; font-weight:950; color:#ffffff;">
                        ${pName}
                    </h2>
                    <p style="margin:0; font-size:0.8rem; opacity:0.95; font-weight:600;">
                        Inscripción verificada desde Playtomic App
                    </p>
                </div>

                <!-- Detalles de la reserva -->
                <div style="padding:20px 22px;">
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
                            <span style="font-size:0.8rem; color:#64748b; font-weight:700;"><i class="fas fa-map-marker-alt" style="color:#0072FF; margin-right:6px;"></i> Club</span>
                            <strong style="font-size:0.82rem; color:#0f172a;">NEW Play Padel Pro Hospitalet</strong>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
                            <span style="font-size:0.8rem; color:#64748b; font-weight:700;"><i class="fas fa-user-shield" style="color:#0072FF; margin-right:6px;"></i> Organizador</span>
                            <strong style="font-size:0.75rem; color:#0f172a;">somospadeleugestion@gmail.com</strong>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
                            <span style="font-size:0.8rem; color:#64748b; font-weight:700;"><i class="fas fa-euro-sign" style="color:#10b981; margin-right:6px;"></i> Tarifa Oficial</span>
                            <span style="background:#ecfdf5; color:#059669; font-weight:900; font-size:0.85rem; padding:3px 10px; border-radius:8px; border:1px solid #a7f3d0;">
                                12.48 € PAGADO
                            </span>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
                            <span style="font-size:0.8rem; color:#64748b; font-weight:700;"><i class="fas fa-sync" style="color:#0072FF; margin-right:6px;"></i> Modalidad</span>
                            <strong style="font-size:0.82rem; color:#0f172a;">Twister Individual (5 Pistas)</strong>
                        </div>
                        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:#f8fafc; border-radius:12px; border:1px solid #e2e8f0;">
                            <span style="font-size:0.8rem; color:#64748b; font-weight:700;"><i class="fas fa-crosshairs" style="color:#0072FF; margin-right:6px;"></i> Posición Asignada</span>
                            <span style="font-weight:800; font-size:0.8rem; color:#0f172a;">${pos} • Nivel 3.50</span>
                        </div>
                    </div>

                    <!-- Botón de acción -->
                    <div style="margin-top:20px; display:flex; flex-direction:column; gap:8px;">
                        <button onclick="document.getElementById('playtomic-player-info-modal').style.display='none'" 
                                style="width:100%; background:#0f172a; color:#ffffff; font-weight:900; font-size:0.85rem; padding:12px; border-radius:12px; border:none; cursor:pointer; transition:all 0.2s;">
                            ENTENDIDO • PLAZA CONFIRMADA
                        </button>
                    </div>
                </div>
            </div>
        `;
        modal.style.display = 'flex';
    };

    window.cotillearJugador = (playerId, e) => {
        if (e && typeof e.stopPropagation === 'function') {
            e.stopPropagation();
        }
        try {
            if (!playerId) return;
            if (String(playerId).includes('playtomic') || String(playerId).startsWith('pt_')) {
                if (typeof window.openPlaytomicInfoModal === 'function') {
                    window.openPlaytomicInfoModal(playerId);
                    return;
                }
            }
            const playerObj = (window._currentInscritosPlayersMap && window._currentInscritosPlayersMap[playerId]) || 
                              (window.EventsController && window.EventsController.state && window.EventsController.state.users && window.EventsController.state.users.find(u => (u.id === playerId || u.uid === playerId))) ||
                              { id: playerId, uid: playerId };
            const safeName = playerObj.name || playerObj.displayName || 'Jugador';
            const level = playerObj.level || 3.5;
            const photo = playerObj.photo_url || playerObj.photoURL || 'img/logo_somospadel.png';

            console.log("👀 [EventsController] Cotilleando perfil de:", safeName, "(ID:", playerId, ")");

            // 1. Prioridad: PadelFutCard (carta interactiva FIFA style)
            if (window.PadelFutCard && typeof window.PadelFutCard.open === 'function') {
                window.PadelFutCard.open({
                    user: {
                        id: playerId,
                        uid: playerId,
                        name: safeName,
                        level: level,
                        photo_url: photo,
                        side_preference: playerObj.side_preference || null,
                        play_preference: playerObj.play_preference || null,
                        preferred_side: playerObj.preferred_side || null,
                        position: playerObj.position || playerObj.posicion || null,
                        team_somospadel: playerObj.team_somospadel || []
                    }
                });
                return;
            }

            // 2. Fallback: PlayerView modal
            if (window.PlayerView && typeof window.PlayerView.openPlayerModal === 'function') {
                window.PlayerView.openPlayerModal(playerId);
                return;
            }

            // 3. Fallback: PlayerController
            if (window.PlayerController && typeof window.PlayerController.showPlayerProfile === 'function') {
                window.PlayerController.showPlayerProfile(playerId);
                return;
            }

            // 4. Fallback: Router navigation
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate('profile', { id: playerId });
                return;
            }
        } catch (err) {
            console.error("❌ Error en cotillearJugador:", err);
        }
    };

    // Global handler for opening direct 1-to-1 chat with a player
    window.openDirectChatWithPlayer = async (playerOrId, e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (e && typeof e.preventDefault === 'function') e.preventDefault();

        // Cerrar cualquier modal que pudiera estar activo (carta FUT, quick actions, etc.)
        const futModal = document.getElementById('padel-fut-card-modal');
        if (futModal) futModal.remove();
        const actionModal = document.getElementById('sp-player-action-modal');
        if (actionModal) actionModal.remove();

        if (!playerOrId) return;

        try {
            let player = playerOrId;
            if (typeof playerOrId === 'string') {
                const pId = playerOrId.trim();
                const futData = (window.PadelFutCard?.currentData?.userId === pId) ? window.PadelFutCard.currentData : null;
                player = futData ||
                         (window._currentInscritosPlayersMap && window._currentInscritosPlayersMap[pId]) || 
                         (window.allUsersCache && window.allUsersCache.find(u => (u.id === pId || u.uid === pId))) ||
                         (window.ChatService?._playersCache && window.ChatService._playersCache.find(p => (p.id === pId || p.uid === pId))) ||
                         (window.EventsController?.state?.users?.find?.(u => (u.id === pId || u.uid === pId))) ||
                         { id: pId, uid: pId, name: 'Jugador' };
            }

            const targetUid = player.id || player.uid || player.userId;
            const currentUser = (window.Store && typeof window.Store.getState === 'function' && window.Store.getState('currentUser')) || 
                                window.currentUser || 
                                (window.ChatView && typeof window.ChatView.getCurrentUser === 'function' && window.ChatView.getCurrentUser()) ||
                                null;
            const myUid = currentUser ? (currentUser.id || currentUser.uid) : null;

            if (targetUid && myUid && targetUid === myUid) {
                if (typeof window.alert === 'function') window.alert("¡Ese eres tú! No puedes abrir un chat privado contigo mismo.");
                else if (typeof alert === 'function') alert("¡Ese eres tú! No puedes abrir un chat privado contigo mismo.");
                return;
            }

            if (typeof window.PlayerView?.haptic === 'function') window.PlayerView.haptic(20);

            const targetUserPayload = {
                id: targetUid,
                uid: targetUid,
                name: player.name || player.displayName || 'Jugador',
                photo_url: player.photo_url || player.photoURL || player.avatar || player.photoUrl || 'img/logo_somospadel.png',
                level: player.level || player.nivel || 3.5
            };

            if (window.ChatView && typeof window.ChatView.openDirectChat === 'function') {
                await window.ChatView.openDirectChat(targetUserPayload);
            } else {
                console.warn("[openDirectChatWithPlayer] ChatView no inicializado");
                alert("El chat de SomosPadel se está cargando. Inténtalo de nuevo en unos segundos.");
            }
        } catch (err) {
            console.error("❌ Error en openDirectChatWithPlayer:", err);
        }
    };

    // Global handler for Event Weather & Radar Modal
    window.openEventWeather = (eventId) => {
        if (window.EventsController && typeof window.EventsController.openEventWeather === 'function') {
            window.EventsController.openEventWeather(eventId);
        } else if (window.EventWeatherModal && typeof window.EventWeatherModal.open === 'function') {
            window.EventWeatherModal.open(typeof eventId === 'object' ? eventId : { id: eventId });
        }
    };

    // Global handler for TV Mode
    window.openTVMode = (id, type) => {
        if (window.TVView) {
            window.TVView.load(id, type);
        } else {
            console.error("❌ TVView not loaded");
        }
    };

    // Global handlers for Cartel / Poster Lightbox Modal
    window.openPosterModal = (imageUrl, eventName, clubName) => {
        if (window.EventsController && window.EventsController.openPosterModal) {
            window.EventsController.openPosterModal(imageUrl, eventName, clubName);
        } else {
            console.warn("⚠️ EventsController not ready for openPosterModal");
        }
    };
    window.closePosterModal = () => {
        if (window.EventsController && window.EventsController.closePosterModal) {
            window.EventsController.closePosterModal();
        }
    };

    // Global handlers for Description / Info Modal
    window.openDescriptionModal = (id, type) => {
        if (window.EventsController && window.EventsController.openDescriptionModal) {
            window.EventsController.openDescriptionModal(id, type);
        } else {
            console.warn("⚠️ EventsController not ready for openDescriptionModal");
        }
    };
    window.closeDescriptionModal = () => {
        if (window.EventsController && window.EventsController.closeDescriptionModal) {
            window.EventsController.closeDescriptionModal();
        }
    };

    // Global handlers for View Modes & Card Expansion
    window.setViewMode = (mode) => {
        if (window.EventsController && window.EventsController.setViewMode) {
            window.EventsController.setViewMode(mode);
        }
    };
    window.toggleCardExpansion = (evtId, e) => {
        if (window.EventsController && window.EventsController.toggleCardExpansion) {
            window.EventsController.toggleCardExpansion(evtId, e);
        }
    };
    window.toggleAllCardsExpansion = (expandAll) => {
        if (window.EventsController && window.EventsController.toggleAllCardsExpansion) {
            window.EventsController.toggleAllCardsExpansion(expandAll);
        }
    };

    // Global Safe Handlers for Battle Ready Convocatoria & Modal
    window.applyBattleReadyVisibility = () => {};
    window.filterBattleReady = (type) => { window._battleFilter = type; };
    window.searchBattleReady = (query) => { window._battleSearchQuery = query; };
    window.closeBattleReadyModal = () => {
        const modal = document.getElementById('inscritos-modal');
        if (modal) modal.style.display = 'none';
    };
    window.toggleBattleVoiceBroadcast = () => {};
    window.setBattleDisplayMode = () => {};
    window.shareConvocatoriaBattleReady = () => {};
    window.generateConvocatoriaStory = () => {};
    window.toggleBattleReadyFullscreen = () => {};
    window.updateBattleCountdown = () => {};
    window.openInscritosModal = (id, type) => {
        if (window.EventsController && window.EventsController.showInscritosModal) {
            window.EventsController.showInscritosModal(id, type);
        } else if (window.Router) {
            window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
        }
    };

    class EventsController {
        constructor() {
            let initialAmericanas = [];
            let initialEntrenos = [];
            try {
                const cached = localStorage.getItem('sp_cached_active_events_v2');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        const now = new Date();
                        const todayStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
                        const activeParsed = parsed.filter(e => {
                            const st = (e.status || '').toLowerCase().trim();
                            if (st === 'finished' || st === 'cancelled' || st === 'finalizado') return false;
                            const d = e.normDate || e.date;
                            return !d || d >= todayStr;
                        });
                        initialAmericanas = activeParsed
                            .filter(e => e.type !== 'entreno' && !(e.name || e.title || '').toLowerCase().includes('entreno'))
                            .map(e => ({ ...e, id: e.id || e.doc_id || e.playtomic_id, type: 'americana' }));
                        initialEntrenos = activeParsed
                            .filter(e => e.type === 'entreno' || (e.name || e.title || '').toLowerCase().includes('entreno'))
                            .map(e => ({ ...e, id: e.id || e.doc_id || e.playtomic_id, type: 'entreno' }));
                    }
                }
            } catch (_) {}

            this.state = {
                activeTab: 'events',
                americanas: initialAmericanas,
                entrenos: initialEntrenos,
                users: [],
                personalMatches: [],
                loading: false,
                viewInitialized: false,
                bgInitialized: false,
                loadingResults: false,
                currentUser: (typeof window !== 'undefined' && window.currentUser) || (typeof window !== 'undefined' && window.Store ? window.Store.getState('currentUser') : null) || null,
                playerCache: {},
                filters: {
                    month: 'all',
                    category: 'all',
                    status: 'all',
                    searchQuery: '',
                    myLevel: false,
                    onlyMine: false,
                    venue: 'all',
                    format: 'all',
                    sortBy: 'newest'
                },
                archiveViewMode: (() => {
                    try { return localStorage.getItem('sp_archive_view_mode') || 'cards'; } catch(e) { return 'cards'; }
                })(),
                viewMode: (() => {
                    try { localStorage.setItem('sp_events_view_mode', 'detailed'); } catch(e) {}
                    return 'detailed';
                })(),
                expandedCards: new Set(),
                collapsedCards: new Set(),
                eventTabs: {},
                matchCache: {}, // { eventId: { matches: [], lastFetch: timestamp } }
                pendingDeepLinkTarget: null
            };
            this.unsubscribeEvents = null;
            this.unsubscribeEntrenos = null;
            this.unsubscribeUsers = null;
            this.autoStartInterval = null;
            this._onDataUpdateDebounce = null;
            this._personalMatchesDebounce = null;
            this._pollingInterval = null;
            this._isRefreshing = false;
            this._currentInscritosEventId = null;
            this._currentInscritosType = null;
            this._visibilityBound = false;
            this._forceFullRender = false;
            this._deepLinkInterval = null;
            this._isResolvingDeepLink = false;
            this._handledDeepLinkTarget = null;

            // AUTO-INIT: Start Background Services Immediately
            this.startBackgroundService();
        }

        /**
         * Cleans up all active Firebase listeners and intervals.
         * Crucial for preventing memory leaks.
         */
        destroy() {
            console.log("🧹 [EventsController] Cleaning up listeners...");
            if (this.unsubscribeEvents) this.unsubscribeEvents();
            if (this.unsubscribeEntrenos) this.unsubscribeEntrenos();
            if (this.unsubscribeUsers) this.unsubscribeUsers();
            if (this.unsubscribeMatchesA) this.unsubscribeMatchesA();
            if (this.unsubscribeMatchesB) this.unsubscribeMatchesB();
            if (this.unsubscribeEntrenosA) this.unsubscribeEntrenosA();
            if (this.unsubscribeEntrenosB) this.unsubscribeEntrenosB();
            if (this.autoStartInterval) clearInterval(this.autoStartInterval);
            if (this._onDataUpdateDebounce) clearTimeout(this._onDataUpdateDebounce);
            if (this._personalMatchesDebounce) clearTimeout(this._personalMatchesDebounce);
            if (this._deepLinkInterval) clearInterval(this._deepLinkInterval);

            this.stopAutoRefreshPolling();

            if (window.GeoService) window.GeoService.stopTracking();
            window.removeEventListener('geo_update', this._onGeoUpdate);

            if (window.OpenMatchesController) {
                window.OpenMatchesController.destroy();
            }

            this.state.bgInitialized = false;
        }

        isCurrentRouteActive() {
            if (!window.Router || !window.Router.currentRoute) return true;
            const eventsRoutes = [
                'events', 'americanas', 'finished_americanas', 'agenda_americanas',
                'help_americanas', 'fidelity_americanas', 'fidelidad', 'finished', 'agenda', 'results', 'entrenos', 'partidas_abiertas'
            ];
            return eventsRoutes.includes(window.Router.currentRoute);
        }

        onDataUpdate() {
            this.state.loading = false;
            if (this.state.pendingDeepLinkTarget) {
                this._resolveDeepLinkTarget();
            }
            if (this.state.viewInitialized && this.isCurrentRouteActive()) {
                if (this._onDataUpdateDebounce) clearTimeout(this._onDataUpdateDebounce);
                this._onDataUpdateDebounce = setTimeout(() => {
                    if (this.isCurrentRouteActive()) {
                        this.render();
                    }
                }, 50); // 50ms batch window
            }
        }

        startBackgroundService() {
            if (this.state.bgInitialized) return;
            if (!window.db || typeof window.db.collection !== 'function') {
                console.warn("⏳ [EventsController] window.db no listo aún. Reintentando suscripción en 300ms...");
                setTimeout(() => this.startBackgroundService(), 300);
                return;
            }
            console.log("🤖 [EventsController] Starting Background Automation Service (Real-time Firestore Listeners)...");
            this.state.bgInitialized = true;

            // Timeout de seguridad: NUNCA dejar la UI bloqueada en "CARGANDO AMERICANAS..." más de 2.5s
            if (!this._loadingSafetyTimeout) {
                this._loadingSafetyTimeout = setTimeout(() => {
                    if (this.state.loading) {
                        console.warn("⏱️ [EventsController] Timeout de seguridad de carga (2.5s). Desbloqueando UI...");
                        if (!this.state.americanas) this.state.americanas = [];
                        if (!this.state.entrenos) this.state.entrenos = [];
                        this.state.loading = false;
                        if (this.isCurrentRouteActive()) {
                            this.render();
                        }
                    }
                }, 2500);
            }

            // 1. Data Listeners - Use robust query with logging
            try {
                this.unsubscribeEvents = window.db.collection('americanas')
                    .onSnapshot(snap => {
                        this.state.americanas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                        try {
                            const comb = [...(this.state.americanas || []), ...(this.state.entrenos || [])];
                            if (comb.length > 0) localStorage.setItem('sp_cached_active_events_v2', JSON.stringify(comb));
                        } catch (_) {}
                        console.log(`📡 [EventsController] Real-time Americanas update: ${this.state.americanas.length} events`);
                        window.dispatchEvent(new CustomEvent('americanasUpdated', { detail: { events: this.state.americanas } }));
                        this.onDataUpdate();
                    }, err => {
                        console.error("Error loading americanas snapshot, attempting direct get:", err);
                        window.db.collection('americanas').get().then(snap => {
                            this.state.americanas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                            window.dispatchEvent(new CustomEvent('americanasUpdated', { detail: { events: this.state.americanas } }));
                            this.onDataUpdate();
                        }).catch(e => {
                            this.state.americanas = this.state.americanas || [];
                            this.onDataUpdate();
                        });
                    });

                this.unsubscribeEntrenos = window.db.collection('entrenos')
                    .onSnapshot(snap => {
                        this.state.entrenos = snap.docs.map(d => ({ id: d.id, ...d.data(), type: 'entreno' }));
                        try {
                            const comb = [...(this.state.americanas || []), ...(this.state.entrenos || [])];
                            if (comb.length > 0) localStorage.setItem('sp_cached_active_events_v2', JSON.stringify(comb));
                        } catch (_) {}
                        console.log(`📡 [EventsController] Real-time Entrenos update: ${this.state.entrenos.length} events`);
                        window.dispatchEvent(new CustomEvent('entrenosUpdated', { detail: { events: this.state.entrenos } }));
                        this.onDataUpdate();
                    }, err => {
                        console.error("Error loading entrenos snapshot, attempting direct get:", err);
                        window.db.collection('entrenos').get().then(snap => {
                            this.state.entrenos = snap.docs.map(d => ({ id: d.id, ...d.data(), type: 'entreno' }));
                            try {
                                const comb = [...(this.state.americanas || []), ...(this.state.entrenos || [])];
                                if (comb.length > 0) localStorage.setItem('sp_cached_active_events_v2', JSON.stringify(comb));
                            } catch (_) {}
                            window.dispatchEvent(new CustomEvent('entrenosUpdated', { detail: { events: this.state.entrenos } }));
                            this.onDataUpdate();
                        }).catch(e => {
                            this.state.entrenos = this.state.entrenos || [];
                            this.onDataUpdate();
                        });
                    });
            } catch (listenErr) {
                console.error("❌ [EventsController] Error iniciando listeners Firestore:", listenErr);
                this.state.bgInitialized = false;
                this.state.americanas = this.state.americanas || [];
                this.state.entrenos = this.state.entrenos || [];
                this.state.loading = false;
                this.render();
            }

            // 2. Automation Loop (Check every 120s to save quota)
            if (this.autoStartInterval) clearInterval(this.autoStartInterval);
            this.autoStartInterval = setInterval(() => {
                this.checkAutoStartEvents();
                if (window.AmericanaService?.processWaitlistTimeouts) {
                    window.AmericanaService.processWaitlistTimeouts();
                }
            }, 120000); // 2 minutes (optimized for quota)
        }

        init() {
            // Asegurar que el servicio de datos y el auto-refresh en segundo plano estén corriendo
            this.startBackgroundService();
            if (this.state.activeTab === 'events' || this.state.activeTab === 'entrenos') {
                this.startAutoRefreshPolling();
            }

            // Refresco al recuperar el foco de la app/pestaña
            if (!this._visibilityBound) {
                this._visibilityBound = true;
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') {
                        if (this.isCurrentRouteActive() && this.state.viewInitialized && (this.state.activeTab === 'events' || this.state.activeTab === 'entrenos')) {
                            console.log("👁️ [EventsController] App en primer plano: refresco automático");
                            this.refreshInstantly(null, true);
                        }
                    }
                });
            }

            if (this.state.viewInitialized) {
                this.render();
                return;
            }
            this.state.viewInitialized = true;
            console.log("🎟️ [EventsController_V6] UI Initialized.");

            this.state.currentUser = window.Store ? window.Store.getState('currentUser') : null;

            this.render();
        }

        setFilter(type, value) {
            try { window.PlayerView?.haptic?.(15); } catch (e) {}
            if (!this.state.filters) {
                this.state.filters = { month: 'all', category: 'all', status: 'all', searchQuery: '', myLevel: false, onlyMine: false, venue: 'all', format: 'all', sortBy: 'newest' };
            }
            if (type === 'myLevel' || type === 'onlyMine') {
                this.state.filters[type] = !this.state.filters[type];
                this._forceFullRender = true;
                this.render();
                return;
            }
            if (type === 'sortBy') {
                if (this.state.filters.sortBy === value) return;
                this.state.filters.sortBy = value;
                this._forceFullRender = true;
                this.render();
                return;
            }
            if (this.state.filters[type] === value) {
                // Si el usuario toca el filtro ya activo (que no sea 'all' ni 'searchQuery'), lo deselecciona alternando a 'all'
                if (type !== 'searchQuery' && value !== 'all') {
                    this.state.filters[type] = 'all';
                    this._forceFullRender = true;
                    this.render();
                    return;
                }
                return;
            }
            this.state.filters[type] = value;
            this._forceFullRender = true;
            this.render();
        }

        resetFilters() {
            try { window.PlayerView?.haptic?.(20); } catch (e) {}
            this.state.filters = { month: 'all', category: 'all', status: 'all', searchQuery: '', myLevel: false, onlyMine: false, venue: 'all', format: 'all', sortBy: 'newest' };
            this._forceFullRender = true;
            this.render();
        }

        hasActiveFilters() {
            const f = this.state.filters;
            if (!f) return false;
            return (f.month && f.month !== 'all') || 
                   (f.category && f.category !== 'all') || 
                   (f.status && f.status !== 'all') ||
                   Boolean(f.myLevel) ||
                   Boolean(f.onlyMine) ||
                   (f.venue && f.venue !== 'all') ||
                   (f.format && f.format !== 'all') ||
                   (f.searchQuery && f.searchQuery.trim() !== '');
        }

        isEventIdealForUser(evt, user = this.state.currentUser) {
            if (!evt || !user) return false;
            const userLevelVal = user.level || user.self_rate_level;
            if (!userLevelVal) return false;
            const userLvl = parseFloat(userLevelVal);
            if (isNaN(userLvl)) return false;

            let rawEventLevel = evt.level || null;
            if (!rawEventLevel && (evt.level_min || evt.level_max)) {
                rawEventLevel = evt.level_min && evt.level_max ? `${evt.level_min} - ${evt.level_max}` : (evt.level_min || evt.level_max);
            }
            if (!rawEventLevel && evt.name) {
                const matched = evt.name.match(/\b[1-7]\.[0-9]\b/);
                if (matched) rawEventLevel = matched[0];
            }
            if (!rawEventLevel) return false;

            const minLvl = evt.level_min ? parseFloat(evt.level_min) : null;
            const maxLvl = evt.level_max ? parseFloat(evt.level_max) : null;
            const singleLvl = parseFloat(rawEventLevel);

            if (minLvl !== null && maxLvl !== null && !isNaN(minLvl) && !isNaN(maxLvl)) {
                return userLvl >= minLvl - 0.25 && userLvl <= maxLvl + 0.25;
            }
            if (!isNaN(singleLvl)) {
                return Math.abs(userLvl - singleLvl) <= 0.35;
            }
            return false;
        }

        getAvailableMonths(events) {
            const months = new Set();
            (events || []).forEach(e => {
                if (!e.normDate || e.normDate === '9999-99-99') return;
                const [y, m] = e.normDate.split('-');
                if (y && m) months.add(`${y}-${m}`);
            });
            return Array.from(months).sort();
        }

        renderFilterBar(events) {
            const evList = events || [];
            const isEntrenosMode = this.state.activeTab === 'entrenos';
            const months = this.getAvailableMonths(evList);
            const currentMonth = this.state.filters.month || 'all';
            const currentCat = this.state.filters.category || 'all';
            const currentStatus = this.state.filters.status || 'all';
            const currentSearch = this.state.filters.searchQuery || '';
            const currentMyLevel = Boolean(this.state.filters.myLevel);
            const monthLabels = { '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR', '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO', '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC' };

            // Paleta temática diferenciada: Americanas (Volt) vs Entrenos (Hot Pink / Magenta)
            const accentBg = isEntrenosMode ? 'linear-gradient(135deg, #ff007f 0%, #e11d48 100%)' : '#CCFF00';
            const accentSolid = isEntrenosMode ? '#ff007f' : '#84cc16';
            const accentBorder = isEntrenosMode ? '#e11d48' : '#84cc16';
            const accentText = isEntrenosMode ? '#ffffff' : '#000000';
            const accentShadow = isEntrenosMode ? 'rgba(255, 0, 127, 0.28)' : 'rgba(132, 204, 22, 0.28)';
            const containerBorder = isEntrenosMode ? '#fbcfe8' : '#e2e8f0';
            const searchPlaceholder = isEntrenosMode
                ? 'Buscar entreno por sede, formato o nivel...'
                : 'Buscar americana por club, formato o nivel...';

            // Dynamic counts
            const totalCount = evList.length;
            const maleCount = evList.filter(e => this.getNormalizedCategory(e) === 'male').length;
            const femaleCount = evList.filter(e => this.getNormalizedCategory(e) === 'female').length;
            const mixedCount = evList.filter(e => this.getNormalizedCategory(e) === 'mixed').length;

            const liveCount = evList.filter(e => e.status === 'live').length;
            const availableCount = evList.filter(e => {
                const players = e.players || e.registeredPlayers || [];
                const maxCourts = parseInt(e.courts || e.max_courts || (e.max_players ? Math.ceil(parseInt(e.max_players) / 4) : 4));
                const maxP = parseInt(e.max_players || e.maxPlayers || (maxCourts * 4));
                return players.length < maxP;
            }).length;

            const userLevelVal = this.state.currentUser ? (this.state.currentUser.level || this.state.currentUser.self_rate_level) : null;
            const idealCount = userLevelVal ? evList.filter(e => this.isEventIdealForUser(e)).length : 0;

            const isFiltered = this.hasActiveFilters();

            return `
                <div class="filters-container" style="
                    margin: 8px 10px 14px 10px;
                    padding: 12px 14px;
                    background: #ffffff;
                    border: 1.5px solid ${containerBorder};
                    border-radius: 18px;
                    box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.05), 0 2px 6px -1px rgba(0, 0, 0, 0.03);
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    font-family: 'Outfit', sans-serif;
                ">
                    <style>
                        .filter-search-input:focus {
                            border-color: ${accentSolid} !important;
                            box-shadow: 0 0 10px ${accentShadow} !important;
                        }
                        .filter-view-pill {
                            padding: 6px 11px;
                            border-radius: 9px;
                            border: none;
                            font-weight: 900;
                            font-size: 0.65rem;
                            cursor: pointer;
                            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                            display: inline-flex;
                            align-items: center;
                            gap: 5px;
                            text-transform: uppercase;
                            letter-spacing: 0.3px;
                        }
                        .filter-cat-btn {
                            flex: 1;
                            min-width: 68px;
                            white-space: nowrap;
                            padding: 8px 6px;
                            border-radius: 11px;
                            font-size: 0.68rem;
                            font-weight: 900;
                            letter-spacing: 0.3px;
                            text-transform: uppercase;
                            cursor: pointer;
                            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            gap: 4px;
                        }
                        .filter-quick-chip {
                            white-space: nowrap;
                            padding: 5px 12px;
                            border-radius: 10px;
                            font-size: 0.65rem;
                            font-weight: 900;
                            cursor: pointer;
                            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                            display: inline-flex;
                            align-items: center;
                            gap: 5px;
                        }
                        @media (max-width: 480px) {
                            .cat-label-full { display: none; }
                            .cat-label-short { display: inline; }
                            .view-label-full { display: none; }
                            .view-label-short { display: inline; }
                        }
                        @media (min-width: 481px) {
                            .cat-label-full { display: inline; }
                            .cat-label-short { display: none; }
                            .view-label-full { display: inline; }
                            .view-label-short { display: none; }
                        }
                    </style>

                    <!-- ROW 1: LIVE SEARCH & COMPACT VIEW TOGGLE -->
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <!-- Search Bar -->
                        <div style="position: relative; flex: 1; min-width: 0;">
                            <i class="fas fa-search" style="position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: ${isEntrenosMode ? '#e11d48' : '#64748b'}; font-size: 0.78rem;"></i>
                            <input type="text" 
                                   id="events-live-search-input"
                                   class="filter-search-input"
                                   placeholder="${searchPlaceholder}" 
                                   value="${currentSearch.replace(/"/g, '&quot;')}"
                                   oninput="window.EventsController.onSearchInput(this.value)"
                                   style="width: 100%; box-sizing: border-box; background: ${isEntrenosMode ? '#fff1f2' : '#f8fafc'}; border: 1.5px solid ${currentSearch ? accentSolid : (isEntrenosMode ? '#fecdd3' : '#e2e8f0')}; border-radius: 12px; padding: 8px 34px 8px 34px; color: #0f172a; font-size: 0.74rem; font-weight: 800; font-family: 'Outfit', sans-serif; outline: none; transition: border-color 0.2s, box-shadow 0.2s;"
                                   onfocus="this.style.borderColor='${accentSolid}'; this.style.boxShadow='0 0 10px ${accentShadow}';"
                                   onblur="if(!this.value) { this.style.borderColor='${isEntrenosMode ? '#fecdd3' : '#e2e8f0'}'; this.style.boxShadow='none'; }">
                            ${currentSearch ? `
                                <button type="button"
                                        onclick="window.EventsController.setFilter('searchQuery', '')" 
                                        title="Borrar búsqueda"
                                        style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: transparent; border: none; color: #64748b; cursor: pointer; font-size: 0.85rem; padding: 4px; display: flex; align-items: center;"
                                        onmouseover="this.style.color='#0f172a';"
                                        onmouseout="this.style.color='#64748b';">
                                    <i class="fas fa-times-circle"></i>
                                </button>
                            ` : ''}
                        </div>

                        <!-- View Toggle: Completa vs Minimizada -->
                        <div style="background: ${isEntrenosMode ? '#fff1f2' : '#f1f5f9'}; border: 1.5px solid ${isEntrenosMode ? '#fecdd3' : '#e2e8f0'}; border-radius: 12px; padding: 2px; display: inline-flex; align-items: center; gap: 2px; flex-shrink: 0;">
                            <button type="button" 
                                    class="filter-view-pill"
                                    onclick="window.EventsController.setViewMode('detailed')" 
                                    title="Vista Completa"
                                    style="${this.state.viewMode === 'detailed' ? `background: ${accentBg}; color: ${accentText}; border: 1px solid ${accentBorder}; box-shadow: 0 2px 8px ${accentShadow};` : 'background: transparent; color: #64748b; border: 1px solid transparent;'}">
                                <i class="fas fa-th-large" style="font-size: 0.72rem;"></i>
                                <span class="view-label-full">${isEntrenosMode ? 'SESIÓN' : 'COMPLETA'}</span>
                                <span class="view-label-short">CARD</span>
                            </button>
                            <button type="button" 
                                    class="filter-view-pill"
                                    onclick="window.EventsController.setViewMode('compact')" 
                                    title="Vista Minimizada (Lista rápida)"
                                    style="${this.state.viewMode === 'compact' ? `background: ${accentBg}; color: ${accentText}; border: 1px solid ${accentBorder}; box-shadow: 0 2px 8px ${accentShadow};` : 'background: transparent; color: #64748b; border: 1px solid transparent;'}">
                                <i class="fas fa-bars" style="font-size: 0.72rem;"></i>
                                <span class="view-label-full">LISTA</span>
                                <span class="view-label-short">LISTA</span>
                            </button>
                        </div>
                    </div>

                    <!-- ROW 2: CATEGORY SEGMENTED TABS -->
                    <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
                        <button type="button"
                                class="filter-cat-btn"
                                onclick="window.EventsController.setFilter('category', 'all')" 
                                style="border: 1.5px solid ${currentCat === 'all' ? accentBorder : '#e2e8f0'}; ${currentCat === 'all' ? `background: ${accentBg}; color: ${accentText}; box-shadow: 0 2px 8px ${accentShadow};` : 'background: #f8fafc; color: #475569;'}">
                            <span>TODAS</span>
                            <span style="font-size: 0.6rem; opacity: 0.85; font-weight: 950;">(${totalCount})</span>
                        </button>
                        <button type="button"
                                class="filter-cat-btn"
                                onclick="window.EventsController.setFilter('category', 'male')" 
                                style="border: 1.5px solid ${currentCat === 'male' ? '#0284c7' : '#bae6fd'}; ${currentCat === 'male' ? 'background: #0284c7; color: #fff; box-shadow: 0 2px 8px rgba(2,132,199,0.3);' : 'background: #f0f9ff; color: #0369a1;'}">
                            <i class="fas fa-mars" style="color: ${currentCat === 'male' ? '#fff' : '#0284c7'}; font-size: 0.68rem;"></i>
                            <span class="cat-label-full">MASCULINO</span>
                            <span class="cat-label-short">MASC</span>
                            <span style="font-size: 0.6rem; opacity: 0.85; font-weight: 950;">(${maleCount})</span>
                        </button>
                        <button type="button"
                                class="filter-cat-btn"
                                onclick="window.EventsController.setFilter('category', 'female')" 
                                style="border: 1.5px solid ${currentCat === 'female' ? '#db2777' : '#fbcfe8'}; ${currentCat === 'female' ? 'background: #db2777; color: #fff; box-shadow: 0 2px 8px rgba(219,39,119,0.3);' : 'background: #fdf2f8; color: #be185d;'}">
                            <i class="fas fa-venus" style="color: ${currentCat === 'female' ? '#fff' : '#db2777'}; font-size: 0.68rem;"></i>
                            <span class="cat-label-full">FEMENINO</span>
                            <span class="cat-label-short">FEM</span>
                            <span style="font-size: 0.6rem; opacity: 0.85; font-weight: 950;">(${femaleCount})</span>
                        </button>
                        <button type="button"
                                class="filter-cat-btn"
                                onclick="window.EventsController.setFilter('category', 'mixed')" 
                                style="border: 1.5px solid ${currentCat === 'mixed' ? '#d97706' : '#fde68a'}; ${currentCat === 'mixed' ? 'background: #f59e0b; color: #000; box-shadow: 0 2px 8px rgba(217,119,6,0.3);' : 'background: #fffbeb; color: #b45309;'}">
                            <i class="fas fa-venus-mars" style="color: ${currentCat === 'mixed' ? '#000' : '#d97706'}; font-size: 0.68rem;"></i>
                            <span class="cat-label-full">MIXTA</span>
                            <span class="cat-label-short">MIX</span>
                            <span style="font-size: 0.6rem; opacity: 0.85; font-weight: 950;">(${mixedCount})</span>
                        </button>
                    </div>

                    <!-- ROW 3: QUICK CHIPS (Para mi nivel, Disponibilidad, En Juego, Meses, Limpiar) -->
                    <div style="display: flex; align-items: center; gap: 6px; overflow-x: auto; padding-bottom: 2px; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
                        <!-- Para mi nivel Toggle -->
                        ${userLevelVal ? `
                            <button type="button"
                                    class="filter-quick-chip"
                                    onclick="window.EventsController.setFilter('myLevel', true)" 
                                    title="Filtrar eventos recomendados para tu nivel (${userLevelVal})"
                                    style="border: 1.5px solid ${currentMyLevel ? '#ca8a04' : '#fde047'}; ${currentMyLevel ? 'background: linear-gradient(135deg, #facc15 0%, #eab308 100%); color: #0f172a; box-shadow: 0 2px 8px rgba(234,179,8,0.35);' : 'background: #fefce8; color: #a16207;'}">
                                <i class="fas fa-star" style="font-size: 0.62rem; color: ${currentMyLevel ? '#0f172a' : '#eab308'};"></i>
                                <span>PARA MI NIVEL (${idealCount})</span>
                            </button>
                        ` : ''}

                        <!-- Con Plazas Toggle -->
                        <button type="button"
                                class="filter-quick-chip"
                                onclick="window.EventsController.setFilter('status', '${currentStatus === 'available' ? 'all' : 'available'}')" 
                                title="${currentStatus === 'available' ? 'Mostrar todos los eventos' : 'Filtrar solo con plazas libres'}"
                                style="border: 1.5px solid ${currentStatus === 'available' ? '#16a34a' : '#bbf7d0'}; ${currentStatus === 'available' ? 'background: #16a34a; color: #fff; box-shadow: 0 2px 8px rgba(22,163,74,0.3);' : 'background: #f0fdf4; color: #15803d;'}">
                            <i class="fas ${currentStatus === 'available' ? 'fa-check-circle' : 'fa-user-plus'}" style="font-size: 0.65rem; color: ${currentStatus === 'available' ? '#fff' : '#16a34a'};"></i>
                            <span>CON PLAZAS (${availableCount})</span>
                        </button>

                        <!-- En Juego Live Pill -->
                        ${liveCount > 0 ? `
                            <button type="button"
                                    class="filter-quick-chip"
                                    onclick="window.EventsController.setFilter('status', '${currentStatus === 'live' ? 'all' : 'live'}')" 
                                    title="Filtrar eventos en directo"
                                    style="border: 1.5px solid ${currentStatus === 'live' ? '#dc2626' : '#fecaca'}; ${currentStatus === 'live' ? 'background: #dc2626; color: #fff; box-shadow: 0 2px 8px rgba(220,38,38,0.3);' : 'background: #fef2f2; color: #b91c1c;'}">
                                <i class="fas fa-broadcast-tower" style="font-size: 0.65rem; color: ${currentStatus === 'live' ? '#fff' : '#dc2626'}; animation: pulse 1.5s infinite;"></i>
                                <span>EN JUEGO (${liveCount})</span>
                            </button>
                        ` : ''}

                        <!-- Meses (Only when > 1 month available) -->
                        ${months.length > 1 ? months.map(m => {
                            const [year, month] = m.split('-');
                            const label = `${monthLabels[month] || month} '${year.slice(2)}`;
                            const countInMonth = evList.filter(e => e.normDate && e.normDate.startsWith(m)).length;
                            const isActive = currentMonth === m;
                            return `
                                <button type="button"
                                        class="filter-quick-chip"
                                        onclick="window.EventsController.setFilter('month', '${isActive ? 'all' : m}')" 
                                        title="${isActive ? 'Quitar filtro de mes' : `Filtrar por ${label}`}"
                                        style="border: 1.5px solid ${isActive ? accentBorder : '#e2e8f0'}; ${isActive ? `background: ${accentBg}; color: ${accentText}; box-shadow: 0 2px 8px ${accentShadow};` : 'background: #f8fafc; color: #334155;'}">
                                    <i class="far fa-calendar-alt" style="font-size: 0.6rem; color: ${isActive ? accentText : accentSolid};"></i>
                                    <span>${label} (${countInMonth})</span>
                                    ${isActive ? `<i class="fas fa-times" style="font-size: 0.55rem; margin-left: 2px;"></i>` : ''}
                                </button>
                            `;
                        }).join('') : ''}

                        <!-- Reset / Limpiar Button -->
                        ${isFiltered ? `
                            <button type="button"
                                    class="filter-quick-chip"
                                    onclick="window.EventsController.resetFilters()"
                                    title="Quitar todos los filtros"
                                    style="margin-left: auto; border: 1.5px solid #fca5a5; background: #fef2f2; color: #dc2626;"
                                    onmouseover="this.style.background='#dc2626'; this.style.color='#ffffff';"
                                    onmouseout="this.style.background='#fef2f2'; this.style.color='#dc2626';">
                                <i class="fas fa-rotate-left" style="font-size: 0.6rem;"></i>
                                <span>LIMPIAR</span>
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        setViewMode(mode) {
            try { window.PlayerView?.haptic?.(20); } catch (e) {}
            if (this.state.viewMode === mode) return;
            this.state.viewMode = mode;
            try { localStorage.setItem('sp_events_view_mode', mode); } catch (e) {}
            if (this.state.expandedCards) this.state.expandedCards.clear();
            if (this.state.collapsedCards) this.state.collapsedCards.clear();
            // Forzar re-render completo: el "smart patching" solo actualiza datos y no cambia Card <-> Lista
            this._forceFullRender = true;
            this.render();
        }

        setArchiveViewMode(mode) {
            try { window.PlayerView?.haptic?.(18); } catch (e) {}
            const normalized = mode === 'list' ? 'list' : 'cards';
            if (this.state.archiveViewMode === normalized) return;
            this.state.archiveViewMode = normalized;
            try { localStorage.setItem('sp_archive_view_mode', normalized); } catch (e) {}
            this._forceFullRender = true;
            this.render();
        }

        escapeAttr(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        // Búsqueda en vivo con debounce: evita re-render por cada tecla y conserva foco/cursor
        onSearchInput(value) {
            this.state.filters = this.state.filters || { month: 'all', category: 'all', status: 'all', searchQuery: '' };
            this.state.filters.searchQuery = value || '';
            clearTimeout(this._searchDebounce);
            this._searchDebounce = setTimeout(async () => {
                this._forceFullRender = true;
                await this.render();
                const restore = () => {
                    const input = document.getElementById('events-live-search-input');
                    if (input) {
                        input.focus();
                        const len = input.value.length;
                        try { input.setSelectionRange(len, len); } catch (e) {}
                    }
                };
                restore();
                setTimeout(restore, 60);
            }, 220);
        }

        // Normaliza texto: minúsculas y sin acentos
        normalizeSearchText(str) {
            return (str || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
        }

        toggleCardExpansion(evtId, event) {
            if (event) {
                event.stopPropagation();
            }
            try { window.PlayerView?.haptic?.(15); } catch (e) {}
            if (!this.state.expandedCards) this.state.expandedCards = new Set();
            if (!this.state.collapsedCards) this.state.collapsedCards = new Set();

            const isCurrentlyExpanded = this.isCardExpanded(evtId);
            if (this.state.viewMode === 'compact') {
                if (isCurrentlyExpanded) {
                    this.state.expandedCards.delete(evtId);
                } else {
                    this.state.expandedCards.add(evtId);
                }
            } else {
                if (isCurrentlyExpanded) {
                    this.state.collapsedCards.add(evtId);
                } else {
                    this.state.collapsedCards.delete(evtId);
                }
            }

            // Quick in-place update if card DOM is present
            const cardEl = document.getElementById(`event-card-${evtId}`);
            if (cardEl) {
                const allSorted = this.getAllSortedEvents();
                const evt = allSorted.find(e => e.id === evtId);
                if (evt) {
                    const temp = document.createElement('div');
                    temp.innerHTML = this.renderCard(evt, this.isEventFinished(evt));
                    const newEl = temp.firstElementChild;
                    if (newEl) {
                        cardEl.replaceWith(newEl);
                        return;
                    }
                }
            }
            this.render();
        }

        toggleAllCardsExpansion(expandAll) {
            try { window.PlayerView?.haptic?.(25); } catch (e) {}
            if (!this.state.expandedCards) this.state.expandedCards = new Set();
            if (!this.state.collapsedCards) this.state.collapsedCards = new Set();

            if (expandAll) {
                this.state.viewMode = 'detailed';
                this.state.collapsedCards.clear();
            } else {
                this.state.viewMode = 'compact';
                this.state.expandedCards.clear();
            }
            try { localStorage.setItem('sp_events_view_mode', this.state.viewMode); } catch (e) {}
            this.render();
        }

        isCardExpanded(evtId) {
            if (this.state.viewMode === 'compact') {
                return this.state.expandedCards ? this.state.expandedCards.has(evtId) : false;
            } else {
                return this.state.collapsedCards ? !this.state.collapsedCards.has(evtId) : true;
            }
        }

        getNormalizedCategory(evt) {
            const rawCat = (evt?.category || evt?.categoria || '').toLowerCase().trim();
            const rawGender = (evt?.gender || evt?.gender_type || evt?.sex || '').toLowerCase().trim();
            const rawName = (evt?.name || evt?.title || '').toLowerCase().trim();
            const combined = `${rawCat} ${rawGender} ${rawName}`;

            if (
                ['female', 'femenina', 'femenino', 'chicas', 'mujeres', 'f'].includes(rawCat) ||
                ['female', 'femenina', 'femenino', 'chicas', 'mujeres', 'f'].includes(rawGender) ||
                combined.includes('femenin') ||
                combined.includes('chicas') ||
                combined.includes('mujeres') ||
                rawCat.includes('fem') ||
                rawGender.includes('fem')
            ) {
                return 'female';
            }
            if (
                ['mixed', 'mixto', 'mixta', 'mix'].includes(rawCat) ||
                ['mixed', 'mixto', 'mixta', 'mix'].includes(rawGender) ||
                combined.includes('mixt') ||
                combined.includes('mix')
            ) {
                return 'mixed';
            }
            if (
                ['male', 'masculino', 'masculina', 'chicos', 'hombres', 'm'].includes(rawCat) ||
                ['male', 'masculino', 'masculina', 'chicos', 'hombres', 'm'].includes(rawGender) ||
                combined.includes('masculin') ||
                combined.includes('chicos') ||
                combined.includes('hombres') ||
                rawCat.includes('masc') ||
                rawGender.includes('masc')
            ) {
                return 'male';
            }
            if (rawCat === 'open' || rawCat === 'abierta' || rawCat === 'abierto' || combined.includes('open') || combined.includes('abiert')) {
                return 'open';
            }
            return 'male';
        }

        checkGenderEligibility(evt, user) {
            if (!user) {
                return { eligible: true, isChico: false, isChica: false, catType: 'open' };
            }

            const isAdmin = user.role === 'admin' || user.role === 'super_admin' || user.role === 'admin_player';
            const userGender = (user.gender || '').toLowerCase().trim();
            const isChico = ['m', 'chico', 'male', 'masculino', 'hombre', 'boy'].includes(userGender);
            const isChica = ['f', 'chica', 'female', 'femenina', 'femenino', 'mujer', 'girl'].includes(userGender);

            const catType = this.getNormalizedCategory(evt);

            if (isAdmin) {
                return { eligible: true, isChico, isChica, catType, isAdmin: true };
            }

            if (catType === 'male') {
                if (!isChico) {
                    return {
                        eligible: false,
                        mismatchCase: 'male',
                        title: '⛔ CATEGORÍA MASCULINA',
                        message: isChica
                            ? 'Este evento es exclusivo para chicos. Como chica, solo puedes jugar en categoría Femenina o Mixta.'
                            : 'Debes tener definido tu género (chico/chica) en tu perfil para apuntarte a este evento masculino.',
                        buttonLabel: 'SOLO CHICOS',
                        isChico, isChica, catType
                    };
                }
            } else if (catType === 'female') {
                if (!isChica) {
                    return {
                        eligible: false,
                        mismatchCase: 'female',
                        title: '⛔ CATEGORÍA FEMENINA',
                        message: isChico
                            ? 'Este evento es exclusivo para chicas. Como chico, solo puedes jugar en categoría Masculina o Mixta.'
                            : 'Debes tener definido tu género (chico/chica) en tu perfil para apuntarte a este evento femenino.',
                        buttonLabel: 'SOLO CHICAS',
                        isChico, isChica, catType
                    };
                }
            } else if (catType === 'mixed') {
                if (!isChico && !isChica) {
                    return {
                        eligible: false,
                        mismatchCase: 'mixed_no_gender',
                        title: '⚠️ GÉNERO NO DEFINIDO',
                        message: 'Por favor, define tu género en tu perfil antes de inscribirte a este evento mixto.',
                        buttonLabel: 'DEFINIR GÉNERO',
                        isChico, isChica, catType
                    };
                }
            }

            return { eligible: true, isChico, isChica, catType };
        }

        getTodayStr() {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        }

        _isEntrenoEvt(evt) {
            if (!evt) return false;
            if (window.EventService && typeof window.EventService.isEntrenoEvent === 'function') {
                return window.EventService.isEntrenoEvent(evt);
            }
            if (evt.isEntreno === true) return true;
            const t = String(evt.type || '').toLowerCase().trim();
            if (t === 'entreno') return true;
            if (t === 'americana') return false;
            const name = String(evt.name || evt.title || evt.eventName || '').toLowerCase();
            const format = String(evt.pair_mode || evt.format || evt.mode || '').toLowerCase();
            return name.includes('entreno') || name.includes('entrenamiento') || name.includes('pozo') || name.includes('clase') || format.includes('entreno') || format.includes('pozo');
        }

        getEffectiveEventEndTime(evt, precomputedTimes = null) {
            if (!evt) return null;
            if (window.EventService && typeof window.EventService.getEffectiveEndTime === 'function') {
                return window.EventService.getEffectiveEndTime(evt, precomputedTimes);
            }
            const times = precomputedTimes || this.getEventTimes(evt.date, evt.time, evt.time_end || evt.timeEnd);
            if (!times || !times.end) return null;
            const graceMinutes = this._isEntrenoEvt(evt) ? 30 : 0;
            let effectiveEnd = new Date(times.end.getTime() + graceMinutes * 60 * 1000);
            if (evt.reopened_until) {
                const reopenedUntil = new Date(evt.reopened_until);
                if (!isNaN(reopenedUntil.getTime()) && reopenedUntil > effectiveEnd) {
                    effectiveEnd = reopenedUntil;
                }
            }
            return effectiveEnd;
        }

        isEventFinished(evt) {
            if (!evt) return false;
            const todayStr = this.getTodayStr();

            // 1. Estado explícito de finalizado o cancelado
            const st = (evt.status || '').toLowerCase().trim();
            if (st === 'finished' || st === 'finalizado' || st === 'completed' || st === 'cancelled') return true;

            const now = new Date();
            if (evt.reopened_until) {
                const reopenedUntil = new Date(evt.reopened_until);
                if (!isNaN(reopenedUntil.getTime()) && now < reopenedUntil) return false;
            }

            // 2. Comprobación por horarios (incluye +30 min de margen activo en entrenos para apuntar resultados)
            const times = this.getEventTimes(evt.date, evt.time, evt.time_end || evt.timeEnd);
            if (times) {
                const effectiveEnd = this.getEffectiveEventEndTime(evt, times);
                if (effectiveEnd && now >= effectiveEnd) return true;
                return false;
            }

            // 3. Fallback directo por fecha si no hay horario parseable
            const dateStr = evt.normDate || evt.date || '';
            let norm = dateStr;
            if (norm && norm.includes('/')) {
                const parts = norm.split('/').map(p => p.trim());
                if (parts.length >= 2) {
                    const d = parts[0].padStart(2, '0');
                    const m = parts[1].padStart(2, '0');
                    const y = parts[2] ? (parts[2].length === 2 ? '20' + parts[2] : parts[2]) : String(new Date().getFullYear());
                    norm = `${y}-${m}-${d}`;
                }
            }
            if (norm && norm < todayStr) return true;

            return false;
        }

        getAllSortedEvents() {
            const normalize = (d) => {
                if (window.EventService && typeof window.EventService.normalizeDate === 'function') {
                    return window.EventService.normalizeDate(d);
                }
                if (!d) return '9999-99-99';
                if (d.includes('/')) {
                    const parts = d.split('/').map(p => p.trim());
                    if (parts.length >= 2) {
                        const day = parts[0].padStart(2, '0');
                        const month = parts[1].padStart(2, '0');
                        const year = parts[2] ? (parts[2].length === 2 ? '20' + parts[2] : parts[2]) : String(new Date().getFullYear());
                        return `${year}-${month}-${day}`;
                    }
                }
                return d;
            };

            const isEntrenoDoc = (e) => {
                if (!e) return false;
                const t = (e.type || '').toLowerCase().trim();
                if (t === 'entreno') return true;
                const name = (e.name || e.title || e.eventName || '').toLowerCase();
                const format = (e.pair_mode || e.format || e.mode || '').toLowerCase();
                return name.includes('entreno') || name.includes('entrenamiento') || name.includes('pozo') || name.includes('clase') || format.includes('entreno') || format.includes('pozo');
            };

            // 🎾 FILTRO ESTRICTO OFICIAL SOMOSPADEL BARCELONA:
            // 1) NEW Play Padel Pro Hospitalet -> Organizador: somospadel barcelona (somospadeleugestion@gmail.com)
            // 2) Barcelona Pádel El Prat -> Organizador: eduard bainad puig (para somospadel barcelona)
            // * EXCLUSIÓN ESTRICTA: NO poner americanas que no son de Somos Padel Barcelona ni de otros organizadores/marcas externas.
            let deletedPlaytomicSet = new Set();
            try {
                const rawDel = localStorage.getItem('sp_deleted_playtomic_ids');
                if (rawDel) {
                    const parsedDel = JSON.parse(rawDel);
                    if (Array.isArray(parsedDel)) {
                        deletedPlaytomicSet = new Set(parsedDel.map(x => String(x).toLowerCase()));
                    }
                }
            } catch (_) {}

            const isSomosPadelAmericana = (e) => {
                if (!e || e.is_deleted === true) return false;
                const eid = String(e.id || e.doc_id || '').toLowerCase();
                const ept = String(e.playtomic_id || '').toLowerCase();
                if (eid && deletedPlaytomicSet.has(eid)) return false;
                if (ept && (deletedPlaytomicSet.has(ept) || deletedPlaytomicSet.has(`pt_${ept.slice(0, 8)}`))) return false;

                const name = (e.name || e.title || e.eventName || '').toLowerCase();
                const loc = (e.location || e.sede || e.club || '').toLowerCase();
                const org = (e.organizer || e.organizer_name || e.created_by || '').toLowerCase();
                const desc = (e.description || '').toLowerCase();

                // 1. Exclusión estricta de marcas y promotores ajenos (Crazyxpadel, Jaleo, Vibra, Siux, etc.)
                const forbidden = [
                    'crazyxpadel', 'crazy', 'jaleo', 'vibra', 'breakfast', 'saturday padel',
                    'siux', 'grx', 'xpadelclass', 'xavi perea', 'revolution', 'beerpoint', 'mahou'
                ];
                if (forbidden.some(b => name.includes(b) || org.includes(b) || desc.includes(b))) {
                    return false;
                }

                // 2. Club 1: NEW Play Padel Pro Hospitalet
                // Organizador: somospadel barcelona (somospadeleugestion@gmail.com)
                const isNewPlay = loc.includes('new play') || loc.includes('play padel pro') || loc.includes('hospitalet');
                if (isNewPlay) {
                    const isSomosPadelOrg = org.includes('somospadel') || org.includes('somos padel') || org.includes('somos pádel') || org.includes('somospadeleugestion');
                    const isSomosPadelName = name.includes('somospadel') || name.includes('somos padel') || name.includes('somos pádel') || name.includes('americana mañanas') || name.includes('sabado party') || name.includes('americana sunday') || name.includes('americana domingo') || name.includes('halloween');
                    if (isSomosPadelOrg || isSomosPadelName) return true;
                    if (!e.is_external && (!org || org.includes('somospadel') || org.includes('bcn'))) return true;
                    return false;
                }

                // 3. Club 2: Barcelona Pádel El Prat
                // Organizador: eduard bainad puig (para Somos Padel Barcelona) o somospadel barcelona
                const isElPrat = loc.includes('prat') || name.includes('prat');
                if (isElPrat) {
                    const isEduardBainad = org.includes('eduard bainad') || org.includes('bainad');
                    const isSomosPadelOrg = org.includes('somospadel') || org.includes('somos padel') || org.includes('somos pádel') || org.includes('alex');
                    const isSomosPadelName = name.includes('somospadel') || name.includes('somos padel') || name.includes('somos pádel');
                    if (isEduardBainad && (isSomosPadelName || isSomosPadelOrg || desc.includes('somospadel') || desc.includes('somos padel') || desc.includes('somos pádel'))) {
                        return true;
                    }
                    if (isSomosPadelOrg || isSomosPadelName) return true;
                    if (!e.is_external && (!org || org.includes('somospadel') || org.includes('alex'))) return true;
                    return false;
                }

                // 4. Cualquier otra sede / evento
                if (org.includes('somospadel') || org.includes('somos padel') || org.includes('somos pádel') || name.includes('somospadel') || name.includes('somos padel') || name.includes('somos pádel')) {
                    return true;
                }
                if (!e.is_external && (!org || org.includes('somospadel') || org.includes('bcn'))) {
                    return true;
                }

                return false;
            };

            const allAms = (this.state.americanas || [])
                .map(e => ({
                    ...e,
                    type: isEntrenoDoc(e) ? 'entreno' : 'americana',
                    normDate: normalize(e.date)
                }))
                .filter(e => {
                    if (e.type === 'entreno') return true;
                    return isSomosPadelAmericana(e);
                });

            const allEnts = (this.state.entrenos || []).map(e => ({
                ...e,
                type: 'entreno',
                normDate: normalize(e.date)
            }));

            // Deduplicación resiliente por ID para evitar colisiones entre colecciones
            const seenIds = new Set();
            const all = [];
            for (const ev of [...allEnts, ...allAms]) {
                const uid = ev.id || ev._id;
                if (uid) {
                    if (seenIds.has(uid)) continue;
                    seenIds.add(uid);
                }
                all.push(ev);
            }

            return all.sort((a, b) => {
                if (a.normDate === b.normDate) return (a.time || '').localeCompare(b.time || '');
                return (a.normDate || '').localeCompare(b.normDate || '');
            });
        }

        _parseDate(dateStr, timeStr, timeEndStr) {
            if (window.EventService && typeof window.EventService.getEventTimes === 'function') {
                return window.EventService.getEventTimes(dateStr, timeStr, timeEndStr);
            }
            if (!dateStr) return null;
            try {
                let dateBase = dateStr;
                if (dateStr.includes('/')) {
                    const parts = dateStr.split('/').map(p => p.trim());
                    if (parts.length >= 2) {
                        const d = parts[0].padStart(2, '0');
                        const m = parts[1].padStart(2, '0');
                        const y = parts[2] ? (parts[2].length === 2 ? '20' + parts[2] : parts[2]) : String(new Date().getFullYear());
                        dateBase = `${y}-${m}-${d}`;
                    }
                }

                const rawTime = (timeStr || '').split('-')[0].replace(/[^\d:]/g, '').trim() || '10:00';
                const start = new Date(`${dateBase}T${rawTime.includes(':') ? rawTime : rawTime + ':00'}:00`);

                let end;
                if (timeEndStr) {
                    const rawEnd = timeEndStr.replace(/[^\d:]/g, '').trim();
                    end = new Date(`${dateBase}T${rawEnd.includes(':') ? rawEnd : rawEnd + ':00'}:00`);
                } else if (timeStr && timeStr.includes('-')) {
                    const rawEnd = timeStr.split('-')[1].replace(/[^\d:]/g, '').trim();
                    end = new Date(`${dateBase}T${rawEnd.includes(':') ? rawEnd : rawEnd + ':00'}:00`);
                } else {
                    end = new Date(start.getTime() + 105 * 60000);
                }

                return { start, end, normDate: dateBase };
            } catch (e) {
                console.error("Error parsing date:", dateStr, timeStr, e);
                return null;
            }
        }

        hasEventStarted(dateStr, timeStr, timeEndStr) {
            const times = this._parseDate(dateStr, timeStr, timeEndStr);
            return times ? new Date() >= times.start : false;
        }

        getEventTimes(dateStr, timeStr, timeEndStr) {
            return this._parseDate(dateStr, timeStr, timeEndStr);
        }

        formatEventTime(evt) {
            if (!evt) return '10:00';
            const rawTime = (evt.time || '').trim();
            const rawTimeEnd = (evt.time_end || evt.timeEnd || '').trim();

            if (rawTime.includes('-')) {
                return rawTime;
            }
            if (rawTime.toLowerCase().includes(' a ')) {
                const parts = rawTime.toLowerCase().split(' a ').map(s => s.trim());
                return parts.length >= 2 ? `${parts[0]} - ${parts[1]}` : rawTime;
            }
            if (rawTime && rawTimeEnd) {
                return `${rawTime} - ${rawTimeEnd}`;
            }
            if (rawTime) {
                const times = this.getEventTimes(evt.date, rawTime, rawTimeEnd);
                if (times && times.end) {
                    const pad = n => String(n).padStart(2, '0');
                    return `${rawTime} - ${pad(times.end.getHours())}:${pad(times.end.getMinutes())}`;
                }
                return rawTime;
            }
            return '10:00';
        }

        /**
         * Formatea fechas tipo DD/MM dentro del nombre del evento (ej. "ENTRENO MASCULINO 13/12" -> "ENTRENO MASCULINO 13 DIC")
         * para evitar confusiones visuales con el contador de plazas (ej. 12/12 inscritos).
         */
        formatEventName(rawName, evt = null) {
            if (!rawName) return '';
            const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            let evtDay = null;
            let evtMonth = null;
            if (evt && evt.date) {
                const iso = String(evt.date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
                if (iso) {
                    evtMonth = parseInt(iso[2], 10);
                    evtDay = parseInt(iso[3], 10);
                }
            }
            return String(rawName).replace(/(^|[^\d.])(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])(?:\/(\d{2,4}))?(?![\d.])/g, (match, prefix, dayStr, monthStr, yearStr) => {
                const dNum = parseInt(dayStr, 10);
                const mNum = parseInt(monthStr, 10);
                const matchesEventDate = (evtDay !== null && evtMonth !== null && dNum === evtDay && mNum === evtMonth);
                const looksLikeDate = monthStr.length === 2 || dayStr.length === 2 || Boolean(yearStr) || matchesEventDate;
                if (looksLikeDate && mNum >= 1 && mNum <= 12) {
                    return `${prefix}${dNum} ${months[mNum - 1]}`;
                }
                return match;
            });
        }

        checkAutoStartEvents() {
            if (!this.state.americanas || !this.state.entrenos) return;
            const allEvents = [
                ...this.state.americanas.map(e => ({ ...e, type: 'americana' })),
                ...this.state.entrenos.map(e => ({ ...e, type: 'entreno' }))
            ];

            const now = new Date();
            const todayStr = this.getTodayStr();

            allEvents.forEach(evt => {
                const times = this.getEventTimes(evt.date, evt.time, evt.time_end || evt.timeEnd);
                if (!times) return;
                const effectiveEnd = this.getEffectiveEventEndTime(evt, times) || times.end;

                const players = evt.players || evt.registeredPlayers || [];
                const defaultCourts = evt.name && evt.name.toUpperCase().includes('TWISTER') ? 3 : 4;
                const maxCourts = parseInt(evt.max_courts || evt.courts || defaultCourts);
                const requiredPlayers = maxCourts * 4;
                const isFull = players.length >= requiredPlayers;

                // 1. OPEN -> PAIRING (3h antes si está lleno)
                if (evt.status === 'open' && isFull) {
                    const diffMs = times.start - now;
                    const diffHours = diffMs / (1000 * 60 * 60);

                    if (diffHours <= 3 && diffHours > 0) {
                        console.log(`⏰ [AutoAutomation] OPEN -> PAIRING (3h trigger): ${evt.name}`);
                        if (window.EventService && window.AmericanaService) {
                            window.EventService.updateEvent(evt.type, evt.id, { status: 'pairing' })
                                .then(() => window.AmericanaService.generateFirstRoundMatches(evt.id, evt.type))
                                .catch(e => console.error(e));
                        }
                    }
                }

                // 2. OPEN/PAIRING -> LIVE (a la hora de inicio si está lleno)
                if (evt.status === 'open' || evt.status === 'pairing') {
                    if (now >= times.start && now < effectiveEnd) {
                        if (isFull) {
                            console.log(`⏰ [AutoAutomation] ${evt.status.toUpperCase()} -> LIVE: ${evt.name}`);
                            if (window.EventService && window.AmericanaService) {
                                window.EventService.updateEvent(evt.type, evt.id, { status: 'live' })
                                    .then(() => window.AmericanaService.generateFirstRoundMatches(evt.id, evt.type))
                                    .catch(e => console.error(e));
                            }
                        }
                    }
                }

                // 3. CUALQUIER ESTADO ACTIVO (live, open, pairing) -> FINISHED si ya concluyó su horario efectivo (+30 min en entrenos)
                if (evt.reopened_until) {
                    const reopenedUntil = new Date(evt.reopened_until);
                    if (!isNaN(reopenedUntil.getTime()) && now < reopenedUntil) return;
                }
                const isExpired = (now >= effectiveEnd);
                if (isExpired && evt.status !== 'finished' && evt.status !== 'cancelled') {
                    console.log(`🏁 [AutoAutomation] ${evt.status.toUpperCase()} -> FINISHED (horario/fecha superada): ${evt.name}`);
                    evt.status = 'finished'; // Actualizar de inmediato en memoria
                    if (window.EventService) {
                        window.EventService.updateEvent(evt.type, evt.id, { status: 'finished' })
                            .then(() => {
                                // Trigger captain analysis para entrenos
                                if (evt.type === 'entreno' && window.CaptainView) {
                                    console.log(`🤖 [Captain] Auto-launching post-event analysis for: ${evt.name}`);
                                    setTimeout(() => {
                                        window.CaptainView.open(evt);
                                    }, 2000);
                                }
                            })
                            .catch(e => console.error(e));
                    }
                }
            });
        }

        async setTab(tabName) {
            console.log("🎯 [EventsController_V6] setTab called with:", tabName);
            this.state.activeTab = tabName;
            this._forceFullRender = true;

            if (window.navigator && window.navigator.vibrate) {
                window.navigator.vibrate(15);
            }

            if (['events', 'agenda_americanas', 'help_americanas', 'finished_americanas', 'fidelity_americanas'].includes(tabName)) {
                this.state.lastSubnavContext = 'americanas';
            } else if (['entrenos', 'agenda', 'help', 'finished'].includes(tabName)) {
                this.state.lastSubnavContext = 'entrenos';
            }

            const isAmericanasSection = ['events', 'agenda_americanas', 'help_americanas', 'finished_americanas', 'fidelity_americanas'].includes(tabName) || (tabName === 'meteo' && this.state.lastSubnavContext !== 'entrenos');
            if (isAmericanasSection && window.SubnavManager) {
                window.SubnavManager.renderAmericanas(tabName);
            }
            const isEntrenosSection = ['entrenos', 'agenda', 'help', 'finished'].includes(tabName) || (tabName === 'meteo' && this.state.lastSubnavContext === 'entrenos');
            if (isEntrenosSection && window.SubnavManager) {
                window.SubnavManager.renderEntrenos(tabName);
            }

            // Gestionar polling en segundo plano según la pestaña
            if (tabName === 'events' || tabName === 'entrenos') {
                this.startAutoRefreshPolling();
            } else {
                this.stopAutoRefreshPolling();
            }
            if (tabName === 'results' && this.state.currentUser) {
                if (this.state.resultsInitialized) {
                    // Already initialized and listening. Just render.
                    await this.render();
                } else {
                    this.state.loadingResults = true;
                    this.state.resultsInitialized = true;
                    await this.render();

                    if (window.currentUser) {
                        this.state.currentUser = window.currentUser;
                    }
                    const uid = this.state.currentUser ? this.state.currentUser.uid : null;
                    if (!uid) return;

                    const updatePersonalMatches = () => {
                        const all = [
                            ...(this.state.rawMatchesA || []),
                            ...(this.state.rawMatchesB || []),
                            ...(this.state.rawEntrenosA || []),
                            ...(this.state.rawEntrenosB || [])
                        ].filter(m => m.status === 'finished');

                        const unique = [];
                        const seen = new Set();
                        all.forEach(m => {
                            if (!seen.has(m.id)) {
                                seen.add(m.id);
                                unique.push(m);
                            }
                        });

                        this.state.personalMatches = unique.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
                        this.state.loadingResults = false;
                        
                        if (this._personalMatchesDebounce) clearTimeout(this._personalMatchesDebounce);
                        this._personalMatchesDebounce = setTimeout(() => {
                            this.render();
                        }, 50); // 50ms batch window
                    };

                    this.unsubscribeMatchesA = window.db.collection('matches').where('team_a_ids', 'array-contains', uid).onSnapshot(snap => {
                        this.state.rawMatchesA = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        updatePersonalMatches();
                    });
                    this.unsubscribeMatchesB = window.db.collection('matches').where('team_b_ids', 'array-contains', uid).onSnapshot(snap => {
                        this.state.rawMatchesB = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        updatePersonalMatches();
                    });
                    this.unsubscribeEntrenosA = window.db.collection('entrenos_matches').where('team_a_ids', 'array-contains', uid).onSnapshot(snap => {
                        this.state.rawEntrenosA = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        updatePersonalMatches();
                    });
                    this.unsubscribeEntrenosB = window.db.collection('entrenos_matches').where('team_b_ids', 'array-contains', uid).onSnapshot(snap => {
                        this.state.rawEntrenosB = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        updatePersonalMatches();
                    });
                }
            } else {
                await this.render();
            }
        }

        async setEventTab(eventId, tab) {
            console.log(` [EventsController] Changing sub-tab for ${eventId} to ${tab}`);
            this.state.eventTabs[eventId] = tab;
            
            // Si es Rank o Draws, cargar partidos si no están en caché
            if ((tab === 'rank' || tab === 'draws') && !this.state.matchCache[eventId]) {
                await this.loadEventMatches(eventId);
            }
            
            this.render();
        }

        async loadEventMatches(eventId) {
            console.log(`📡 [EventsController] Loading matches for event: ${eventId}`);
            try {
                // Buscar tipo de evento
                const all = this.getAllSortedEvents();
                const evt = all.find(e => e.id === eventId);
                const type = evt ? evt.type : 'americana';
                const coll = type === 'entreno' ? 'entrenos_matches' : 'matches';

                let snap = await window.db.collection(coll).where('americana_id', '==', eventId).get();
                if (!snap || snap.empty) {
                    const [snapEv, snapCam] = await Promise.all([
                        window.db.collection(coll).where('eventId', '==', eventId).get().catch(() => null),
                        window.db.collection(coll).where('americanaId', '==', eventId).get().catch(() => null)
                    ]);
                    if (snapEv && !snapEv.empty) snap = snapEv;
                    else if (snapCam && !snapCam.empty) snap = snapCam;
                }
                const matches = snap ? snap.docs.map(d => ({ id: d.id, ...d.data() })) : [];
                
                this.state.matchCache[eventId] = {
                    matches: matches,
                    lastFetch: Date.now()
                };
                console.log(`✅ Loaded ${matches.length} matches for ${eventId}`);
            } catch (e) {
                console.error("Error loading event matches:", e);
                this.state.matchCache[eventId] = { matches: [], lastFetch: Date.now() };
            }
        }


        async loadGeoRadarWidget() {
            // Radar de proximidad retirado
        }

        async loadEvents() {
            // Background service manages real-time updates now.
            // We just ensure we have data or show loader if empty.
            if (this.state.entrenos.length === 0 && this.state.americanas.length === 0) {
                this.showLoader();
            } else {
                this.state.loading = false;
                this.render();
            }
        }

        async render() {
            if (!this.isCurrentRouteActive()) {
                console.log(`🛡️ [EventsController] Bloqueando render: la ruta activa es '${window.Router?.currentRoute}', no pertenece a Americanas/Entrenos.`);
                return;
            }
            const container = document.getElementById('content-area');
            if (!container) return;

            // --- ZERO-LATENCY SMART PATCHING (Audit Point 1) ---
            const currentTab = this.state.activeTab;
            const shouldForce = this._forceFullRender;
            this._forceFullRender = false;

            if (!shouldForce && !this.hasActiveFilters() && !this.state.loading && (currentTab === 'events' || currentTab === 'entrenos')) {
                const todayStr = this.getTodayStr();
                const events = this.getAllSortedEvents().filter(e => {
                    const isCorrectType = (currentTab === 'entrenos' ? e.type === 'entreno' : e.type === 'americana');
                    if (this.isEventFinished(e)) return false;
                    return isCorrectType;
                });

                // Check if we already have the grid rendered
                if (events.length > 0 && document.getElementById(`event-card-${events[0]?.id}`)) {
                    if (this.smartUpdate(events)) {
                        console.log("⚡ [EventsController] Zero-Latency Update Applied.");
                        return; // Successfully updated DOM without full re-render
                    }
                }
            }

            const isAmericanasSection = ['events', 'agenda_americanas', 'help_americanas', 'finished_americanas', 'fidelity_americanas'].includes(this.state.activeTab) || (this.state.activeTab === 'meteo' && this.state.lastSubnavContext !== 'entrenos');

            const tabs = isAmericanasSection ? [
                { id: 'events', label: 'AMERICANAS', icon: 'fa-trophy' },
                { id: 'fidelity_americanas', label: 'TOP FIDELIDAD', icon: 'fa-gift' },
                { id: 'finished_americanas', label: 'FINALIZADAS', icon: 'fa-history' },
                { id: 'agenda_americanas', label: 'AGENDA', icon: 'fa-calendar-check' },
                { id: 'help_americanas', label: 'INFO', icon: 'fa-info-circle' },
                { id: 'meteo', label: 'CLIMA & RADAR', icon: 'fa-cloud-sun' }
            ] : [];

            const navHtml = isAmericanasSection ? `
                <style>
                    .events-submenu-wrapper {
                        position: sticky;
                        top: var(--header-actual-height, 96px);
                        z-index: 9500;
                        background: rgba(10, 14, 26, 0.98);
                        backdrop-filter: blur(16px);
                        -webkit-backdrop-filter: blur(16px);
                        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
                        display: flex;
                        align-items: center;
                        padding: 6px 12px;
                        gap: 6px;
                        box-sizing: border-box;
                        width: 100%;
                    }
                    .events-submenu-pro-bar {
                        display: flex;
                        gap: 8px;
                        overflow-x: auto;
                        -webkit-overflow-scrolling: touch;
                        scroll-behavior: smooth;
                        touch-action: pan-x;
                        padding: 2px 0;
                        scrollbar-width: none;
                        flex: 1;
                    }
                    .events-submenu-pro-bar::-webkit-scrollbar {
                        display: none;
                    }
                    @media (max-width: 680px) {
                        .esm-nav-arrow {
                            display: none !important;
                        }
                    }
                    .esm-nav-arrow {
                        background: rgba(15, 23, 42, 0.95);
                        border: 1px solid rgba(255, 255, 255, 0.12);
                        color: #CCFF00;
                        width: 28px;
                        height: 34px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        border-radius: 8px;
                        flex-shrink: 0;
                        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                        padding: 0;
                    }
                    .esm-nav-arrow:hover {
                        background: #CCFF00;
                        color: #000;
                        transform: scale(1.05);
                    }
                    .esm-pro-btn {
                        flex-shrink: 0;
                        display: flex;
                        align-items: center;
                        gap: 7px;
                        padding: 7px 14px;
                        border-radius: 12px;
                        font-size: 0.72rem;
                        font-weight: 900;
                        letter-spacing: 0.3px;
                        white-space: nowrap;
                        cursor: pointer;
                        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    }
                    .esm-pro-btn:active {
                        transform: scale(0.96);
                    }
                    .esm-pro-btn.active {
                        background: #CCFF00 !important;
                        color: #000000 !important;
                        border: 1.5px solid #CCFF00 !important;
                        box-shadow: 0 4px 14px rgba(204, 255, 0, 0.35) !important;
                    }
                    .esm-pro-btn.active i {
                        color: #000000 !important;
                    }
                    .esm-pro-btn.inactive {
                        background: rgba(255, 255, 255, 0.05);
                        color: #94a3b8;
                        border: 1.5px solid rgba(255, 255, 255, 0.08);
                    }
                    .esm-pro-btn.inactive:hover {
                        background: rgba(255, 255, 255, 0.09);
                        color: #ffffff;
                    }
                    [id^="event-fab-"] {
                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif !important;
                    }
                    [id^="event-fab-"] span {
                        font-weight: 950 !important;
                        letter-spacing: 0.6px !important;
                    }
                </style>
                <div class="events-submenu-wrapper">
                    <button id="esm-arrow-left" class="esm-nav-arrow" onclick="window.EventsController.scrollSubmenu('left')" title="Desplazar a la izquierda" aria-label="Desplazar izquierda">
                        <i class="fas fa-chevron-left" style="font-size: 0.75rem;"></i>
                    </button>
                    <div id="events-submenu-bar" class="events-submenu-pro-bar">
                        ${tabs.map(tab => {
                            const isActive = this.state.activeTab === tab.id;
                            return `
                                <button class="esm-pro-btn ${isActive ? 'active' : 'inactive'}"
                                    onclick="(function(btn){
                                        if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(12);
                                        window.EventsController.setTab('${tab.id}');
                                        try { btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch(e){}
                                    })(this)"
                                    aria-label="${tab.label}">
                                    <i class="fas ${tab.icon}" style="font-size: 0.82rem; color: ${isActive ? '#000' : '#94a3b8'};"></i>
                                    <span style="text-transform: uppercase;">${tab.label}</span>
                                </button>
                            `;
                        }).join('')}
                        <button class="esm-pro-btn inactive"
                            style="border: 1px solid rgba(204, 255, 0, 0.45); color: #CCFF00; background: rgba(204, 255, 0, 0.08);"
                            onclick="if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(12); window.showPointsPolicyModal ? window.showPointsPolicyModal() : null;"
                            aria-label="Sistema Oficial de Puntos">
                            <i class="fas fa-balance-scale" style="font-size: 0.82rem; color: #CCFF00;"></i>
                            <span style="text-transform: uppercase; font-weight: 950;">PUNTOS RANKING</span>
                        </button>
                    </div>
                    <button id="esm-arrow-right" class="esm-nav-arrow" onclick="window.EventsController.scrollSubmenu('right')" title="Desplazar a la derecha" aria-label="Desplazar derecha">
                        <i class="fas fa-chevron-right" style="font-size: 0.75rem;"></i>
                    </button>
                </div>
            ` : '';

            let contentHtml = '';
            if (this.state.loading) {
                const isEntLoading = ['entrenos', 'agenda', 'help', 'finished'].includes(this.state.activeTab);
                contentHtml = `<div style="padding: 100px; text-align: center;"><div class="loader"></div><p style="margin-top:20px; font-weight:900; letter-spacing:2px; color:${isEntLoading ? '#ff007f' : '#CCFF00'};">CARGANDO ${isEntLoading ? 'ENTRENOS' : 'AMERICANAS'}...</p></div>`;
            } else {
                switch (this.state.activeTab) {
                    case 'events': contentHtml = this.renderEventsList(false, false); break;
                    case 'entrenos': contentHtml = this.renderEventsList(false, true); break;
                    case 'agenda': contentHtml = this.renderAgendaView('entreno'); break;
                    case 'agenda_americanas': contentHtml = this.renderAgendaView('americana'); break;
                    case 'results': contentHtml = await this.renderResultsView(); break;
                    case 'finished': contentHtml = this.renderFinishedView('entreno'); break;
                    case 'finished_americanas': contentHtml = this.renderFinishedView('americana'); break;
                    case 'fidelity_americanas': contentHtml = this.renderFidelityRankingView(); break;
                    case 'help': contentHtml = this.renderEntrenosInfoView(); break;
                    case 'help_americanas': contentHtml = window.ControlTowerView ? window.ControlTowerView.renderHelpContent() : '<div style="padding:40px; color:white;">Cargando ayuda...</div>'; break;
                    case 'meteo': contentHtml = await this.renderWeatherAndRadarView(); break;
                }
            }

            const isEntrenosSection = ['entrenos', 'agenda', 'help', 'finished'].includes(this.state.activeTab) || (this.state.activeTab === 'meteo' && this.state.lastSubnavContext === 'entrenos');
            const entrenosTabs = [
                { id: 'entrenos', label: 'ENTRENOS', icon: 'fa-table-tennis' },
                { id: 'finished', label: 'FINALIZADAS', icon: 'fa-history' },
                { id: 'agenda', label: 'AGENDA', icon: 'fa-calendar-check' },
                { id: 'help', label: 'INFO', icon: 'fa-info-circle' },
                { id: 'meteo', label: 'CLIMA & RADAR', icon: 'fa-cloud-sun' }
            ];
            let entrenosSubmenuHtml = '';

            if (isAmericanasSection && window.SubnavManager) {
                window.SubnavManager.renderAmericanas(this.state.activeTab);
            } else if (isEntrenosSection && window.SubnavManager) {
                window.SubnavManager.renderEntrenos(this.state.activeTab);
            }

            const eventsSearchInput = document.getElementById('events-live-search-input');
            const archiveSearchInput = document.getElementById('archive-live-search-input');
            const activeSearchId = (document.activeElement && (document.activeElement === eventsSearchInput || document.activeElement === archiveSearchInput))
                ? document.activeElement.id
                : null;
            const cursorPosition = activeSearchId && document.activeElement ? document.activeElement.selectionStart : null;

            container.innerHTML = `<div class="fade-in">${contentHtml}</div>`;

            if (window.ReferralService && typeof window.ReferralService.hydrateSectionBanner === 'function' && this.state.activeTab === 'events') {
                window.ReferralService.hydrateSectionBanner('section-referral-banner-root', 'americanas', this.state.currentUser);
            }

            if (window.PadelFutCard && typeof window.PadelFutCard.hydratePromoWidgets === 'function') {
                const targetRootId = this.state.activeTab === 'entrenos' ? 'sp-fut-entrenos-promo-root' : 'sp-fut-americanas-promo-root';
                const targetRoot = document.getElementById(targetRootId);
                if (targetRoot && targetRoot.innerHTML.trim() === '') {
                    window.PadelFutCard.hydratePromoWidgets(this.state.currentUser);
                }
            }

            if (activeSearchId) {
                const newSearchInput = document.getElementById(activeSearchId);
                if (newSearchInput) {
                    newSearchInput.focus();
                    if (cursorPosition !== null) {
                        try { newSearchInput.setSelectionRange(cursorPosition, cursorPosition); } catch (e) {}
                    }
                }
            }


            // Inicializar interacciones avanzadas de scroll (drag, rueda, auto-center)
            this.initSubmenuScrollInteractions();

            // Auto-enfoque y scroll a evento si viene referenciado por Deep Link (?event=ID)
            this._checkDeepLinkEvent();
            if (this.state.pendingDeepLinkTarget) {
                this._resolveDeepLinkTarget();
            }
        }

        _extractDeepLinkTarget() {
            try {
                // 1. Extraer de window.location.search (?event=, openEvent=, id=)
                const urlParams = new URLSearchParams(window.location.search);
                let targetId = urlParams.get('event') || urlParams.get('openEvent') || urlParams.get('id');

                // 2. Extraer de window.location.hash (#entrenos?event=, #americanas?event=, #event=, etc.)
                const hash = window.location.hash || '';
                if (!targetId && hash) {
                    const qIdx = hash.indexOf('?');
                    if (qIdx !== -1) {
                        const hashParams = new URLSearchParams(hash.substring(qIdx));
                        targetId = hashParams.get('event') || hashParams.get('openEvent') || hashParams.get('id');
                    }
                    if (!targetId) {
                        const match = hash.match(/(?:event|openEvent|id)=([^&/#]+)/i);
                        if (match && match[1]) targetId = match[1];
                    }
                    if (!targetId && hash.startsWith('#event-')) {
                        targetId = hash.replace('#event-', '');
                    }
                }

                return targetId ? String(targetId).trim() : null;
            } catch (err) {
                console.warn("⚠️ [EventsController] Error extrayendo targetId de deep link:", err);
                return null;
            }
        }

        _checkDeepLinkEvent() {
            try {
                const targetId = this._extractDeepLinkTarget();
                if (!targetId) return;

                // Evitar repetir si ya se procesó este ID en la sesión
                if (this._handledDeepLinkTarget === targetId && !this.state.pendingDeepLinkTarget) return;

                console.log("🔗 [EventsController] Deep Link target event detectado:", targetId);
                this.state.pendingDeepLinkTarget = targetId;

                this._resolveDeepLinkTarget();
            } catch (err) {
                console.warn("⚠️ [EventsController] Deep link check error:", err);
            }
        }

        _resolveDeepLinkTarget() {
            const targetId = this.state.pendingDeepLinkTarget;
            if (!targetId) return;

            // Si ya hay un proceso de resolución activo, intentar resolución inmediata con datos actuales
            if (this._isResolvingDeepLink) {
                this._attemptDeepLinkResolution(targetId);
                return;
            }

            this._isResolvingDeepLink = true;
            let attempts = 0;
            const maxAttempts = 30; // 30 intentos x 200ms = 6 segundos (máxima resiliencia móvil 4G)

            const checkAndResolve = async () => {
                attempts++;
                const resolved = await this._attemptDeepLinkResolution(targetId);
                if (resolved || attempts >= maxAttempts) {
                    if (this._deepLinkInterval) {
                        clearInterval(this._deepLinkInterval);
                        this._deepLinkInterval = null;
                    }
                    this._isResolvingDeepLink = false;
                    if (!resolved && attempts >= maxAttempts) {
                        console.warn(`⌛ [EventsController] Timeout resolviendo deep link para ID: ${targetId} tras ${maxAttempts} intentos.`);
                        this.state.pendingDeepLinkTarget = null;
                    }
                }
            };

            // Intento inmediato
            checkAndResolve();
            if (this._isResolvingDeepLink) {
                this._deepLinkInterval = setInterval(checkAndResolve, 200);
            }
        }

        async _attemptDeepLinkResolution(targetId) {
            const allEvents = (typeof this.getAllSortedEvents === 'function')
                ? this.getAllSortedEvents()
                : [...(this.state.americanas || []), ...(this.state.entrenos || [])];

            const targetEvt = allEvents.find(e => String(e.id) === String(targetId));
            if (!targetEvt) return false;

            console.log(`✅ [EventsController] Evento Deep Link localizado (${targetEvt.name || targetEvt.id}). Procesando foco y navegación...`);
            this.state.pendingDeepLinkTarget = null;
            this._handledDeepLinkTarget = targetId;

            const isFinished = this.isEventFinished(targetEvt);
            const isEntreno = targetEvt.type === 'entreno';

            // 1. Determinar pestaña según tipo y estado
            let targetTab = isEntreno ? 'entrenos' : 'events';
            if (isFinished) {
                targetTab = isEntreno ? 'finished' : 'finished_americanas';
            }

            // 2. Expandir automáticamente la tarjeta en el estado
            if (!this.state.expandedCards) this.state.expandedCards = new Set();
            if (!this.state.collapsedCards) this.state.collapsedCards = new Set();
            this.state.expandedCards.add(targetId);
            this.state.collapsedCards.delete(targetId);

            // 3. Resetear filtros si están activos y pueden ocultar el evento
            const hadActiveFilters = (typeof this.hasActiveFilters === 'function' && this.hasActiveFilters());
            if (hadActiveFilters) {
                console.log("🧹 [EventsController] Reseteando filtros activos para revelar evento de Deep Link");
                this.resetFilters();
            }

            // 4. Cambiar a la pestaña si no es la actual
            if (this.state.activeTab !== targetTab) {
                console.log(`🔄 [EventsController] Conmutando a pestaña ${targetTab} para deep link...`);
                await this.setTab(targetTab);
            } else if (!hadActiveFilters) {
                this._forceFullRender = true;
                this.render();
            }

            // 5. Scroll suave al centro, resplandor neón #CCFF00, borde vibrante y vibración háptica
            setTimeout(() => {
                const card = document.getElementById(`event-card-${targetId}`);
                if (card) {
                    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    card.style.transition = 'all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                    card.style.boxShadow = '0 0 35px #CCFF00, 0 0 70px rgba(204, 255, 0, 0.45)';
                    card.style.borderColor = '#CCFF00';
                    card.style.transform = 'scale(1.02)';
                    card.style.zIndex = '50';

                    if (window.navigator && window.navigator.vibrate) {
                        try { window.navigator.vibrate([30, 50, 30]); } catch (e) {}
                    }

                    try {
                        window.NotificationService?.showToast?.("🎾 Abriendo evento seleccionado...", "success");
                    } catch (e) {}

                    setTimeout(() => {
                        card.style.boxShadow = '';
                        card.style.borderColor = '';
                        card.style.transform = '';
                        card.style.zIndex = '';
                    }, 3500);
                } else {
                    console.warn(`⚠️ [EventsController] Tarjeta #event-card-${targetId} aún no presente en DOM tras activación.`);
                }
            }, 120);

            return true;
        }

        scrollSubmenu(direction) {
            const bar = document.getElementById('events-submenu-bar');
            if (bar) {
                const offset = direction === 'left' ? -240 : 240;
                bar.scrollBy({ left: offset, behavior: 'smooth' });
                setTimeout(() => this.updateSubmenuArrows(), 320);
            }
        }

        updateSubmenuArrows() {
            const bar = document.getElementById('events-submenu-bar');
            const leftBtn = document.getElementById('esm-arrow-left');
            const rightBtn = document.getElementById('esm-arrow-right');
            if (!bar || !leftBtn || !rightBtn) return;

            const maxScroll = bar.scrollWidth - bar.clientWidth;
            if (maxScroll <= 0) {
                leftBtn.style.opacity = '0.3';
                leftBtn.style.pointerEvents = 'none';
                rightBtn.style.opacity = '0.3';
                rightBtn.style.pointerEvents = 'none';
                return;
            }

            const atStart = bar.scrollLeft <= 6;
            const atEnd = bar.scrollLeft >= maxScroll - 6;

            leftBtn.style.opacity = atStart ? '0.25' : '1';
            leftBtn.style.pointerEvents = atStart ? 'none' : 'auto';
            rightBtn.style.opacity = atEnd ? '0.25' : '1';
            rightBtn.style.pointerEvents = atEnd ? 'none' : 'auto';
        }

        initSubmenuScrollInteractions() {
            const bar = document.getElementById('events-submenu-bar') || document.getElementById('entrenos-tab-bar');
            if (!bar || bar._hasScrollInteractions) return;
            bar._hasScrollInteractions = true;

            // 1. Rueda del ratón: convertir scroll vertical en horizontal suave
            bar.addEventListener('wheel', (e) => {
                if (e.deltaY !== 0) {
                    e.preventDefault();
                    bar.scrollLeft += e.deltaY * 1.1;
                    this.updateSubmenuArrows();
                }
            }, { passive: false });

            // 2. Drag-to-scroll con ratón (arrastrar libremente en escritorio)
            let isDown = false;
            let startX = 0;
            let scrollLeft = 0;
            let hasMoved = false;

            bar.addEventListener('mousedown', (e) => {
                isDown = true;
                hasMoved = false;
                bar.style.cursor = 'grabbing';
                startX = e.pageX - bar.offsetLeft;
                scrollLeft = bar.scrollLeft;
            });

            if (!this._onWindowMouseUp) {
                this._onWindowMouseUp = () => {
                    const activeBar = document.getElementById('events-submenu-bar');
                    if (activeBar) activeBar.style.cursor = 'grab';
                };
                window.addEventListener('mouseup', this._onWindowMouseUp);
            }

            bar.addEventListener('mousemove', (e) => {
                if (!isDown) return;
                const x = e.pageX - bar.offsetLeft;
                const diff = x - startX;
                if (Math.abs(diff) > 4) {
                    hasMoved = true;
                    e.preventDefault();
                    bar.scrollLeft = scrollLeft - (diff * 1.4);
                    this.updateSubmenuArrows();
                }
            });

            bar.addEventListener('mouseup', () => {
                isDown = false;
                bar.style.cursor = 'grab';
            });

            bar.addEventListener('mouseleave', () => {
                isDown = false;
                bar.style.cursor = 'grab';
            });

            // Evitar que el clic abra la pestaña si se estaba arrastrando con ratón
            bar.addEventListener('click', (e) => {
                if (hasMoved) {
                    e.preventDefault();
                    e.stopPropagation();
                    hasMoved = false;
                }
            }, true);

            // Escuchar scroll nativo (táctil o flechas) para actualizar opacidad de flechas
            bar.addEventListener('scroll', () => {
                this.updateSubmenuArrows();
            }, { passive: true });

            // 3. Auto-scroll suave para centrar la pestaña activa al cargar
            setTimeout(() => {
                const active = bar.querySelector('.esm-pro-btn.active');
                if (active) {
                    active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
                this.updateSubmenuArrows();
            }, 80);
        }

        renderEntrenoGuideModal() {
            if (typeof window.showGameModesModal === 'function') {
                window.showGameModesModal('twister');
                return;
            }
            const modalId = 'entreno-guide-modal';
            if (document.getElementById(modalId)) return;

            const modal = document.createElement('div');
            modal.id = modalId;
            modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.85); z-index: 13000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(5px); animation: fadeIn 0.3s ease; padding: 20px; box-sizing: border-box;`;

            modal.innerHTML = `
                <div style="background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%); width: 100%; max-width: 500px; border-radius: 24px; border: 1.5px solid rgba(255, 0, 127, 0.35); display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6);">
                    <div style="padding: 22px 24px; background: linear-gradient(135deg, rgba(255, 0, 127, 0.16) 0%, rgba(15, 23, 42, 0.4) 100%); border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: center;">
                        <h2 style="margin:0; color: white; font-size: 1.3rem; font-weight: 900; font-family: 'Outfit', sans-serif;"><span style="color: #ff007f;">GUÍA</span> ENTRENOS</h2>
                        <button id="close-guide-btn" style="background: rgba(255,255,255,0.1); border: none; color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer;"><i class="fas fa-times"></i></button>
                    </div>
                    <div style="padding: 22px 24px; overflow-y: auto; max-height: 70vh;">
                        <div style="margin-bottom: 22px;">
                            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                                <div style="width: 40px; height: 40px; background: rgba(255, 0, 127, 0.16); border-radius: 12px; display: flex; align-items: center; justify-content: center;"><i class="fas fa-random" style="color: #ff007f; font-size: 1.15rem;"></i></div>
                                <h3 style="margin:0; color: white; font-size: 1.05rem; font-weight: 800;">Twister (Rotación Individual)</h3>
                            </div>
                            <ul style="margin: 0; padding-left: 20px; color: #cbd5e1; font-size: 0.9rem; line-height: 1.6; list-style-type: disc;">
                                <li style="margin-bottom: 6px;">Te apuntas individualmente y juegas con distintos compañeros.</li>
                                <li style="margin-bottom: 6px;">Si ganas, <strong>TÚ</strong> subes de pista y cambias de pareja.</li>
                                <li>Si pierdes, <strong>TÚ</strong> bajas de pista y cambias de pareja.</li>
                            </ul>
                        </div>
                        <div style="margin-bottom: 22px;">
                            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                                <div style="width: 40px; height: 40px; background: rgba(239, 68, 68, 0.16); border-radius: 12px; display: flex; align-items: center; justify-content: center;"><i class="fas fa-chess-knight" style="color: #f87171; font-size: 1.15rem;"></i></div>
                                <h3 style="margin:0; color: white; font-size: 1.05rem; font-weight: 800;">Entreno Suizo (Nivelado)</h3>
                            </div>
                            <ul style="margin: 0; padding-left: 20px; color: #cbd5e1; font-size: 0.9rem; line-height: 1.6; list-style-type: disc;">
                                <li style="margin-bottom: 6px;">Cruces inteligentes en cada ronda según resultados reales.</li>
                                <li>Evita repetir rivales y equilibra al máximo la intensidad de pista.</li>
                            </ul>
                        </div>
                        <div style="margin-bottom: 6px;">
                            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
                                <div style="width: 40px; height: 40px; background: rgba(56, 189, 248, 0.16); border-radius: 12px; display: flex; align-items: center; justify-content: center;"><i class="fas fa-lock" style="color: #38bdf8; font-size: 1.15rem;"></i></div>
                                <h3 style="margin:0; color: white; font-size: 1.05rem; font-weight: 800;">Pareja Fija (Preparación Liga)</h3>
                            </div>
                            <ul style="margin: 0; padding-left: 20px; color: #cbd5e1; font-size: 0.9rem; line-height: 1.6; list-style-type: disc;">
                                <li style="margin-bottom: 6px;">Mantienes tu pareja durante toda la sesión para pulir automatismos.</li>
                                <li>Subís o bajáis de pista juntos tras cada ronda.</li>
                            </ul>
                        </div>
                    </div>
                    <div style="padding: 18px 24px; background: rgba(0,0,0,0.25); border-top: 1px solid rgba(255,255,255,0.06); text-align: center;">
                        <button id="close-guide-action" style="background: linear-gradient(135deg, #ff007f 0%, #e11d48 100%); color: #ffffff; border: none; padding: 13px 40px; border-radius: 12px; font-weight: 900; font-size: 0.92rem; cursor: pointer; width: 100%; box-shadow: 0 6px 18px rgba(255, 0, 127, 0.35);">¡ENTENDIDO!</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            const close = () => { modal.style.opacity = '0'; setTimeout(() => modal.remove(), 300); };
            document.getElementById('close-guide-btn').onclick = close;
            document.getElementById('close-guide-action').onclick = close;
        }

        renderEntrenosInfoView() {
            return `
                <div style="padding: 12px 12px 96px 12px; font-family: 'Outfit', sans-serif; max-width: 760px; margin: 0 auto;">
                    <!-- HERO INFO ENTRENOS -->
                    <div style="
                        background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #4c0519 100%);
                        border: 1.5px solid rgba(255, 0, 127, 0.45);
                        border-radius: 22px;
                        padding: 20px;
                        margin-bottom: 14px;
                        position: relative;
                        overflow: hidden;
                        box-shadow: 0 14px 30px -10px rgba(15, 23, 42, 0.65);
                    ">
                        <div style="position: absolute; top: -30px; right: -30px; width: 130px; height: 130px; background: radial-gradient(circle, rgba(255,0,127,0.28) 0%, transparent 70%); pointer-events: none;"></div>
                        <div style="display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 0, 127, 0.18); border: 1px solid rgba(255, 0, 127, 0.45); color: #fda4af; padding: 4px 10px; border-radius: 999px; font-size: 0.64rem; font-weight: 950; letter-spacing: 0.7px; text-transform: uppercase; margin-bottom: 10px;">
                            <i class="fas fa-shield-alt" style="color: #ff007f;"></i> ACADEMIA & EQUIPOS SOMOSPADEL BCN
                        </div>
                        <h2 style="margin: 0 0 6px 0; color: #ffffff; font-size: 1.35rem; font-weight: 950; letter-spacing: -0.3px;">
                            ¿Cómo funcionan los <span style="color: #ff007f;">Entrenos Oficiales</span>?
                        </h2>
                        <p style="margin: 0; color: #cbd5e1; font-size: 0.82rem; line-height: 1.5;">
                            Sesiones diseñadas para los jugadores de los equipos de SomosPadel BCN: máximo ritmo de bola, rotaciones equilibradas por nivel real y preparación competitiva para liga.
                        </p>
                    </div>

                    <!-- ACCESO DIRECTO A NORMATIVA VISUAL -->
                    <button type="button"
                            onclick="window.showEntrenoRulesModal ? window.showEntrenoRulesModal('pozo') : null"
                            style="
                                width: 100%;
                                margin-bottom: 14px;
                                background: linear-gradient(135deg, #090e1a 0%, #3b0724 100%);
                                border: 1.5px solid rgba(255, 0, 127, 0.55);
                                border-radius: 18px;
                                padding: 13px 15px;
                                color: #ffffff;
                                font-family: 'Outfit', sans-serif;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: space-between;
                                gap: 10px;
                                text-align: left;
                                box-shadow: 0 10px 24px -8px rgba(255, 0, 127, 0.4);
                            ">
                        <div style="display: flex; align-items: center; gap: 11px; min-width: 0;">
                            <span style="width: 38px; height: 38px; border-radius: 12px; background: linear-gradient(135deg, #ff007f 0%, #e11d48 100%); color: #ffffff; display: inline-flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0;">
                                <i class="fas fa-balance-scale"></i>
                            </span>
                            <div style="min-width: 0;">
                                <div style="font-size: 0.86rem; font-weight: 950; color: #ffffff; line-height: 1.2;">VER NORMATIVA VISUAL Y DESEMPATES</div>
                                <div style="font-size: 0.68rem; font-weight: 600; color: #fda4af; margin-top: 2px;">Gráfico de pistas P1–P4, Pozo, Suizo y puntos Ranking</div>
                            </div>
                        </div>
                        <i class="fas fa-chevron-right" style="color: #fda4af; font-size: 0.8rem; flex-shrink: 0;"></i>
                    </button>

                    <!-- 3 BLOQUES CLAVE -->
                    <div style="display: grid; grid-template-columns: 1fr; gap: 10px; margin-bottom: 14px;">
                        <div style="background: #ffffff; border: 1.5px solid #fecdd3; border-left: 4px solid #ff007f; border-radius: 16px; padding: 14px 16px; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: flex; align-items: center; gap: 9px; margin-bottom: 6px;">
                                <span style="width: 30px; height: 30px; border-radius: 10px; background: #fff1f2; color: #e11d48; display: flex; align-items: center; justify-content: center; font-size: 0.85rem;"><i class="fas fa-users-cog"></i></span>
                                <h3 style="margin: 0; font-size: 0.94rem; font-weight: 950; color: #0f172a;">1. Acceso y Convocatorias</h3>
                            </div>
                            <p style="margin: 0; font-size: 0.78rem; color: #475569; line-height: 1.5;">
                                Los entrenos están reservados prioritariamente a jugadores de <strong>equipos SomosPadel</strong>. Desde cada tarjeta puedes ver los compañeros ya apuntados, el <strong>nivel medio real del grupo</strong> y las pistas ocupadas antes de confirmar tu plaza.
                            </p>
                        </div>

                        <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-left: 4px solid #6366f1; border-radius: 16px; padding: 14px 16px; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: flex; align-items: center; gap: 9px; margin-bottom: 6px;">
                                <span style="width: 30px; height: 30px; border-radius: 10px; background: #eef2ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; font-size: 0.85rem;"><i class="fas fa-sync-alt"></i></span>
                                <h3 style="margin: 0; font-size: 0.94rem; font-weight: 950; color: #0f172a;">2. Formatos de Sesión</h3>
                            </div>
                            <div style="display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem; color: #475569; line-height: 1.45;">
                                <div><strong style="color:#0f172a;">🌪️ Twister:</strong> Te apuntas individualmente. Quien gana sube de pista y cambia de pareja en cada ronda.</div>
                                <div><strong style="color:#0f172a;">🇨🇭 Entreno Suizo:</strong> Emparejamientos automáticos por nivel y resultados para que todos los partidos sean igualados.</div>
                                <div><strong style="color:#0f172a;">🔒 Pareja Fija:</strong> Ideal para preparar jornadas de liga con tu pareja habitual.</div>
                            </div>
                        </div>

                        <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-left: 4px solid #f59e0b; border-radius: 16px; padding: 14px 16px; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                            <div style="display: flex; align-items: center; gap: 9px; margin-bottom: 6px;">
                                <span style="width: 30px; height: 30px; border-radius: 10px; background: #fffbeb; color: #d97706; display: flex; align-items: center; justify-content: center; font-size: 0.85rem;"><i class="fas fa-bell"></i></span>
                                <h3 style="margin: 0; font-size: 0.94rem; font-weight: 950; color: #0f172a;">3. Lista de Espera y Bajas</h3>
                            </div>
                            <p style="margin: 0; font-size: 0.78rem; color: #475569; line-height: 1.5;">
                                Si una sesión está completa, pulsa <strong>AVISADME DE BAJA</strong>. En cuanto se libere un hueco, recibirás aviso prioritario por orden de lista. Si no puedes asistir, date de baja cuanto antes para no dejar coja una pista.
                            </p>
                        </div>
                    </div>

                    <!-- CTA VOLVER A CONVOCATORIAS -->
                    <button onclick="window.EventsController.setTab('entrenos')" style="
                        width: 100%;
                        background: linear-gradient(135deg, #ff007f 0%, #e11d48 100%);
                        color: #ffffff;
                        border: none;
                        border-radius: 14px;
                        padding: 13px 18px;
                        font-family: 'Outfit', sans-serif;
                        font-weight: 950;
                        font-size: 0.84rem;
                        letter-spacing: 0.4px;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        gap: 8px;
                        box-shadow: 0 8px 20px rgba(255, 0, 127, 0.35);
                    ">
                        <i class="fas fa-table-tennis"></i>
                        <span>VER CONVOCATORIAS DE ENTRENOS</span>
                    </button>
                </div>
            `;
        }

        renderSectionContextHeader(onlyEntrenos, activeTypeEvents) {
            const evList = activeTypeEvents || [];
            const user = this.state.currentUser || {};
            const uid = user.uid || null;
            const availableCount = evList.filter(e => {
                const players = e.players || e.registeredPlayers || [];
                const maxCourts = parseInt(e.courts || e.max_courts || (e.max_players ? Math.ceil(parseInt(e.max_players) / 4) : 4));
                const maxP = parseInt(e.max_players || e.maxPlayers || (maxCourts * 4));
                return players.length < maxP;
            }).length;

            if (onlyEntrenos) {
                const curRole = (user.role || '').toLowerCase().trim();
                const isStaffUser = ['admin', 'super_admin', 'superadmin', 'captain'].includes(curRole);
                const isTeamUser = (curRole === 'player_somospadel') ||
                    (Array.isArray(user.team_somospadel) && user.team_somospadel.length > 0) ||
                    (typeof user.team_somospadel === 'string' && user.team_somospadel.trim() !== '');
                const hasAccess = isStaffUser || isTeamUser;

                // Buscar próximo entreno confirmado del usuario
                const myNextEntreno = uid ? evList.find(e => {
                    const pl = e.players || e.registeredPlayers || [];
                    return pl.some(p => p.uid === uid || p.id === uid);
                }) : null;

                let nextStripHtml = '';
                if (myNextEntreno) {
                    const dObj = this._parseDate(myNextEntreno.date);
                    const dLabel = dObj ? dObj.start.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase() : (myNextEntreno.date || '');
                    const tLabel = this.formatEventTime(myNextEntreno);
                    nextStripHtml = `
                        <div onclick="window.EventsController.openLiveEvent('${myNextEntreno.id}', 'entreno')"
                             style="
                                margin-top: 9px;
                                background: rgba(255, 255, 255, 0.08);
                                border: 1px solid rgba(255, 0, 127, 0.45);
                                border-radius: 12px;
                                padding: 7px 10px;
                                display: flex;
                                align-items: center;
                                justify-content: space-between;
                                gap: 8px;
                                cursor: pointer;
                                transition: background 0.2s;
                             "
                             onmouseover="this.style.background='rgba(255, 0, 127, 0.16)';"
                             onmouseout="this.style.background='rgba(255, 255, 255, 0.08)';">
                            <div style="display: flex; align-items: center; gap: 8px; min-width: 0; overflow: hidden;">
                                <span style="background: #ff007f; color: #fff; font-size: 0.54rem; font-weight: 950; padding: 2.5px 6px; border-radius: 6px; letter-spacing: 0.4px; flex-shrink: 0;">TU PRÓXIMO</span>
                                <span style="color: #ffffff; font-size: 0.72rem; font-weight: 850; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                    ${dLabel} · ${tLabel} · ${myNextEntreno.sede || myNextEntreno.name}
                                </span>
                            </div>
                            <span style="color: #fda4af; font-size: 0.66rem; font-weight: 950; flex-shrink: 0; display: inline-flex; align-items: center; gap: 3px;">
                                ENTRAR <i class="fas fa-arrow-right" style="font-size: 0.58rem;"></i>
                            </span>
                        </div>
                    `;
                }

                return `
                    <div style="
                        margin: 6px 10px 8px 10px;
                        padding: 12px 14px;
                        background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #3b0724 100%);
                        border: 1.5px solid rgba(255, 0, 127, 0.42);
                        border-radius: 18px;
                        box-shadow: 0 10px 24px -8px rgba(15, 23, 42, 0.55);
                        font-family: 'Outfit', sans-serif;
                        position: relative;
                        overflow: hidden;
                    ">
                        <div style="position: absolute; top: -24px; right: -24px; width: 100px; height: 100px; background: radial-gradient(circle, rgba(255,0,127,0.28) 0%, transparent 70%); pointer-events: none;"></div>
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; position: relative; z-index: 2;">
                            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                                <div style="width: 36px; height: 36px; border-radius: 11px; background: linear-gradient(135deg, #ff007f 0%, #e11d48 100%); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 4px 12px rgba(255, 0, 127, 0.45);">
                                    <i class="fas fa-table-tennis" style="color: #ffffff; font-size: 0.95rem;"></i>
                                </div>
                                <div style="min-width: 0;">
                                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                        <span style="color: #ffffff; font-size: 0.86rem; font-weight: 950; letter-spacing: 0.2px; text-transform: uppercase;">CONVOCATORIAS CLUB</span>
                                        <span style="background: ${hasAccess ? 'rgba(34,197,94,0.18)' : 'rgba(251,191,36,0.18)'}; color: ${hasAccess ? '#86efac' : '#fde047'}; border: 1px solid ${hasAccess ? 'rgba(34,197,94,0.4)' : 'rgba(251,191,36,0.4)'}; padding: 1.5px 6px; border-radius: 6px; font-size: 0.54rem; font-weight: 900; letter-spacing: 0.3px;">
                                            ${hasAccess ? '✓ EQUIPO ACTIVO' : '🔒 SOLO EQUIPOS'}
                                        </span>
                                    </div>
                                    <div style="color: #cbd5e1; font-size: 0.68rem; font-weight: 600; margin-top: 2px;">
                                        ${evList.length} sesiones activas · <strong style="color: #fda4af;">${availableCount} con plazas</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 10px; position: relative; z-index: 2;">
                            <button type="button"
                                    onclick="window.Router && window.Router.navigate('ranking')"
                                    title="Ver Ranking de Entrenos"
                                    style="
                                        background: rgba(255, 255, 255, 0.08);
                                        border: 1px solid rgba(255, 255, 255, 0.2);
                                        color: #e2e8f0;
                                        padding: 7px 6px;
                                        border-radius: 10px;
                                        font-family: 'Outfit', sans-serif;
                                        font-size: 0.64rem;
                                        font-weight: 900;
                                        cursor: pointer;
                                        display: inline-flex;
                                        align-items: center;
                                        justify-content: center;
                                        gap: 4px;
                                        min-width: 0;
                                        white-space: nowrap;
                                        transition: all 0.2s;
                                    ">
                                <i class="fas fa-medal" style="font-size: 0.66rem; color: #facc15;"></i>
                                <span>RANKING</span>
                            </button>
                            <button type="button"
                                    onclick="window.showEntrenoRulesModal ? window.showEntrenoRulesModal('pozo') : null"
                                    title="Ver Normativa Visual de Entrenos"
                                    style="
                                        background: linear-gradient(135deg, rgba(255, 0, 127, 0.28) 0%, rgba(250, 204, 21, 0.16) 100%);
                                        border: 1px solid rgba(255, 0, 127, 0.65);
                                        color: #ffffff;
                                        padding: 7px 6px;
                                        border-radius: 10px;
                                        font-family: 'Outfit', sans-serif;
                                        font-size: 0.64rem;
                                        font-weight: 950;
                                        cursor: pointer;
                                        display: inline-flex;
                                        align-items: center;
                                        justify-content: center;
                                        gap: 4px;
                                        min-width: 0;
                                        white-space: nowrap;
                                        box-shadow: 0 3px 10px rgba(255, 0, 127, 0.25);
                                        transition: all 0.2s;
                                    ">
                                <i class="fas fa-balance-scale" style="font-size: 0.66rem; color: #fde047;"></i>
                                <span>NORMATIVA</span>
                            </button>
                            <button type="button"
                                    onclick="window.EventsController.renderEntrenoGuideModal()"
                                    title="Guía de Modos de Juego"
                                    style="
                                        background: rgba(255, 255, 255, 0.08);
                                        border: 1px solid rgba(255, 255, 255, 0.2);
                                        color: #ffffff;
                                        padding: 7px 6px;
                                        border-radius: 10px;
                                        font-family: 'Outfit', sans-serif;
                                        font-size: 0.64rem;
                                        font-weight: 900;
                                        cursor: pointer;
                                        display: inline-flex;
                                        align-items: center;
                                        justify-content: center;
                                        gap: 4px;
                                        min-width: 0;
                                        white-space: nowrap;
                                        transition: all 0.2s;
                                    ">
                                <i class="fas fa-book-open" style="font-size: 0.66rem; color: #fda4af;"></i>
                                <span>GUÍA</span>
                            </button>
                        </div>
                        ${nextStripHtml}
                    </div>
                `;
            }

            // AMERICANAS HEADER (Broadcast Circuito)
            return `
                <div style="
                    margin: 6px 10px 8px 10px;
                    padding: 11px 14px;
                    background: linear-gradient(135deg, #070d18 0%, #0f172a 65%, #1a2e05 100%);
                    border: 1.5px solid rgba(204, 255, 0, 0.38);
                    border-radius: 18px;
                    box-shadow: 0 10px 24px -8px rgba(7, 13, 24, 0.55);
                    font-family: 'Outfit', sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 10px;
                    position: relative;
                    overflow: hidden;
                ">
                    <div style="position: absolute; top: -24px; right: -24px; width: 95px; height: 95px; background: radial-gradient(circle, rgba(204,255,0,0.22) 0%, transparent 70%); pointer-events: none;"></div>
                    <div style="display: flex; align-items: center; gap: 10px; min-width: 0; position: relative; z-index: 2;">
                        <div style="width: 36px; height: 36px; border-radius: 11px; background: linear-gradient(135deg, #CCFF00 0%, #84cc16 100%); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 4px 12px rgba(204, 255, 0, 0.35);">
                            <i class="fas fa-trophy" style="color: #070d18; font-size: 0.95rem;"></i>
                        </div>
                        <div style="min-width: 0;">
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <span style="color: #ffffff; font-size: 0.86rem; font-weight: 950; letter-spacing: 0.2px; text-transform: uppercase;">CIRCUITO AMERICANAS</span>
                                <span style="background: rgba(204,255,0,0.16); color: #CCFF00; border: 1px solid rgba(204,255,0,0.4); padding: 1.5px 6px; border-radius: 6px; font-size: 0.54rem; font-weight: 950; letter-spacing: 0.4px;">OFICIAL BCN</span>
                            </div>
                            <div style="color: #cbd5e1; font-size: 0.68rem; font-weight: 600; margin-top: 2px;">
                                ${evList.length} torneos en cartelera · <strong style="color: #CCFF00;">${availableCount} con plazas</strong>
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; position: relative; z-index: 2;">
                        <button type="button"
                                onclick="window.EventsController.setTab('fidelity_americanas')"
                                title="Ranking Virtual de Americanas Disputadas (Premios Top 3)"
                                style="
                                    background: linear-gradient(135deg, rgba(251, 191, 36, 0.22) 0%, rgba(245, 158, 11, 0.14) 100%);
                                    border: 1.5px solid rgba(251, 191, 36, 0.65);
                                    color: #fde047;
                                    padding: 6px 10px;
                                    border-radius: 10px;
                                    font-size: 0.64rem;
                                    font-weight: 950;
                                    cursor: pointer;
                                    display: inline-flex;
                                    align-items: center;
                                    gap: 5px;
                                    flex-shrink: 0;
                                    box-shadow: 0 0 12px rgba(251, 191, 36, 0.22);
                                    transition: all 0.2s;
                                "
                                onmouseover="this.style.background='#fbbf24'; this.style.color='#070d18';"
                                onmouseout="this.style.background='linear-gradient(135deg, rgba(251, 191, 36, 0.22) 0%, rgba(245, 158, 11, 0.14) 100%)'; this.style.color='#fde047';">
                            <i class="fas fa-gift" style="font-size: 0.66rem;"></i>
                            <span>TOP 3</span>
                        </button>
                        <button type="button"
                                onclick="window.EventsController.shareAmericanasCarteleraWhatsApp()"
                                title="Compartir cartelera de próximas americanas por WhatsApp"
                                style="
                                    background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
                                    border: 1px solid rgba(37, 211, 102, 0.7);
                                    color: #ffffff;
                                    padding: 6px 10px;
                                    border-radius: 10px;
                                    font-size: 0.64rem;
                                    font-weight: 950;
                                    cursor: pointer;
                                    display: inline-flex;
                                    align-items: center;
                                    gap: 5px;
                                    flex-shrink: 0;
                                    box-shadow: 0 4px 12px rgba(37, 211, 102, 0.32);
                                    transition: all 0.2s;
                                "
                                onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 6px 16px rgba(37, 211, 102, 0.45)';"
                                onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(37, 211, 102, 0.32)';">
                            <i class="fab fa-whatsapp" style="font-size: 0.78rem;"></i>
                            <span>CARTELERA</span>
                        </button>
                    </div>
                </div>
            `;
        }

        shareAmericanasCarteleraWhatsApp() {
            try { window.PlayerView?.haptic?.(20); } catch (e) {}
            const todayStr = this.getTodayStr();
            const activeAmericanas = this.getAllSortedEvents().filter(e => {
                if (!e || e.type !== 'americana') return false;
                if (this.isEventFinished(e)) return false;
                const d = e.normDate || e.date;
                if (d && d < todayStr) return false;
                return true;
            });

            if (activeAmericanas.length === 0) {
                if (window.PremiumModal?.alert) {
                    window.PremiumModal.alert({ title: 'Cartelera vacía', message: 'No hay americanas activas ahora mismo para compartir.', type: 'info' });
                }
                return;
            }

            const baseUrl = `${window.location.origin}${window.location.pathname}`;
            const catEmoji = { male: '🔵', female: '🩷', mixed: '🟠', open: '🟢' };
            const catName = { male: 'Masculino', female: 'Femenino', mixed: 'Mixto', open: 'Open' };

            const lines = [];
            lines.push(`🎾 *CARTELERA DE AMERICANAS · SOMOSPADEL BCN* 🔥`);
            lines.push(`━━━━━━━━━━━━━━━━━━━━`);
            lines.push(`🏆 *${activeAmericanas.length}* torneos disponibles para apuntarte:`);
            lines.push(``);

            activeAmericanas.slice(0, 10).forEach(evt => {
                const dObj = this._parseDate(evt.date);
                const dLabel = dObj
                    ? dObj.start.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase()
                    : (evt.date || 'Próximamente');
                const tLabel = this.formatEventTime(evt);
                const cat = this.getNormalizedCategory(evt);
                const players = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
                const maxCourts = parseInt(evt.courts || evt.max_courts || (evt.max_players ? Math.ceil(parseInt(evt.max_players) / 4) : 4));
                const maxP = parseInt(evt.max_players || evt.maxPlayers || (maxCourts * 4));
                const occDeclared = parseInt(evt.occupied_players || 0);
                const occFromSpots = (evt.max_players !== undefined && evt.spots_left !== undefined)
                    ? Math.max(0, parseInt(evt.max_players || 0) - parseInt(evt.spots_left || 0))
                    : 0;
                const count = Math.max(players.length, occDeclared, occFromSpots);
                const free = Math.max(0, maxP - count);
                const spotText = free === 0 ? `🔴 *COMPLETA* (Lista espera)` : (free <= 2 ? `🔥 *¡ÚLTIMAS ${free} PLAZAS!*` : `🟢 *${free} plazas libres* (${count}/${maxP})`);
                const sede = evt.sede || evt.location || 'SomosPadel BCN';
                const playtomicLink = evt.playtomicUrl || evt.playtomic_url || evt.registration_url || evt.external_url || '';
                const appDirectLink = `${baseUrl}?event=${encodeURIComponent(evt.id)}#americanas`;

                lines.push(`${catEmoji[cat] || '🎾'} *${(evt.name || 'Americana').toUpperCase()}*`);
                lines.push(`   📅 ${dLabel} · 🕒 ${tLabel} · ${catName[cat] || 'Open'}`);
                lines.push(`   📍 ${sede} · ${spotText}`);
                if (playtomicLink) {
                    lines.push(`   🔗 Playtomic: ${playtomicLink}`);
                } else {
                    lines.push(`   🔗 Inscripción: ${appDirectLink}`);
                }
                lines.push(``);
            });

            if (activeAmericanas.length > 10) {
                lines.push(`➕ _... ¡y ${activeAmericanas.length - 10} americanas más en la app!_`);
                lines.push(``);
            }

            lines.push(`━━━━━━━━━━━━━━━━━━━━`);
            lines.push(`🎁 *¡Juega americanas y sube en el TOP 3 de Fidelidad con premios!*`);
            lines.push(`📲 Apúntate en 1 clic aquí:`);
            lines.push(`👉 ${baseUrl}#americanas`);

            window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
        }

        // =========================================================================
        // 🎁 RANKING VIRTUAL DE FIDELIDAD — MÁXIMAS AMERICANAS DISPUTADAS (TOP 3)
        // =========================================================================
        setFidelityYear(year) {
            try { window.PlayerView?.haptic?.(15); } catch (e) {}
            this.state.fidelityYear = year || 'all';
            this._forceFullRender = true;
            this.render();
        }

        toggleFidelityUpcoming(includeUpcoming) {
            try { window.PlayerView?.haptic?.(15); } catch (e) {}
            this.state.fidelityIncludeUpcoming = Boolean(includeUpcoming);
            this._forceFullRender = true;
            this.render();
        }

        onFidelitySearch(value) {
            this.state.fidelitySearch = value || '';
            clearTimeout(this._fidelitySearchDebounce);
            this._fidelitySearchDebounce = setTimeout(() => {
                const input = document.getElementById('fidelity-search-input');
                const pos = input ? input.selectionStart : null;
                this._forceFullRender = true;
                this.render();
                setTimeout(() => {
                    const newIn = document.getElementById('fidelity-search-input');
                    if (newIn) {
                        newIn.focus();
                        if (pos !== null) {
                            try { newIn.setSelectionRange(pos, pos); } catch (_) {}
                        }
                    }
                }, 0);
            }, 140);
        }

        computeAmericanasFidelityRanking(yearFilter = 'all', includeUpcoming = false) {
            const allAmericanas = this.getAllSortedEvents().filter(e => {
                if (!e || e.type !== 'americana') return false;
                const st = (e.status || '').toLowerCase().trim();
                if (st === 'cancelled' || st === 'cancelado' || st === 'anulado') return false;
                return true;
            });

            // Años disponibles dinámicamente (todas las americanas disputadas y futuras)
            const yearsSet = new Set();
            allAmericanas.forEach(e => {
                const d = e.normDate || e.date || '';
                const yMatch = String(d).match(/\b(20\d{2})\b/);
                if (yMatch) yearsSet.add(yMatch[1]);
            });
            const availableYears = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));

            const filteredAmericanas = allAmericanas.filter(e => {
                if (!yearFilter || yearFilter === 'all') return true;
                const d = e.normDate || e.date || '';
                return String(d).includes(String(yearFilter));
            });

            const playersMap = new Map();
            const nameKeyToMainKey = new Map();

            let disputedEventsCount = 0;
            let upcomingEventsCount = 0;

            filteredAmericanas.forEach(evt => {
                const isDisputed = this.isEventFinished(evt) || evt.status === 'live';
                if (isDisputed) disputedEventsCount++;
                else upcomingEventsCount++;

                const rawPlayers = (evt.players && evt.players.length > 0)
                    ? evt.players
                    : (evt.registeredPlayers || []);

                if (!Array.isArray(rawPlayers) || rawPlayers.length === 0) return;

                const seenInEvent = new Set();

                rawPlayers.forEach(p => {
                    if (!p) return;
                    const rawName = (p.name || p.displayName || p.playerName || '').trim();
                    const rawUid = (p.uid || p.id || '').trim();
                    if (!rawName && !rawUid) return;

                    const normName = this.normalizeSearchText(rawName);
                    // Evitar placeholders genéricos
                    if (!rawUid && (!normName || normName === 'jugador' || normName === 'libre' || normName === 'tbd' || normName === 'invitado')) return;

                    // Deduplicación inteligente: priorizar uid, pero unir con registros manuales del mismo nombre
                    let mainKey = rawUid ? `uid:${rawUid}` : `name:${normName}`;
                    if (normName && nameKeyToMainKey.has(normName)) {
                        mainKey = nameKeyToMainKey.get(normName);
                    } else if (rawUid && playersMap.has(`uid:${rawUid}`)) {
                        mainKey = `uid:${rawUid}`;
                        if (normName) nameKeyToMainKey.set(normName, mainKey);
                    } else {
                        if (normName) nameKeyToMainKey.set(normName, mainKey);
                    }

                    if (seenInEvent.has(mainKey)) return;
                    seenInEvent.add(mainKey);

                    const existing = playersMap.get(mainKey) || {
                        key: mainKey,
                        uid: rawUid || null,
                        name: rawName || 'Jugador SomosPadel',
                        photo: p.photoURL || p.photo_url || p.photo || null,
                        level: p.level || p.self_rate_level || null,
                        disputedCount: 0,
                        upcomingCount: 0,
                        totalCount: 0,
                        lastDate: '',
                        events: []
                    };

                    if (!existing.uid && rawUid) existing.uid = rawUid;
                    if (!existing.photo && (p.photoURL || p.photo_url || p.photo)) {
                        existing.photo = p.photoURL || p.photo_url || p.photo;
                    }
                    if (!existing.level && (p.level || p.self_rate_level)) {
                        existing.level = p.level || p.self_rate_level;
                    }
                    if (rawName && rawName.length > existing.name.length) {
                        existing.name = rawName;
                    }

                    if (isDisputed) existing.disputedCount++;
                    else existing.upcomingCount++;
                    existing.totalCount = existing.disputedCount + existing.upcomingCount;

                    const evDate = evt.normDate || evt.date || '';
                    if (evDate && evDate > existing.lastDate) existing.lastDate = evDate;

                    existing.events.push({
                        id: evt.id,
                        name: evt.name || 'Americana SomosPadel',
                        date: evt.date || evt.normDate || '',
                        normDate: evt.normDate || '',
                        sede: evt.sede || evt.location || 'SomosPadel',
                        isDisputed
                    });

                    playersMap.set(mainKey, existing);
                });
            });

            // Filtrar según modo (Solo Disputadas vs Disputadas + Próximas)
            const ranking = Array.from(playersMap.values())
                .map(pl => ({
                    ...pl,
                    scoreCount: includeUpcoming ? pl.totalCount : pl.disputedCount
                }))
                .filter(pl => pl.scoreCount > 0)
                .sort((a, b) => {
                    if (b.scoreCount !== a.scoreCount) return b.scoreCount - a.scoreCount;
                    if (b.disputedCount !== a.disputedCount) return b.disputedCount - a.disputedCount;
                    if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
                    return (b.lastDate || '').localeCompare(a.lastDate || '');
                });

            return {
                ranking,
                availableYears,
                totalEvents: filteredAmericanas.length,
                disputedEventsCount,
                upcomingEventsCount
            };
        }

        showFidelityPlayerHistory(playerKey) {
            const yearFilter = this.state.fidelityYear || 'all';
            const includeUpcoming = Boolean(this.state.fidelityIncludeUpcoming);
            const { ranking } = this.computeAmericanasFidelityRanking(yearFilter, includeUpcoming);
            const player = ranking.find(p => p.key === playerKey);
            if (!player) return;

            const modalId = 'fidelity-player-history-modal';
            const existing = document.getElementById(modalId);
            if (existing) existing.remove();

            const sortedEvs = [...player.events].sort((a, b) => (b.normDate || '').localeCompare(a.normDate || ''));
            const modal = document.createElement('div');
            modal.id = modalId;
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,17,21,0.78); backdrop-filter:blur(6px); z-index:13500; display:flex; align-items:center; justify-content:center; padding:16px; box-sizing:border-box; font-family:Outfit,sans-serif;';
            modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

            modal.innerHTML = `
                <div style="width:100%; max-width:460px; max-height:82vh; background:#1c1f26; border:1px solid rgba(212,175,55,0.35); border-radius:20px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 20px 45px rgba(0,0,0,0.45);">
                    <div style="padding:16px 18px; border-bottom:1px solid rgba(255,255,255,0.07); display:flex; align-items:center; justify-content:space-between; gap:10px; background:#232730;">
                        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                            ${player.photo
                                ? `<img src="${player.photo}" style="width:42px; height:42px; border-radius:50%; object-fit:cover; border:2px solid #d4af37;">`
                                : `<div style="width:42px; height:42px; border-radius:50%; background:#d4af37; color:#181a1f; font-weight:950; display:flex; align-items:center; justify-content:center; font-size:1.05rem;">${(player.name || 'J').charAt(0).toUpperCase()}</div>`
                            }
                            <div style="min-width:0;">
                                <div style="color:#f8fafc; font-weight:900; font-size:1rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${player.name}</div>
                                <div style="color:#d4af37; font-size:0.72rem; font-weight:800;">
                                    ${player.disputedCount} disputadas${player.upcomingCount > 0 ? ` · +${player.upcomingCount} próximas` : ''}
                                </div>
                            </div>
                        </div>
                        <button onclick="document.getElementById('${modalId}')?.remove()" style="width:32px; height:32px; border-radius:50%; background:rgba(255,255,255,0.08); border:none; color:#e2e8f0; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div style="padding:14px 16px; overflow-y:auto; display:flex; flex-direction:column; gap:8px;">
                        ${sortedEvs.map(ev => `
                            <div style="background:#232730; border:1px solid rgba(255,255,255,0.06); border-radius:12px; padding:10px 12px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                                <div style="min-width:0;">
                                    <div style="color:#f1f5f9; font-size:0.78rem; font-weight:850; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${ev.name}</div>
                                    <div style="color:#9ca3af; font-size:0.68rem; font-weight:600; margin-top:2px;">${ev.date} · ${ev.sede}</div>
                                </div>
                                <span style="padding:3px 7px; border-radius:7px; font-size:0.58rem; font-weight:900; flex-shrink:0; ${ev.isDisputed ? 'background:rgba(212,175,55,0.14); color:#e5c76b; border:1px solid rgba(212,175,55,0.3);' : 'background:rgba(148,163,184,0.14); color:#cbd5e1; border:1px solid rgba(148,163,184,0.28);'}">
                                    ${ev.isDisputed ? 'DISPUTADA' : 'APUNTADO'}
                                </span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        shareFidelityWhatsApp() {
            try { window.PlayerView?.haptic?.(20); } catch (e) {}
            const yearFilter = this.state.fidelityYear || 'all';
            const includeUpcoming = Boolean(this.state.fidelityIncludeUpcoming);
            const { ranking, totalEvents, disputedEventsCount } =
                this.computeAmericanasFidelityRanking(yearFilter, includeUpcoming);

            if (!ranking || ranking.length === 0) {
                if (window.PremiumModal?.alert) {
                    window.PremiumModal.alert({ title: 'Sin datos', message: 'Aún no hay jugadores en este periodo para compartir.', type: 'info' });
                }
                return;
            }

            const periodoLabel = yearFilter === 'all' ? 'HISTÓRICO OFICIAL' : `TEMPORADA ${yearFilter}`;
            const modoLabel = includeUpcoming ? 'Disputadas + Próximas' : 'Solo Disputadas';
            const evCount = includeUpcoming ? totalEvents : disputedEventsCount;

            const numEmoji = (n) => {
                const map = { 4: '4️⃣', 5: '5️⃣', 6: '6️⃣', 7: '7️⃣', 8: '8️⃣', 9: '9️⃣', 10: '🔟' };
                return map[n] || `*#${n}*`;
            };

            const lines = [];
            lines.push(`🏆 *CLUB DE FIDELIDAD · SOMOSPADEL BCN* 🎾`);
            lines.push(`━━━━━━━━━━━━━━━━━━━━`);
            lines.push(`📅 *${periodoLabel}* (${modoLabel})`);
            lines.push(`📊 *${evCount}* americanas · *${ranking.length}* jugadores`);
            lines.push(``);
            lines.push(`🎁 *ZONA DE PREMIOS — TOP 3 ANUAL* 🎁`);

            const medals = ['🥇', '🥈', '🥉'];
            const prizeTags = ['👑 *ORO*', '🥈 *PLATA*', '🥉 *BRONCE*'];
            ranking.slice(0, 3).forEach((p, i) => {
                const extra = (includeUpcoming && p.upcomingCount > 0) ? ` _(+${p.upcomingCount} próx.)_` : '';
                const plural = p.scoreCount === 1 ? 'americana' : 'americanas';
                lines.push(`${medals[i]} *${p.name}* — *${p.scoreCount}* ${plural}${extra} · ${prizeTags[i]}`);
            });

            if (ranking.length > 3) {
                lines.push(``);
                lines.push(`🔥 *CLASIFICACIÓN GENERAL (TOP 15)* 🔥`);
                ranking.slice(3, 15).forEach((p, idx) => {
                    const pos = idx + 4;
                    const badge = p.scoreCount >= 10 ? ' 🔥' : (p.scoreCount >= 5 ? ' ⚡' : (p.scoreCount >= 3 ? ' 🎾' : ''));
                    const extra = (includeUpcoming && p.upcomingCount > 0) ? ` (+${p.upcomingCount} próx.)` : '';
                    lines.push(`${numEmoji(pos)} ${p.name} — *${p.scoreCount}* jug.${extra}${badge}`);
                });
                if (ranking.length > 15) {
                    lines.push(`➕ _... ¡y ${ranking.length - 15} jugadores más sumando!_`);
                }
            }

            const baseUrl = `${window.location.origin}${window.location.pathname}`;
            const shareUrl = `${baseUrl}#fidelity_americanas`;
            lines.push(``);
            lines.push(`━━━━━━━━━━━━━━━━━━━━`);
            lines.push(`🎁 *¡El TOP 3 se lleva regalo oficial a lo largo del año!*`);
            lines.push(`📲 Mira tu puesto y apúntate a la próxima americana:`);
            lines.push(`👉 ${shareUrl}`);

            const text = lines.join('\n');
            const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(waUrl, '_blank', 'noopener,noreferrer');
        }

        renderFidelityRankingView() {
            const currentYear = String(new Date().getFullYear());
            if (this.state.fidelityYear === undefined) this.state.fidelityYear = 'all';
            if (this.state.fidelityIncludeUpcoming === undefined) this.state.fidelityIncludeUpcoming = false;
            const yearFilter = this.state.fidelityYear;
            const includeUpcoming = Boolean(this.state.fidelityIncludeUpcoming);
            const searchQuery = this.state.fidelitySearch || '';

            const { ranking, availableYears, totalEvents, disputedEventsCount, upcomingEventsCount } =
                this.computeAmericanasFidelityRanking(yearFilter, includeUpcoming);

            const top3 = ranking.slice(0, 3);
            const maxScore = ranking.length > 0 ? ranking[0].scoreCount : 1;

            // Posición del usuario actual
            const curUser = this.state.currentUser || null;
            const curUid = curUser ? curUser.uid : null;
            const curNormName = curUser ? this.normalizeSearchText(curUser.name || curUser.displayName || '') : '';
            const myIndex = curUser ? ranking.findIndex(p =>
                (curUid && p.uid === curUid) || (curNormName && this.normalizeSearchText(p.name) === curNormName)
            ) : -1;
            const myEntry = myIndex >= 0 ? ranking[myIndex] : null;
            const thirdPlaceScore = ranking.length >= 3 ? ranking[2].scoreCount : (ranking.length > 0 ? ranking[ranking.length - 1].scoreCount : 1);
            const gapToTop3 = myEntry ? Math.max(0, (thirdPlaceScore - myEntry.scoreCount) + 1) : thirdPlaceScore;

            // Filtro de búsqueda sobre la tabla
            const normSearch = this.normalizeSearchText(searchQuery);
            const filteredRows = normSearch
                ? ranking.map((p, idx) => ({ ...p, rank: idx + 1 })).filter(p => this.normalizeSearchText(p.name).includes(normSearch))
                : ranking.slice(3).map((p, idx) => ({ ...p, rank: idx + 4 }));

            const renderAvatar = (p, size, borderColor, bgFill) => {
                const initial = (p.name || 'J').charAt(0).toUpperCase();
                const fallbackHtml = `<div style="width:${size}px; height:${size}px; border-radius:50%; background:${bgFill}; color:#181a1f; font-weight:900; font-size:${Math.round(size * 0.4)}px; display:flex; align-items:center; justify-content:center; border:2px solid ${borderColor}; box-shadow:0 3px 10px rgba(0,0,0,0.28); flex-shrink:0;">${initial}</div>`;
                if (p.photo) {
                    return `<div style="position:relative; width:${size}px; height:${size}px; flex-shrink:0;">
                        <img src="${p.photo}" alt="" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';" style="width:${size}px; height:${size}px; border-radius:50%; object-fit:cover; border:2px solid ${borderColor}; box-shadow:0 3px 10px rgba(0,0,0,0.28); display:block;">
                        <div style="display:none; width:${size}px; height:${size}px; border-radius:50%; background:${bgFill}; color:#181a1f; font-weight:900; font-size:${Math.round(size * 0.4)}px; align-items:center; justify-content:center; border:2px solid ${borderColor}; box-shadow:0 3px 10px rgba(0,0,0,0.28);">${initial}</div>
                    </div>`;
                }
                return fallbackHtml;
            };

            const renderPodiumCard = (p, rank) => {
                if (!p) {
                    return `
                        <div style="flex:1; background:#23262e; border:1px dashed rgba(255,255,255,0.12); border-radius:16px; padding:14px 8px; text-align:center; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:152px;">
                            <span style="color:#6b7280; font-size:0.7rem; font-weight:800;">#${rank} VACANTE</span>
                        </div>
                    `;
                }
                // Paleta metálica MATE premium (sin neones ni glows estridentes)
                const styles = {
                    1: {
                        border: 'rgba(212, 175, 55, 0.55)',
                        accent: '#d4af37',
                        bg: '#26241e',
                        avatarFill: '#d4af37',
                        badgeBg: '#d4af37',
                        badgeText: '#181a1f',
                        prizeLabel: '🎁 PREMIO ORO',
                        crown: '<i class="fas fa-crown" style="color:#d4af37; font-size:0.98rem; margin-bottom:5px;"></i>',
                        lift: 'transform: translateY(-8px);',
                        avatarSize: 56
                    },
                    2: {
                        border: 'rgba(184, 192, 204, 0.42)',
                        accent: '#c7cfd9',
                        bg: '#232730',
                        avatarFill: '#b8c0cc',
                        badgeBg: '#d1d5db',
                        badgeText: '#181a1f',
                        prizeLabel: '🎁 PREMIO PLATA',
                        crown: '<span style="color:#b8c0cc; font-size:0.72rem; font-weight:900; margin-bottom:5px;">#2</span>',
                        lift: '',
                        avatarSize: 48
                    },
                    3: {
                        border: 'rgba(198, 134, 82, 0.48)',
                        accent: '#cf9260',
                        bg: '#26211d',
                        avatarFill: '#c68652',
                        badgeBg: '#c68652',
                        badgeText: '#181a1f',
                        prizeLabel: '🎁 PREMIO BRONCE',
                        crown: '<span style="color:#cf9260; font-size:0.72rem; font-weight:900; margin-bottom:5px;">#3</span>',
                        lift: '',
                        avatarSize: 48
                    }
                }[rank];

                return `
                    <div onclick="window.EventsController.showFidelityPlayerHistory('${p.key.replace(/'/g, "\\'")}')"
                         title="Ver americanas de ${p.name}"
                         style="
                            flex: ${rank === 1 ? '1.14' : '1'};
                            min-width: 0;
                            background: ${styles.bg};
                            border: 1.5px solid ${styles.border};
                            border-radius: 16px;
                            padding: 13px 8px 12px;
                            text-align: center;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            cursor: pointer;
                            box-shadow: 0 8px 18px rgba(0,0,0,0.22);
                            transition: transform 0.18s ease, border-color 0.18s ease;
                            ${styles.lift}
                         ">
                        ${styles.crown}
                        ${renderAvatar(p, styles.avatarSize, styles.accent, styles.avatarFill)}
                        <div style="margin-top:8px; color:#f3f4f6; font-size:${rank === 1 ? '0.82rem' : '0.74rem'}; font-weight:900; line-height:1.15; width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${p.name}
                        </div>
                        <div style="margin-top:6px; display:flex; align-items:baseline; justify-content:center; gap:3px;">
                            <span style="font-size:${rank === 1 ? '1.6rem' : '1.32rem'}; font-weight:950; color:${styles.accent}; line-height:1;">${p.scoreCount}</span>
                            <span style="font-size:0.56rem; font-weight:800; color:#9ca3af; text-transform:uppercase;">amer.</span>
                        </div>
                        ${includeUpcoming && p.upcomingCount > 0 ? `
                            <div style="font-size:0.55rem; color:#93c5fd; font-weight:800; margin-top:2px;">
                                ${p.disputedCount} jug. + ${p.upcomingCount} próx.
                            </div>
                        ` : `
                            <div style="font-size:0.55rem; color:#9ca3af; font-weight:700; margin-top:2px;">
                                disputadas
                            </div>
                        `}
                        <span style="margin-top:8px; background:${styles.badgeBg}; color:${styles.badgeText}; padding:2.5px 7px; border-radius:6px; font-size:0.52rem; font-weight:950; letter-spacing:0.3px; white-space:nowrap;">
                            ${styles.prizeLabel}
                        </span>
                    </div>
                `;
            };

            return `
                <div style="padding: 8px 10px 96px 10px; font-family: 'Outfit', sans-serif; max-width: 820px; margin: 0 auto;">
                    <!-- HERO PREMIOS TOP 3 (ACABADO CARBÓN MATE PREMIUM) -->
                    <div style="
                        background: #1c1f26;
                        border: 1px solid rgba(255, 255, 255, 0.09);
                        border-top: 2px solid #d4af37;
                        border-radius: 20px;
                        padding: 18px 16px;
                        margin-bottom: 12px;
                        box-shadow: 0 10px 24px -8px rgba(15, 23, 42, 0.35);
                    ">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:9px;">
                            <span style="display:inline-flex; align-items:center; gap:6px; background:#27251f; border:1px solid rgba(212,175,55,0.38); color:#e5c76b; padding:4px 10px; border-radius:999px; font-size:0.61rem; font-weight:900; letter-spacing:0.5px; text-transform:uppercase;">
                                <i class="fas fa-gift" style="color:#d4af37;"></i> RANKING VIRTUAL · PREMIOS TOP 3 ANUAL
                            </span>
                            <span style="font-size:0.66rem; color:#9ca3af; font-weight:750;">
                                ${includeUpcoming ? totalEvents : disputedEventsCount} americanas · ${ranking.length} jugadores
                            </span>
                        </div>
                        <h2 style="margin:0 0 6px 0; color:#f9fafb; font-size:1.28rem; font-weight:900; letter-spacing:-0.3px;">
                            Club de <span style="color:#d4af37;">Fidelidad</span> SomosPadel
                        </h2>
                        <p style="margin:0 0 14px 0; color:#b8c0cc; font-size:0.78rem; line-height:1.48;">
                            Clasificación automática de los jugadores con más <strong style="color:#f3f4f6;">Americanas disputadas</strong> con nosotros. ¡El <strong style="color:#e5c76b;">TOP 3</strong> se lleva regalo oficial a lo largo del año!
                        </p>

                        <!-- CONTROLES MATE: AÑO + MODO (Solo Jugadas por defecto) -->
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                                <button type="button" onclick="window.EventsController.setFidelityYear('all')"
                                        style="padding:5.5px 11px; border-radius:9px; font-size:0.64rem; font-weight:900; cursor:pointer; border:1px solid ${yearFilter === 'all' ? '#d4af37' : 'rgba(255,255,255,0.12)'}; background:${yearFilter === 'all' ? '#d4af37' : '#252932'}; color:${yearFilter === 'all' ? '#181a1f' : '#d1d5db'};">
                                    HISTÓRICO
                                </button>
                                ${availableYears.map(y => `
                                    <button type="button" onclick="window.EventsController.setFidelityYear('${y}')"
                                            style="padding:5.5px 11px; border-radius:9px; font-size:0.64rem; font-weight:900; cursor:pointer; border:1px solid ${yearFilter === y ? '#d4af37' : 'rgba(255,255,255,0.12)'}; background:${yearFilter === y ? '#d4af37' : '#252932'}; color:${yearFilter === y ? '#181a1f' : '#d1d5db'};">
                                        ${y}${y === currentYear ? ' ★' : ''}
                                    </button>
                                `).join('')}
                            </div>

                            <div style="display:inline-flex; background:#252932; border:1px solid rgba(255,255,255,0.1); border-radius:10px; padding:2.5px; gap:2px;">
                                <button type="button" onclick="window.EventsController.toggleFidelityUpcoming(false)"
                                        style="padding:5px 10px; border-radius:8px; border:none; font-size:0.62rem; font-weight:900; cursor:pointer; background:${!includeUpcoming ? '#f1f5f9' : 'transparent'}; color:${!includeUpcoming ? '#181a1f' : '#9ca3af'};">
                                    SOLO JUGADAS (${disputedEventsCount})
                                </button>
                                <button type="button" onclick="window.EventsController.toggleFidelityUpcoming(true)"
                                        style="padding:5px 10px; border-radius:8px; border:none; font-size:0.62rem; font-weight:900; cursor:pointer; background:${includeUpcoming ? '#f1f5f9' : 'transparent'}; color:${includeUpcoming ? '#181a1f' : '#9ca3af'};">
                                    + PRÓXIMAS (${disputedEventsCount + upcomingEventsCount})
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- PODIO TOP 3 PREMIADOS (FONDO PIZARRA MATE) -->
                    ${ranking.length > 0 ? `
                        <div style="
                            background: #181b21;
                            border: 1px solid rgba(255, 255, 255, 0.08);
                            border-radius: 20px;
                            padding: 20px 10px 14px;
                            margin-bottom: 12px;
                            box-shadow: 0 10px 22px -8px rgba(15, 23, 42, 0.28);
                        ">
                            <div style="text-align:center; margin-bottom:16px;">
                                <span style="font-size:0.62rem; font-weight:900; color:#e5c76b; letter-spacing:1.1px; text-transform:uppercase;">
                                    🏆 ZONA DE PREMIOS · TOP 3 FIDELIDAD 🏆
                                </span>
                            </div>
                            <div style="display:flex; align-items:flex-end; justify-content:center; gap:8px;">
                                ${renderPodiumCard(top3[1], 2)}
                                ${renderPodiumCard(top3[0], 1)}
                                ${renderPodiumCard(top3[2], 3)}
                            </div>
                            <div style="text-align:center; margin-top:11px; font-size:0.64rem; color:#8b94a3; font-weight:600;">
                                Toca cualquier jugador para ver su historial de americanas
                            </div>
                        </div>
                    ` : `
                        <div style="background:#f8f9fa; border:1px dashed #cbd5e1; border-radius:18px; padding:42px 20px; text-align:center; margin-bottom:12px;">
                            <i class="fas fa-trophy" style="font-size:1.9rem; color:#d4af37; margin-bottom:10px;"></i>
                            <div style="font-weight:900; color:#1e293b; font-size:1rem;">Aún no hay americanas disputadas en este periodo</div>
                            <div style="color:#64748b; font-size:0.78rem; margin-top:4px;">En cuanto finalicen americanas, el ranking se actualizará automáticamente.</div>
                        </div>
                    `}

                    <!-- TARJETA: TU POSICIÓN ACTUAL (MATE LIMPIO) -->
                    ${curUser ? `
                        <div style="
                            background: ${myEntry && myIndex < 3 ? '#fbf8ee' : '#f8f9fa'};
                            border: 1px solid ${myEntry && myIndex < 3 ? '#d4af37' : '#e2e6ec'};
                            border-radius: 16px;
                            padding: 12px 14px;
                            margin-bottom: 12px;
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            gap: 10px;
                        ">
                            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                                <div style="width:38px; height:38px; border-radius:11px; background:#1c1f26; color:#e5c76b; font-weight:950; font-size:0.88rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                                    ${myEntry ? `#${myIndex + 1}` : '—'}
                                </div>
                                <div style="min-width:0;">
                                    <div style="font-size:0.78rem; font-weight:900; color:#181a1f;">
                                        ${myEntry ? (myIndex < 3 ? '¡ESTÁS EN ZONA DE PREMIO TOP 3! 🎉' : `Tu posición: #${myIndex + 1} (${myEntry.scoreCount} americanas)`) : 'Aún no estrenas el ranking'}
                                    </div>
                                    <div style="font-size:0.68rem; color:#525866; font-weight:650; margin-top:1px;">
                                        ${myEntry
                                            ? (myIndex < 3 ? `Llevas ${myEntry.scoreCount} americanas · ¡Mantén el ritmo para asegurar tu regalo!` : `Te faltan ${gapToTop3} ${gapToTop3 === 1 ? 'americana' : 'americanas'} para entrar en el TOP 3`)
                                            : 'Apúntate a tu primera Americana para empezar a sumar y optar a premios'
                                        }
                                    </div>
                                </div>
                            </div>
                            <button type="button" onclick="window.EventsController.setTab('events')"
                                    style="background:#1c1f26; color:#e5c76b; border:1px solid #d4af37; padding:7px 11px; border-radius:10px; font-size:0.64rem; font-weight:900; cursor:pointer; flex-shrink:0;">
                                + SUMAR
                            </button>
                        </div>
                    ` : ''}

                    <!-- BUSCADOR + CLASIFICACIÓN COMPLETA (PIEDRA MATE) -->
                    ${ranking.length > 0 ? `
                        <div style="background:#ffffff; border:1px solid #e2e6ec; border-radius:18px; padding:14px; box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; flex-wrap:wrap;">
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <div style="font-size:0.8rem; font-weight:900; color:#181a1f; text-transform:uppercase; letter-spacing:0.3px;">
                                        <i class="fas fa-list-ol" style="color:#b8922e; margin-right:5px;"></i> Clasificación General
                                    </div>
                                    <button type="button"
                                            onclick="window.EventsController.shareFidelityWhatsApp()"
                                            title="Compartir clasificación completa por WhatsApp"
                                            style="
                                                background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
                                                color: #ffffff;
                                                border: none;
                                                border-radius: 10px;
                                                padding: 6px 11px;
                                                font-size: 0.66rem;
                                                font-weight: 900;
                                                letter-spacing: 0.3px;
                                                cursor: pointer;
                                                display: inline-flex;
                                                align-items: center;
                                                gap: 5px;
                                                box-shadow: 0 4px 12px rgba(37, 211, 102, 0.32);
                                                transition: transform 0.15s ease, box-shadow 0.15s ease;
                                            "
                                            onmouseover="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 6px 16px rgba(37, 211, 102, 0.42)';"
                                            onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(37, 211, 102, 0.32)';">
                                        <i class="fab fa-whatsapp" style="font-size: 0.85rem;"></i>
                                        <span>COMPARTIR</span>
                                    </button>
                                </div>
                                <div style="position:relative; flex:1; max-width:220px; min-width:150px;">
                                    <i class="fas fa-search" style="position:absolute; left:10px; top:50%; transform:translateY(-50%); color:#9ca3af; font-size:0.7rem;"></i>
                                    <input id="fidelity-search-input"
                                           type="text"
                                           placeholder="Buscar jugador..."
                                           value="${searchQuery.replace(/"/g, '&quot;')}"
                                           oninput="window.EventsController.onFidelitySearch(this.value)"
                                           style="width:100%; box-sizing:border-box; background:#f4f5f7; border:1px solid #dfe3ea; border-radius:10px; padding:6px 10px 6px 28px; font-size:0.74rem; font-weight:750; color:#181a1f; font-family:Outfit,sans-serif; outline:none;">
                                </div>
                            </div>

                            <div style="display:flex; flex-direction:column; gap:7px;">
                                ${filteredRows.length === 0 ? `
                                    <div style="padding:24px; text-align:center; color:#6b7280; font-size:0.78rem; font-weight:700;">
                                        No se encontraron jugadores con "${searchQuery}".
                                    </div>
                                ` : filteredRows.map(p => {
                                    const pct = Math.max(8, Math.round((p.scoreCount / maxScore) * 100));
                                    const isMe = myEntry && myEntry.key === p.key;
                                    const milestone = p.scoreCount >= 10 ? '🔥 LEYENDA' : (p.scoreCount >= 5 ? '⚡ FIEL' : (p.scoreCount >= 3 ? '🎾 HABITUAL' : ''));
                                    return `
                                        <div onclick="window.EventsController.showFidelityPlayerHistory('${p.key.replace(/'/g, "\\'")}')"
                                             style="
                                                display:flex;
                                                align-items:center;
                                                gap:10px;
                                                padding:9px 11px;
                                                border-radius:13px;
                                                background:${isMe ? '#fbf8ee' : '#f7f8fa'};
                                                border:1px solid ${isMe ? '#d4af37' : '#e5e7eb'};
                                                cursor:pointer;
                                                transition:border-color 0.15s;
                                             "
                                             onmouseover="this.style.borderColor='#d4af37';"
                                             onmouseout="this.style.borderColor='${isMe ? '#d4af37' : '#e5e7eb'}';">
                                            <div style="min-width:28px; text-align:center; font-weight:900; font-size:0.8rem; color:${p.rank <= 3 ? '#b8922e' : '#6b7280'};">
                                                #${p.rank}
                                            </div>
                                            ${renderAvatar(p, 34, isMe ? '#d4af37' : '#cbd5e1', '#d1d5db')}
                                            <div style="flex:1; min-width:0;">
                                                <div style="display:flex; align-items:center; gap:6px;">
                                                    <span style="font-size:0.82rem; font-weight:850; color:#181a1f; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                        ${p.name}${isMe ? ' (Tú)' : ''}
                                                    </span>
                                                    ${milestone ? `<span style="font-size:0.54rem; font-weight:900; background:#e5e7eb; color:#374151; padding:1.5px 5px; border-radius:6px; flex-shrink:0;">${milestone}</span>` : ''}
                                                </div>
                                                <div style="width:100%; height:4px; background:#e5e7eb; border-radius:4px; overflow:hidden; margin-top:5px;">
                                                    <div style="width:${pct}%; height:100%; background:#c9a227;"></div>
                                                </div>
                                            </div>
                                            <div style="text-align:right; flex-shrink:0;">
                                                <div style="font-size:0.98rem; font-weight:950; color:#181a1f; line-height:1;">${p.scoreCount}</div>
                                                <div style="font-size:0.55rem; font-weight:750; color:#6b7280; text-transform:uppercase;">
                                                    ${includeUpcoming && p.upcomingCount > 0 ? `+${p.upcomingCount} próx.` : 'jug.'}
                                                </div>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
        }

        renderClubBenefitsModal() {
            const modalId = 'club-benefits-modal';
            if (document.getElementById(modalId)) return;

            const modal = document.createElement('div');
            modal.id = modalId;
            modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.88); z-index: 13000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(8px); animation: fadeIn 0.3s ease; padding: 18px; box-sizing: border-box;`;

            modal.innerHTML = `
                <div style="background: linear-gradient(145deg, #0f172a 0%, #020617 100%); width: 100%; max-width: 520px; border-radius: 24px; border: 1.5px solid rgba(204, 255, 0, 0.3); display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 60px -10px rgba(0, 0, 0, 0.8), 0 0 30px rgba(204, 255, 0, 0.15); font-family: 'Outfit', -apple-system, sans-serif;">
                    <div style="padding: 20px 22px; background: rgba(255,255,255,0.03); border-bottom: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div style="width: 38px; height: 38px; background: rgba(204,255,0,0.12); border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(204,255,0,0.3);">
                                <i class="fas fa-handshake" style="color: #CCFF00; font-size: 1.1rem;"></i>
                            </div>
                            <div>
                                <h2 style="margin:0; color: white; font-size: 1.15rem; font-weight: 900; letter-spacing: -0.3px;">ESPACIO <span style="color: #CCFF00;">CLUBES & ORGANIZADORES</span></h2>
                                <p style="margin: 2px 0 0; color: #94a3b8; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Impulsa tus Americanas en Barcelona</p>
                            </div>
                        </div>
                        <button id="close-club-btn" style="background: rgba(255,255,255,0.08); border: none; color: white; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s;"><i class="fas fa-times"></i></button>
                    </div>
                    <div style="padding: 22px 24px; overflow-y: auto; max-height: 65vh; display: flex; flex-direction: column; gap: 16px;">
                        <div style="background: rgba(204,255,0,0.05); border: 1px dashed rgba(204,255,0,0.3); border-radius: 16px; padding: 14px 16px; display: flex; align-items: center; gap: 12px;">
                            <i class="fas fa-bolt" style="color: #CCFF00; font-size: 1.4rem;"></i>
                            <div>
                                <div style="color: #CCFF00; font-weight: 900; font-size: 0.85rem;">Publica tus torneos y llena pistas</div>
                                <div style="color: #cbd5e1; font-size: 0.75rem; margin-top: 2px;">Conéctate con la mayor comunidad de jugadores de pádel de Barcelona y digitaliza tu operativa.</div>
                            </div>
                        </div>

                        <!-- Ventaja 1 -->
                        <div style="display: flex; gap: 14px; align-items: flex-start;">
                            <div style="width: 36px; height: 36px; min-width: 36px; background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 10px; display: flex; align-items: center; justify-content: center;">
                                <i class="fas fa-users" style="color: #38bdf8; font-size: 0.95rem;"></i>
                            </div>
                            <div>
                                <h4 style="margin: 0; color: #fff; font-size: 0.9rem; font-weight: 800;">1. Jugadores Activos de Inmediato</h4>
                                <p style="margin: 4px 0 0; color: #94a3b8; font-size: 0.78rem; line-height: 1.45;">No empieces de cero para llenar tus pistas. Tus eventos se muestran en tiempo real con inscripciones abiertas y avisos a jugadores por nivel.</p>
                            </div>
                        </div>

                        <!-- Ventaja 2 -->
                        <div style="display: flex; gap: 14px; align-items: flex-start;">
                            <div style="width: 36px; height: 36px; min-width: 36px; background: rgba(204, 255, 0, 0.15); border: 1px solid rgba(204, 255, 0, 0.3); border-radius: 10px; display: flex; align-items: center; justify-content: center;">
                                <i class="fas fa-tv" style="color: #CCFF00; font-size: 0.95rem;"></i>
                            </div>
                            <div>
                                <h4 style="margin: 0; color: #fff; font-size: 0.9rem; font-weight: 800;">2. Torre de Control Digital (Sin Papel ni Boli)</h4>
                                <p style="margin: 4px 0 0; color: #94a3b8; font-size: 0.78rem; line-height: 1.45;">Rotaciones automáticas de pistas, subidas/bajadas, tanteo en directo desde el móvil de los jugadores y ranking instantáneo.</p>
                            </div>
                        </div>

                        <!-- Ventaja 3 -->
                        <div style="display: flex; gap: 14px; align-items: flex-start;">
                            <div style="width: 36px; height: 36px; min-width: 36px; background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 10px; display: flex; align-items: center; justify-content: center;">
                                <i class="fas fa-shield-halved" style="color: #c084fc; font-size: 0.95rem;"></i>
                            </div>
                            <div>
                                <h4 style="margin: 0; color: #fff; font-size: 0.9rem; font-weight: 800;">3. Ficha de Club Colaborador & GPS</h4>
                                <p style="margin: 4px 0 0; color: #94a3b8; font-size: 0.78rem; line-height: 1.45;">Tu club destacado con insignia de Club Verificado, fotos, dirección e indicaciones GPS directas en un toque para los asistentes.</p>
                            </div>
                        </div>

                        <!-- Ventaja 4 -->
                        <div style="display: flex; gap: 14px; align-items: flex-start;">
                            <div style="width: 36px; height: 36px; min-width: 36px; background: rgba(34, 197, 94, 0.15); border: 1px solid rgba(34, 197, 94, 0.3); border-radius: 10px; display: flex; align-items: center; justify-content: center;">
                                <i class="fas fa-gift" style="color: #4ade80; font-size: 0.95rem;"></i>
                            </div>
                            <div>
                                <h4 style="margin: 0; color: #fff; font-size: 0.9rem; font-weight: 800;">4. Prueba Gratuita Sin Compromiso</h4>
                                <p style="margin: 4px 0 0; color: #94a3b8; font-size: 0.78rem; line-height: 1.45;">Colabora con nosotros sin cuotas fijas. Gestiona tus primeros eventos con el software de SomosPadel 100% gratis.</p>
                            </div>
                        </div>
                    </div>
                    <div style="padding: 16px 22px; background: rgba(0,0,0,0.4); border-top: 1px solid rgba(255,255,255,0.06); display: flex; flex-direction: column; gap: 10px;">
                        <a href="https://wa.me/34649219350?text=¡Hola%20Alex!%20Soy%20organizador/club%20de%20pádel%20y%20me%20gustaría%20publicar%20mis%20americanas%20en%20SomosPadel%20BCN." 
                           target="_blank" 
                           rel="noopener noreferrer" 
                           style="background: #25D366; color: #000; padding: 14px; border-radius: 14px; font-weight: 950; font-size: 0.88rem; text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 4px 20px rgba(37, 211, 102, 0.4); transition: transform 0.2s;">
                            <i class="fab fa-whatsapp" style="font-size: 1.25rem;"></i> CONTACTAR PARA PUBLICAR TORNEO
                        </a>
                        <button id="close-club-action" style="background: transparent; border: 1px solid rgba(255,255,255,0.15); color: #94a3b8; padding: 10px; border-radius: 12px; font-weight: 700; font-size: 0.8rem; cursor: pointer;">CERRAR</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            const close = () => { modal.style.opacity = '0'; setTimeout(() => modal.remove(), 300); };
            document.getElementById('close-club-btn').onclick = close;
            document.getElementById('close-club-action').onclick = close;
        }

        toggleOrganizerBanner() {
            const banner = document.getElementById('organizer-collapsible-banner');
            const label = document.getElementById('organizer-banner-toggle-label');
            const arrow = document.getElementById('organizer-banner-toggle-arrow');
            const btn = document.getElementById('btn-toggle-organizer-banner');
            if (!banner) return;

            const isHidden = banner.style.display === 'none' || banner.style.display === '';
            if (isHidden) {
                banner.style.display = 'block';
                if (label) label.textContent = 'Ocultar';
                if (arrow) arrow.style.transform = 'rotate(180deg)';
                if (btn) btn.setAttribute('aria-expanded', 'true');
            } else {
                banner.style.display = 'none';
                if (label) label.textContent = 'Mostrar';
                if (arrow) arrow.style.transform = 'rotate(0deg)';
                if (btn) btn.setAttribute('aria-expanded', 'false');
            }
        }

        renderEventsList(onlyMine, onlyEntrenos = false, showBothTypes = false) {
            let events = this.getAllSortedEvents();
            const { month, category } = this.state.filters;
            const uid = this.state.currentUser ? this.state.currentUser.uid : null;
            const todayStr = this.getTodayStr();

            if (!onlyMine) {
                events = events.filter(e => {
                    const isEnt = e.type === 'entreno' || (e.name || e.title || '').toLowerCase().includes('entreno');
                    const isCorrectType = showBothTypes ? true : (onlyEntrenos ? isEnt : !isEnt);

                    // Si el evento está finalizado o vencido por fecha/horario (día anterior), no va en eventos activos
                    if (this.isEventFinished(e)) return false;
                    const d = e.normDate || e.date;
                    if (d && d < todayStr) return false;

                    return isCorrectType;
                });
            } else if (onlyMine) {
                if (!uid) return '<div style="text-align:center; padding:40px; color:#888;">Debes iniciar sesión.</div>';
                events = events.filter(e => {
                    const players = e.players || e.registeredPlayers || [];
                    return players.some(p => p.uid === uid || p.id === uid);
                });
            }

            // 1. Filtrado por mes
            if (month && month !== 'all') {
                events = events.filter(e => e.normDate && e.normDate.startsWith(month));
            }

            // 2. Filtrado robusto por categoría
            if (category && category !== 'all') {
                events = events.filter(e => {
                    const normCat = this.getNormalizedCategory(e);
                    return normCat === category;
                });
            }

            // 3. Filtrado por estado (todos / con plazas / en juego)
            const statusFilter = this.state.filters.status || 'all';
            if (statusFilter === 'available') {
                events = events.filter(e => {
                    const players = e.players || e.registeredPlayers || [];
                    const maxCourts = parseInt(e.courts || e.max_courts || (e.max_players ? Math.ceil(parseInt(e.max_players) / 4) : 4));
                    const maxP = parseInt(e.max_players || e.maxPlayers || (maxCourts * 4));
                    return players.length < maxP;
                });
            } else if (statusFilter === 'live') {
                events = events.filter(e => e.status === 'live');
            } else if (statusFilter === 'open') {
                events = events.filter(e => e.status === 'open' || !e.status);
            }

            // 3b. Filtrado inteligente "Para mi nivel"
            if (this.state.filters.myLevel) {
                events = events.filter(e => this.isEventIdealForUser(e));
            }

            // Filtrado dinámico por búsqueda de texto (sin acentos, multi-palabra, todos los campos relevantes)
            if (this.state.filters.searchQuery && this.state.filters.searchQuery.trim()) {
                const tokens = this.normalizeSearchText(this.state.filters.searchQuery).split(/\s+/).filter(Boolean);
                const catLabels = { male: 'masculino masculina chicos hombres', female: 'femenino femenina chicas mujeres', mixed: 'mixto mixta mixtos', open: 'open abierta abierto' };
                events = events.filter(e => {
                    const levelMin = (e.level_min || e.min_level || '').toString();
                    const levelMax = (e.level_max || e.max_level || '').toString();
                    const haystack = this.normalizeSearchText([
                        e.name, e.title, e.sede, e.location, e.address, e.city,
                        e.pair_mode, e.format, e.mode, e.category, e.gender,
                        catLabels[this.getNormalizedCategory(e)] || '',
                        e.club, e.organizer, (e.is_external ? 'externa' : 'somospadel'),
                        e.level, levelMin, levelMax, (levelMin && levelMax) ? levelMin + ' - ' + levelMax : '',
                        e.date, e.normDate, e.time, e.status
                    ].filter(v => v !== undefined && v !== null && v !== '').join(' '));
                    return tokens.every(t => haystack.includes(t));
                });
            }

            const isAmericanasSection = this.state.activeTab === 'events';
            const organizerBannerHtml = isAmericanasSection ? `
                <div class="organizer-promo-wrapper" style="margin-bottom: 16px;">
                    <!-- Botón disparador para mostrar/ocultar el espacio de clubes -->
                    <button id="btn-toggle-organizer-banner" 
                            onclick="window.EventsController.toggleOrganizerBanner()" 
                            aria-expanded="false"
                            style="
                                width: 100%;
                                background: linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(30, 41, 59, 0.94) 100%);
                                border: 1.5px solid rgba(204, 255, 0, 0.35);
                                color: #ffffff;
                                padding: 11px 16px;
                                border-radius: 18px;
                                font-family: 'Outfit', sans-serif;
                                font-weight: 850;
                                font-size: 0.78rem;
                                display: flex;
                                align-items: center;
                                justify-content: space-between;
                                cursor: pointer;
                                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
                                transition: all 0.25s ease;
                            "
                            onmouseover="this.style.borderColor='#CCFF00'; this.style.transform='translateY(-1px)';"
                            onmouseout="this.style.borderColor='rgba(204, 255, 0, 0.35)'; this.style.transform='translateY(0)';"
                    >
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 10px; background: rgba(204, 255, 0, 0.15); color: #CCFF00; font-size: 0.85rem; box-shadow: 0 0 10px rgba(204,255,0,0.25);">
                                <i class="fas fa-crown"></i>
                            </span>
                            <div style="text-align: left;">
                                <div style="color: #ffffff; font-size: 0.82rem; font-weight: 950; letter-spacing: -0.2px;">
                                    ¿Organizas Americanas? <span style="color: #CCFF00;">Espacio Clubes</span>
                                </div>
                                <div style="color: #94a3b8; font-size: 0.62rem; font-weight: 700;">Publica tus torneos en SomosPadel Barcelona</div>
                            </div>
                        </div>
                        <div id="organizer-banner-toggle-badge" style="font-size: 0.68rem; color: #CCFF00; display: flex; align-items: center; gap: 5px; background: rgba(204, 255, 0, 0.1); padding: 5px 11px; border-radius: 20px; border: 1px solid rgba(204, 255, 0, 0.25); flex-shrink: 0; font-weight: 850;">
                            <span id="organizer-banner-toggle-label">Mostrar</span>
                            <i id="organizer-banner-toggle-arrow" class="fas fa-chevron-down" style="font-size: 0.62rem; transition: transform 0.3s ease;"></i>
                        </div>
                    </button>

                    <!-- Contenedor desplegable (oculto por defecto) -->
                    <div id="organizer-collapsible-banner" style="display: none; margin-top: 10px; animation: bannerSlideDown 0.35s cubic-bezier(0.16, 1, 0.3, 1);">
                        <div class="organizer-promo-banner" style="
                            background: linear-gradient(135deg, rgba(11, 17, 32, 0.98) 0%, rgba(15, 23, 42, 0.98) 50%, rgba(3, 7, 18, 0.98) 100%);
                            border: 1px solid rgba(204, 255, 0, 0.32);
                            border-radius: 22px;
                            padding: 18px 20px;
                            position: relative;
                            overflow: hidden;
                            box-shadow: 0 16px 36px -10px rgba(0, 0, 0, 0.75), 0 0 25px -5px rgba(204, 255, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.12);
                            backdrop-filter: blur(16px);
                        ">
                            <!-- Ambient Glow Orbs -->
                            <div style="position: absolute; top: -35px; left: -35px; width: 140px; height: 140px; background: radial-gradient(circle, rgba(204, 255, 0, 0.18) 0%, transparent 70%); filter: blur(25px); pointer-events: none;"></div>
                            <div style="position: absolute; bottom: -35px; right: -35px; width: 150px; height: 150px; background: radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%); filter: blur(30px); pointer-events: none;"></div>
                            
                            <!-- Decorative Background Watermark -->
                            <i class="fas fa-trophy" style="position: absolute; right: -12px; bottom: -18px; font-size: 7.5rem; color: #CCFF00; opacity: 0.04; transform: rotate(-12deg); pointer-events: none; z-index: 1;"></i>

                            <div style="position: relative; z-index: 2;">
                                <!-- Top Header: Badge + Glowing Trophy Emblem + Close Button -->
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px;">
                                    <div style="display: inline-flex; align-items: center; gap: 6px; background: linear-gradient(135deg, rgba(204, 255, 0, 0.14) 0%, rgba(56, 189, 248, 0.08) 100%); border: 1px solid rgba(204, 255, 0, 0.35); padding: 4px 11px; border-radius: 999px; box-shadow: 0 2px 8px rgba(0,0,0,0.25);">
                                        <i class="fas fa-crown" style="color: #CCFF00; font-size: 0.68rem;"></i>
                                        <span style="color: #CCFF00; font-size: 0.64rem; font-weight: 950; text-transform: uppercase; letter-spacing: 0.8px;">ESPACIO CLUBES & ORGANIZADORES</span>
                                    </div>

                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <div style="width: 40px; height: 40px; border-radius: 12px; background: linear-gradient(135deg, rgba(204, 255, 0, 0.18) 0%, rgba(56, 189, 248, 0.12) 100%); border: 1.5px solid rgba(204, 255, 0, 0.4); display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4);">
                                            <i class="fas fa-trophy" style="color: #CCFF00; font-size: 1.15rem; filter: drop-shadow(0 2px 6px rgba(204, 255, 0, 0.45));"></i>
                                        </div>
                                        <button onclick="window.EventsController.toggleOrganizerBanner()" 
                                                style="width: 32px; height: 32px; border-radius: 50%; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); color: #94a3b8; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;" 
                                                title="Ocultar espacio clubes"
                                                onmouseover="this.style.background='rgba(255,255,255,0.18)'; this.style.color='#ffffff';"
                                                onmouseout="this.style.background='rgba(255,255,255,0.08)'; this.style.color='#94a3b8';">
                                            <i class="fas fa-times" style="font-size: 0.75rem;"></i>
                                        </button>
                                    </div>
                                </div>

                                <!-- Headline -->
                                <h3 style="margin: 0 0 6px; color: #ffffff; font-size: 1.15rem; font-weight: 950; line-height: 1.25; letter-spacing: -0.4px;">
                                    ¿Organizas Americanas en <span style="background: linear-gradient(90deg, #CCFF00, #38bdf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Barcelona</span>?
                                </h3>

                                <!-- Subtitle -->
                                <p style="margin: 0 0 12px; color: #cbd5e1; font-size: 0.78rem; line-height: 1.5; font-weight: 500;">
                                    Publica tus torneos aquí, atrae a nuestra comunidad y gestiona en directo con la <strong style="color: #CCFF00; font-weight: 900;">Torre de Control digital</strong>.
                                </p>

                                <!-- Key Benefits Micro-Chips -->
                                <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px;">
                                    <span style="background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; padding: 3px 8px; font-size: 0.65rem; font-weight: 800; color: #e2e8f0; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas fa-users" style="color: #38bdf8; font-size: 0.65rem;"></i> +1.500 Jugadores
                                    </span>
                                    <span style="background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; padding: 3px 8px; font-size: 0.65rem; font-weight: 800; color: #e2e8f0; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas fa-tv" style="color: #CCFF00; font-size: 0.65rem;"></i> Marcador en Vivo
                                    </span>
                                    <span style="background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; padding: 3px 8px; font-size: 0.65rem; font-weight: 800; color: #e2e8f0; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas fa-bolt" style="color: #fbbf24; font-size: 0.65rem;"></i> Sin Coste Fijo
                                    </span>
                                </div>
                                
                                <!-- Actions Grid -->
                                <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                                    <a href="https://wa.me/34649219350?text=¡Hola%20Alex!%20Soy%20organizador/club%20de%20pádel%20y%20me%20gustaría%20publicar%20mis%20americanas%20en%20SomosPadel%20BCN." 
                                       target="_blank" 
                                       rel="noopener noreferrer" 
                                       style="
                                           background: #CCFF00;
                                           color: #050b14;
                                           padding: 9px 14px;
                                           border-radius: 12px;
                                           font-weight: 950;
                                           font-size: 0.74rem;
                                           text-decoration: none;
                                           display: inline-flex;
                                           align-items: center;
                                           justify-content: center;
                                           gap: 6px;
                                           box-shadow: 0 4px 14px rgba(204, 255, 0, 0.35);
                                           letter-spacing: 0.3px;
                                           transition: all 0.2s ease;
                                           flex: 1 1 140px;
                                           min-width: 125px;
                                       "
                                       onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(204, 255, 0, 0.55)';"
                                       onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 14px rgba(204, 255, 0, 0.4)';"
                                       onmousedown="this.style.transform='scale(0.97)';">
                                        <i class="fab fa-whatsapp" style="font-size: 0.95rem; color: #050b14;"></i>
                                        <span>PUBLICAR MI EVENTO</span>
                                    </a>
                                    <button onclick="window.EventsController.renderClubBenefitsModal()" 
                                            style="
                                                background: rgba(255, 255, 255, 0.08);
                                                border: 1px solid rgba(255, 255, 255, 0.16);
                                                color: #ffffff;
                                                padding: 9px 14px;
                                                border-radius: 12px;
                                                font-weight: 900;
                                                font-size: 0.74rem;
                                                cursor: pointer;
                                                display: inline-flex;
                                                align-items: center;
                                                justify-content: center;
                                                gap: 6px;
                                                backdrop-filter: blur(10px);
                                                letter-spacing: 0.3px;
                                                transition: all 0.2s ease;
                                                flex: 1 1 140px;
                                                min-width: 125px;
                                            "
                                            onmouseover="this.style.background='rgba(255, 255, 255, 0.14)'; this.style.borderColor='rgba(56, 189, 248, 0.5)';"
                                            onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'; this.style.borderColor='rgba(255, 255, 255, 0.16)';"
                                            onmousedown="this.style.transform='scale(0.97)';">
                                        <i class="fas fa-info-circle" style="color: #38bdf8; font-size: 0.85rem;"></i>
                                        <span>VENTAJAS CLUBES</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ` : '';

            const eventsHtml = events.map(evt => this.renderCard(evt)).join('');

            // Filtrar eventos activos específicamente para la pestaña actual (Entrenos vs Americanas)
            const activeTypeEvents = this.getAllSortedEvents().filter(e => {
                const isEnt = e.type === 'entreno' || (e.name || e.title || '').toLowerCase().includes('entreno');
                const isCorrectType = showBothTypes ? true : (onlyEntrenos ? isEnt : !isEnt);
                if (this.isEventFinished(e)) return false;
                return isCorrectType;
            });
            const filterBarHtml = !onlyMine ? this.renderFilterBar(activeTypeEvents) : '';
            const sectionHeaderHtml = !onlyMine ? this.renderSectionContextHeader(onlyEntrenos, activeTypeEvents) : '';
            const futPromoBannerHtml = !onlyMine ? (
                onlyEntrenos
                    ? `<div id="sp-fut-entrenos-promo-root" style="padding: 0 10px; margin: 8px 0 6px;">${(window.PadelFutCard && typeof window.PadelFutCard.renderSectionPromoBanner === 'function') ? window.PadelFutCard.renderSectionPromoBanner('entrenos', this.state.currentUser) : ''}</div>`
                    : `<div id="sp-fut-americanas-promo-root" style="padding: 0 10px; margin: 8px 0 4px;">${(window.PadelFutCard && typeof window.PadelFutCard.renderSectionPromoBanner === 'function') ? window.PadelFutCard.renderSectionPromoBanner('americanas', this.state.currentUser) : ''}</div>`
            ) : '';
            const referralBannerHtml = (!onlyMine && !onlyEntrenos && window.ReferralService && typeof window.ReferralService.renderSectionBanner === 'function')
                ? `<div id="section-referral-banner-root" style="padding: 0 10px; margin: 10px 0 4px;">${window.ReferralService.renderSectionBanner('americanas', this.state.currentUser, null)}</div>`
                : '';
            const isEntView = this.state.activeTab === 'entrenos';

            return `
                <div style="min-height: 80vh; padding-top: 5px;">
                    <style>
                        @keyframes bannerSlideDown {
                            from { opacity: 0; transform: translateY(-8px); }
                            to { opacity: 1; transform: translateY(0); }
                        }
                        @keyframes status-breathe {
                            0% { box-shadow: 0 0 8px rgba(255,45,85,0.4); }
                            50% { box-shadow: 0 0 16px rgba(255,45,85,0.8); }
                            100% { box-shadow: 0 0 8px rgba(255,45,85,0.4); }
                        }
                        @keyframes status-shake {
                            0% { transform: translateX(0); }
                            50% { transform: translateX(-2px); }
                            100% { transform: translateX(2px); }
                        }
                        @keyframes status-dot-ping {
                            0% { transform: scale(1); opacity:0.8; }
                            70% { transform: scale(1.5); opacity:0; }
                            100% { transform: scale(1); opacity:0.8; }
                        }
                        @keyframes ball-physics {
                            0% { transform: translateY(0) scale(1) rotate(0deg); opacity: 0.8; }
                            15% { transform: translateY(-30px) scale(0.9, 1.1) rotate(45deg); opacity: 1; }
                            30% { transform: translateY(0) scale(1.2, 0.8) rotate(90deg); opacity: 0.8; }
                            45% { transform: translateY(-15px) scale(0.95, 1.05) rotate(135deg); opacity: 1; }
                            60% { transform: translateY(0) scale(1.1, 0.9) rotate(180deg); opacity: 0.8; }
                            100% { transform: translateY(0) scale(1) rotate(360deg); opacity: 0.8; }
                        }
                        @keyframes internal-spin {
                            0% { transform: rotate(0deg) scale(1); filter: brightness(1); }
                            50% { transform: rotate(180deg) scale(1.1); filter: brightness(1.3); }
                            100% { transform: rotate(360deg) scale(1); filter: brightness(1); }
                        }
                        @keyframes neon-flicker {
                            0%, 100% { opacity: 1; }
                            50% { opacity: 0.8; transform: scale(1.02); }
                        }
                        @keyframes neon-pulse-glow {
                            0% { box-shadow: 0 0 10px rgba(204, 255, 0, 0.3), 0 4px 14px rgba(204, 255, 0, 0.25); }
                            50% { box-shadow: 0 0 24px rgba(204, 255, 0, 0.65), 0 6px 20px rgba(204, 255, 0, 0.45); }
                            100% { box-shadow: 0 0 10px rgba(204, 255, 0, 0.3), 0 4px 14px rgba(204, 255, 0, 0.25); }
                        }
                        .btn-neon-enter-pulse {
                            animation: neon-pulse-glow 2.2s ease-in-out infinite;
                        }
                        @keyframes blue-pulse-glow {
                            0% { box-shadow: 0 0 10px rgba(56, 189, 248, 0.35), 0 4px 14px rgba(2, 132, 199, 0.25); }
                            50% { box-shadow: 0 0 22px rgba(56, 189, 248, 0.7), 0 6px 20px rgba(2, 132, 199, 0.45); }
                            100% { box-shadow: 0 0 10px rgba(56, 189, 248, 0.35), 0 4px 14px rgba(2, 132, 199, 0.25); }
                        }
                        .btn-blue-enter-pulse {
                            animation: blue-pulse-glow 2.2s ease-in-out infinite;
                        }
                        .padel-ball-live {
                            animation: ball-physics 3s cubic-bezier(0.45, 0, 0.55, 1) infinite;
                        }
                        .ball-inner-spin {
                            animation: internal-spin 2s linear infinite;
                        }
                        .premium-tile-interactive {
                            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                            cursor: pointer;
                        }
                        .premium-tile-interactive:hover, .premium-tile-interactive:active {
                            background: #f1f5f9 !important;
                            transform: translateY(-2px) scale(1.01);
                            box-shadow: 0 4px 14px rgba(0,0,0,0.06) !important;
                            border-color: #cbd5e1 !important;
                            z-index: 5;
                        }
                        .entreno-premium-card, .americana-premium-card {
                            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important;
                            cursor: pointer;
                        }
                        .card-theme-male:hover, .card-theme-male:active {
                            transform: translateY(-3px) scale(1.005) !important;
                            border-color: #0284c7 !important;
                            box-shadow: 0 16px 32px -4px rgba(2, 132, 199, 0.18), 0 4px 12px rgba(0,0,0,0.05) !important;
                        }
                        .card-theme-female:hover, .card-theme-female:active {
                            transform: translateY(-3px) scale(1.005) !important;
                            border-color: #db2777 !important;
                            box-shadow: 0 16px 32px -4px rgba(219, 39, 119, 0.18), 0 4px 12px rgba(0,0,0,0.05) !important;
                        }
                        .card-theme-mixed:hover, .card-theme-mixed:active {
                            transform: translateY(-3px) scale(1.005) !important;
                            border-color: #d97706 !important;
                            box-shadow: 0 16px 32px -4px rgba(217, 119, 6, 0.18), 0 4px 12px rgba(0,0,0,0.05) !important;
                        }
                        .card-theme-open:hover, .card-theme-open:active {
                            transform: translateY(-3px) scale(1.005) !important;
                            border-color: #65a30d !important;
                            box-shadow: 0 16px 32px -4px rgba(101, 163, 13, 0.18), 0 4px 12px rgba(0,0,0,0.05) !important;
                        }
                        .entreno-tile-interactive {
                            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                            cursor: pointer;
                        }
                        .entreno-tile-interactive:hover, .entreno-tile-interactive:active {
                            background: #f1f5f9 !important;
                            transform: translateY(-2px) scale(1.01);
                            box-shadow: 0 4px 14px rgba(0,0,0,0.06) !important;
                            border-color: #cbd5e1 !important;
                            z-index: 5;
                        }
                    </style>
                    <!-- CABECERA CONTEXTUAL DE SECCIÓN (CIRCUITO AMERICANAS vs CONVOCATORIAS CLUB) -->
                    ${sectionHeaderHtml}

                    <!-- BARRA DE BÚSQUEDA Y FILTROS (ENCIMA DE LOS EVENTOS ACTIVOS) -->
                    ${filterBarHtml}

                    <!-- BANNER PROMO CARTA FUT (AMERICANAS / ENTRENOS) -->
                    ${futPromoBannerHtml}

                    <!-- BANNER "TRAE A UN AMIGO" (AMERICANAS / ENTRENOS) -->
                    ${referralBannerHtml}

                    <!-- LISTADO DE EVENTOS (ENTRENOS Y AMERICANAS ACTIVOS) -->
                    <div style="padding-left:10px; padding-right:10px; margin-top: 10px;">
                        ${events.length === 0 ? `
                            <div style="padding: 55px 20px; text-align: center; background: #ffffff; border: 1.5px dashed ${isEntView ? '#fda4af' : '#cbd5e1'}; border-radius: 24px; margin: 15px 0; box-shadow: 0 4px 14px rgba(0,0,0,0.03);">
                                <div style="width: 54px; height: 54px; border-radius: 50%; background: ${isEntView ? '#fff1f2' : '#f0fdf4'}; border: 1.5px solid ${isEntView ? '#fecdd3' : '#bbf7d0'}; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px;">
                                    <i class="fas ${isEntView ? 'fa-table-tennis' : 'fa-filter'}" style="font-size: 1.4rem; color: ${isEntView ? '#e11d48' : '#16a34a'};"></i>
                                </div>
                                <h3 style="color: #0f172a; font-weight: 900; margin: 0; font-size: 1.05rem; letter-spacing: -0.3px;">${this.hasActiveFilters() ? `SIN ${this.state.activeTab === 'events' ? 'AMERICANAS' : 'ENTRENOS'} CON ESTOS FILTROS` : `NO HAY ${this.state.activeTab === 'events' ? 'AMERICANAS' : 'ENTRENOS'} ACTIVOS`}</h3>
                                <p style="color: #64748b; font-size: 0.78rem; margin: 6px 0 16px;">${this.hasActiveFilters() ? 'Prueba a seleccionar otro mes, categoría o limpiar los filtros.' : 'Pronto abriremos nuevas convocatorias en tiempo real.'}</p>
                                ${this.hasActiveFilters() ? `
                                    <button onclick="window.EventsController.resetFilters()" style="background: ${isEntView ? 'linear-gradient(135deg, #ff007f 0%, #e11d48 100%)' : '#CCFF00'}; color: ${isEntView ? '#ffffff' : '#000000'}; border: 1px solid ${isEntView ? '#e11d48' : '#84cc16'}; font-weight: 950; font-size: 0.74rem; padding: 10px 22px; border-radius: 12px; cursor: pointer; box-shadow: 0 4px 14px ${isEntView ? 'rgba(255,0,127,0.32)' : 'rgba(204,255,0,0.35)'}; display: inline-flex; align-items: center; gap: 6px;">
                                        <i class="fas fa-rotate-left"></i> REINICIAR FILTROS
                                    </button>
                                ` : ''}
                            </div>
                        ` : eventsHtml}
                    </div>

                    <!-- ESPACIO CLUBES & ORGANIZADORES (SI APLICA) -->
                    <div style="padding-left:10px; padding-right:10px;">
                        ${organizerBannerHtml}
                    </div>

                    <div style="padding-bottom: 80px; padding-left:10px; padding-right:10px;">
                        <div style="margin-top: 25px; display: flex; flex-direction: column; align-items: center; padding-bottom: 20px; gap: 14px;">
                            

                            ${(this.state.activeTab === 'events') ? `
                            <button onclick="window.EventsController.renderClubBenefitsModal()" style="background: rgba(30, 41, 59, 0.85); backdrop-filter: blur(10px); color: #CCFF00; border: 1px solid rgba(204,255,0,0.35); padding: 12px 25px; border-radius: 30px; font-size: 0.8rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 10px; box-shadow: 0 4px 20px rgba(0,0,0,0.4); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.03)';" onmouseout="this.style.transform='scale(1)';">
                                <i class="fas fa-building-columns" style="color: #CCFF00;"></i> ¿ERES UN CLUB? BENEFICIOS Y PUBLICACIÓN
                            </button>
                            ` : ''}

                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Widget conjunto "Modos de Juego & Reglamento".
         * Agrupa: selector de formatos, accesos a reglas, tarjeta oficial de puntos
         * y botón de guía de formatos. Se muestra al final del RANKING.
         *
         * Iconografía: ilustraciones SVG propias con degradado (no glifos planos ni emojis),
         * dentro del mismo cuadro oscuro con borde de color y brillo del menú del Inicio:
         *   - Pareja Fija → dos jugadores        (azul, como "Entrenos")
         *   - Twister     → tornado + pelota     (rosa)
         *   - Suizo       → escudo con cruz suiza (rojo)
         *   - Puntos      → medalla con estrella (oro, como "Ranking")
         *   - Guía        → birrete              (azul, como "Entrenos")
         */
        renderGameModesHubWidget() {
            // Cuadro de icono con el mismo lenguaje visual que el menú del Inicio
            const tile = (inner, rgb, size = 58) => `
                <div style="width: ${size}px; height: ${size}px; border-radius: ${Math.round(size * 0.33)}px; background: linear-gradient(145deg, #090e1a 0%, #17243c 100%); display: flex; align-items: center; justify-content: center; border: 1.5px solid rgba(${rgb}, 0.6); box-shadow: 0 6px 16px rgba(9, 14, 26, 0.28), 0 0 14px rgba(${rgb}, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.08); flex-shrink: 0; position: relative;">${inner}</div>`;

            // Envoltorio SVG con degradado vertical propio (id único por icono)
            const svg = (id, c1, c2, rgb, body, px) => `
                <svg viewBox="0 0 48 48" width="${px}" height="${px}" aria-hidden="true" focusable="false" style="display: block; filter: drop-shadow(0 0 5px rgba(${rgb}, 0.5));">
                    <defs><linearGradient id="gmh-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
                    ${body.replace(/GRAD/g, `url(#gmh-${id})`)}
                </svg>`;

            // 👥 Pareja Fija: dos jugadores (cabeza + hombros) separados por trazo oscuro
            const iconPair = (px = 36) => svg('pair', '#bae6fd', '#0ea5e9', '56, 189, 248', `
                <circle cx="17" cy="15" r="6.5" fill="GRAD"></circle>
                <path d="M4 40c0-8.5 5.8-13 13-13s13 4.5 13 13z" fill="GRAD"></path>
                <circle cx="32" cy="13" r="6.5" fill="GRAD" stroke="#0b1329" stroke-width="2"></circle>
                <path d="M19 40c0-8.5 5.8-13 13-13s13 4.5 13 13z" fill="GRAD" stroke="#0b1329" stroke-width="2"></path>`, px);

            // 🌪️ Twister: tornado en barras decrecientes + pelota de pádel
            const iconTwister = (px = 36) => svg('twister', '#fbcfe8', '#db2777', '236, 72, 153', `
                <rect x="5" y="7" width="38" height="6.5" rx="3.25" fill="GRAD"></rect>
                <rect x="9" y="17" width="30" height="6.5" rx="3.25" fill="GRAD"></rect>
                <rect x="14" y="27" width="20" height="6.5" rx="3.25" fill="GRAD"></rect>
                <rect x="19" y="37" width="10" height="5.5" rx="2.75" fill="GRAD"></rect>
                <circle cx="39" cy="38" r="5" fill="#CCFF00" stroke="#0b1329" stroke-width="1.5"></circle>
                <path d="M35.2 36.2c2.2 .6 3.4 2.2 3.6 4.2" fill="none" stroke="#0b1329" stroke-width="1.2" stroke-linecap="round"></path>`, px);

            // ✚ Suizo: escudo con cruz suiza
            const iconSwiss = (px = 36) => svg('swiss', '#fca5a5', '#dc2626', '239, 68, 68', `
                <path d="M24 3.5 40 9v13.5c0 10-6.8 17.6-16 22-9.2-4.4-16-12-16-22V9z" fill="GRAD"></path>
                <path d="M21 13h6v8h8v6h-8v8h-6v-8h-8v-6h8z" fill="#ffffff"></path>`, px);

            // 🏅 Medalla de oro con estrella y cintas (icono de Ranking)
            const iconMedal = (px = 36) => svg('medal', '#fde68a', '#f59e0b', '251, 191, 36', `
                <path d="M11 3h9l7 17h-9z" fill="#ef4444"></path>
                <path d="M37 3h-9l-7 17h9z" fill="#2563eb"></path>
                <circle cx="24" cy="31" r="13.5" fill="GRAD" stroke="#b45309" stroke-width="1.5"></circle>
                <circle cx="24" cy="31" r="9.6" fill="none" stroke="#b45309" stroke-width="1.2" opacity="0.6"></circle>
                <path d="M24 24.2l2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" fill="#b45309"></path>`, px);

            // 🎓 Birrete (icono de Entrenos)
            const iconCap = (px = 22) => svg('cap', '#bae6fd', '#0ea5e9', '56, 189, 248', `
                <path d="M24 7 2.5 17.5 24 28l21.5-10.5z" fill="GRAD"></path>
                <path d="M11 24v9.5c0 3.4 6 6.5 13 6.5s13-3.1 13-6.5V24l-13 6.3z" fill="GRAD" opacity="0.88"></path>
                <path d="M43 19.5V32" stroke="#bae6fd" stroke-width="2.4" stroke-linecap="round"></path>
                <circle cx="43" cy="34.5" r="2.6" fill="#CCFF00"></circle>`, px);

            const chip = (mode, title, iconHtml, rgb, sub, subColor, bg, border, shadow) => `
                <div onclick="window.showGameModesModal ? window.showGameModesModal('${mode}') : null"
                     title="Ver reglas de ${title}"
                     style="cursor: pointer; background: ${bg}; border: 1.5px solid ${border}; border-radius: 18px; padding: 12px 4px 11px; text-align: center; transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; box-shadow: 0 4px 12px ${shadow}; min-width: 0; -webkit-tap-highlight-color: transparent;"
                     onmousedown="this.style.transform='scale(0.96)';" onmouseup="this.style.transform='scale(1)';">
                    ${tile(iconHtml, rgb, 58)}
                    <div style="color: #0f172a; font-weight: 950; font-size: 0.86rem; letter-spacing: -0.2px; line-height: 1.2; margin-top: 3px;">${title}</div>
                    <div style="color: ${subColor}; font-size: 0.6rem; font-weight: 950; text-transform: uppercase; letter-spacing: 0.4px;">${sub}</div>
                </div>`;

            return `
                <div id="game-modes-hub-widget" style="background: #ffffff; border: 1.5px solid #e2e8f0; border-top: 4px solid #CCFF00; border-radius: 22px; padding: 14px; box-shadow: 0 8px 24px -4px rgba(0,0,0,0.08), 0 2px 6px -1px rgba(0,0,0,0.04); font-family: 'Outfit', sans-serif; box-sizing: border-box;">

                    <!-- CABECERA + ACCESOS RÁPIDOS -->
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            ${tile('<i class="fas fa-layer-group" style="font-size: 0.95rem; color: #CCFF00; filter: drop-shadow(0 0 6px rgba(204,255,0,0.5));"></i>', '204, 255, 0', 30)}
                            <span style="color: #0f172a; font-weight: 950; font-size: 0.82rem; letter-spacing: 0.3px; text-transform: uppercase;">Modos de Juego</span>
                            <span style="background: #0f172a; color: #CCFF00; font-size: 0.6rem; padding: 2px 8px; border-radius: 999px; font-weight: 900; letter-spacing: 0.5px;">3 FORMATOS</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <button onclick="window.showPointsPolicyModal ? window.showPointsPolicyModal() : null"
                                    title="Consultar Sistema Oficial de Puntos para el Ranking"
                                    style="background: #0f172a; border: 1.5px solid rgba(251, 191, 36, 0.5); color: #fbbf24; font-size: 0.68rem; font-weight: 900; padding: 4px 10px 4px 6px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 5px; box-shadow: 0 2px 8px rgba(0,0,0,0.12);">
                                ${iconMedal(18)}<span>Puntos Ranking</span>
                            </button>
                            <button onclick="window.showGameModesModal ? window.showGameModesModal('comparativa') : null"
                                    style="background: #f8fafc; border: 1.5px solid #cbd5e1; color: #0f172a; font-size: 0.68rem; font-weight: 850; padding: 5px 11px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                                <span>Guía</span><i class="fas fa-chevron-right" style="font-size: 0.6rem; color: #65a30d;"></i>
                            </button>
                        </div>
                    </div>

                    <!-- 3 FORMATOS -->
                    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px;">
                        ${chip('pareja', 'Pareja Fija', iconPair(36), '56, 189, 248', 'PAREJA FIJA', '#0284c7', 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)', '#38bdf8', 'rgba(56, 189, 248, 0.16)')}
                        ${chip('twister', 'Twister', iconTwister(36), '236, 72, 153', 'INDIVIDUAL', '#db2777', 'linear-gradient(180deg, #fdf2f8 0%, #fce7f3 100%)', '#ec4899', 'rgba(236, 72, 153, 0.16)')}
                        ${chip('suizo', 'Suizo', iconSwiss(36), '239, 68, 68', 'POR JUEGOS', '#dc2626', 'linear-gradient(180deg, #fef2f2 0%, #fee2e2 100%)', '#ef4444', 'rgba(239, 68, 68, 0.16)')}
                    </div>

                    <!-- REGLAMENTO OFICIAL: SISTEMA DE PUNTOS -->
                    <div id="points-policy-card-root" style="margin-top: 12px; background: linear-gradient(135deg, #080e1c 0%, #0f172a 100%); border: 1px solid rgba(251, 191, 36, 0.3); border-radius: 18px; padding: 13px 14px; position: relative; overflow: hidden; color: #ffffff; box-shadow: 0 8px 20px -6px rgba(0,0,0,0.45);">
                        <div style="position: absolute; top: 0; left: 0; right: 0; height: 2.5px; background: linear-gradient(90deg, #fbbf24, #CCFF00);"></div>
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
                            <div style="display: flex; align-items: center; gap: 12px; flex: 1; min-width: 200px;">
                                ${tile(iconMedal(36), '251, 191, 36', 54)}
                                <div style="min-width: 0;">
                                    <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 3px; flex-wrap: wrap;">
                                        <span style="background: rgba(251, 191, 36, 0.14); color: #fbbf24; font-size: 0.60rem; font-weight: 950; padding: 2px 7px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.6px; border: 1px solid rgba(251, 191, 36, 0.35); display: inline-flex; align-items: center; gap: 4px;"><i class="fas fa-scale-balanced" style="font-size: 0.56rem;"></i> REGLAMENTO OFICIAL</span>
                                        <span style="font-size: 0.62rem; color: #94a3b8; font-weight: 700;">• Entrenos &amp; Americanas 1:1</span>
                                    </div>
                                    <div style="font-size: 0.92rem; font-weight: 950; color: #ffffff; letter-spacing: -0.2px; line-height: 1.25;">Sistema de Puntos &amp; Baremo de Ranking</div>
                                    <div style="font-size: 0.72rem; color: #cbd5e1; font-weight: 500; margin-top: 1px;">100 pts (1º) • 80 pts (2º) • 65 pts (3º)... +2 pts por victoria (PG).</div>
                                </div>
                            </div>
                            <button type="button" onclick="window.showPointsPolicyModal ? window.showPointsPolicyModal() : null;"
                                    style="background: #CCFF00; color: #000000; border: none; padding: 10px 14px; border-radius: 12px; font-weight: 1000; font-size: 0.78rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 7px; box-shadow: 0 3px 12px rgba(204, 255, 0, 0.35); white-space: nowrap; font-family: 'Outfit', sans-serif; width: 100%; box-sizing: border-box;">
                                <i class="fas fa-calculator" style="font-size: 0.85rem;"></i><span>Ver Baremo &amp; Simulador</span>
                            </button>
                        </div>
                    </div>

                    <!-- GUÍA DE FORMATOS -->
                    <button onclick="window.EventsController && window.EventsController.renderEntrenoGuideModal ? window.EventsController.renderEntrenoGuideModal() : (window.showGameModesModal && window.showGameModesModal('comparativa'))"
                            style="width: 100%; margin-top: 12px; background: #f8fafc; color: #0f172a; border: 1.5px solid #cbd5e1; padding: 9px 12px; border-radius: 16px; font-size: 0.8rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; box-sizing: border-box; text-align: left;">
                        <span style="display: flex; align-items: center; gap: 10px;">
                            ${tile(iconCap(24), '56, 189, 248', 38)}
                            <span>¿CÓMO FUNCIONAN LOS FORMATOS?</span>
                        </span>
                        <i class="fas fa-chevron-right" style="font-size: 0.7rem; color: #65a30d;"></i>
                    </button>
                </div>`;
        }

        renderAgendaView(typeFilter = null) {
            const uid = this.state.currentUser ? this.state.currentUser.uid : null;
            if (!uid) return `<div style="text-align:center; padding:80px 20px; color:#888;"><i class="fas fa-lock" style="font-size:3rem; margin-bottom:15px; opacity:0.1;"></i><br><h3 style="color:#64748b;">ACCESO RESTRINGIDO</h3><p style="font-size:0.85rem;">Inicia sesión para ver tu agenda.</p></div>`;

            const todayStr = this.getTodayStr();
            const allSorted = this.getAllSortedEvents();
            const myEvents = allSorted.filter(e => {
                if (typeFilter) {
                    const isType = typeFilter === 'americana' 
                        ? (e.type === 'americana' || (!e.type && !e.name?.toUpperCase().includes('ENTRENO')))
                        : (e.type === 'entreno' || e.name?.toUpperCase().includes('ENTRENO'));
                    if (!isType) return false;
                }
                if (this.isEventFinished(e)) return false;
                const players = e.players || e.registeredPlayers || [];
                return players.some(p => p.uid === uid || p.id === uid);
            });

            // Eventos con plazas abiertas recomendados si la agenda está libre (solo activos y no finalizados)
            const availableEvents = allSorted.filter(e => {
                if (this.isEventFinished(e)) return false;
                if (!['open', 'upcoming', 'scheduled'].includes(e.status)) return false;
                const players = e.players || e.registeredPlayers || [];
                return !players.some(p => p.uid === uid || p.id === uid);
            }).slice(0, 3);

            return `
                <div style="padding: 18px 16px 130px; background: linear-gradient(180deg, #f8fafc 0%, #edf2f7 100%); min-height: 85vh; font-family: 'Outfit', sans-serif;">
                    
                    <!-- Header Dinámico y Compacto -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 18px; flex-wrap: wrap; gap: 8px;">
                        <div>
                            <span style="background: rgba(204, 255, 0, 0.18); color: #4d7c0f; padding: 4px 10px; border-radius: 8px; font-size: 0.66rem; font-weight: 900; letter-spacing: 0.6px; border: 1px solid rgba(132, 204, 22, 0.35); text-transform: uppercase; display: inline-flex; align-items: center; gap: 4px;">
                                <span>🎯</span> PRÓXIMOS RETOS
                            </span>
                            <h2 style="font-size: 1.85rem; font-weight: 950; color: #0f172a; margin: 6px 0 2px; letter-spacing: -0.5px; line-height: 1.15;">
                                Mi <span style="color: #65a30d;">Agenda</span>
                            </h2>
                            <div style="width: 42px; height: 3px; background: #CCFF00; border-radius: 6px; margin-top: 4px;"></div>
                        </div>
                        <span style="background: ${myEvents.length > 0 ? 'rgba(34,197,94,0.12)' : 'rgba(241,245,249,0.9)'}; color: ${myEvents.length > 0 ? '#15803d' : '#64748b'}; border: 1px solid ${myEvents.length > 0 ? 'rgba(34,197,94,0.3)' : '#cbd5e1'}; padding: 4px 10px; border-radius: 10px; font-size: 0.68rem; font-weight: 900; letter-spacing: 0.4px;">
                            ${myEvents.length > 0 ? `🟢 ${myEvents.length} ${myEvents.length === 1 ? 'CONVOCATORIA' : 'CONVOCATORIAS'}` : '⚪ 0 PARTIDOS'}
                        </span>
                    </div>

                    ${myEvents.length === 0 ? `
                        <!-- Tarjeta de Estado Vacío Evolucionada Pro -->
                        <div style="background: #ffffff; border-radius: 24px; border: 1.5px solid #e2e8f0; padding: 22px 18px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05); text-align: center; position: relative; overflow: hidden;">
                            <!-- Glows sutiles decorativos -->
                            <div style="position: absolute; top: -35px; right: -35px; width: 130px; height: 130px; background: radial-gradient(circle, rgba(204,255,0,0.22) 0%, transparent 70%); border-radius: 50%; pointer-events: none;"></div>
                            <div style="position: absolute; bottom: -35px; left: -35px; width: 130px; height: 130px; background: radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%); border-radius: 50%; pointer-events: none;"></div>

                            <div style="position: relative; z-index: 2;">
                                <!-- Icono Deportivo con Aura Neón -->
                                <div style="width: 66px; height: 66px; background: linear-gradient(135deg, #090e1a 0%, #1e293b 100%); border: 2px solid #CCFF00; box-shadow: 0 0 20px rgba(204,255,0,0.35); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 10px;">
                                    <span style="font-size: 1.85rem; line-height: 1;">🎾</span>
                                </div>
                                
                                <span style="background: rgba(204, 255, 0, 0.18); color: #4d7c0f; border: 1px solid rgba(204, 255, 0, 0.4); font-size: 0.64rem; font-weight: 900; padding: 3px 9px; border-radius: 8px; letter-spacing: 0.5px; text-transform: uppercase;">
                                    AGENDA DESPEJADA
                                </span>

                                <h3 style="color: #0f172a; font-weight: 950; font-size: 1.25rem; margin: 8px 0 4px; letter-spacing: -0.3px;">TU PALA ESTÁ EN DESCANSO</h3>
                                <p style="color: #64748b; font-size: 0.78rem; line-height: 1.4; margin: 0 auto 16px; max-width: 310px;">
                                    No tienes partidos asignados. Reserva tu plaza en los eventos abiertos y sigue sumando puntos al ranking oficial.
                                </p>

                                <!-- Grid de Acciones Principales (Dual CTA) -->
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: ${availableEvents.length > 0 ? '16px' : '4px'};">
                                    <button onclick="window.PlayerView?.haptic?.(15); window.EventsController.setTab('events');" style="background: #CCFF00; color: #000000; border: none; padding: 12px 10px; border-radius: 12px; font-weight: 950; font-size: 0.75rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 4px 12px rgba(204,255,0,0.35); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='none'">
                                        <span>🏆</span> AMERICANAS
                                    </button>
                                    <button onclick="window.PlayerView?.haptic?.(15); window.EventsController.setTab('entrenos');" style="background: #0f172a; color: #ffffff; border: 1px solid rgba(255,255,255,0.12); padding: 12px 10px; border-radius: 12px; font-weight: 950; font-size: 0.75rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 4px 12px rgba(15,23,42,0.2); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='none'">
                                        <span>🎯</span> ENTRENOS & POZOS
                                    </button>
                                </div>

                                <!-- Sugerencias de eventos con plazas abiertas -->
                                ${availableEvents.length > 0 ? `
                                    <div style="border-top: 1px dashed #e2e8f0; padding-top: 14px; text-align: left;">
                                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                            <span style="font-size: 0.66rem; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; gap: 4px;">
                                                <span style="color: #eab308;">⚡</span> PLAZAS ABIERTAS RECOMENDADAS
                                            </span>
                                            <span style="font-size: 0.62rem; color: #65a30d; font-weight: 800;">INSCRIPCIÓN ACTIVA</span>
                                        </div>

                                        <div style="display: flex; flex-direction: column; gap: 8px;">
                                            ${availableEvents.map(evt => {
                                                const times = this._parseDate(evt.date);
                                                const d = times ? times.start : new Date();
                                                const dateBadge = `${d.getDate()}/${d.getMonth()+1}`;
                                                const maxCourts = parseInt(evt.max_courts || evt.courts || 0);
                                                const maxP = maxCourts > 0 ? (maxCourts * 4) : parseInt(evt.max_players || evt.maxPlayers || 16);
                                                const regP = (evt.players || evt.registeredPlayers || []).length;
                                                const spotsLeft = Math.max(0, maxP - regP);
                                                const isEntreno = evt.type === 'entreno' || (evt.name || '').toUpperCase().includes('ENTRENO');

                                                return `
                                                    <div onclick="window.PlayerView?.haptic?.(15); window.EventsController.openLiveEvent('${evt.id}', '${evt.type || (isEntreno ? 'entreno' : 'americana')}');" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 8px 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.borderColor='#3b82f6'; this.style.background='#f0fdf4';" onmouseout="this.style.borderColor='#e2e8f0'; this.style.background='#f8fafc';">
                                                        <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                                                            <div style="background: #0f172a; color: #CCFF00; padding: 3px 6px; border-radius: 7px; font-size: 0.64rem; font-weight: 900; text-align: center; line-height: 1.1; flex-shrink: 0;">
                                                                <div>${dateBadge}</div>
                                                                <div style="font-size: 0.58rem; color: #fff; opacity: 0.85;">${this.formatEventTime(evt)}</div>
                                                            </div>
                                                            <div style="min-width: 0;">
                                                                <div style="font-size: 0.80rem; font-weight: 900; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${this.formatEventName(evt.name, evt)}</div>
                                                                <div style="font-size: 0.66rem; color: #64748b; font-weight: 600;">${isEntreno ? 'Entreno (Pozo)' : 'Americana'} • <span style="color: ${spotsLeft <= 4 ? '#ef4444' : '#15803d'}; font-weight: 800;">${spotsLeft} plazas libres</span></div>
                                                            </div>
                                                        </div>
                                                        <span style="background: #0f172a; color: #CCFF00; font-size: 0.62rem; font-weight: 900; padding: 5px 8px; border-radius: 7px; flex-shrink: 0; display: inline-flex; align-items: center; gap: 2px;">
                                                            VER ➜
                                                        </span>
                                                    </div>
                                                `;
                                            }).join('')}
                                        </div>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    ` : `
                        <div style="padding-bottom: 120px; display: flex; flex-direction: column; gap: 0px; position: relative;">
                            <!-- Línea vertical del Timeline -->
                            <div style="position: absolute; left: 30px; top: 10px; bottom: 40px; width: 2px; background: linear-gradient(to bottom, #CCFF00, #e2e8f0); z-index: 1;"></div>
                            
                            ${myEvents.map((evt, idx) => {
                                const times = this._parseDate(evt.date);
                                const d = times ? times.start : new Date();
                                const isLive = evt.status === 'live';

                                return `
                                    <div style="display: flex; gap: 14px; margin-bottom: 22px; position: relative; z-index: 2;">
                                        <div style="min-width: 58px; height: 58px; background: ${isLive ? '#CCFF00' : 'white'}; border: 2.5px solid ${isLive ? '#CCFF00' : '#e2e8f0'}; border-radius: 16px; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 6px 14px rgba(0,0,0,0.06); flex-shrink: 0;">
                                            <span style="font-size: 0.62rem; font-weight: 900; color: ${isLive ? '#000' : '#94a3b8'}; text-transform: uppercase;">${d.toLocaleDateString('es-ES', { month: 'short' })}</span>
                                            <span style="font-size: 1.3rem; font-weight: 950; color: ${isLive ? '#000' : '#0f172a'}; line-height: 1;">${d.getDate()}</span>
                                        </div>
                                        <div style="flex: 1; min-width: 0; background: white; border-radius: 20px; padding: 16px 18px; border: 1.5px solid ${isLive ? '#CCFF00' : '#e2e8f0'}; box-shadow: 0 8px 20px rgba(0,0,0,0.03); position: relative; overflow: hidden;">
                                            ${isLive ? `<div style="position: absolute; top: 0; right: 0; background: #FF2D55; color: white; padding: 3px 10px; font-size: 0.58rem; font-weight: 900; border-bottom-left-radius: 10px; animation: pulse 2s infinite;">LIVE NOW</div>` : ''}
                                            
                                            <div style="font-size: 0.62rem; font-weight: 800; color: #84cc16; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.8px;">${evt.type === 'entreno' ? 'Entreno' : 'Americana'}</div>
                                            <h3 style="margin: 0; font-size: 1.05rem; color: #0f172a; font-weight: 900; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${this.formatEventName(evt.name, evt)}</h3>
                                            
                                            <div style="display: flex; gap: 12px; margin: 10px 0 14px; color: #64748b; font-size: 0.76rem; font-weight: 600;">
                                                <span><i class="far fa-clock" style="color: #65a30d; margin-right: 4px;"></i> ${this.formatEventTime(evt)}</span>
                                                <span><i class="fas fa-map-marker-alt" style="color: #94a3b8; margin-right: 4px;"></i> SomosPadel BCN</span>
                                            </div>
                                            
                                            <button onclick="window.PlayerView?.haptic?.(15); window.EventsController.openLiveEvent('${evt.id}', '${evt.type || 'americana'}');" 
                                                    style="width: 100%; padding: 11px; background: ${isLive ? '#CCFF00' : '#0f172a'}; color: ${isLive ? '#000' : '#fff'}; border: none; border-radius: 12px; font-weight: 900; font-size: 0.80rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; transition: all 0.2s; box-shadow: ${isLive ? '0 4px 12px rgba(204,255,0,0.3)' : 'none'};">
                                                ${isLive ? '<i class="fas fa-play"></i> ENTRAR EN PISTA' : 'GESTIONAR MI PLAZA ➜'}
                                            </button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}

                        </div>
                    `}
                </div>
            `;
        }

        async renderWeatherAndRadarView() {
            let weatherData = [];
            if (window.WeatherService) {
                try {
                    weatherData = await window.WeatherService.getDashboardWeather();
                } catch (e) {
                    console.error("[EventsController] Error obteniendo datos del tiempo:", e);
                }
            }

            if (!weatherData || weatherData.length === 0) {
                weatherData = [
                    {
                        name: 'EL PRAT',
                        temp: 22,
                        icon: '🌙',
                        condition: 'Despejado',
                        wind: 12,
                        humidity: 58,
                        rainProb: 0,
                        uv: 0,
                        pressure: 1016,
                        visibility: 10,
                        isPropitious: true,
                        intelligence: {
                            score: 100,
                            ballSpeed: 'RÁPIDA (+12%)',
                            gripStatus: 'ÓPTIMO (92%)',
                            recommendation: 'Condiciones excelentes en El Prat. Bote vivo y cristales secos ideales para remates x3 y salidas de pared agresivas.'
                        }
                    },
                    {
                        name: 'CORNELLÀ',
                        temp: 20,
                        icon: '🌙',
                        condition: 'Despejado',
                        wind: 10,
                        humidity: 62,
                        rainProb: 0,
                        uv: 0,
                        pressure: 1016,
                        visibility: 10,
                        isPropitious: true,
                        intelligence: {
                            score: 100,
                            ballSpeed: 'MEDIA-ALTA (+8%)',
                            gripStatus: 'ÓPTIMO (95%)',
                            recommendation: 'Excelente temperatura y agarre en Cornellà. La bola mantiene buena presión y el césped ofrece tracción máxima.'
                        }
                    }
                ];
            }

            let cardsHtml = '';
            weatherData.forEach(w => {
                const safeCityId = (w.name || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "-");
                const intel = w.intelligence || { score: 100, ballSpeed: 'Óptima', gripStatus: 'Óptimo', recommendation: 'Condiciones de pista favorables para jugar.' };
                const isPropitious = w.isPropitious !== false;
                const statusLabel = isPropitious ? 'ÓPTIMO' : 'ADVERSO';
                const statusColor = isPropitious ? '#00E36D' : '#FF2D55';
                const rainProb = parseInt(w.rainProb) || 0;
                const isRaining = rainProb > 30;

                let cardBg = isRaining 
                    ? 'linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)' 
                    : (isPropitious ? 'linear-gradient(135deg, #2d4f13 0%, #063122 100%)' : 'linear-gradient(135deg, #334155 0%, #0f172a 100%)');

                cardsHtml += `
                    <div style="
                        background: ${cardBg};
                        border: 1px solid rgba(255,255,255,0.12);
                        border-radius: 28px;
                        padding: 22px 18px;
                        display: flex;
                        flex-direction: column;
                        gap: 12px;
                        box-shadow: 0 16px 36px rgba(0,0,0,0.5);
                        position: relative;
                        overflow: hidden;
                        transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                    ">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; position: relative; z-index: 2;">
                            <div style="font-size: 3.2rem; line-height: 1; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.3));">${w.icon || '☀️'}</div>
                            <div style="text-align: right;">
                                <div style="background: rgba(0,0,0,0.4); color: ${statusColor}; padding: 5px 12px; border-radius: 10px; font-size: 0.65rem; font-weight: 950; border: 1px solid ${statusColor}50; margin-bottom: 4px; display: inline-block;">${statusLabel}</div>
                                <div style="font-size: 0.62rem; color: #ffffff; opacity: 0.75; font-weight: 800; letter-spacing: 0.8px;">SCORE ${intel.score || 100}%</div>
                            </div>
                        </div>

                        <div style="position: relative; z-index: 2; margin-top: 6px; display: flex; justify-content: space-between; align-items: flex-end;">
                            <div>
                                <div style="color: #ffffff; font-weight: 950; font-size: 2.6rem; line-height: 0.95; letter-spacing: -1.5px;">${w.temp}°C</div>
                                <div style="color: rgba(255,255,255,0.8); font-size: 0.78rem; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 6px;">${w.name}</div>
                            </div>
                            <button onclick="event.stopPropagation(); window.toggleWeatherDetails('${safeCityId}')" 
                                    id="weather-btn-${safeCityId}" 
                                    style="background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.25); color: white; border-radius: 12px; padding: 7px 12px; font-size: 0.65rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; gap: 5px; transition: all 0.2s; backdrop-filter: blur(6px);">
                                Ver más <i class="fas fa-chevron-down" id="weather-icon-${safeCityId}"></i>
                            </button>
                        </div>

                        <div id="weather-details-${safeCityId}" style="display: none; flex-direction: column; gap: 8px; margin-top: 10px; background: rgba(0, 0, 0, 0.35); border-radius: 16px; padding: 12px 14px; border: 1px solid rgba(255,255,255,0.08); position: relative; z-index: 2;">
                            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 6px;">
                                <span style="font-size: 0.58rem; color: rgba(255,255,255,0.65); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:5px;"><i class="fas fa-bolt" style="color:#fbbf24;"></i> VELOCIDAD BOLA</span>
                                <span style="font-size: 0.68rem; color: #fbbf24; font-weight: 950;">${intel.ballSpeed || '--'}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 6px;">
                                <span style="font-size: 0.58rem; color: rgba(255,255,255,0.65); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:5px;"><i class="fas fa-wind" style="color:#0ea5e9;"></i> VIENTO</span>
                                <span style="font-size: 0.68rem; color: white; font-weight: 900;">${w.wind} km/h</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 6px;">
                                <span style="font-size: 0.58rem; color: rgba(255,255,255,0.65); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:5px;"><i class="fas fa-tint" style="color:#38bdf8;"></i> HUMEDAD</span>
                                <span style="font-size: 0.68rem; color: white; font-weight: 900;">${w.humidity}%</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <span style="font-size: 0.58rem; color: rgba(255,255,255,0.65); font-weight: 800; text-transform: uppercase; display:flex; align-items:center; gap:5px;"><i class="fas fa-hand-rock" style="color:#00E36D;"></i> AGARRE PISTA</span>
                                <span style="font-size: 0.68rem; color: #00E36D; font-weight: 950;">${intel.gripStatus || 'ÓPTIMO'}</span>
                            </div>
                        </div>

                        <div id="weather-insight-${safeCityId}" style="display: none; margin-top: 8px; padding: 10px 12px; background: rgba(0,0,0,0.3); border-radius: 12px; border-left: 3px solid ${statusColor};">
                            <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                                <i class="fas fa-brain" style="font-size: 0.6rem; color: ${statusColor};"></i>
                                <span style="font-size: 0.55rem; font-weight: 950; color: ${statusColor}; letter-spacing: 0.5px; text-transform: uppercase;">INSIGHT TÁCTICO</span>
                            </div>
                            <p style="margin: 0; font-size: 0.68rem; color: rgba(255,255,255,0.8); font-weight: 600; line-height: 1.4;">
                                ${intel.recommendation || ''}
                            </p>
                        </div>
                    </div>
                `;
            });

            return `
                <div class="weather-and-radar-container" style="max-width: 1000px; margin: 0 auto; padding: 0 16px 40px; box-sizing: border-box; animation: fadeIn 0.3s ease-out;">
                    <!-- Cabecera de Sección -->
                    <div style="background: linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%); border: 1.5px solid rgba(255, 255, 255, 0.1); border-radius: 24px; padding: 20px 22px; margin-bottom: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.35); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                                <span style="background: rgba(204, 255, 0, 0.15); color: #CCFF00; padding: 4px 10px; border-radius: 8px; font-size: 0.65rem; font-weight: 950; letter-spacing: 0.5px; text-transform: uppercase;">
                                    <i class="fas fa-satellite-dish" style="margin-right: 4px;"></i> LIVE TELEMETRY
                                </span>
                                <span style="display: inline-flex; align-items: center; gap: 5px; font-size: 0.62rem; color: #00E36D; font-weight: 900;">
                                    <span style="width: 7px; height: 7px; background: #00E36D; border-radius: 50%; box-shadow: 0 0 8px #00E36D;"></span> TIEMPO REAL
                                </span>
                            </div>
                            <h2 style="margin: 0; color: #ffffff; font-size: 1.35rem; font-weight: 950; letter-spacing: -0.5px;">Condiciones de Pista & Radar</h2>
                            <p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 0.78rem; font-weight: 600;">Sedes oficiales SomosPadel: El Prat de Llobregat y Cornellà</p>
                        </div>
                        <div style="display: flex; gap: 8px;">
                            <button onclick="window.Router?.navigate('americanas')" style="background: rgba(204,255,0,0.12); border: 1px solid rgba(204,255,0,0.35); color: #CCFF00; padding: 8px 14px; border-radius: 12px; font-size: 0.72rem; font-weight: 900; cursor: pointer; transition: all 0.2s;">
                                🏆 Americanas
                            </button>
                            <button onclick="window.Router?.navigate('entrenos')" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #ffffff; padding: 8px 14px; border-radius: 12px; font-size: 0.72rem; font-weight: 900; cursor: pointer; transition: all 0.2s;">
                                🎾 Entrenos
                            </button>
                        </div>
                    </div>

                    <!-- Tarjetas de las 2 Sedes -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; margin-bottom: 22px;">
                        ${cardsHtml}
                    </div>

                    <!-- Radar Táctico WAR ROOM Windy -->
                    <div style="position: relative; border-radius: 28px; overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.12); background: #0f172a; box-shadow: 0 20px 45px rgba(0,0,0,0.6); margin-bottom: 22px;">
                        <div style="background: linear-gradient(90deg, #0f172a 0%, #1e293b 100%); padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.08);">
                            <div style="display:flex; align-items:center; gap:10px;">
                                <i class="fas fa-radar" style="color: #CCFF00; font-size: 0.9rem;"></i>
                                <span style="font-size:0.8rem; font-weight:950; color:white; letter-spacing:0.5px;">RADAR METEOROLÓGICO <span style="color:#CCFF00;">WAR ROOM</span></span>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <button onclick="window.toggleTacticalHUD()" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.22); color: #fff; padding: 6px 12px; border-radius: 10px; font-size: 0.65rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s;">
                                    <i class="fas fa-eye"></i> TACTICAL HUD
                                </button>
                                <span style="width:8px; height:8px; background:#00E36D; border-radius:50%; box-shadow: 0 0 10px #00E36D;"></span>
                                <span style="font-size:0.62rem; color: #00E36D; font-weight: 900; letter-spacing:1px;">SCANNING</span>
                            </div>
                        </div>

                        <div style="width: 100%; height: 350px; position: relative;">
                            <iframe width="100%" height="100%" src="https://embed.windy.com/embed2.html?lat=41.320&lon=2.040&zoom=10&level=surface&overlay=rain&product=ecmwf&metricWind=km%2Fh&metricTemp=%C2%B0C&radarRange=-1" frameborder="0" sandbox="allow-scripts allow-same-origin" style="filter: contrast(1.1) brightness(0.9);" loading="lazy"></iframe>
                            
                            <!-- Overlay oscuro y viñeteado -->
                            <div style="pointer-events:none; position:absolute; inset:0; box-shadow: inset 0 0 60px rgba(0,0,0,0.85); background: radial-gradient(circle at 50% 50%, transparent 65%, rgba(204,255,0,0.03) 100%);"></div>

                            <!-- HUD Grip -->
                            <div id="tactical-hud-grip" style="position:absolute; top:16px; left:16px; background:rgba(10,15,28,0.92); backdrop-filter:blur(16px); padding:10px 14px; border-radius:12px; border-left:3.5px solid #00E36D; pointer-events:none; display: none; z-index: 50; box-shadow: 0 10px 30px rgba(0,0,0,0.6);">
                                <div style="font-size:0.52rem; color:#94a3b8; font-weight:900; text-transform:uppercase; letter-spacing:1px;">ESTADO DE PISTA</div>
                                <div style="font-size:0.82rem; color:#fff; font-weight:1000;">GRIP: <span style="color:#00E36D;">ÓPTIMO (92%)</span></div>
                                <div style="font-size:0.5rem; color:rgba(255,255,255,0.5); font-weight:700; margin-top:3px;">Riesgo pista húmeda: Bajo (&lt;10%)</div>
                            </div>

                            <!-- HUD Bounce -->
                            <div id="tactical-hud-bounce" style="position:absolute; top:16px; right:16px; background:rgba(10,15,28,0.92); backdrop-filter:blur(16px); padding:10px 14px; border-radius:12px; border-right:3.5px solid #CCFF00; pointer-events:none; text-align:right; display: none; z-index: 50; box-shadow: 0 10px 30px rgba(0,0,0,0.6);">
                                <div style="font-size:0.52rem; color:#94a3b8; font-weight:900; text-transform:uppercase; letter-spacing:1px;">INTELIGENCIA BOLA</div>
                                <div style="font-size:0.82rem; color:#fff; font-weight:1000;">REBOTE: <span style="color:#CCFF00;">VIVO (+12%)</span></div>
                                <div style="font-size:0.5rem; color:rgba(255,255,255,0.5); font-weight:700; margin-top:3px;">Presión y reactividad en cristal</div>
                            </div>
                        </div>
                    </div>

                    <!-- Consejos Tácticos de Pádel según Clima -->
                    <div style="background: rgba(15, 23, 42, 0.7); border: 1px solid rgba(255,255,255,0.08); border-radius: 22px; padding: 20px; box-shadow: 0 8px 24px rgba(0,0,0,0.3);">
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
                            <i class="fas fa-lightbulb" style="color: #CCFF00; font-size: 0.9rem;"></i>
                            <span style="color: #ffffff; font-weight: 950; font-size: 0.85rem; letter-spacing: 0.3px; text-transform: uppercase;">
                                Claves de Juego según el Clima en Barcelona
                            </span>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px;">
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 14px; padding: 12px 14px;">
                                <div style="color: #38bdf8; font-weight: 900; font-size: 0.75rem; margin-bottom: 4px;">💧 Humedad y Cristales</div>
                                <div style="color: #94a3b8; font-size: 0.7rem; line-height: 1.45; font-weight: 600;">
                                    Si la humedad supera el 70%, la bola resbala en los cristales y cae más rápido. Juega con golpes más planos y anticipa la bajada.
                                </div>
                            </div>
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 14px; padding: 12px 14px;">
                                <div style="color: #facc15; font-weight: 900; font-size: 0.75rem; margin-bottom: 4px;">☀️ Temperatura y Presión</div>
                                <div style="color: #94a3b8; font-size: 0.7rem; line-height: 1.45; font-weight: 600;">
                                    Con temperaturas templadas (&gt;20°C) la goma de la pala y el aire interno de la bola se expanden, facilitando remates por 3 y mayor pegada.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        toggleWeatherDetails(safeCityId) {
            const details = document.getElementById(`weather-details-${safeCityId}`);
            const insight = document.getElementById(`weather-insight-${safeCityId}`);
            const icon = document.getElementById(`weather-icon-${safeCityId}`);
            if (details) {
                const isHidden = details.style.display === 'none' || !details.style.display;
                details.style.display = isHidden ? 'flex' : 'none';
                if (insight) insight.style.display = isHidden ? 'block' : 'none';
                if (icon) {
                    icon.className = isHidden ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
                }
            }
        }

        toggleTacticalHUD() {
            const grip = document.getElementById('tactical-hud-grip');
            const bounce = document.getElementById('tactical-hud-bounce');
            if (grip && bounce) {
                const isVisible = grip.style.display === 'block';
                grip.style.display = isVisible ? 'none' : 'block';
                bounce.style.display = isVisible ? 'none' : 'block';
            }
        }

        renderFinishedView(typeFilter = null) {
            if (window.FinishedArchiveView && typeof window.FinishedArchiveView.render === 'function') {
                return window.FinishedArchiveView.render(typeFilter || 'entreno', this);
            }
            const filters = this.state.filters || {};
            const month = filters.month || 'all';
            const category = filters.category || 'all';
            const venue = filters.venue || 'all';
            const format = filters.format || 'all';
            const sortBy = filters.sortBy || 'newest';
            const onlyMine = Boolean(filters.onlyMine);
            const searchQuery = filters.searchQuery || '';
            const archiveViewMode = this.state.archiveViewMode === 'list' ? 'list' : 'cards';

            const isAmericana = typeFilter === 'americana';
            const isEntrenosView = !isAmericana && typeFilter === 'entreno';
            const currentUser = this.state.currentUser || null;
            const uid = currentUser ? (currentUser.uid || currentUser.id || null) : null;

            // Helper local para obtener participantes y formato de forma uniforme
            const getEventPlayerCount = (evt) => {
                const players = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
                const occDeclared = parseInt(evt.occupied_players || 0, 10) || 0;
                const occFromSpots = (evt.max_players !== undefined && evt.spots_left !== undefined)
                    ? Math.max(0, (parseInt(evt.max_players || 0, 10) || 0) - (parseInt(evt.spots_left || 0, 10) || 0))
                    : 0;
                return Math.max(players.length, occDeclared, occFromSpots);
            };

            const getEventFormatKey = (evt) => {
                const mode = (evt.pair_mode || evt.format || '').toLowerCase();
                const nameUpper = (evt.name || evt.title || '').toUpperCase();
                if (mode === 'swiss' || nameUpper.includes('SUIZ')) return 'swiss';
                if (nameUpper.includes('TWISTER') || mode.includes('twister') || mode.includes('rotating') || mode.includes('rotativo')) return 'twister';
                return 'fixed';
            };

            const isUserInEvent = (evt) => {
                if (!uid) return false;
                const players = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
                return players.some(p => (p && (p.uid === uid || p.id === uid)));
            };

            // 1. Base de eventos finalizados filtrados SOLO por tipo (americana vs entreno)
            const baseFinishedEvents = this.getAllSortedEvents().filter(e => {
                const isEnt = e.type === 'entreno' || (e.name || e.title || '').toLowerCase().includes('entreno');
                if (typeFilter) {
                    const isType = isAmericana ? !isEnt : isEnt;
                    if (!isType) return false;
                }
                return this.isEventFinished(e);
            });

            // 2. Métricas reales sobre la base histórica del tipo activo
            const totalCount = baseFinishedEvents.length;
            let myCount = 0;
            let totalParticipants = 0;
            const venuesMap = new Map();
            const monthCountsMap = new Map();
            const catCounts = { all: totalCount, male: 0, female: 0, mixed: 0, open: 0 };
            const formatCounts = { fixed: 0, twister: 0, swiss: 0 };

            baseFinishedEvents.forEach(evt => {
                if (isUserInEvent(evt)) myCount++;
                totalParticipants += getEventPlayerCount(evt);

                const rawVenue = (evt.sede || evt.location || evt.club || '').trim();
                const normVenue = rawVenue
                    ? (typeof window.normalizeSedeName === 'function' ? window.normalizeSedeName(rawVenue) : rawVenue)
                    : '';
                if (normVenue) {
                    venuesMap.set(normVenue, (venuesMap.get(normVenue) || 0) + 1);
                }

                if (evt.normDate && evt.normDate !== '9999-99-99') {
                    const [y, m] = evt.normDate.split('-');
                    if (y && m) {
                        const ym = `${y}-${m}`;
                        monthCountsMap.set(ym, (monthCountsMap.get(ym) || 0) + 1);
                    }
                }

                const normCat = this.getNormalizedCategory(evt);
                if (catCounts[normCat] !== undefined) catCounts[normCat]++;

                const fmtKey = getEventFormatKey(evt);
                if (formatCounts[fmtKey] !== undefined) formatCounts[fmtKey]++;
            });

            const months = Array.from(monthCountsMap.keys()).sort((a, b) => b.localeCompare(a));
            const venuesList = Array.from(venuesMap.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

            // 3. Aplicar filtros activos
            let finishedEvents = baseFinishedEvents.slice();

            if (month !== 'all') {
                finishedEvents = finishedEvents.filter(e => e.normDate && e.normDate.startsWith(month));
            }
            if (category !== 'all') {
                finishedEvents = finishedEvents.filter(e => this.getNormalizedCategory(e) === category);
            }
            if (onlyMine && uid) {
                finishedEvents = finishedEvents.filter(e => isUserInEvent(e));
            }
            if (venue !== 'all') {
                finishedEvents = finishedEvents.filter(e => {
                    const rv = (e.sede || e.location || e.club || '').trim();
                    const nv = rv ? (typeof window.normalizeSedeName === 'function' ? window.normalizeSedeName(rv) : rv) : '';
                    return nv === venue;
                });
            }
            if (format !== 'all') {
                finishedEvents = finishedEvents.filter(e => getEventFormatKey(e) === format);
            }
            if (searchQuery && searchQuery.trim()) {
                const tokens = this.normalizeSearchText(searchQuery).split(/\s+/).filter(Boolean);
                const catLabels = {
                    male: 'masculino masculina chicos hombres',
                    female: 'femenino femenina chicas mujeres',
                    mixed: 'mixto mixta mixtos',
                    open: 'open abierta abierto'
                };
                finishedEvents = finishedEvents.filter(e => {
                    const players = (e.players && e.players.length > 0) ? e.players : (e.registeredPlayers || []);
                    const playerNames = players.map(p => p && (p.name || p.displayName || p.display_name || '')).filter(Boolean).join(' ');
                    const fmtKey = getEventFormatKey(e);
                    const fmtLabel = fmtKey === 'swiss' ? 'suizo suiza swiss' : (fmtKey === 'twister' ? 'twister rotativo' : 'pareja fija');
                    const levelMin = (e.level_min || e.min_level || '').toString();
                    const levelMax = (e.level_max || e.max_level || '').toString();

                    const haystack = this.normalizeSearchText([
                        e.name, e.title, e.sede, e.location, e.club, e.address, e.city,
                        e.organizer, e.category, e.gender,
                        catLabels[this.getNormalizedCategory(e)] || '',
                        fmtLabel, e.pair_mode, e.format,
                        e.level, levelMin, levelMax,
                        e.date, e.normDate, e.time,
                        playerNames
                    ].filter(v => v !== undefined && v !== null && v !== '').join(' '));

                    return tokens.every(t => haystack.includes(t));
                });
            }

            // 4. Ordenación
            finishedEvents.sort((a, b) => {
                if (sortBy === 'oldest') {
                    const dc = (a.normDate || '').localeCompare(b.normDate || '');
                    return dc !== 0 ? dc : (a.time || '').localeCompare(b.time || '');
                }
                if (sortBy === 'players') {
                    const diff = getEventPlayerCount(b) - getEventPlayerCount(a);
                    if (diff !== 0) return diff;
                }
                const dc = (b.normDate || '').localeCompare(a.normDate || '');
                return dc !== 0 ? dc : (b.time || '').localeCompare(a.time || '');
            });

            // 5. Etiquetas de meses e idioma
            const monthShortLabels = {
                '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR',
                '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO',
                '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC'
            };
            const monthFullLabels = {
                '01': 'ENERO', '02': 'FEBRERO', '03': 'MARZO', '04': 'ABRIL',
                '05': 'MAYO', '06': 'JUNIO', '07': 'JULIO', '08': 'AGOSTO',
                '09': 'SEPTIEMBRE', '10': 'OCTUBRE', '11': 'NOVIEMBRE', '12': 'DICIEMBRE'
            };

            const accentHex = isEntrenosView ? '#be123c' : '#4d7c0f';
            const accentSoftBg = isEntrenosView ? '#fff1f2' : '#f7fee7';
            const accentSoftBorder = isEntrenosView ? '#fecdd3' : '#bef264';
            const hasActiveArchiveFilters = Boolean(
                month !== 'all' ||
                category !== 'all' ||
                onlyMine ||
                venue !== 'all' ||
                format !== 'all' ||
                (searchQuery && searchQuery.trim() !== '') ||
                sortBy !== 'newest'
            );

            // 6. Agrupación cronológica por mes (si ordenación es cronológica)
            let groupsHtml = '';
            if (finishedEvents.length > 0) {
                if (sortBy === 'players') {
                    groupsHtml = `
                        <div class="sp-archive-group">
                            <div class="sp-archive-month-header">
                                <span class="sp-archive-month-title">
                                    <i class="fas fa-users" aria-hidden="true" style="color: ${accentHex};"></i>
                                    ORDENADO POR MAYOR PARTICIPACIÓN
                                </span>
                                <span class="sp-archive-month-count">${finishedEvents.length} ${finishedEvents.length === 1 ? 'evento' : 'eventos'}</span>
                                <span class="sp-archive-month-line" aria-hidden="true"></span>
                            </div>
                            <div class="${archiveViewMode === 'list' ? 'sp-archive-list-stack' : 'sp-archive-cards-grid'}">
                                ${finishedEvents.map(evt => this.renderArchiveCard(evt, archiveViewMode, isAmericana)).join('')}
                            </div>
                        </div>
                    `;
                } else {
                    const monthGroups = [];
                    const groupIndexMap = new Map();
                    finishedEvents.forEach(evt => {
                        const key = (evt.normDate && evt.normDate !== '9999-99-99' && evt.normDate.length >= 7)
                            ? evt.normDate.slice(0, 7)
                            : 'sin-fecha';
                        if (!groupIndexMap.has(key)) {
                            groupIndexMap.set(key, monthGroups.length);
                            monthGroups.push({ key, items: [] });
                        }
                        monthGroups[groupIndexMap.get(key)].items.push(evt);
                    });

                    groupsHtml = monthGroups.map(grp => {
                        let groupLabel = 'SIN FECHA REGISTRADA';
                        if (grp.key !== 'sin-fecha') {
                            const [yr, mo] = grp.key.split('-');
                            groupLabel = `${monthFullLabels[mo] || mo} ${yr}`;
                        }
                        return `
                            <section class="sp-archive-group" aria-label="${this.escapeAttr(groupLabel)}">
                                <div class="sp-archive-month-header">
                                    <span class="sp-archive-month-title">
                                        <i class="far fa-calendar-check" aria-hidden="true" style="color: ${accentHex};"></i>
                                        ${groupLabel}
                                    </span>
                                    <span class="sp-archive-month-count">${grp.items.length} ${grp.items.length === 1 ? 'evento' : 'eventos'}</span>
                                    <span class="sp-archive-month-line" aria-hidden="true"></span>
                                </div>
                                <div class="${archiveViewMode === 'list' ? 'sp-archive-list-stack' : 'sp-archive-cards-grid'}">
                                    ${grp.items.map(evt => this.renderArchiveCard(evt, archiveViewMode, isAmericana)).join('')}
                                </div>
                            </section>
                        `;
                    }).join('');
                }
            }

            const eyebrowText = isAmericana
                ? 'ARCHIVO OFICIAL · AMERICANAS'
                : (isEntrenosView ? 'ARCHIVO OFICIAL · ENTRENOS' : 'ARCHIVO OFICIAL · HISTORIAL');
            const headingFirst = isAmericana ? 'AMERICANAS' : (isEntrenosView ? 'ENTRENOS' : 'EVENTOS');
            const headingSecond = isAmericana ? 'FINALIZADAS' : (isEntrenosView ? 'FINALIZADOS' : 'PASADOS');
            const searchPlaceholder = isAmericana
                ? 'Buscar por torneo, club, jugador o fecha...'
                : 'Buscar por entreno, sede, jugador o fecha...';

            return `
                <div class="sp-archive-root">
                    <style>
                        .sp-archive-root {
                            background: #f8fafc;
                            min-height: 100vh;
                            padding: 18px 14px 136px;
                            font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                            color: #0f172a;
                            box-sizing: border-box;
                            font-variant-numeric: tabular-nums;
                        }
                        .sp-archive-root *, .sp-archive-root *::before, .sp-archive-root *::after {
                            box-sizing: border-box;
                        }
                        .sp-archive-shell {
                            max-width: 960px;
                            margin: 0 auto;
                        }
                        .sp-archive-root button:focus-visible,
                        .sp-archive-root select:focus-visible,
                        .sp-archive-root input:focus-visible {
                            outline: 2.5px solid #0284c7;
                            outline-offset: 2px;
                        }
                        /* Header + KPIs */
                        .sp-archive-hero {
                            background: #ffffff;
                            border: 1.5px solid #e2e8f0;
                            border-radius: 22px;
                            padding: 18px 16px 16px;
                            margin-bottom: 14px;
                            box-shadow: 0 4px 18px rgba(15, 23, 42, 0.05);
                        }
                        .sp-archive-eyebrow {
                            display: inline-flex;
                            align-items: center;
                            gap: 7px;
                            font-size: 0.68rem;
                            font-weight: 900;
                            letter-spacing: 1.2px;
                            text-transform: uppercase;
                            color: #475569;
                            margin-bottom: 6px;
                        }
                        .sp-archive-eyebrow-dot {
                            width: 8px;
                            height: 8px;
                            border-radius: 50%;
                            background: ${accentHex};
                            flex-shrink: 0;
                        }
                        .sp-archive-title {
                            margin: 0;
                            font-size: clamp(1.55rem, 5vw, 2.15rem);
                            font-weight: 950;
                            line-height: 1.05;
                            letter-spacing: -0.6px;
                            color: #0f172a;
                            text-transform: uppercase;
                        }
                        .sp-archive-title span {
                            color: ${accentHex};
                        }
                        .sp-archive-subtitle {
                            margin: 6px 0 14px;
                            font-size: 0.84rem;
                            font-weight: 600;
                            color: #475569;
                            line-height: 1.4;
                        }
                        .sp-archive-kpis {
                            display: grid;
                            grid-template-columns: repeat(3, minmax(0, 1fr));
                            gap: 8px;
                        }
                        .sp-archive-kpi {
                            background: #f8fafc;
                            border: 1.5px solid #e2e8f0;
                            border-radius: 14px;
                            padding: 10px 10px;
                            text-align: left;
                            display: flex;
                            flex-direction: column;
                            gap: 2px;
                        }
                        .sp-archive-kpi-btn {
                            cursor: pointer;
                            transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
                            font-family: inherit;
                        }
                        .sp-archive-kpi-btn:hover {
                            border-color: #94a3b8;
                        }
                        .sp-archive-kpi-btn.is-active {
                            background: #0f172a;
                            border-color: #0f172a;
                            color: #ffffff;
                        }
                        .sp-archive-kpi-btn.is-active .sp-archive-kpi-val {
                            color: #CCFF00;
                        }
                        .sp-archive-kpi-btn.is-active .sp-archive-kpi-lbl {
                            color: #cbd5e1;
                        }
                        .sp-archive-kpi-val {
                            font-size: 1.2rem;
                            font-weight: 950;
                            color: #0f172a;
                            line-height: 1.1;
                        }
                        .sp-archive-kpi-lbl {
                            font-size: 0.62rem;
                            font-weight: 850;
                            color: #475569;
                            text-transform: uppercase;
                            letter-spacing: 0.4px;
                            white-space: nowrap;
                            overflow: hidden;
                            text-overflow: ellipsis;
                        }
                        /* Control Center */
                        .sp-archive-controls {
                            background: #ffffff;
                            border: 1.5px solid #e2e8f0;
                            border-radius: 20px;
                            padding: 13px;
                            margin-bottom: 18px;
                            box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
                            display: flex;
                            flex-direction: column;
                            gap: 10px;
                        }
                        .sp-archive-search-row {
                            display: flex;
                            align-items: center;
                            gap: 8px;
                        }
                        .sp-archive-search-wrap {
                            position: relative;
                            flex: 1;
                            min-width: 0;
                        }
                        .sp-archive-search-icon {
                            position: absolute;
                            left: 13px;
                            top: 50%;
                            transform: translateY(-50%);
                            color: #475569;
                            font-size: 0.85rem;
                            pointer-events: none;
                        }
                        .sp-archive-search-input {
                            width: 100%;
                            height: 44px;
                            background: #f8fafc;
                            border: 1.5px solid #cbd5e1;
                            border-radius: 12px;
                            padding: 0 38px 0 38px;
                            color: #0f172a;
                            font-family: inherit;
                            font-size: 0.84rem;
                            font-weight: 700;
                            transition: border-color 0.15s ease, background 0.15s ease;
                        }
                        .sp-archive-search-input::placeholder {
                            color: #64748b;
                            font-weight: 600;
                        }
                        .sp-archive-search-input:focus {
                            background: #ffffff;
                            border-color: #0f172a;
                        }
                        .sp-archive-clear-input {
                            position: absolute;
                            right: 6px;
                            top: 50%;
                            transform: translateY(-50%);
                            width: 32px;
                            height: 32px;
                            border: none;
                            border-radius: 8px;
                            background: #e2e8f0;
                            color: #0f172a;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            font-size: 0.85rem;
                        }
                        .sp-archive-view-toggle {
                            display: inline-flex;
                            align-items: center;
                            background: #f1f5f9;
                            border: 1.5px solid #cbd5e1;
                            border-radius: 12px;
                            padding: 3px;
                            gap: 3px;
                            flex-shrink: 0;
                            height: 44px;
                        }
                        .sp-archive-view-btn {
                            height: 36px;
                            padding: 0 11px;
                            border: none;
                            border-radius: 9px;
                            background: transparent;
                            color: #475569;
                            font-family: inherit;
                            font-size: 0.72rem;
                            font-weight: 900;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            gap: 5px;
                            text-transform: uppercase;
                        }
                        .sp-archive-view-btn.is-active {
                            background: #0f172a;
                            color: #ffffff;
                            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.2);
                        }
                        .sp-archive-hscroll {
                            display: flex;
                            align-items: center;
                            gap: 7px;
                            overflow-x: auto;
                            padding: 2px 0;
                            -webkit-overflow-scrolling: touch;
                            scrollbar-width: none;
                        }
                        .sp-archive-hscroll::-webkit-scrollbar {
                            display: none;
                        }
                        .sp-archive-pill {
                            flex-shrink: 0;
                            min-height: 38px;
                            padding: 7px 13px;
                            border-radius: 11px;
                            border: 1.5px solid #cbd5e1;
                            background: #ffffff;
                            color: #1e293b;
                            font-family: inherit;
                            font-size: 0.73rem;
                            font-weight: 900;
                            letter-spacing: 0.2px;
                            text-transform: uppercase;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            gap: 6px;
                            transition: all 0.15s ease;
                            white-space: nowrap;
                        }
                        .sp-archive-pill:hover {
                            border-color: #64748b;
                            background: #f8fafc;
                        }
                        .sp-archive-pill.is-active {
                            background: #0f172a;
                            border-color: #0f172a;
                            color: #ffffff;
                        }
                        .sp-archive-pill-male.is-active {
                            background: #0369a1;
                            border-color: #0369a1;
                            color: #ffffff;
                        }
                        .sp-archive-pill-female.is-active {
                            background: #be185d;
                            border-color: #be185d;
                            color: #ffffff;
                        }
                        .sp-archive-pill-mixed.is-active {
                            background: #b45309;
                            border-color: #b45309;
                            color: #ffffff;
                        }
                        .sp-archive-pill-open.is-active {
                            background: #3f6212;
                            border-color: #3f6212;
                            color: #ffffff;
                        }
                        .sp-archive-pill-mine.is-active {
                            background: ${accentHex};
                            border-color: ${accentHex};
                            color: #ffffff;
                        }
                        .sp-archive-pill-count {
                            font-size: 0.66rem;
                            font-weight: 900;
                            opacity: 0.85;
                        }
                        .sp-archive-selects-row {
                            display: grid;
                            grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
                            gap: 8px;
                        }
                        .sp-archive-select-box {
                            display: flex;
                            flex-direction: column;
                            gap: 3px;
                        }
                        .sp-archive-select-lbl {
                            font-size: 0.6rem;
                            font-weight: 900;
                            color: #475569;
                            text-transform: uppercase;
                            letter-spacing: 0.4px;
                            padding-left: 2px;
                        }
                        .sp-archive-select {
                            width: 100%;
                            height: 40px;
                            padding: 0 10px;
                            border-radius: 10px;
                            border: 1.5px solid #cbd5e1;
                            background: #f8fafc;
                            color: #0f172a;
                            font-family: inherit;
                            font-size: 0.76rem;
                            font-weight: 800;
                            cursor: pointer;
                        }
                        .sp-archive-summary-bar {
                            display: flex;
                            align-items: center;
                            justify-content: space-between;
                            gap: 10px;
                            padding-top: 8px;
                            border-top: 1px solid #e2e8f0;
                            flex-wrap: wrap;
                        }
                        .sp-archive-summary-text {
                            font-size: 0.76rem;
                            font-weight: 800;
                            color: #334155;
                        }
                        .sp-archive-reset-btn {
                            min-height: 36px;
                            padding: 6px 12px;
                            border-radius: 10px;
                            border: 1.5px solid #dc2626;
                            background: #fef2f2;
                            color: #b91c1c;
                            font-family: inherit;
                            font-size: 0.7rem;
                            font-weight: 900;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            gap: 6px;
                            text-transform: uppercase;
                        }
                        .sp-archive-reset-btn:hover {
                            background: #dc2626;
                            color: #ffffff;
                        }
                        /* Month grouping */
                        .sp-archive-group {
                            margin-bottom: 22px;
                        }
                        .sp-archive-month-header {
                            display: flex;
                            align-items: center;
                            gap: 10px;
                            margin-bottom: 12px;
                            padding: 4px 2px;
                        }
                        .sp-archive-month-title {
                            font-size: 0.78rem;
                            font-weight: 950;
                            color: #0f172a;
                            letter-spacing: 0.8px;
                            text-transform: uppercase;
                            display: inline-flex;
                            align-items: center;
                            gap: 6px;
                            white-space: nowrap;
                        }
                        .sp-archive-month-count {
                            font-size: 0.66rem;
                            font-weight: 900;
                            color: #334155;
                            background: #e2e8f0;
                            padding: 3px 9px;
                            border-radius: 999px;
                            white-space: nowrap;
                        }
                        .sp-archive-month-line {
                            height: 1.5px;
                            flex: 1;
                            background: #cbd5e1;
                            border-radius: 2px;
                        }
                        .sp-archive-cards-grid {
                            display: grid;
                            grid-template-columns: 1fr;
                            gap: 14px;
                        }
                        @media (min-width: 720px) {
                            .sp-archive-cards-grid {
                                grid-template-columns: repeat(2, minmax(0, 1fr));
                            }
                        }
                        .sp-archive-list-stack {
                            display: flex;
                            flex-direction: column;
                            gap: 10px;
                        }
                        /* Archive Card */
                        .sp-archive-card {
                            background: #ffffff;
                            border: 1.5px solid #cbd5e1;
                            border-radius: 18px;
                            overflow: hidden;
                            box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05);
                            display: flex;
                            flex-direction: column;
                            transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
                        }
                        .sp-archive-card:hover {
                            transform: translateY(-2px);
                            border-color: #94a3b8;
                            box-shadow: 0 10px 24px rgba(15, 23, 42, 0.09);
                        }
                        .sp-archive-card-body {
                            padding: 14px 15px 15px;
                            display: flex;
                            flex-direction: column;
                            gap: 11px;
                            flex: 1;
                        }
                        .sp-archive-card-top {
                            display: flex;
                            align-items: flex-start;
                            gap: 12px;
                        }
                        .sp-archive-date-box {
                            width: 56px;
                            min-height: 64px;
                            background: #f8fafc;
                            border: 1.5px solid #cbd5e1;
                            border-radius: 13px;
                            display: flex;
                            flex-direction: column;
                            align-items: center;
                            justify-content: center;
                            padding: 5px 4px;
                            flex-shrink: 0;
                        }
                        .sp-archive-card-title {
                            margin: 4px 0 0;
                            font-size: 1.04rem;
                            font-weight: 950;
                            color: #0f172a;
                            line-height: 1.25;
                            text-transform: uppercase;
                            letter-spacing: -0.2px;
                            display: -webkit-box;
                            -webkit-line-clamp: 2;
                            -webkit-box-orient: vertical;
                            overflow: hidden;
                        }
                        .sp-archive-meta-grid {
                            display: grid;
                            grid-template-columns: repeat(2, minmax(0, 1fr));
                            gap: 8px;
                        }
                        .sp-archive-meta-tile {
                            background: #f8fafc;
                            border: 1px solid #e2e8f0;
                            border-radius: 11px;
                            padding: 8px 10px;
                            min-width: 0;
                        }
                        .sp-archive-actions-row {
                            display: flex;
                            align-items: center;
                            gap: 7px;
                            margin-top: auto;
                        }
                        .sp-archive-cta-main {
                            flex: 1;
                            min-width: 0;
                            height: 44px;
                            border: none;
                            border-radius: 12px;
                            background: #0f172a;
                            color: #ffffff;
                            font-family: inherit;
                            font-size: 0.78rem;
                            font-weight: 950;
                            letter-spacing: 0.3px;
                            text-transform: uppercase;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            gap: 7px;
                            padding: 0 12px;
                            transition: background 0.15s ease, transform 0.15s ease;
                        }
                        .sp-archive-cta-main:hover {
                            background: #1e293b;
                        }
                        .sp-archive-cta-icon {
                            width: 44px;
                            height: 44px;
                            border-radius: 12px;
                            border: 1.5px solid #cbd5e1;
                            background: #ffffff;
                            color: #0f172a;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            justify-content: center;
                            flex-shrink: 0;
                            font-size: 0.92rem;
                            transition: background 0.15s ease, border-color 0.15s ease;
                        }
                        .sp-archive-cta-icon:hover {
                            background: #f1f5f9;
                            border-color: #64748b;
                        }
                        /* List Row */
                        .sp-archive-row {
                            background: #ffffff;
                            border: 1.5px solid #cbd5e1;
                            border-radius: 15px;
                            padding: 11px 12px;
                            display: flex;
                            align-items: center;
                            gap: 11px;
                            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
                            cursor: pointer;
                            transition: border-color 0.15s ease, transform 0.15s ease;
                        }
                        .sp-archive-row:hover {
                            border-color: #64748b;
                            transform: translateY(-1px);
                        }
                        .sp-archive-empty {
                            background: #ffffff;
                            border: 2px dashed #cbd5e1;
                            border-radius: 22px;
                            padding: 48px 22px;
                            text-align: center;
                        }
                        @media (max-width: 420px) {
                            .sp-archive-view-btn span {
                                display: none;
                            }
                            .sp-archive-view-btn {
                                padding: 0 10px;
                            }
                        }
                    </style>

                    <div class="sp-archive-shell">
                        <!-- CABECERA EJECUTIVA + KPIS -->
                        <header class="sp-archive-hero">
                            <div class="sp-archive-eyebrow">
                                <span class="sp-archive-eyebrow-dot" aria-hidden="true"></span>
                                <span>${eyebrowText}</span>
                            </div>
                            <h2 class="sp-archive-title">${headingFirst} <span>${headingSecond}</span></h2>
                            <p class="sp-archive-subtitle">
                                Consulta clasificaciones finales, cuadros, participantes y resultados oficiales ordenados por fecha.
                            </p>

                            <div class="sp-archive-kpis">
                                <div class="sp-archive-kpi">
                                    <span class="sp-archive-kpi-val">${totalCount}</span>
                                    <span class="sp-archive-kpi-lbl">Registros</span>
                                </div>
                                ${uid ? `
                                    <button type="button"
                                            class="sp-archive-kpi sp-archive-kpi-btn ${onlyMine ? 'is-active' : ''}"
                                            aria-pressed="${onlyMine ? 'true' : 'false'}"
                                            onclick="window.EventsController.setFilter('onlyMine', true)"
                                            title="Filtrar solo los eventos en los que has participado">
                                        <span class="sp-archive-kpi-val">${myCount}</span>
                                        <span class="sp-archive-kpi-lbl">${onlyMine ? '✓ Mis eventos' : 'Jugados'}</span>
                                    </button>
                                ` : `
                                    <div class="sp-archive-kpi">
                                        <span class="sp-archive-kpi-val">${months.length}</span>
                                        <span class="sp-archive-kpi-lbl">Meses</span>
                                    </div>
                                `}
                                <div class="sp-archive-kpi">
                                    <span class="sp-archive-kpi-val">${totalParticipants}</span>
                                    <span class="sp-archive-kpi-lbl">Jugadores</span>
                                </div>
                            </div>
                        </header>

                        <!-- CENTRO DE CONTROL: BUSCADOR + FILTROS + VISTA -->
                        <section class="sp-archive-controls" aria-label="Filtros del archivo histórico">
                            <!-- Fila 1: Buscador + Conmutador de Vista -->
                            <div class="sp-archive-search-row">
                                <div class="sp-archive-search-wrap">
                                    <i class="fas fa-search sp-archive-search-icon" aria-hidden="true"></i>
                                    <input type="text"
                                           id="events-live-search-input"
                                           class="sp-archive-search-input"
                                           aria-label="Buscar en eventos pasados"
                                           placeholder="${this.escapeAttr(searchPlaceholder)}"
                                           value="${this.escapeAttr(searchQuery)}"
                                           oninput="window.EventsController.onSearchInput(this.value)">
                                    ${searchQuery ? `
                                        <button type="button"
                                                class="sp-archive-clear-input"
                                                aria-label="Limpiar búsqueda"
                                                title="Limpiar búsqueda"
                                                onclick="window.EventsController.setFilter('searchQuery', '')">
                                            <i class="fas fa-times" aria-hidden="true"></i>
                                        </button>
                                    ` : ''}
                                </div>

                                <div class="sp-archive-view-toggle" role="group" aria-label="Modo de visualización">
                                    <button type="button"
                                            class="sp-archive-view-btn ${archiveViewMode === 'cards' ? 'is-active' : ''}"
                                            aria-pressed="${archiveViewMode === 'cards' ? 'true' : 'false'}"
                                            title="Vista en tarjetas"
                                            onclick="window.EventsController.setArchiveViewMode('cards')">
                                        <i class="fas fa-th-large" aria-hidden="true"></i>
                                        <span>Tarjetas</span>
                                    </button>
                                    <button type="button"
                                            class="sp-archive-view-btn ${archiveViewMode === 'list' ? 'is-active' : ''}"
                                            aria-pressed="${archiveViewMode === 'list' ? 'true' : 'false'}"
                                            title="Vista en lista rápida"
                                            onclick="window.EventsController.setArchiveViewMode('list')">
                                        <i class="fas fa-bars" aria-hidden="true"></i>
                                        <span>Lista</span>
                                    </button>
                                </div>
                            </div>

                            <!-- Fila 2: Categorías + Mis Eventos -->
                            <div class="sp-archive-hscroll" role="group" aria-label="Filtrar por categoría">
                                <button type="button"
                                        class="sp-archive-pill ${category === 'all' ? 'is-active' : ''}"
                                        aria-pressed="${category === 'all' ? 'true' : 'false'}"
                                        onclick="window.EventsController.setFilter('category', 'all')">
                                    <span>TODAS</span>
                                    <span class="sp-archive-pill-count">(${catCounts.all})</span>
                                </button>
                                <button type="button"
                                        class="sp-archive-pill sp-archive-pill-male ${category === 'male' ? 'is-active' : ''}"
                                        aria-pressed="${category === 'male' ? 'true' : 'false'}"
                                        onclick="window.EventsController.setFilter('category', 'male')">
                                    <i class="fas fa-mars" aria-hidden="true"></i>
                                    <span>MASCULINO</span>
                                    <span class="sp-archive-pill-count">(${catCounts.male})</span>
                                </button>
                                <button type="button"
                                        class="sp-archive-pill sp-archive-pill-female ${category === 'female' ? 'is-active' : ''}"
                                        aria-pressed="${category === 'female' ? 'true' : 'false'}"
                                        onclick="window.EventsController.setFilter('category', 'female')">
                                    <i class="fas fa-venus" aria-hidden="true"></i>
                                    <span>FEMENINO</span>
                                    <span class="sp-archive-pill-count">(${catCounts.female})</span>
                                </button>
                                <button type="button"
                                        class="sp-archive-pill sp-archive-pill-mixed ${category === 'mixed' ? 'is-active' : ''}"
                                        aria-pressed="${category === 'mixed' ? 'true' : 'false'}"
                                        onclick="window.EventsController.setFilter('category', 'mixed')">
                                    <i class="fas fa-venus-mars" aria-hidden="true"></i>
                                    <span>MIXTA</span>
                                    <span class="sp-archive-pill-count">(${catCounts.mixed})</span>
                                </button>
                                ${catCounts.open > 0 ? `
                                    <button type="button"
                                            class="sp-archive-pill sp-archive-pill-open ${category === 'open' ? 'is-active' : ''}"
                                            aria-pressed="${category === 'open' ? 'true' : 'false'}"
                                            onclick="window.EventsController.setFilter('category', 'open')">
                                        <i class="fas fa-globe" aria-hidden="true"></i>
                                        <span>OPEN</span>
                                        <span class="sp-archive-pill-count">(${catCounts.open})</span>
                                    </button>
                                ` : ''}
                                ${uid ? `
                                    <button type="button"
                                            class="sp-archive-pill sp-archive-pill-mine ${onlyMine ? 'is-active' : ''}"
                                            aria-pressed="${onlyMine ? 'true' : 'false'}"
                                            onclick="window.EventsController.setFilter('onlyMine', true)">
                                        <i class="fas fa-user-check" aria-hidden="true"></i>
                                        <span>MIS EVENTOS</span>
                                        <span class="sp-archive-pill-count">(${myCount})</span>
                                    </button>
                                ` : ''}
                            </div>

                            <!-- Fila 3: Meses -->
                            ${months.length > 0 ? `
                                <div class="sp-archive-hscroll" role="group" aria-label="Filtrar por mes">
                                    <button type="button"
                                            class="sp-archive-pill ${month === 'all' ? 'is-active' : ''}"
                                            aria-pressed="${month === 'all' ? 'true' : 'false'}"
                                            onclick="window.EventsController.setFilter('month', 'all')">
                                        <i class="far fa-calendar-alt" aria-hidden="true"></i>
                                        <span>TODOS LOS MESES</span>
                                    </button>
                                    ${months.map(m => {
                                        const [yr, mo] = m.split('-');
                                        const label = `${monthShortLabels[mo] || mo} '${yr.slice(2)}`;
                                        const countInMonth = monthCountsMap.get(m) || 0;
                                        const isActive = month === m;
                                        return `
                                            <button type="button"
                                                    class="sp-archive-pill ${isActive ? 'is-active' : ''}"
                                                    aria-pressed="${isActive ? 'true' : 'false'}"
                                                    onclick="window.EventsController.setFilter('month', '${m}')">
                                                <span>${label}</span>
                                                <span class="sp-archive-pill-count">(${countInMonth})</span>
                                            </button>
                                        `;
                                    }).join('')}
                                </div>
                            ` : ''}

                            <!-- Fila 4: Sede, Formato y Ordenar -->
                            <div class="sp-archive-selects-row">
                                ${venuesList.length > 1 ? `
                                    <div class="sp-archive-select-box">
                                        <label class="sp-archive-select-lbl" for="sp-archive-venue-select">Sede / Club</label>
                                        <select id="sp-archive-venue-select"
                                                class="sp-archive-select"
                                                aria-label="Filtrar por sede o club"
                                                onchange="window.EventsController.setFilter('venue', this.value)">
                                            <option value="all" ${venue === 'all' ? 'selected' : ''}>Todas las sedes (${venuesList.length})</option>
                                            ${venuesList.map(([vName, vCount]) => `
                                                <option value="${this.escapeAttr(vName)}" ${venue === vName ? 'selected' : ''}>${this.escapeAttr(vName)} (${vCount})</option>
                                            `).join('')}
                                        </select>
                                    </div>
                                ` : ''}

                                <div class="sp-archive-select-box">
                                    <label class="sp-archive-select-lbl" for="sp-archive-format-select">Formato</label>
                                    <select id="sp-archive-format-select"
                                            class="sp-archive-select"
                                            aria-label="Filtrar por formato de juego"
                                            onchange="window.EventsController.setFilter('format', this.value)">
                                        <option value="all" ${format === 'all' ? 'selected' : ''}>Todos los formatos</option>
                                        <option value="fixed" ${format === 'fixed' ? 'selected' : ''}>Pareja Fija (${formatCounts.fixed})</option>
                                        <option value="twister" ${format === 'twister' ? 'selected' : ''}>Twister (${formatCounts.twister})</option>
                                        <option value="swiss" ${format === 'swiss' ? 'selected' : ''}>Suizo (${formatCounts.swiss})</option>
                                    </select>
                                </div>

                                <div class="sp-archive-select-box">
                                    <label class="sp-archive-select-lbl" for="sp-archive-sort-select">Ordenar por</label>
                                    <select id="sp-archive-sort-select"
                                            class="sp-archive-select"
                                            aria-label="Ordenar eventos pasados"
                                            onchange="window.EventsController.setFilter('sortBy', this.value)">
                                        <option value="newest" ${sortBy === 'newest' ? 'selected' : ''}>Más recientes</option>
                                        <option value="oldest" ${sortBy === 'oldest' ? 'selected' : ''}>Más antiguos</option>
                                        <option value="players" ${sortBy === 'players' ? 'selected' : ''}>Más jugadores</option>
                                    </select>
                                </div>
                            </div>

                            ${hasActiveArchiveFilters ? `
                                <div class="sp-archive-summary-bar">
                                    <span class="sp-archive-summary-text">
                                        Mostrando <strong>${finishedEvents.length}</strong> de <strong>${totalCount}</strong> registros
                                    </span>
                                    <button type="button"
                                            class="sp-archive-reset-btn"
                                            onclick="window.EventsController.resetFilters()">
                                        <i class="fas fa-rotate-left" aria-hidden="true"></i>
                                        <span>Limpiar filtros</span>
                                    </button>
                                </div>
                            ` : ''}
                        </section>

                        <!-- LISTADO AGRUPADO -->
                        ${finishedEvents.length > 0 ? groupsHtml : `
                            <div class="sp-archive-empty">
                                <div style="width: 68px; height: 68px; border-radius: 50%; background: #f1f5f9; border: 1.5px solid #cbd5e1; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
                                    <i class="fas fa-search" aria-hidden="true" style="font-size: 1.6rem; color: #475569;"></i>
                                </div>
                                <h3 style="margin: 0; font-size: 1.15rem; font-weight: 950; color: #0f172a; text-transform: uppercase;">
                                    Sin registros encontrados
                                </h3>
                                <p style="margin: 8px auto 0; max-width: 360px; font-size: 0.86rem; font-weight: 600; color: #475569; line-height: 1.45;">
                                    No hay eventos finalizados que coincidan con los filtros seleccionados.
                                </p>
                                <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 22px;">
                                    <button type="button"
                                            onclick="window.EventsController.resetFilters()"
                                            style="min-height: 44px; padding: 0 20px; border-radius: 12px; border: 1.5px solid #0f172a; background: #ffffff; color: #0f172a; font-family: inherit; font-size: 0.78rem; font-weight: 950; cursor: pointer; text-transform: uppercase;">
                                        Reiniciar filtros
                                    </button>
                                    <button type="button"
                                            onclick="window.PlayerView?.haptic?.(15); window.EventsController.setTab('${isAmericana ? 'events' : 'entrenos'}');"
                                            style="min-height: 44px; padding: 0 20px; border-radius: 12px; border: none; background: #0f172a; color: #ffffff; font-family: inherit; font-size: 0.78rem; font-weight: 950; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; text-transform: uppercase;">
                                        <i class="fas ${isAmericana ? 'fa-trophy' : 'fa-table-tennis'}" aria-hidden="true"></i>
                                        <span>Ver ${isAmericana ? 'Americanas' : 'Entrenos'} activos</span>
                                    </button>
                                </div>
                            </div>
                        `}
                    </div>
                </div>
            `;
        }

        renderArchiveCard(evt, archiveViewMode = 'cards', isAmericana = true) {
            const playersList = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
            const occDeclared = parseInt(evt.occupied_players || 0, 10) || 0;
            const occFromSpots = (evt.max_players !== undefined && evt.spots_left !== undefined)
                ? Math.max(0, (parseInt(evt.max_players || 0, 10) || 0) - (parseInt(evt.spots_left || 0, 10) || 0))
                : 0;
            const playerCount = Math.max(playersList.length, occDeclared, occFromSpots);
            const maxCourts = parseInt(evt.courts || evt.max_courts || (evt.max_players ? Math.ceil(parseInt(evt.max_players, 10) / 4) : 4), 10) || 4;
            const maxPlayers = parseInt(evt.max_players || evt.maxPlayers || (maxCourts * 4), 10) || (maxCourts * 4);

            const user = this.state.currentUser;
            const uid = user ? (user.uid || user.id || null) : null;
            const isJoined = Boolean(uid && playersList.some(p => p && (p.uid === uid || p.id === uid)));
            const isCancelled = evt.status === 'cancelled';
            const isEntreno = evt.type === 'entreno' || (evt.name || '').toUpperCase().includes('ENTRENO');
            const evtType = evt.type || (isEntreno ? 'entreno' : 'americana');

            // Fecha legible
            const dateObj = this._parseDate(evt.date);
            const dayNum = dateObj ? dateObj.start.getDate() : '--';
            const dayName = dateObj ? dateObj.start.toLocaleDateString('es-ES', { weekday: 'short' }).toUpperCase().replace('.', '') : '---';
            const monthShort = dateObj ? dateObj.start.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase().replace('.', '') : '';

            // Categoría en alto contraste (WCAG AA)
            const catType = this.getNormalizedCategory(evt);
            let categoryLabel = 'MASCULINO';
            let categoryIcon = 'fa-mars';
            let catColor = '#0369a1';
            let catBg = '#e0f2fe';
            let catBorder = '#7dd3fc';
            if (catType === 'female') {
                categoryLabel = 'FEMENINO';
                categoryIcon = 'fa-venus';
                catColor = '#be185d';
                catBg = '#fce7f3';
                catBorder = '#f9a8d4';
            } else if (catType === 'mixed') {
                categoryLabel = 'MIXTA';
                categoryIcon = 'fa-venus-mars';
                catColor = '#b45309';
                catBg = '#fef3c7';
                catBorder = '#fcd34d';
            } else if (catType === 'open') {
                categoryLabel = 'OPEN';
                categoryIcon = 'fa-globe';
                catColor = '#3f6212';
                catBg = '#ecfccb';
                catBorder = '#bef264';
            }

            // Formato
            const mode = (evt.pair_mode || evt.format || '').toLowerCase();
            const nameUpper = (evt.name || '').toUpperCase();
            const isSwiss = mode === 'swiss' || nameUpper.includes('SUIZ');
            const isTwister = !isSwiss && (nameUpper.includes('TWISTER') || mode.includes('twister') || mode.includes('rotating') || mode.includes('rotativo'));
            const formatText = isSwiss ? 'SUIZA' : (isTwister ? 'TWISTER' : 'PAREJA FIJA');

            // Nivel
            let rawEventLevel = evt.level || null;
            if (!rawEventLevel && (evt.level_min || evt.level_max)) {
                rawEventLevel = (evt.level_min && evt.level_max) ? `${evt.level_min}–${evt.level_max}` : (evt.level_min || evt.level_max);
            }
            if (!rawEventLevel && evt.name) {
                const matched = evt.name.match(/\b[1-7]\.[0-9]\b/);
                if (matched) rawEventLevel = matched[0];
            }

            const timeLabel = this.formatEventTime(evt);
            const venueLabel = evt.sede || evt.location || evt.club || 'SomosPadel BCN';
            const displayName = this.formatEventName(evt.name, evt);
            const safeJsId = this.escapeAttr(String(evt.id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
            const safeJsType = this.escapeAttr(String(evtType).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
            const safeJsTitle = this.escapeAttr(String(evt.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
            const safeJsVenue = this.escapeAttr(String(venueLabel).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
            const safeJsImg = this.escapeAttr(String(evt.image_url || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));

            const openResultsAction = isCancelled
                ? "window.PremiumModal?.alert?.({ title: '⛔ ANULADO', message: 'Este evento fue cancelado.', type: 'error' })"
                : `window.openResultsView('${safeJsId}', '${safeJsType}')`;

            const statusText = isCancelled ? 'ANULADO' : (isEntreno ? 'FINALIZADO' : 'FINALIZADA');
            const statusStyle = isCancelled
                ? 'background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5;'
                : 'background: #e2e8f0; color: #1e293b; border: 1px solid #cbd5e1;';

            // Avatares compactos (hasta 4)
            const previewAvatars = playersList.slice(0, 4).map((p, idx) => {
                const photo = p && (p.photoURL || p.photo_url || p.photo);
                const initial = ((p && p.name) || 'J').charAt(0).toUpperCase();
                if (photo) {
                    return `<img src="${this.escapeAttr(photo)}" alt="" style="width:22px; height:22px; border-radius:50%; border:1.5px solid #ffffff; margin-left:${idx === 0 ? '0' : '-6px'}; object-fit:cover; background:#e2e8f0;">`;
                }
                return `<span style="width:22px; height:22px; border-radius:50%; border:1.5px solid #ffffff; margin-left:${idx === 0 ? '0' : '-6px'}; background:#e2e8f0; color:#0f172a; font-size:0.56rem; font-weight:950; display:inline-flex; align-items:center; justify-content:center;">${this.escapeAttr(initial)}</span>`;
            }).join('');

            // MODO LISTA RÁPIDA
            if (archiveViewMode === 'list') {
                return `
                    <article class="sp-archive-row" onclick="${openResultsAction}" aria-label="${this.escapeAttr(displayName)}">
                        <div style="width: 4px; align-self: stretch; border-radius: 4px; background: ${isCancelled ? '#dc2626' : catColor}; flex-shrink: 0;"></div>

                        <div style="width: 48px; height: 50px; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 11px; display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0;">
                            <span style="font-size: 1.1rem; font-weight: 950; color: #0f172a; line-height: 1;">${dayNum}</span>
                            <span style="font-size: 0.58rem; font-weight: 900; color: #475569; text-transform: uppercase;">${monthShort || dayName}</span>
                        </div>

                        <div style="flex: 1; min-width: 0;">
                            <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-bottom: 3px;">
                                <span style="background: ${catBg}; color: ${catColor}; border: 1px solid ${catBorder}; padding: 1.5px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 900;">${categoryLabel}</span>
                                <span style="background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; padding: 1.5px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 850;">${formatText}</span>
                                ${isJoined ? `<span style="background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 1.5px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 950;">✓ JUGASTE</span>` : ''}
                            </div>
                            <h3 style="margin: 0; font-size: 0.9rem; font-weight: 950; color: #0f172a; line-height: 1.2; text-transform: uppercase; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                                ${displayName}
                            </h3>
                            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 3px 10px; margin-top: 4px; font-size: 0.72rem; font-weight: 700; color: #475569;">
                                <span style="white-space: nowrap;"><i class="far fa-clock" aria-hidden="true"></i> ${timeLabel}</span>
                                <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%;"><i class="fas fa-location-dot" aria-hidden="true"></i> ${this.escapeAttr(venueLabel)}</span>
                                <span style="white-space: nowrap;"><i class="fas fa-users" aria-hidden="true"></i> ${playerCount}/${maxPlayers}</span>
                            </div>
                        </div>

                        <button type="button"
                                onclick="event.stopPropagation(); ${openResultsAction}"
                                aria-label="Ver resultados de ${this.escapeAttr(displayName)}"
                                style="height: 38px; padding: 0 11px; border-radius: 10px; border: none; background: ${isCancelled ? '#fee2e2' : '#0f172a'}; color: ${isCancelled ? '#b91c1c' : '#ffffff'}; font-family: inherit; font-size: 0.68rem; font-weight: 950; text-transform: uppercase; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;">
                            <span>${isCancelled ? 'ANULADO' : 'PODIO'}</span>
                            ${isCancelled ? '' : '<i class="fas fa-arrow-right" aria-hidden="true" style="font-size: 0.62rem;"></i>'}
                        </button>
                    </article>
                `;
            }

            // MODO TARJETAS (POR DEFECTO)
            return `
                <article id="event-card-${this.escapeAttr(evt.id)}" class="sp-archive-card" aria-label="${this.escapeAttr(displayName)}">
                    <!-- Franja de Categoría -->
                    <div style="height: 4px; background: ${isCancelled ? '#dc2626' : catColor};"></div>

                    <div class="sp-archive-card-body">
                        <!-- Cabecera de tarjeta: Fecha + Badges + Título -->
                        <div class="sp-archive-card-top">
                            <div class="sp-archive-date-box">
                                <span style="font-size: 0.58rem; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 0.4px;">${dayName}</span>
                                <span style="font-size: 1.45rem; font-weight: 950; color: #0f172a; line-height: 1; margin: 2px 0;">${dayNum}</span>
                                ${monthShort ? `<span style="font-size: 0.58rem; font-weight: 900; color: ${catColor}; text-transform: uppercase;">${monthShort}</span>` : ''}
                            </div>

                            <div style="flex: 1; min-width: 0;">
                                <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                                    <span style="background: ${catBg}; color: ${catColor}; border: 1px solid ${catBorder}; padding: 2.5px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 950; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas ${categoryIcon}" aria-hidden="true" style="font-size: 0.58rem;"></i>
                                        <span>${categoryLabel}</span>
                                    </span>
                                    <span style="background: #f1f5f9; color: #1e293b; border: 1px solid #cbd5e1; padding: 2.5px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 900;">
                                        ${formatText}
                                    </span>
                                    ${rawEventLevel ? `
                                        <span style="background: #f8fafc; color: #334155; border: 1px solid #cbd5e1; padding: 2.5px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 900;">
                                            NV ${this.escapeAttr(rawEventLevel)}
                                        </span>
                                    ` : ''}
                                    ${isJoined ? `
                                        <span style="background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 2.5px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 950;">
                                            ✓ JUGASTE
                                        </span>
                                    ` : ''}
                                    <span style="${statusStyle} padding: 2.5px 7px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; margin-left: auto;">
                                        ${statusText}
                                    </span>
                                </div>

                                <h3 class="sp-archive-card-title" title="${this.escapeAttr(displayName)}">
                                    ${displayName}
                                </h3>
                            </div>
                        </div>

                        <!-- Meta Grid Organizado -->
                        <div class="sp-archive-meta-grid">
                            <div class="sp-archive-meta-tile">
                                <div style="font-size: 0.58rem; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 0.3px;">
                                    <i class="far fa-clock" aria-hidden="true" style="color: ${catColor};"></i> Horario
                                </div>
                                <div style="font-size: 0.86rem; font-weight: 900; color: #0f172a; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                    ${timeLabel}
                                </div>
                            </div>

                            <div class="sp-archive-meta-tile">
                                <div style="font-size: 0.58rem; font-weight: 900; color: #475569; text-transform: uppercase; letter-spacing: 0.3px;">
                                    <i class="fas fa-location-dot" aria-hidden="true" style="color: ${catColor};"></i> Sede / Pistas
                                </div>
                                <div style="font-size: 0.84rem; font-weight: 900; color: #0f172a; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                    ${this.escapeAttr(venueLabel)} · ${maxCourts}P
                                </div>
                            </div>
                        </div>

                        <!-- Participantes + Avatares -->
                        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 11px;">
                            <div style="display: flex; align-items: center; gap: 7px; min-width: 0;">
                                ${previewAvatars ? `<div style="display: inline-flex; align-items: center; flex-shrink: 0;">${previewAvatars}</div>` : `<i class="fas fa-users" aria-hidden="true" style="color: #475569; font-size: 0.8rem;"></i>`}
                                <span style="font-size: 0.78rem; font-weight: 900; color: #0f172a; white-space: nowrap;">
                                    ${playerCount} / ${maxPlayers} jugadores
                                </span>
                            </div>
                            <button type="button"
                                    onclick="event.stopPropagation(); window.EventsController.showInscritosModal('${safeJsId}', '${safeJsType}')"
                                    style="background: #ffffff; border: 1px solid #cbd5e1; color: #0f172a; padding: 4px 9px; border-radius: 8px; font-family: inherit; font-size: 0.66rem; font-weight: 900; cursor: pointer; white-space: nowrap;">
                                Ver lista
                            </button>
                        </div>

                        <!-- Barra de Acciones -->
                        <div class="sp-archive-actions-row">
                            ${isCancelled ? `
                                <div style="flex: 1; height: 44px; border-radius: 12px; background: #fee2e2; border: 1.5px solid #fca5a5; color: #b91c1c; font-size: 0.78rem; font-weight: 950; display: flex; align-items: center; justify-content: center; gap: 6px; text-transform: uppercase;">
                                    <i class="fas fa-ban" aria-hidden="true"></i>
                                    <span>Evento anulado</span>
                                </div>
                            ` : `
                                <button type="button"
                                        class="sp-archive-cta-main"
                                        onclick="${openResultsAction}">
                                    <i class="fas fa-trophy" aria-hidden="true" style="color: #CCFF00;"></i>
                                    <span>Ver resultados y podio</span>
                                    <i class="fas fa-arrow-right" aria-hidden="true" style="font-size: 0.7rem;"></i>
                                </button>
                            `}

                            ${evt.image_url ? `
                                <button type="button"
                                        class="sp-archive-cta-icon"
                                        aria-label="Ver cartel de ${this.escapeAttr(displayName)}"
                                        title="Ver cartel oficial"
                                        onclick="window.EventsController.openPosterModal('${safeJsImg}', '${safeJsTitle}', '${safeJsVenue}')">
                                    <i class="fas fa-image" aria-hidden="true"></i>
                                </button>
                            ` : ''}

                            <button type="button"
                                    class="sp-archive-cta-icon"
                                    aria-label="Compartir ${this.escapeAttr(displayName)}"
                                    title="Compartir resumen del evento"
                                    onclick="window.EventsController.shareEvent('${safeJsId}', '${safeJsType}')">
                                <i class="fas fa-share-nodes" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }

        async renderResultsView() {
            const matches = this.state.personalMatches || [];
            const user = this.state.currentUser;

            if (this.state.loadingResults) return '<div style="padding: 100px; text-align: center;"><div class="loader"></div><p style="margin-top:20px; font-weight:900; letter-spacing:2px;">CARGANDO RESULTADOS...</p></div>';
            if (!user) return '<div style="padding:80px; text-align:center; color:white;"><i class="fas fa-lock" style="font-size:3rem; margin-bottom:15px; opacity:0.2;"></i><p>Inicia sesión.</p></div>';

            const realMatches = matches.filter(m => {
                const s1 = parseInt(m.score_a || 0), s2 = parseInt(m.score_b || 0);
                if (s1 === 0 && s2 === 0) return false;
                if ((s1 + s2) < 2) return false;
                const hasNamesA = Array.isArray(m.team_a_names) && m.team_a_names.length > 0;
                const hasNamesB = Array.isArray(m.team_b_names) && m.team_b_names.length > 0;
                return hasNamesA && hasNamesB;
            });

            // === AI OPTIMIZATION: USE CENTRALIZED SERVICE (AUDIT FIX) ===
            let totalMatches = realMatches.length;
            let totalWins = 0;
            let winRate = 0;

            if (window.StandingsService && totalMatches > 0) {
                const stats = window.StandingsService.calculate(realMatches);
                const userStats = stats.find(p => p.uid === user.uid);
                if (userStats) {
                    totalWins = userStats.won;
                    winRate = Math.round((totalWins / totalMatches) * 100);
                }
            }

            return `
                <div style="padding: 20px 15px 120px; background: #080808; min-height: 90vh; font-family: 'Outfit', sans-serif; color: white; text-align: center;">
                    <div style="width: 80px; height: 80px; margin: 20px auto; border-radius: 50%; border: 2px solid #CCFF00; display: flex; align-items: center; justify-content: center; overflow: hidden;">
                        ${user.photoURL ? `<img src="${user.photoURL}" style="width:100%; height:100%; object-fit:cover;">` : `<span style="color:#CCFF00; font-size:2rem;">${(user.name || 'P').charAt(0)}</span>`}
                    </div>
                    <h2>${user.name || 'Jugador'}</h2>
                    ${totalMatches === 0 ? '<p>No hay datos. ¡Juega tu primer torneo!</p>' : `
                        <div style="background: rgba(255,255,255,0.03); border-radius: 20px; padding: 20px; display: flex; justify-content: space-around; margin: 20px 0;">
                            <div><div style="font-size: 1.5rem; color:#CCFF00;">${totalMatches}</div><div>PARTIDOS</div></div>
                            <div><div style="font-size: 1.5rem;">${winRate}%</div><div>WINS</div></div>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 12px;">${(await this.renderMatchCards(realMatches, user))}</div>
                    `}
                </div>
            `;
        }

        renderMatchCards(matches, user) {
            const list = [...matches].reverse();
            return list.map((m) => {
                const s1 = parseInt(m.score_a || 0), s2 = parseInt(m.score_b || 0);
                const isTeamA = m.team_a_ids && m.team_a_ids.includes(user.uid);
                const won = (s1 === s2) ? null : ((isTeamA && s1 > s2) || (!isTeamA && s2 > s1));
                const color = won === null ? '#888' : (won ? '#CCFF00' : '#FF3B30');
                return `
                    <div style="background: #111; border-radius: 12px; height: 60px; display: flex; align-items: center; border-left: 5px solid ${color}; padding: 0 15px; justify-content: space-between;">
                        <span style="font-size:0.8rem;">${(m.team_a_names[0] || '').split(' ')[0]} vs ${(m.team_b_names[0] || '').split(' ')[0]}</span>
                        <div style="background:#222; padding:5px 10px; border-radius:8px;">${s1} - ${s2}</div>
                        <span style="color:${color}; font-weight:900;">${won === null ? '=' : (won ? 'W' : 'L')}</span>
                    </div>`;
            }).join('');
        }

        getEventWaitlist(evt) {
            if (!evt) return [];
            const players = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
            const enrolledIds = new Set(
                players
                    .map(p => (typeof p === 'string') ? p : String(p?.uid || p?.id || ''))
                    .filter(Boolean)
            );
            const combined = [];
            if (evt.waitlist_pending_user && typeof evt.waitlist_pending_user === 'object') {
                combined.push({ ...evt.waitlist_pending_user, _isPendingConfirm: true });
            }
            if (Array.isArray(evt.waitlist)) {
                evt.waitlist.forEach(p => {
                    if (p) combined.push(typeof p === 'string' ? { id: p, uid: p, name: p } : { ...p });
                });
            }
            const seen = new Set();
            return combined.filter(p => {
                const key = String(p.uid || p.id || p.name || '').trim();
                if (!key || enrolledIds.has(key) || seen.has(key)) return false;
                seen.add(key);
                return true;
            });
        }

        buildEntrenoAvatarsHtml(playersList, playerCount) {
            const list = Array.isArray(playersList) ? playersList : [];
            const entrenoAvatars = list.slice(0, 6).map((p, idx) => {
                const photo = p?.photoURL || p?.photo_url || p?.photo;
                const initial = ((p && p.name) || 'J').charAt(0).toUpperCase();
                const pName = ((p && p.name) || 'Jugador').replace(/"/g, '&quot;');
                if (photo) {
                    return `<img src="${photo}" alt="${pName}" title="${pName}" style="width:26px; height:26px; border-radius:50%; border:2px solid #ffffff; margin-left:${idx === 0 ? '0' : '-8px'}; object-fit:cover; display:inline-block; box-shadow:0 2px 5px rgba(0,0,0,0.14);">`;
                }
                return `<span title="${pName}" style="width:26px; height:26px; border-radius:50%; border:2px solid #ffffff; margin-left:${idx === 0 ? '0' : '-8px'}; background: linear-gradient(135deg, #1e1b4b, #312e81); color:#ffffff; font-size:0.62rem; font-weight:950; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 2px 5px rgba(0,0,0,0.14);">${initial}</span>`;
            }).join('');
            const extraAvatarsCount = Math.max(0, (playerCount || list.length) - Math.min(list.length, 6));
            return `
                <div style="display:inline-flex; align-items:center;">
                    ${entrenoAvatars || `<span style="font-size:0.7rem; color:#94a3b8; font-weight:700;">Sé el primero en apuntarte</span>`}
                    ${extraAvatarsCount > 0 ? `<span style="width:26px; height:26px; border-radius:50%; border:2px solid #ffffff; margin-left:-8px; background:#fff1f2; color:#be123c; font-size:0.58rem; font-weight:950; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 2px 5px rgba(0,0,0,0.1);">+${extraAvatarsCount}</span>` : ''}
                </div>
            `;
        }

        buildEntrenoCourtDotsHtml(playerCount, maxCourts) {
            return Array.from({ length: Math.min(maxCourts || 4, 8) }, (_, idx) => {
                const courtFilledPlayers = Math.max(0, Math.min(4, (playerCount || 0) - idx * 4));
                const isCourtFull = courtFilledPlayers >= 4;
                const isCourtPartial = courtFilledPlayers > 0 && courtFilledPlayers < 4;
                const bg = isCourtFull ? '#ff007f' : (isCourtPartial ? '#fbbf24' : '#e2e8f0');
                const txt = isCourtFull ? '#ffffff' : (isCourtPartial ? '#78350f' : '#64748b');
                return `<span title="Pista ${idx + 1}: ${courtFilledPlayers}/4" style="display:inline-flex; align-items:center; justify-content:center; padding: 2px 6px; border-radius: 6px; font-size: 0.56rem; font-weight: 950; background:${bg}; color:${txt}; letter-spacing:0.2px;">P${idx + 1} ${courtFilledPlayers}/4</span>`;
            }).join('');
        }

        renderEntrenoWaitlistStrip(evt, waitlist) {
            if (!waitlist || waitlist.length === 0) return '';
            const escapeHtml = (val) => String(val || '').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
            const chipsHtml = waitlist.slice(0, 4).map((p, idx) => {
                const rawName = (p.name || 'Suplente').trim();
                const parts = rawName.split(/\s+/);
                const shortName = parts.length > 1 ? `${parts[0]} ${parts[1].charAt(0)}.` : parts[0];
                const safeName = escapeHtml(shortName);
                const lvlNum = parseFloat(p.level || p.playtomic_level || p.self_rate_level);
                const lvlTag = (!isNaN(lvlNum) && lvlNum > 0) ? ` <span style="opacity:0.75; font-weight:800;">(${lvlNum.toFixed(1)})</span>` : '';
                const pendingTag = p._isPendingConfirm ? ` <span style="background:#16a34a; color:#ffffff; font-size:0.5rem; padding:1px 4px; border-radius:4px; font-weight:950;">CONFIRMANDO</span>` : '';
                return `<span style="display:inline-flex; align-items:center; gap:3px; background:#ffffff; color:#9a3412; border:1px solid #fdba74; border-radius:7px; padding:2px 6px; font-size:0.62rem; font-weight:900; max-width:100%;"><span style="color:#ea580c; font-weight:950;">R${idx + 1}</span> · ${safeName}${lvlTag}${pendingTag}</span>`;
            }).join('');
            const extraCount = waitlist.length > 4 ? waitlist.length - 4 : 0;
            return `
                <div style="background: #fff7ed; border: 1px solid #fdba74; border-radius: 10px; padding: 6px 9px; margin-top: 8px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 5px;">
                        <span style="font-size: 0.62rem; font-weight: 950; color: #c2410c; letter-spacing: 0.3px;">⏳ SUPLENTES / RESERVA (${waitlist.length})</span>
                        <span style="font-size: 0.56rem; font-weight: 900; color: #ea580c;">VER TODOS →</span>
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: 4px; align-items: center;">
                        ${chipsHtml}
                        ${extraCount > 0 ? `<span style="background:#ffedd5; color:#9a3412; border:1px solid #fdba74; border-radius:7px; padding:2px 6px; font-size:0.6rem; font-weight:950;">+${extraCount} más</span>` : ''}
                    </div>
                </div>
            `;
        }

        renderCard(evt, isFinished = false) {
            // ✅ LOGIC BLOCK (Restored)
            const players = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
            const occDeclared = parseInt(evt.occupied_players || 0);
            const occFromSpots = (evt.max_players !== undefined && evt.spots_left !== undefined)
                ? Math.max(0, parseInt(evt.max_players || 0) - parseInt(evt.spots_left || 0))
                : 0;
            const playerCount = Math.max(players.length, occDeclared, occFromSpots);
            const maxCourts = parseInt(evt.courts || evt.max_courts || (evt.max_players ? Math.ceil(parseInt(evt.max_players) / 4) : 4));
            const maxPlayers = parseInt(evt.max_players || evt.maxPlayers || (maxCourts * 4));
            const user = this.state.currentUser;
            const uid = user ? (user.uid || user.id) : '-';
            const isJoined = players.some(p => String(p.uid || p.id) === String(uid));
            const isFull = playerCount >= maxPlayers;
            const hasStarted = this.hasEventStarted(evt.date, evt.time, evt.time_end || evt.timeEnd);
            const isLive = evt.status === 'live';
            const isPairing = evt.status === 'pairing';
            const isCancelled = evt.status === 'cancelled';
            const isEntreno = evt.type === 'entreno' || (evt.name && evt.name.toUpperCase().includes('ENTRENO'));
            const isFinishedEffective = isFinished || this.isEventFinished(evt) || evt.status === 'finished' || evt.status === 'completed' || evt.status === 'finalizado';
            isFinished = isFinishedEffective;

            // Waitlist Logic
            const waitlist = this.getEventWaitlist(evt);
            const rawWaitlist = Array.isArray(evt.waitlist) ? evt.waitlist : [];
            const isWaitlistPending = Boolean(evt.waitlist_pending_user && String(evt.waitlist_pending_user.uid || evt.waitlist_pending_user.id) === String(uid));
            const isInWaitlist = rawWaitlist.some(p => String(p.uid || p.id) === String(uid));
            const waitlistPos = rawWaitlist.findIndex(p => String(p.uid || p.id) === String(uid)) + 1;

            // Date Parsing
            const dateObj = this._parseDate(evt.date);
            const dayNum = dateObj ? dateObj.start.getDate() : '--';
            const dayName = dateObj ? dateObj.start.toLocaleDateString('es-ES', { weekday: 'short' }).toUpperCase().replace('.', '') : '---';

            // Prices Socio & No Socio
            const cleanMoney = (val) => {
                if (val === null || val === undefined || val === '') return null;
                const match = String(val).match(/[0-9]+([.,][0-9]+)?/);
                return match ? match[0].replace(',', '.') : null;
            };

            const numSoc = cleanMoney(evt.price_members ?? evt.price_socio ?? evt.price_member ?? evt.price) ?? '20';
            const numExt = cleanMoney(evt.price_external ?? evt.price_externo ?? evt.price_no_socio) ?? (parseFloat(numSoc) ? String(parseFloat(numSoc) + 2) : '25');
            const priceSoc = numSoc;
            const priceExt = numExt;

            // Category & Format Logic - Robust Category Normalization
            const catType = this.getNormalizedCategory(evt);

            let categoryLabel = 'MASCULINO';
            let categoryIcon = 'fa-mars';
            let categoryColor = '#0284c7'; // Vivid Sky/Ocean Blue
            let categoryGradient = 'linear-gradient(90deg, #0284c7 0%, #38bdf8 100%)';
            let catCardClass = 'card-theme-male';
            let catBg = '#ffffff';
            let catFadeBottom = 'rgba(255, 255, 255, 0.95)';

            if (catType === 'female') {
                categoryLabel = 'FEMENINO';
                categoryIcon = 'fa-venus';
                categoryColor = '#db2777'; // Vivid Pink / Fuchsia
                categoryGradient = 'linear-gradient(90deg, #db2777 0%, #ec4899 100%)';
                catCardClass = 'card-theme-female';
                catBg = '#ffffff';
                catFadeBottom = 'rgba(255, 255, 255, 0.95)';
            } else if (catType === 'mixed') {
                categoryLabel = 'MIXTO';
                categoryIcon = 'fa-venus-mars';
                categoryColor = '#d97706'; // Vibrant Golden Amber
                categoryGradient = 'linear-gradient(90deg, #d97706 0%, #f59e0b 100%)';
                catCardClass = 'card-theme-mixed';
                catBg = '#ffffff';
                catFadeBottom = 'rgba(255, 255, 255, 0.95)';
            } else if (catType === 'open') {
                categoryLabel = 'OPEN';
                categoryIcon = 'fa-globe';
                categoryColor = '#65a30d'; // Neon Lime Green
                categoryGradient = 'linear-gradient(90deg, #65a30d 0%, #84cc16 100%)';
                catCardClass = 'card-theme-open';
                catBg = '#ffffff';
                catFadeBottom = 'rgba(255, 255, 255, 0.95)';
            }

            const mode = (evt.pair_mode || evt.format || '').toLowerCase();
            const nameUpper = (evt.name || '').toUpperCase();
            let isSwiss = mode === 'swiss' || nameUpper.includes('SUIZ');
            let isTwister = !isSwiss && (nameUpper.includes('TWISTER') || mode.includes('twister') || mode.includes('rotating') || mode.includes('rotativo'));
            let isFixed = !isSwiss && (mode === 'fixed' || nameUpper.includes('FIJA'));

            let formatLabel = 'PAREJA FIJA', formatColor = '#a855f7';
            if (isSwiss) {
                formatLabel = isEntreno ? '🇨🇭 ENTRENO SUIZO' : '🇨🇭 SUIZA';
                formatColor = '#ef4444';
            } else if (isTwister) {
                formatLabel = 'TWISTER';
                formatColor = '#38bdf8';
            }

            // Time Formatting
            const times = this._parseDate(evt.date, evt.time, evt.time_end || evt.timeEnd);
            let timeLabel = this.formatEventTime(evt);

            // Gender Check (Centralized, Strict and Unified)
            const genderCheck = this.checkGenderEligibility(evt, user);
            const isGenderMismatch = !genderCheck.eligible;
            const mismatchCase = genderCheck.mismatchCase;

            // Comprobación de Privacidad (Americana Privada con Contraseña)
            const isEventPrivate = (evt.is_private === true || evt.is_private === 'true');
            const isEventUnlocked = this.isAmericanaUnlocked(evt);

            // Button Logic
            let cardAction = `window.EventsController.openLiveEvent('${evt.id}', '${evt.type || 'americana'}')`;
            let fabAction = cardAction, btnLabel = 'ENTRAR', btnIcon = 'fa-play', btnColor = '#CCFF00';

            const curUser = this.state.currentUser || {};
            const curRole = (curUser.role || '').toLowerCase().trim();
            const isStaffUser = ['admin', 'super_admin', 'superadmin', 'captain'].includes(curRole);
            const isTeamUser = (curRole === 'player_somospadel') || 
                               (Array.isArray(curUser.team_somospadel) && curUser.team_somospadel.length > 0) ||
                               (typeof curUser.team_somospadel === 'string' && curUser.team_somospadel.trim() !== '');
            const isEntrenoLockedForUser = isEntreno && !isStaffUser && !isTeamUser;

            if (isCancelled) {
                btnLabel = 'ANULADO'; btnIcon = 'fa-ban'; btnColor = '#ef4444';
                cardAction = "window.PremiumModal.alert({ title: '⛔ ANULADO', message: 'Este evento ha sido cancelado.', type: 'error' })";
                fabAction = cardAction;
            } else if (isFinished || evt.status === 'finished') {
                btnLabel = 'VER RESULTADOS'; btnIcon = 'fa-chart-bar'; btnColor = '#0f172a';
                cardAction = `window.openResultsView('${evt.id}', '${evt.type || (isEntreno ? 'entreno' : 'americana')}')`;
                fabAction = cardAction;
            } else if (isLive) {
                btnLabel = 'LIVE'; btnIcon = 'fa-broadcast-tower'; btnColor = '#FF2D55';
            } else if (isWaitlistPending) {
                btnLabel = 'CONFIRMAR'; btnIcon = 'fa-star'; btnColor = '#CCFF00';
                fabAction = `window.EventsController.confirmWaitlist('${evt.id}', '${evt.type || 'americana'}')`;
            } else if (isEntrenoLockedForUser && !isJoined) {
                btnLabel = 'SOLO EQUIPOS'; btnIcon = 'fa-lock'; btnColor = '#4b5563';
                fabAction = `window.PremiumModal.alert({ title: '🔒 EXCLUSIVO EQUIPOS SOMOSPADEL', message: 'Los entrenamientos oficiales son exclusivos para jugadores de los equipos de SomosPadel BCN. Como jugador de perfil raso, si deseas optar a una plaza vacante debes realizar una petición previa a capitanía o administración.', type: 'warning' })`;
            } else if (isGenderMismatch && !isJoined) {
                btnLabel = genderCheck.buttonLabel || (mismatchCase === 'male' ? 'SOLO CHICOS' : 'SOLO CHICAS'); 
                btnIcon = 'fa-lock'; 
                btnColor = '#4b5563';
                const safeTitle = (genderCheck.title || '⚠️ RESTRICCIÓN').replace(/'/g, "\\'");
                const safeMsg = (genderCheck.message || 'Género no válido.').replace(/'/g, "\\'");
                fabAction = `window.PremiumModal.alert({ title: '${safeTitle}', message: '${safeMsg}', type: 'warning' })`;
            } else if (isInWaitlist) {
                btnLabel = `ESPERA (${waitlistPos})`; btnIcon = 'fa-hourglass-half'; btnColor = '#94a3b8';
                fabAction = `window.EventsController.leaveWaitlist('${evt.id}', '${evt.type || 'americana'}')`;
            } else if (isFull && !isJoined) {
                btnLabel = '🔔 AVISADME DE BAJA'; btnIcon = 'fa-bell'; btnColor = '#eab308';
                fabAction = `window.EventsController.joinWaitlist('${evt.id}', '${evt.type || 'americana'}')`;
            } else if (!isJoined && !isFull) {
                if (evt.playtomicUrl || evt.playtomic_url) {
                    const pUrl = evt.playtomicUrl || evt.playtomic_url;
                    btnLabel = 'INSCRIBIRME (PLAYTOMIC)';
                    btnIcon = 'fa-external-link-alt';
                    btnColor = '#0284c7';
                    fabAction = `window.open('${pUrl}', '_blank')`;
                } else {
                    btnLabel = 'APUNTARME'; btnIcon = 'fa-plus'; btnColor = '#CCFF00';
                    fabAction = `window.EventsController.joinEvent('${evt.id}', '${evt.type || 'americana'}')`;
                }
            } else if (isJoined) {
                btnLabel = 'INSCRITO'; btnIcon = 'fa-check-circle'; btnColor = '#4ade80';
                fabAction = `window.EventsController.leaveEvent('${evt.id}', '${evt.type || 'americana'}')`;
            }

            // Si es privada y no está desbloqueada por el usuario (y no es admin) -> Bloqueo con contraseña
            if (isEventPrivate && !isEventUnlocked && !isFinished && !isCancelled) {
                btnLabel = 'CLAVE ACCESO 🔒';
                btnIcon = 'fa-key';
                btnColor = '#ef4444';
                cardAction = `window.EventsController.promptPrivatePassword('${evt.id}', '${evt.type || 'americana'}', 'view')`;
                fabAction = `window.EventsController.promptPrivatePassword('${evt.id}', '${evt.type || 'americana'}', 'join')`;
            }

            // Calculate progress for plazas bar
            const progress = Math.min((playerCount / maxPlayers) * 100, 100);
            const progressColor = isFull ? '#dc2626' : (progress > 80 ? '#d97706' : '#16a34a');

            // 🌈 BROADCAST V7: CATEGORY-THEMED AESTHETIC (Distinct Colors for Male, Female, Mixed)
            const themeColor = isLive ? '#ef4444' : (isCancelled ? '#94a3b8' : categoryGradient);
            
            // Estilos específicos para entrenos y americanas basados en categoría (FONDO BLANCO SIEMPRE)
            const cardBg = '#ffffff';
            const cardBorder = isLive ? '1.5px solid #ef4444' : (isCancelled ? '1.5px solid #cbd5e1' : `1.5px solid ${categoryColor}35`);
            const cardGlow = isLive ? '0 10px 25px -4px rgba(239, 68, 68, 0.25), 0 2px 6px -1px rgba(0,0,0,0.06)' : '0 8px 24px -4px rgba(0,0,0,0.06), 0 2px 6px -1px rgba(0,0,0,0.04)';
            const tileClass = isEntreno ? 'entreno-tile-interactive' : 'premium-tile-interactive';
            const cardClass = `${isEntreno ? 'entreno-premium-card' : 'americana-premium-card'} ${catCardClass}`;
            
            // Iconos y colores sincronizados con la categoría
            const timeIconBg = `${categoryColor}15`;
            const timeIconColor = categoryColor;
            const capacityIconColor = categoryColor;
            const locIconBg = `${categoryColor}15`;
            const locIconColor = categoryColor;

            // Estado dinámico
            let statusBg = '';
            let statusColorText = '#fff';
            let statusGlowColor = 'rgba(0,0,0,0.3)';

            if (isLive) {
                statusBg = 'linear-gradient(135deg, #FF2D55, #ff0844)';
                statusGlowColor = '#FF2D5566';
            } else if (isCancelled) {
                statusBg = 'linear-gradient(135deg, #666, #444)';
            } else if (isFinished || evt.status === 'finished') {
                statusBg = 'linear-gradient(135deg, #555, #333)';
            } else {
                statusBg = categoryGradient;
                statusColorText = '#fff';
                statusGlowColor = `${categoryColor}40`;
            }

            // Analizar e integrar recomendador de nivel inteligente (Matchmaking)
            let rawEventLevel = evt.level || null;
            if (!rawEventLevel && (evt.level_min || evt.level_max)) {
                rawEventLevel = evt.level_min && evt.level_max ? `${evt.level_min} - ${evt.level_max}` : (evt.level_min || evt.level_max);
            }
            if (!rawEventLevel && evt.name) {
                const matched = evt.name.match(/\b[1-7]\.[0-9]\b/);
                if (matched) rawEventLevel = matched[0];
            }

            let levelBadgeHtml = '';
            let levelFeedbackHtml = '';
            if (rawEventLevel) {
                levelBadgeHtml = `<span style="background: #f1f5f9; color: #0f172a; padding: 2.5px 7px; border-radius: 7px; border: 1px solid #cbd5e1; font-size: 0.6rem; font-weight: 850; display: inline-flex; align-items: center; gap: 4px;"><i class="fas fa-graduation-cap" style="font-size: 0.55rem; color: #64748b;"></i> NIVEL ${rawEventLevel}</span>`;
                
                const userLevelVal = user ? (user.level || user.self_rate_level) : null;
                if (userLevelVal) {
                    const userLvl = parseFloat(userLevelVal);
                    const minLvl = evt.level_min ? parseFloat(evt.level_min) : null;
                    const maxLvl = evt.level_max ? parseFloat(evt.level_max) : null;
                    const singleLvl = parseFloat(rawEventLevel);

                    if (minLvl !== null && maxLvl !== null && !isNaN(minLvl) && !isNaN(maxLvl)) {
                        if (userLvl >= minLvl - 0.25 && userLvl <= maxLvl + 0.25) {
                            levelFeedbackHtml = `<span style="background: #fefce8; color: #a16207; border: 1px solid #fde047; padding: 2.5px 7px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 2px 8px rgba(234, 179, 8, 0.2); animation: pulse 2.2s infinite;"><i class="fas fa-star" style="color: #eab308; font-size: 0.55rem;"></i> ¡IDEAL!</span>`;
                        } else if (userLvl > maxLvl + 0.25) {
                            levelFeedbackHtml = `<span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 850; display: inline-flex; align-items: center; gap: 3px;"><i class="fas fa-angle-double-up" style="font-size: 0.55rem;"></i> CÓMODO</span>`;
                        } else {
                            levelFeedbackHtml = `<span style="background: #fffbeb; color: #b45309; border: 1px solid #fcd34d; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 850; display: inline-flex; align-items: center; gap: 3px;"><i class="fas fa-exclamation-triangle" style="font-size: 0.55rem;"></i> EXIGENTE</span>`;
                        }
                    } else if (!isNaN(singleLvl)) {
                        const diff = Math.abs(userLvl - singleLvl);
                        if (diff <= 0.35) {
                            levelFeedbackHtml = `<span style="background: #fefce8; color: #a16207; border: 1px solid #fde047; padding: 2.5px 7px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 2px 8px rgba(234, 179, 8, 0.2); animation: pulse 2.2s infinite;"><i class="fas fa-star" style="color: #eab308; font-size: 0.55rem;"></i> ¡IDEAL!</span>`;
                        } else if (userLvl > singleLvl) {
                            levelFeedbackHtml = `<span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 850; display: inline-flex; align-items: center; gap: 3px;"><i class="fas fa-angle-double-up" style="font-size: 0.55rem;"></i> CÓMODO</span>`;
                        } else {
                            levelFeedbackHtml = `<span style="background: #fffbeb; color: #b45309; border: 1px solid #fcd34d; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 850; display: inline-flex; align-items: center; gap: 3px;"><i class="fas fa-exclamation-triangle" style="font-size: 0.55rem;"></i> EXIGENTE</span>`;
                        }
                    }
                }
            }

            // Bubble Stack de avatares para los primeros jugadores
            const playersList = evt.players || evt.registeredPlayers || [];
            const previewAvatars = playersList.slice(0, 3).map((p, idx) => {
                const photo = p.photoURL || p.photo_url || p.photo;
                const initial = (p.name || 'J').charAt(0).toUpperCase();
                if (photo) {
                    return `<img src="${photo}" alt="Jugador" style="width:20px; height:20px; border-radius:50%; border:1.5px solid #ffffff; margin-left:${idx === 0 ? '0' : '-6px'}; object-fit:cover; display:inline-block; vertical-align:middle; box-shadow:0 2px 4px rgba(0,0,0,0.15);">`;
                }
                return `<span style="width:20px; height:20px; border-radius:50%; border:1.5px solid #ffffff; margin-left:${idx === 0 ? '0' : '-6px'}; background:#f1f5f9; color:#0f172a; font-size:0.52rem; font-weight:950; display:inline-flex; align-items:center; justify-content:center; vertical-align:middle; box-shadow:0 2px 4px rgba(0,0,0,0.15);">${initial}</span>`;
            }).join('');
            const avatarStackHtml = playersList.length > 0 ? `<div style="display:inline-flex; align-items:center; margin-right:4px; flex-shrink:0;">${previewAvatars}</div>` : '';

            // Indicador de urgencia si quedan 2 o menos plazas
            const remainingSpots = maxPlayers - playerCount;
            let urgencyHtml = '';
            if (!isFull && remainingSpots <= 2 && remainingSpots > 0) {
                urgencyHtml = `<span style="background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; padding: 2px 6px; border-radius: 6px; font-size: 0.55rem; font-weight: 950; letter-spacing: 0.4px; animation: pulse 1.5s infinite;">¡ÚLTIMAS ${remainingSpots}!</span>`;
            }

            const isExpanded = this.isCardExpanded(evt.id);

            // =========================================================================
            // 🎾 TARJETA DEDICADA PARA ENTRENOS (DISEÑO CONVOCATORIA DE CLUB / TÁCTICO)
            // =========================================================================
            if (isEntreno && !isFinished) {
                // Nivel medio real de los jugadores inscritos
                const numericLevels = playersList
                    .map(p => parseFloat(p.level || p.self_rate_level))
                    .filter(v => !isNaN(v) && v > 0 && v <= 8);
                const avgLevelReal = numericLevels.length > 0
                    ? (numericLevels.reduce((a, b) => a + b, 0) / numericLevels.length).toFixed(2)
                    : null;

                // Ocupación por pistas (ej. 2/3 pistas completas)
                const fullCourts = Math.floor(playerCount / 4);
                const courtDotsHtml = this.buildEntrenoCourtDotsHtml(playerCount, maxCourts);

                // Avatares extendidos (hasta 6)
                const entrenoAvatarStack = this.buildEntrenoAvatarsHtml(playersList, playerCount);

                const entrenoAccent = isLive ? '#ef4444' : '#ff007f';
                const entrenoGradient = isLive
                    ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                    : 'linear-gradient(135deg, #ff007f 0%, #e11d48 100%)';

                // 📑 A) ENTRENO VISTA COMPACTA / LISTA
                if (!isExpanded) {
                    const compactFabBg = isLive ? '#dc2626' : (isJoined ? '#dcfce7' : (isEntrenoLockedForUser || isGenderMismatch ? '#f1f5f9' : (isFull ? '#fef08a' : '#ff007f')));
                    const compactFabColor = isLive ? '#ffffff' : (isJoined ? '#15803d' : (isEntrenoLockedForUser || isGenderMismatch ? '#64748b' : (isFull ? '#854d0e' : '#ffffff')));
                    const compactFabBorder = isJoined ? '1.5px solid #86efac' : (isEntrenoLockedForUser || isGenderMismatch ? '1.5px solid #cbd5e1' : (isFull ? '1.5px solid #fde047' : '1.5px solid #e11d48'));

                    return `
                        <div id="event-card-${evt.id}" class="${cardClass} card-view-minimized entreno-session-card" onclick="window.EventsController.toggleCardExpansion('${evt.id}', event)" style="
                            background: #ffffff;
                            border-radius: 18px;
                            overflow: hidden;
                            margin-bottom: 12px;
                            border: 1.5px solid ${isLive ? '#ef4444' : '#fecdd3'};
                            border-left: 5px solid ${entrenoAccent};
                            box-shadow: 0 6px 20px -6px rgba(15, 23, 42, 0.12);
                            font-family: 'Outfit', sans-serif;
                            position: relative;
                            transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
                            cursor: pointer;
                        "
                        onmouseover="this.style.transform='translateY(-2px)';"
                        onmouseout="this.style.transform='translateY(0)';">
                            <div style="padding: 12px 14px; display: flex; align-items: center; justify-content: space-between; gap: 11px;">
                                <!-- Bloque Fecha Oscuro (Identidad Entrenos) -->
                                <div style="background: linear-gradient(145deg, #0f172a 0%, #1e1b4b 100%); min-width: 56px; height: 64px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1.5px solid rgba(255,0,127,0.4); box-shadow: 0 4px 10px rgba(15,23,42,0.2); flex-shrink: 0;">
                                    <span style="font-size: 0.62rem; font-weight: 900; color: #fda4af; text-transform: uppercase; letter-spacing: 0.6px;">${dayName}</span>
                                    <span style="font-size: 1.52rem; font-weight: 950; color: #ffffff; line-height: 1; margin-top: 1px;">${dayNum}</span>
                                </div>

                                <!-- Info Central -->
                                <div style="flex: 1; min-width: 0; overflow: hidden; display: flex; flex-direction: column; gap: 4px;">
                                    <div style="display: flex; align-items: center; gap: 5px; overflow: hidden; white-space: nowrap;">
                                        ${isLive ? `<span style="background: #dc2626; color: #fff; padding: 2px 6px; border-radius: 6px; font-size: 0.58rem; font-weight: 950; animation: status-breathe 1.2s infinite; flex-shrink: 0;">LIVE</span>` : (evt.normDate === this.getTodayStr() ? `<span style="background: #ff007f; color: #fff; padding: 2px 6px; border-radius: 6px; font-size: 0.58rem; font-weight: 950; flex-shrink: 0;">¡HOY!</span>` : '')}
                                        <span style="background: ${categoryColor}15; color: ${categoryColor}; border: 1px solid ${categoryColor}35; padding: 2px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 900; text-transform: uppercase; flex-shrink: 0;">
                                            <i class="fas ${categoryIcon}" style="font-size: 0.55rem;"></i> ${categoryLabel}
                                        </span>
                                        <span style="background: #fff1f2; color: #be123c; border: 1px solid #fecdd3; padding: 2px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 900; flex-shrink: 0;">
                                            ${isSwiss ? '🇨🇭 SUIZO' : (isTwister ? '🌪️ TWISTER' : '🔒 P. FIJA')}
                                        </span>
                                        ${avgLevelReal ? `<span style="background: #f5f3ff; color: #5b21b6; border: 1px solid #ddd6fe; padding: 2px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 900; flex-shrink: 0;">Ø NV ${avgLevelReal}</span>` : (rawEventLevel ? `<span style="background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; padding: 2px 6px; border-radius: 6px; font-size: 0.6rem; font-weight: 800; flex-shrink: 0;">NV ${rawEventLevel}</span>` : '')}
                                        ${levelFeedbackHtml}
                                    </div>

                                    <div style="font-size: 1rem; font-weight: 950; color: #0f172a; line-height: 1.2; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${this.formatEventName(evt.name, evt)}">
                                        ${this.formatEventName(evt.name, evt)}
                                    </div>

                                    <div style="display: flex; align-items: center; gap: 7px; font-size: 0.74rem; color: #64748b; font-weight: 600; white-space: nowrap; overflow: hidden;">
                                        <span style="color: #0f172a; font-weight: 850; display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0;">
                                            <i class="far fa-clock" style="color: #ff007f; font-size: 0.7rem;"></i> ${timeLabel}
                                        </span>
                                        <span style="color: #cbd5e1;">•</span>
                                        <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #475569; font-weight: 700;">
                                            <i class="fas fa-location-dot" style="color: #e11d48; font-size: 0.68rem;"></i> ${evt.sede || evt.location || 'SomosPadel'}
                                        </span>
                                        <span style="color: #cbd5e1;">•</span>
                                        <span id="event-players-label-${evt.id}" style="color: ${isFull ? '#dc2626' : '#be123c'}; font-weight: 950; flex-shrink: 0; background: ${isFull ? '#fee2e2' : '#fff1f2'}; padding: 1.5px 6px; border-radius: 6px; font-size: 0.7rem;">
                                            ${playerCount}/${maxPlayers} (${fullCourts}/${maxCourts}P)
                                        </span>
                                        <span id="event-waitlist-label-${evt.id}" style="flex-shrink: 0;">${waitlist.length > 0 ? `<span style="background:#fff7ed; color:#c2410c; border:1px solid #fdba74; padding:1.5px 5px; border-radius:6px; font-size:0.64rem; font-weight:950;">⏳ +${waitlist.length} RES.</span>` : ''}</span>
                                        <i id="event-players-icon-${evt.id}" style="display: none;"></i>
                                    </div>
                                </div>

                                <!-- Acciones Derecha -->
                                <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                                    <button id="event-fab-${evt.id}"
                                            onclick="event.stopPropagation(); ${fabAction}"
                                            aria-label="${btnLabel}"
                                            style="
                                                height: 40px;
                                                background: ${compactFabBg} !important;
                                                color: ${compactFabColor} !important;
                                                border: ${compactFabBorder} !important;
                                                padding: 0 12px;
                                                border-radius: 11px;
                                                font-size: 0.72rem;
                                                font-weight: 950;
                                                cursor: pointer;
                                                text-transform: uppercase;
                                                display: flex;
                                                align-items: center;
                                                gap: 5px;
                                                box-shadow: ${isJoined || isGenderMismatch || isEntrenoLockedForUser ? 'none' : '0 3px 10px rgba(255,0,127,0.28)'};
                                            ">
                                        <i id="event-fab-icon-${evt.id}" class="fas ${btnIcon}" style="font-size: 0.7rem; color: ${compactFabColor} !important;"></i>
                                        <span id="event-fab-label-${evt.id}" style="white-space: nowrap; color: ${compactFabColor} !important;">${isCancelled ? 'ANULADO' : (isLive ? 'LIVE' : (isEntrenoLockedForUser && !isJoined ? 'EQUIPOS' : (isGenderMismatch && !isJoined ? btnLabel : (isJoined ? 'INSCRITO' : (isInWaitlist ? `ESPERA (${waitlistPos})` : (isFull ? 'ESPERA' : 'UNIRME'))))))}</span>
                                    </button>
                                    <button type="button"
                                            onclick="window.EventsController.toggleCardExpansion('${evt.id}', event)"
                                            title="Ver convocatoria completa"
                                            style="width: 38px; height: 40px; border-radius: 11px; background: #fff1f2; border: 1.5px solid #fecdd3; color: #be123c; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                                        <i class="fas fa-chevron-down" style="font-size: 0.8rem;"></i>
                                    </button>
                                </div>
                            </div>
                            <div style="width: 100%; height: 3.5px; background: #fff1f2; overflow: hidden;">
                                <div id="event-progress-bar-${evt.id}" style="width: ${progress}%; height: 100%; background: ${isFull ? '#dc2626' : entrenoAccent}; transition: width 0.3s ease;"></div>
                            </div>
                            <span id="event-status-badge-${evt.id}" style="display: none;"></span>
                            <span id="event-status-capacity-${evt.id}" style="display: none;"></span>
                        </div>
                    `;
                }

                // 🗂️ B) ENTRENO VISTA DETALLADA / HOJA DE CONVOCATORIA TÁCTICA
                let entCtaBg = entrenoGradient;
                let entCtaColor = '#ffffff';
                let entCtaBorder = 'none';
                let entCtaShadow = '0 6px 18px rgba(255, 0, 127, 0.35)';
                if (isCancelled) {
                    entCtaBg = '#ef4444'; entCtaShadow = '0 4px 12px rgba(239,68,68,0.3)';
                } else if (isWaitlistPending) {
                    entCtaBg = 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)'; entCtaShadow = '0 4px 14px rgba(22,163,74,0.35)';
                } else if (isInWaitlist || isEntrenoLockedForUser || (isGenderMismatch && !isJoined)) {
                    entCtaBg = '#f1f5f9'; entCtaColor = '#475569'; entCtaBorder = '1.5px solid #cbd5e1'; entCtaShadow = 'none';
                } else if (isFull && !isJoined) {
                    entCtaBg = '#fef08a'; entCtaColor = '#854d0e'; entCtaBorder = '1.5px solid #facc15'; entCtaShadow = '0 4px 12px rgba(234,179,8,0.2)';
                }

                return `
                    <div id="event-card-${evt.id}" class="${cardClass} card-view-detailed entreno-session-card" onclick="${cardAction}" style="
                        background: #ffffff;
                        border-radius: 22px;
                        overflow: hidden;
                        margin-bottom: 22px;
                        border: 1.5px solid ${isLive ? '#ef4444' : '#fecdd3'};
                        box-shadow: 0 12px 30px -8px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(255, 0, 127, 0.08);
                        font-family: 'Outfit', sans-serif;
                        position: relative;
                        transition: transform 0.2s ease, box-shadow 0.2s ease;
                    ">
                        <!-- CABECERA TÁCTICA OSCURA (Sin aspecto de cartel publicitario) -->
                        <div style="
                            background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 62%, #4c0519 100%);
                            padding: 14px 16px;
                            position: relative;
                            overflow: hidden;
                            border-bottom: 3px solid ${entrenoAccent};
                        ">
                            <div style="position: absolute; top: -30px; right: -20px; width: 120px; height: 120px; background: radial-gradient(circle, rgba(255,0,127,0.26) 0%, transparent 70%); pointer-events: none;"></div>

                            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; position: relative; z-index: 2;">
                                <!-- Izquierda: Fecha + Hora + Tags -->
                                <div style="display: flex; align-items: center; gap: 11px; min-width: 0;">
                                    <div style="background: rgba(255, 255, 255, 0.1); border: 1.5px solid rgba(255, 0, 127, 0.55); min-width: 54px; height: 58px; border-radius: 14px; display: flex; flex-direction: column; align-items: center; justify-content: center; backdrop-filter: blur(8px); flex-shrink: 0;">
                                        <span style="font-size: 0.58rem; font-weight: 900; color: #fda4af; text-transform: uppercase; letter-spacing: 0.6px;">${dayName}</span>
                                        <span style="font-size: 1.48rem; font-weight: 950; color: #ffffff; line-height: 1;">${dayNum}</span>
                                    </div>
                                    <div style="min-width: 0; display: flex; flex-direction: column; gap: 4px;">
                                        <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                                            <span style="background: ${entrenoGradient}; color: #ffffff; padding: 2.5px 8px; border-radius: 7px; font-size: 0.58rem; font-weight: 950; letter-spacing: 0.4px; text-transform: uppercase; display: inline-flex; align-items: center; gap: 4px;">
                                                <i class="fas fa-table-tennis" style="font-size: 0.55rem;"></i> ${isSwiss ? 'ENTRENO SUIZO' : (isTwister ? 'TWISTER' : 'PAREJA FIJA')}
                                            </span>
                                            <span style="background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.22); padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 900; text-transform: uppercase;">
                                                <i class="fas ${categoryIcon}" style="font-size: 0.54rem; color: #fda4af;"></i> ${categoryLabel}
                                            </span>
                                            ${isLive ? `<span style="background: #ef4444; color: #fff; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 950; animation: status-breathe 1.2s infinite;">● EN PISTA</span>` : ''}
                                            ${evt.normDate === this.getTodayStr() && !isLive ? `<span style="background: #f59e0b; color: #0f172a; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 950;">¡HOY!</span>` : ''}
                                        </div>
                                        <div style="display: flex; align-items: center; gap: 8px; color: #e2e8f0; font-size: 0.82rem; font-weight: 850;">
                                            <span><i class="far fa-clock" style="color: #ff007f; margin-right: 3px;"></i> ${timeLabel}</span>
                                            <span style="opacity: 0.4;">|</span>
                                            <span style="color: #fda4af; font-weight: 950;">${numSoc}€ <span style="font-size:0.62rem; font-weight:700; color:#cbd5e1;">SOCIO</span></span>
                                        </div>
                                    </div>
                                </div>

                                <!-- Derecha: Botones rápidos compactos -->
                                <div style="display: flex; align-items: center; gap: 5px; flex-shrink: 0;">
                                    ${evt.image_url ? `
                                        <button onclick="event.stopPropagation(); window.EventsController.openPosterModal('${(evt.image_url).replace(/'/g, "\\'")}', '${(evt.name || '').replace(/'/g, "\\'")}', '${(evt.sede || evt.location || '').replace(/'/g, "\\'")}')"
                                                title="Ver Cartel"
                                                style="background: rgba(255,255,255,0.12); width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.22); color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                                            <i class="fas fa-image" style="font-size: 0.72rem;"></i>
                                        </button>
                                    ` : ''}
                                    <button onclick="event.stopPropagation(); window.EventsController.shareEvent('${evt.id}', 'entreno')"
                                            title="Compartir por WhatsApp"
                                            style="background: rgba(34,197,94,0.18); width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(34,197,94,0.45); color: #86efac; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                                        <i class="fab fa-whatsapp" style="font-size: 0.85rem;"></i>
                                    </button>
                                    <button onclick="event.stopPropagation(); window.EventsController.toggleCardExpansion('${evt.id}', event)"
                                            title="Minimizar tarjeta"
                                            style="background: rgba(255,255,255,0.12); width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.22); color: #cbd5e1; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                                        <i class="fas fa-compress-alt" style="font-size: 0.72rem;"></i>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- CUERPO DE LA SESIÓN -->
                        <div style="padding: 14px 16px 16px; background: #ffffff;">
                            <!-- Título + Nivel/Clima -->
                            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 10px;">
                                <h3 onclick="event.stopPropagation(); window.EventsController.openLiveEvent('${evt.id}', 'entreno');"
                                    style="margin: 0; font-size: 1.15rem; font-weight: 950; color: #0f172a; line-height: 1.25; letter-spacing: -0.3px; text-transform: uppercase; cursor: pointer;">
                                    ${this.formatEventName(evt.name, evt)}
                                </h3>
                                <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0; flex-wrap: wrap; justify-content: flex-end;">
                                    ${levelBadgeHtml}
                                    ${levelFeedbackHtml}
                                    ${this.renderWeatherRadarTag(evt, true)}
                                </div>
                            </div>

                            ${evt.description && evt.description.trim() ? `
                                <div onclick="event.stopPropagation(); window.EventsController.openDescriptionModal('${evt.id}', 'entreno')"
                                     style="background: #fff1f2; border: 1px solid #fecdd3; border-left: 3.5px solid #ff007f; border-radius: 10px; padding: 6px 10px; margin-bottom: 11px; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                                    <div style="display: flex; align-items: center; gap: 7px; overflow: hidden; min-width: 0;">
                                        <i class="fas fa-clipboard-list" style="color: #e11d48; font-size: 0.78rem; flex-shrink: 0;"></i>
                                        <span style="font-size: 0.76rem; color: #334155; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${evt.description.replace(/\n/g, ' ')}</span>
                                    </div>
                                    <span style="font-size: 0.58rem; font-weight: 950; color: #be123c; white-space: nowrap;">NOTA <i class="fas fa-chevron-right" style="font-size: 0.52rem;"></i></span>
                                </div>
                            ` : ''}

                            <!-- BLOQUE DIFERENCIAL: CONVOCATORIA, AVATARES Y NIVEL REAL DEL GRUPO -->
                            <div onclick="event.stopPropagation(); ${(isEventPrivate && !isEventUnlocked) ? `window.EventsController.promptPrivatePassword('${evt.id}', 'entreno', 'inscritos')` : `window.EventsController.showInscritosModal('${evt.id}', 'entreno')`}"
                                 title="Toca para ver la lista completa de inscritos"
                                 style="
                                    background: linear-gradient(135deg, #fff5f8 0%, #f8fafc 100%);
                                    border: 1.5px solid #fecdd3;
                                    border-radius: 15px;
                                    padding: 11px 13px;
                                    margin-bottom: 12px;
                                    cursor: pointer;
                                    transition: border-color 0.2s;
                                 "
                                 onmouseover="this.style.borderColor='#ff007f';"
                                 onmouseout="this.style.borderColor='#fecdd3';">
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <i id="event-players-icon-${evt.id}" class="fas fa-users" style="color: #ff007f; font-size: 0.75rem;"></i>
                                        <span id="event-players-label-${evt.id}" style="font-weight: 950; font-size: 0.88rem; color: #0f172a;">${playerCount} / ${maxPlayers} Plazas</span>
                                        <span id="event-status-capacity-${evt.id}" style="font-size: 0.58rem; font-weight: 950; padding: 2px 6px; border-radius: 6px; background: ${isFull ? '#fee2e2' : '#dcfce7'}; color: ${isFull ? '#dc2626' : '#15803d'}; text-transform: uppercase;">
                                            ${isFull ? 'COMPLETO' : (remainingSpots <= 2 ? `¡${remainingSpots} LIBRES!` : 'ABIERTO')}
                                        </span>
                                    </div>
                                    ${avgLevelReal ? `
                                        <span style="background: #ede9fe; color: #5b21b6; border: 1px solid #ddd6fe; padding: 2px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 950;">
                                            NIVEL MEDIO ${avgLevelReal}
                                        </span>
                                    ` : `<span style="font-size: 0.64rem; font-weight: 900; color: #be123c;">VER LISTA <i class="fas fa-chevron-right" style="font-size: 0.55rem;"></i></span>`}
                                </div>

                                <!-- Avatares + Espera -->
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
                                    <div id="event-avatars-${evt.id}">${entrenoAvatarStack}</div>
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <div id="event-waitlist-label-${evt.id}">
                                            ${waitlist.length > 0 ? `<span style="font-size: 0.62rem; font-weight: 950; color: #c2410c; background: #fff7ed; border: 1px solid #fdba74; padding: 2px 7px; border-radius: 7px;">⏳ +${waitlist.length} SUPL.</span>` : ''}
                                        </div>
                                        <span style="font-size: 0.62rem; font-weight: 900; color: #be123c; background: #ffffff; border: 1px solid #fecdd3; padding: 3px 8px; border-radius: 8px;">INSCRITOS →</span>
                                    </div>
                                </div>

                                <!-- Ocupación por pistas + Barra -->
                                <div id="event-court-dots-${evt.id}" style="display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 7px;">
                                    ${courtDotsHtml}
                                </div>
                                <div style="width: 100%; height: 5px; background: #ffe4e6; border-radius: 6px; overflow: hidden;">
                                    <div id="event-progress-bar-${evt.id}" style="width: ${progress}%; height: 100%; background: ${isFull ? '#dc2626' : entrenoAccent}; transition: width 0.3s ease;"></div>
                                </div>
                                <div id="event-waitlist-strip-${evt.id}">${this.renderEntrenoWaitlistStrip(evt, waitlist)}</div>
                            </div>

                            <!-- SEDE GPS + CHAT EN PALETA ENTRENOS -->
                            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
                                <div onclick="event.stopPropagation(); window.EventsController.openDirections('${(evt.sede || evt.location || 'Barcelona Pádel el Prat').replace(/'/g, "\\'")}')"
                                     style="display: flex; align-items: center; gap: 7px; background: #f8fafc; padding: 7px 10px; border-radius: 12px; border: 1.5px solid #e2e8f0; flex: 1; min-width: 0; cursor: pointer; height: 40px; box-sizing: border-box;">
                                    <div style="width: 26px; height: 26px; background: #fff1f2; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                        <i class="fas fa-location-arrow" style="color: #e11d48; font-size: 0.72rem;"></i>
                                    </div>
                                    <div style="display: flex; flex-direction: column; min-width: 0; overflow: hidden;">
                                        <span style="font-size: 0.54rem; font-weight: 850; color: #64748b; text-transform: uppercase;">SEDE · <span style="color:#e11d48;">GPS ↗</span></span>
                                        <span style="font-size: 0.8rem; font-weight: 900; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${evt.sede || evt.location || 'Bcn Pádel'}</span>
                                    </div>
                                </div>
                                <button type="button"
                                        onclick="event.stopPropagation(); window.ChatView?.openEventChat({ id: '${evt.id}', name: '${(evt.name || '').replace(/'/g, "\\'")}', date: '${evt.date || ''}', category: '${evt.category || ''}', club: '${(evt.sede || evt.location || evt.club || '').replace(/'/g, "\\'")}', type: 'entreno' });"
                                        style="background: #fff1f2; border: 1.5px solid #fb7185; color: #be123c; border-radius: 12px; padding: 0 13px; height: 40px; font-weight: 950; font-size: 0.76rem; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;">
                                    <i class="fas fa-comment-dots" style="color: #e11d48; font-size: 0.78rem;"></i>
                                    <span>CHAT</span>
                                </button>
                            </div>

                            <!-- ACCIÓN PRINCIPAL CTA -->
                            <div style="display: flex; align-items: stretch; gap: 7px; width: 100%;">
                                ${isJoined ? `
                                    <button type="button"
                                            onclick="event.stopPropagation(); window.EventsController.openLiveEvent('${evt.id}', 'entreno');"
                                            style="flex: 1 1 auto; height: 46px; background: ${entrenoGradient} !important; color: #ffffff !important; padding: 0 14px; border-radius: 12px; font-size: 0.82rem; font-weight: 950; text-transform: uppercase; letter-spacing: 0.3px; display: flex; align-items: center; justify-content: center; gap: 6px; border: none; cursor: pointer; box-shadow: 0 6px 18px rgba(255, 0, 127, 0.38);">
                                        <i class="fas fa-table-tennis" style="font-size: 0.82rem;"></i>
                                        <span>ENTRAR AL ENTRENO</span>
                                        <i class="fas fa-arrow-right" style="font-size: 0.68rem;"></i>
                                    </button>
                                    <button id="event-fab-${evt.id}"
                                            onclick="event.stopPropagation(); ${fabAction}"
                                            style="flex: 0 0 auto; height: 46px; background: #dcfce7 !important; color: #15803d !important; border: 1.5px solid #86efac !important; padding: 0 12px; border-radius: 12px; font-size: 0.68rem; font-weight: 950; text-transform: uppercase; display: flex; align-items: center; gap: 4px; cursor: pointer;"
                                            onmouseover="this.style.background='#fee2e2 !important'; this.style.borderColor='#fca5a5 !important'; this.style.color='#dc2626 !important'; const s = this.querySelector('span'); if(s) s.innerText='BAJA';"
                                            onmouseout="this.style.background='#dcfce7 !important'; this.style.borderColor='#86efac !important'; this.style.color='#15803d !important'; const s = this.querySelector('span'); if(s) s.innerText='INSCRITO';">
                                        <i id="event-fab-icon-${evt.id}" class="fas fa-check-circle" style="font-size: 0.72rem; color: #15803d !important;"></i>
                                        <span id="event-fab-label-${evt.id}" style="color: #15803d !important;">INSCRITO</span>
                                    </button>
                                ` : `
                                    <button id="event-fab-${evt.id}"
                                            onclick="event.stopPropagation(); ${fabAction}"
                                            style="flex: 1 1 auto; height: 46px; background: ${entCtaBg} !important; color: ${entCtaColor} !important; border: ${entCtaBorder} !important; padding: 0 14px; border-radius: 12px; font-size: 0.82rem; font-weight: 950; text-transform: uppercase; letter-spacing: 0.3px; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer; box-shadow: ${entCtaShadow};">
                                        <i id="event-fab-icon-${evt.id}" class="fas ${btnIcon}" style="font-size: 0.78rem; color: ${entCtaColor} !important;"></i>
                                        <span id="event-fab-label-${evt.id}" style="color: ${entCtaColor} !important;">${btnLabel === 'APUNTARME' ? 'APUNTARME AL ENTRENO' : btnLabel}</span>
                                    </button>
                                `}
                            </div>
                            <span id="event-status-badge-${evt.id}" style="display: none;"></span>
                        </div>
                    </div>
                `;
            }

            // ==========================================
            // 📑 1. VISTA MINIMIZADA / COMPACTA (AMERICANAS)
            // ==========================================
            if (!isExpanded) {
                return `
                    <div id="event-card-${evt.id}" class="${cardClass} card-view-minimized" onclick="window.EventsController.toggleCardExpansion('${evt.id}', event)" style="
                        background: #ffffff;
                        border-radius: 20px;
                        overflow: hidden;
                        margin-bottom: 14px;
                        border: ${cardBorder};
                        box-shadow: ${cardGlow};
                        font-family: 'Outfit', sans-serif;
                        position: relative;
                        transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
                        cursor: pointer;
                    "
                    onmouseover="this.style.transform='translateY(-2px) scale(1.004)';"
                    onmouseout="this.style.transform='translateY(0) scale(1)';"
                    >
                        <!-- ACCENT STRIPE -->
                        <div style="height: 4px; background: ${themeColor}; opacity: 0.95;"></div>

                        <div style="padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                            <!-- Left: Date & Time Badge (Enlarged) -->
                            <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                                <div style="background: #f8fafc; min-width: 58px; height: 68px; border-radius: 15px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1.5px solid #e2e8f0; box-shadow: 0 3px 8px rgba(0,0,0,0.04); flex-shrink: 0;">
                                    <span style="font-size: 0.66rem; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.6px;">${dayName}</span>
                                    <span style="font-size: 1.62rem; font-weight: 950; color: #0f172a; line-height: 1; margin-top: 1px;">${dayNum}</span>
                                </div>
                            </div>

                            <!-- Middle: Main Information (Expanded & Readable) -->
                            <div style="flex: 1; min-width: 0; overflow: hidden; display: flex; flex-direction: column; gap: 5px;">
                                <!-- Tags row -->
                                <div style="display: flex; align-items: center; gap: 5px; overflow: hidden; white-space: nowrap;">
                                    ${isLive ? `
                                        <span style="background: #dc2626; color: #fff; padding: 2.5px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 950; text-transform: uppercase; animation: status-breathe 1.2s infinite; flex-shrink: 0;">LIVE</span>
                                    ` : (evt.normDate === this.getTodayStr() ? `
                                        <span style="background: linear-gradient(135deg, #f59e0b, #d97706); color: #000; padding: 2.5px 7px; border-radius: 7px; font-size: 0.62rem; font-weight: 950; flex-shrink: 0;">¡HOY!</span>
                                    ` : '')}

                                    <span style="background: ${categoryColor}15; color: ${categoryColor}; border: 1px solid ${categoryColor}35; padding: 2.5px 7px; border-radius: 7px; font-size: 0.64rem; font-weight: 900; text-transform: uppercase; flex-shrink: 0;">
                                        <i class="fas ${categoryIcon}" style="font-size: 0.58rem; margin-right: 2px;"></i> ${categoryLabel}
                                    </span>

                                    <span style="background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; padding: 2.5px 7px; border-radius: 7px; font-size: 0.64rem; font-weight: 850; text-transform: uppercase; flex-shrink: 0;">
                                        ${isSwiss ? '🇨🇭 SUIZO' : (isTwister ? '🌪️ TWISTER' : (isEntreno ? '🥋 ENTRENO' : '👥 PAREJA FIJA'))}
                                    </span>

                                    ${rawEventLevel ? `
                                        <span style="background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; padding: 2.5px 6px; border-radius: 7px; font-size: 0.63rem; font-weight: 800; flex-shrink: 0;">
                                            NV ${rawEventLevel}
                                        </span>
                                    ` : ''}

                                    ${levelFeedbackHtml}
                                    ${this.renderWeatherRadarTag(evt, false)}
                                    ${isEventPrivate ? `
                                        <span style="background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; padding: 2.5px 6px; border-radius: 7px; font-size: 0.60rem; font-weight: 900; flex-shrink: 0;">
                                            <i class="fas fa-lock" style="font-size: 0.56rem;"></i>
                                        </span>
                                    ` : ''}
                                </div>

                                <!-- Event Title (Enlarged) -->
                                <div style="font-size: 1.06rem; font-weight: 950; color: #0f172a; line-height: 1.25; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.2px;" title="${this.formatEventName(evt.name, evt)}">
                                    ${this.formatEventName(evt.name, evt)}
                                </div>

                                <!-- Micro Meta: Time, Club, Plazas, Price (Spacious & Clean) -->
                                <div style="display: flex; align-items: center; gap: 8px; font-size: 0.76rem; color: #64748b; font-weight: 600; white-space: nowrap; overflow: hidden;">
                                    <span style="color: #0f172a; font-weight: 850; display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0;">
                                        <i class="far fa-clock" style="color: ${timeIconColor}; font-size: 0.72rem;"></i> ${timeLabel}
                                    </span>
                                    <span style="color: #cbd5e1; flex-shrink: 0;">•</span>
                                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; display: inline-flex; align-items: center; gap: 4px; flex-shrink: 1; color: #475569; font-weight: 700;">
                                        <i class="fas fa-location-dot" style="color: #0284c7; font-size: 0.70rem;"></i> ${evt.sede || evt.location || 'SomosPadel'}
                                    </span>
                                    <span style="color: #cbd5e1; flex-shrink: 0;">•</span>
                                    <span id="event-players-label-${evt.id}" style="color: ${isFinished ? '#64748b' : (isFull ? '#dc2626' : '#15803d')}; font-weight: 950; flex-shrink: 0; background: ${isFull ? '#fee2e2' : '#dcfce7'}; padding: 1.5px 6px; border-radius: 6px; font-size: 0.72rem;">
                                        ${playerCount}/${maxPlayers} ${isFinished ? 'plz' : (isFull ? 'COMPLETO' : 'Plazas')}
                                    </span>
                                    <i id="event-players-icon-${evt.id}" style="display: none;"></i>
                                    <span style="color: #cbd5e1; flex-shrink: 0;">•</span>
                                    <span style="color: #0f172a; font-weight: 950; flex-shrink: 0; background: #f1f5f9; padding: 1.5px 6px; border-radius: 6px; font-size: 0.75rem;">
                                        ${numSoc}€
                                    </span>
                                </div>
                            </div>

                            <!-- Right: Action Button + Expand Chevron (Enlarged Touch Targets) -->
                            <div style="display: flex; align-items: center; gap: 7px; flex-shrink: 0;">
                                <!-- Botón FAB de Inscripción / Gestión de Estado -->
                                <button id="event-fab-${evt.id}" 
                                        onclick="event.stopPropagation(); ${fabAction}" 
                                        aria-label="${btnLabel}"
                                        title="${isJoined ? 'Estás inscrito. Toca para darte de baja' : btnLabel}"
                                        style="
                                            height: 42px;
                                            background: ${isFinished ? '#334155' : (isLive ? '#dc2626' : (isJoined ? '#dcfce7' : (isGenderMismatch ? '#f1f5f9' : (isFull ? '#fef08a' : '#CCFF00'))))} !important;
                                            color: ${isFinished ? '#ffffff' : (isLive ? '#ffffff' : (isJoined ? '#15803d' : (isGenderMismatch ? '#64748b' : '#000000')))} !important;
                                            border: ${isFinished ? '1.5px solid #334155' : (isJoined ? '1.5px solid #86efac' : (isGenderMismatch ? '1.5px solid #cbd5e1' : (isFull ? '1.5px solid #fde047' : '1.5px solid #84cc16')))} !important;
                                            padding: 0 14px;
                                            border-radius: 12px;
                                            font-size: 0.76rem;
                                            font-weight: 950;
                                            cursor: pointer;
                                            text-transform: uppercase;
                                            letter-spacing: 0.4px;
                                            display: flex;
                                            align-items: center;
                                            gap: 5px;
                                            box-shadow: ${isGenderMismatch || isJoined ? 'none' : '0 2px 10px rgba(0,0,0,0.1)'};
                                            transition: all 0.15s ease;
                                        "
                                        onmouseover="${isJoined ? "this.style.background='#fee2e2 !important'; this.style.color='#dc2626 !important'; this.style.borderColor='#fca5a5 !important'; const lbl = this.querySelector('span'); if(lbl) lbl.innerText='BAJA';" : "this.style.transform='scale(1.04)';"}"
                                        onmouseout="${isJoined ? "this.style.background='#dcfce7 !important'; this.style.color='#15803d !important'; this.style.borderColor='#86efac !important'; const lbl = this.querySelector('span'); if(lbl) lbl.innerText='INSCRITO';" : "this.style.transform='scale(1)';"}"
                                >
                                    <i id="event-fab-icon-${evt.id}" class="fas ${btnIcon}" style="font-size: 0.74rem; color: ${isFinished || isLive ? '#ffffff' : (isJoined ? '#15803d' : (isGenderMismatch ? '#64748b' : '#000000'))} !important;"></i>
                                    <span id="event-fab-label-${evt.id}" style="white-space: nowrap; color: ${isFinished || isLive ? '#ffffff' : (isJoined ? '#15803d' : (isGenderMismatch ? '#64748b' : '#000000'))} !important;">${isFinished ? btnLabel : (isCancelled ? 'ANULADO' : (isLive ? 'LIVE' : (isGenderMismatch && !isJoined ? btnLabel : (btnLabel === 'CLAVE ACCESO 🔒' ? 'CLAVE' : (isJoined ? 'INSCRITO' : (isFull && !isJoined ? 'ESPERA' : ((evt.playtomicUrl || evt.playtomic_url) ? 'PLAYTOMIC' : 'UNIRME')))))))}</span>
                                </button>

                                <!-- Chevron Button for Expand -->
                                <button type="button" 
                                        onclick="window.EventsController.toggleCardExpansion('${evt.id}', event)" 
                                        title="Toca para ver el cartel oficial y todos los detalles"
                                        aria-label="Ampliar detalles"
                                        style="
                                            width: 42px; 
                                            height: 42px; 
                                            border-radius: 12px; 
                                            background: #f8fafc; 
                                            border: 1.5px solid #e2e8f0; 
                                            color: #0f172a; 
                                            display: flex; 
                                            align-items: center; 
                                            justify-content: center; 
                                            cursor: pointer; 
                                            transition: all 0.2s;
                                        "
                                        onmouseover="this.style.background='#f1f5f9'; this.style.borderColor='#cbd5e1';"
                                        onmouseout="this.style.background='#f8fafc'; this.style.borderColor='#e2e8f0';"
                                >
                                    <i class="fas fa-chevron-down" style="font-size: 0.85rem;"></i>
                                </button>
                            </div>
                        </div>

                        <!-- Mini Progress Bar -->
                        <div style="width: 100%; height: 4px; background: #f1f5f9; overflow: hidden;">
                            <div id="event-progress-bar-${evt.id}" style="width: ${progress}%; height: 100%; background: ${progressColor}; transition: width 0.3s ease;"></div>
                        </div>

                        <!-- Hidden compatibility anchors for smartUpdate -->
                        <div id="event-waitlist-label-${evt.id}" style="display: none;"></div>
                        <span id="event-status-badge-${evt.id}" style="display: none;"></span>
                        <span id="event-status-capacity-${evt.id}" style="display: none;"></span>
                    </div>
                `;
            }

            // ==========================================
            // 🗂️ 2. VISTA DETALLADA / COMPLETA
            // ==========================================
            return `
                <div id="event-card-${evt.id}" class="${cardClass} card-view-detailed" onclick="${cardAction}" style="
                    background: ${cardBg};
                    border-radius: 20px;
                    overflow: hidden;
                    margin-bottom: 26px;
                    border: ${cardBorder};
                    box-shadow: ${cardGlow}, 0 10px 28px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.08);
                    font-family: 'Outfit', sans-serif;
                    position: relative;
                    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease;
                ">
                    <!-- ACCENT STRIPE -->
                    <div style="height: 6px; background: ${themeColor}; opacity: 1;"></div>

                    <div style="display: flex; flex-direction: column;">
                        
                        <!-- IMAGE AREA -->
                        <div onclick="event.stopPropagation(); window.EventsController.openPosterModal('${(evt.image_url || 'img/padel-event.jpg').replace(/'/g, "\\'")}', '${(evt.name || '').replace(/'/g, "\\'")}', '${(evt.sede || evt.location || '').replace(/'/g, "\\'")}')" 
                             title="Toca para ver el Cartel Oficial"
                             style="height: 160px; background: url('${(evt.image_url || 'img/padel-event.jpg').replace(/ /g, '%20')}') no-repeat center/cover; position: relative; cursor: pointer;">
                            <div style="position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.45) 60%, rgba(15,23,42,0.82) 100%);"></div>
                            
                            <!-- TOP BAR OVER IMAGE: DATE (LEFT) & DUAL PRICE (RIGHT) -->
                            <div style="position: absolute; top: 10px; left: 10px; right: 10px; display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; z-index: 10; pointer-events: none;">
                                <!-- Left: Date & Status -->
                                <div style="display: flex; align-items: center; gap: 6px; pointer-events: auto;">
                                    <div style="background: rgba(255, 255, 255, 0.95); width: 50px; height: 54px; border-radius: 13px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1.5px solid rgba(226,232,240,0.9); backdrop-filter: blur(12px); box-shadow: 0 4px 15px rgba(0,0,0,0.18);">
                                        <span style="font-size: 0.60rem; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">${dayName}</span>
                                        <span style="font-size: 1.45rem; font-weight: 950; color: #0f172a; line-height: 1;">${dayNum}</span>
                                    </div>
                                    ${evt.normDate === this.getTodayStr() ? `
                                        <span style="background: linear-gradient(135deg, #f59e0b, #d97706); color: #ffffff; padding: 4px 8px; border-radius: 8px; font-size: 0.6rem; font-weight: 950; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 3px 10px rgba(245, 158, 11, 0.35); animation: pulse 1.8s infinite;">
                                            <i class="fas fa-fire"></i> ¡HOY!
                                        </span>
                                    ` : ''}
                                    ${isEventPrivate && !isEventUnlocked ? `
                                        <span style="background: #ef4444; color: #ffffff; padding: 4px 8px; border-radius: 8px; font-size: 0.6rem; font-weight: 950; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 3px 10px rgba(239, 68, 68, 0.35);">
                                            <i class="fas fa-lock"></i> PRIVADA
                                        </span>
                                    ` : ''}
                                </div>

                                <!-- Right: Dual Price Badge -->
                                <div style="background: rgba(255, 255, 255, 0.95); border-radius: 12px; padding: 5px 10px; border: 1.5px solid rgba(226,232,240,0.9); display: flex; align-items: center; gap: 6px; backdrop-filter: blur(12px); box-shadow: 0 4px 15px rgba(0,0,0,0.18); flex-shrink: 0; pointer-events: auto;">
                                    <div style="display: flex; flex-direction: column; align-items: center; line-height: 1;">
                                        <span style="font-size: 0.52rem; font-weight: 900; color: #15803d; text-transform: uppercase; letter-spacing: 0.3px;">SOCIO</span>
                                        <span style="font-size: 0.90rem; font-weight: 950; color: #16a34a; margin-top: 2px;">${numSoc}€</span>
                                    </div>
                                    <div style="width: 1px; height: 16px; background: #cbd5e1;"></div>
                                    <div style="display: flex; flex-direction: column; align-items: center; line-height: 1;">
                                        <span style="font-size: 0.52rem; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.3px;">NO SOCIO</span>
                                        <span style="font-size: 0.90rem; font-weight: 950; color: #0f172a; margin-top: 2px;">${numExt}€</span>
                                    </div>
                                </div>
                            </div>

                            <!-- BOTTOM BAR OVER IMAGE: FORMAT & COURTS (LEFT) + QUICK ACTIONS (RIGHT) -->
                            <div style="position: absolute; bottom: 10px; left: 12px; right: 12px; display: flex; align-items: center; justify-content: space-between; gap: 6px; z-index: 10; pointer-events: none;">
                                <!-- Left: Format & Courts -->
                                <div style="display: flex; align-items: center; gap: 4px; flex-wrap: nowrap; overflow: hidden; pointer-events: auto; min-width: 0;">
                                    ${isEntreno ? 
                                        (isSwiss ? 
                                            `<span style="background: linear-gradient(135deg, #a855f7 0%, #ef4444 100%); color: #fff; padding: 3.5px 7px; border-radius: 7px; font-size: 0.60rem; font-weight: 950; text-transform: uppercase; box-shadow: 0 2px 6px rgba(168, 85, 247, 0.35); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><i class="fas fa-user-ninja"></i> SUIZO</span>` :
                                            (isTwister ? 
                                                `<span style="background: linear-gradient(135deg, #a855f7 0%, #06b6d4 100%); color: #fff; padding: 3.5px 7px; border-radius: 7px; font-size: 0.60rem; font-weight: 950; text-transform: uppercase; box-shadow: 0 2px 6px rgba(6, 182, 212, 0.35); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><i class="fas fa-user-ninja"></i> TWISTER</span>` :
                                                `<span style="background: linear-gradient(135deg, #a855f7 0%, #6366f1 100%); color: #fff; padding: 3.5px 7px; border-radius: 7px; font-size: 0.60rem; font-weight: 950; text-transform: uppercase; box-shadow: 0 2px 6px rgba(139, 92, 246, 0.4); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><i class="fas fa-user-ninja"></i> ENTRENO</span>`
                                            )
                                        ) :
                                        (isSwiss ?
                                            `<span style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: #fff; padding: 3.5px 7px; border-radius: 7px; font-size: 0.60rem; font-weight: 950; text-transform: uppercase; box-shadow: 0 2px 6px rgba(239, 68, 68, 0.4); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><span style="font-size:0.65rem;">🇨🇭</span> SUIZA</span>` :
                                            (isTwister ? 
                                                `<span style="background: linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%); color: #fff; padding: 3.5px 7px; border-radius: 7px; font-size: 0.60rem; font-weight: 950; text-transform: uppercase; box-shadow: 0 2px 6px rgba(6, 182, 212, 0.3); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><i class="fas fa-wind"></i> TWISTER</span>` :
                                                `<span style="background: linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); color: #fff; padding: 3.5px 7px; border-radius: 7px; font-size: 0.60rem; font-weight: 950; text-transform: uppercase; box-shadow: 0 2px 6px rgba(236, 72, 153, 0.3); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><i class="fas fa-lock"></i> PAREJA FIJA</span>`
                                            )
                                        )
                                    }
                                    <span style="background: rgba(255, 255, 255, 0.92); color: #0f172a; padding: 3px 6px; border-radius: 7px; border: 1px solid rgba(226,232,240,0.85); font-size: 0.55rem; font-weight: 850; backdrop-filter: blur(8px); display: inline-flex; align-items: center; gap: 3px; white-space: nowrap;"><i class="fas fa-table-tennis" style="color: #0284c7; font-size: 0.52rem;"></i> ${maxCourts} Pistas</span>
                                </div>

                                <!-- Right: Quick Actions (Cartel, WhatsApp, Instagram, Minimizar) -->
                                <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0; pointer-events: auto;">
                                    <!-- Botón Cartel Oficial -->
                                    <button onclick="event.stopPropagation(); window.EventsController.openPosterModal('${(evt.image_url || 'img/padel-event.jpg').replace(/'/g, "\\'")}', '${(evt.name || '').replace(/'/g, "\\'")}', '${(evt.sede || evt.location || '').replace(/'/g, "\\'")}')" 
                                            title="Ver Cartel Oficial" 
                                            aria-label="Ver cartel del evento"
                                            style="
                                                background: rgba(255, 255, 255, 0.95);
                                                height: 28px;
                                                padding: 0 6px;
                                                border-radius: 8px;
                                                border: 1.5px solid #84cc16;
                                                color: #3f6212;
                                                display: flex;
                                                align-items: center;
                                                gap: 3px;
                                                cursor: pointer;
                                                backdrop-filter: blur(10px);
                                                box-shadow: 0 2px 8px rgba(0,0,0,0.12);
                                                font-size: 0.6rem;
                                                font-weight: 950;
                                                letter-spacing: 0.3px;
                                                transition: transform 0.15s;
                                            "
                                            onmouseover="this.style.transform='scale(1.05)';"
                                            onmouseout="this.style.transform='scale(1)';"
                                            onmousedown="this.style.transform='scale(0.95)';">
                                        <i class="fas fa-file-image" style="font-size: 0.68rem; color: #65a30d;"></i>
                                        <span>CARTEL</span>
                                    </button>

                                    <!-- Botón Compartir WhatsApp Pro -->
                                    <button onclick="event.stopPropagation(); window.EventsController.shareEvent('${evt.id}', '${evt.type || 'americana'}')" 
                                            title="Compartir por WhatsApp" 
                                            aria-label="Compartir evento por WhatsApp"
                                            style="background: rgba(255, 255, 255, 0.95); width: 28px; height: 28px; border-radius: 8px; border: 1.5px solid #22c55e; color: #16a34a; display: flex; align-items: center; justify-content: center; cursor: pointer; backdrop-filter: blur(10px); box-shadow: 0 2px 8px rgba(0,0,0,0.12); transition: transform 0.15s;"
                                            onmouseover="this.style.transform='scale(1.08)';"
                                            onmouseout="this.style.transform='scale(1)';"
                                            onmousedown="this.style.transform='scale(0.92)';">
                                        <i class="fab fa-whatsapp" style="font-size: 0.88rem;"></i>
                                    </button>

                                    <!-- Botón Compartir Instagram Stories Pro -->
                                    <button onclick="event.stopPropagation(); window.EventsController.shareInstagram('${evt.id}', '${evt.type || 'americana'}')" 
                                            title="Compartir en Instagram Stories" 
                                            aria-label="Compartir en Instagram"
                                            style="background: rgba(255, 255, 255, 0.95); width: 28px; height: 28px; border-radius: 8px; border: 1.5px solid #f472b6; color: #db2777; display: flex; align-items: center; justify-content: center; cursor: pointer; backdrop-filter: blur(10px); box-shadow: 0 2px 8px rgba(0,0,0,0.12); transition: transform 0.15s;"
                                            onmouseover="this.style.transform='scale(1.08)';"
                                            onmouseout="this.style.transform='scale(1)';"
                                            onmousedown="this.style.transform='scale(0.92)';">
                                        <i class="fab fa-instagram" style="font-size: 0.88rem; background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;"></i>
                                    </button>

                                    <!-- Botón Minimizar Tarjeta -->
                                    <button onclick="event.stopPropagation(); window.EventsController.toggleCardExpansion('${evt.id}', event)" 
                                            title="Minimizar esta tarjeta" 
                                            aria-label="Minimizar tarjeta"
                                            style="background: rgba(255, 255, 255, 0.95); width: 28px; height: 28px; border-radius: 8px; border: 1.5px solid #cbd5e1; color: #475569; display: flex; align-items: center; justify-content: center; cursor: pointer; backdrop-filter: blur(10px); box-shadow: 0 2px 8px rgba(0,0,0,0.12); transition: transform 0.15s;"
                                            onmouseover="this.style.transform='scale(1.08)'; this.style.color='#0f172a'; this.style.borderColor='#94a3b8';"
                                            onmouseout="this.style.transform='scale(1)'; this.style.color='#475569'; this.style.borderColor='#cbd5e1';"
                                            onmousedown="this.style.transform='scale(0.92)';">
                                        <i class="fas fa-compress-alt" style="font-size: 0.78rem;"></i>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- CONTENT AREA -->
                        <div style="padding: 15px 16px 16px; background: #ffffff;">
                            <!-- METADATA BADGES STRIP (Organized & Clean, Single Row Wrap) -->
                            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 9px;">
                                ${(evt.is_external || evt.external || evt.organizer_type === 'external' || evt.origin === 'external' || evt.club) ? `
                                    <span style="background: #f0f9ff; color: #0284c7; border: 1px solid #bae6fd; padding: 3px 8px; border-radius: 7px; font-size: 0.66rem; font-weight: 850; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas fa-building-columns" style="font-size: 0.55rem;"></i> ${evt.club || 'CLUB ASOCIADO'} <i class="fas fa-check-circle" style="color: #0284c7; font-size: 0.58rem; margin-left: 1px;" title="Verificado"></i>
                                    </span>
                                ` : `
                                    <span style="background: #f7fee7; color: #3f6212; border: 1.5px solid #a3e635; padding: 3px 8px; border-radius: 7px; font-size: 0.66rem; font-weight: 900; text-transform: uppercase; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas fa-certificate" style="font-size: 0.55rem; color: #65a30d;"></i> SOMOSPADEL BCN
                                    </span>
                                `}
                                ${levelBadgeHtml}
                                ${levelFeedbackHtml}
                                ${this.renderWeatherRadarTag(evt, true)}
                                ${evt.organizer ? `
                                    <span style="background: #f8fafc; color: #475569; border: 1px solid #e2e8f0; padding: 3px 8px; border-radius: 7px; font-size: 0.66rem; font-weight: 850; display: inline-flex; align-items: center; gap: 4px;">
                                        <i class="fas fa-user-tie" style="font-size: 0.55rem;"></i> ${evt.organizer}
                                    </span>
                                ` : ''}
                                ${isEventPrivate ? `
                                    <span style="background: ${isEventUnlocked ? '#dcfce7' : '#fee2e2'}; color: ${isEventUnlocked ? '#15803d' : '#b91c1c'}; border: 1px solid ${isEventUnlocked ? '#86efac' : '#fca5a5'}; padding: 2.5px 7px; border-radius: 7px; font-size: 0.58rem; font-weight: 900; display: inline-flex; align-items: center; gap: 3px;">
                                        <i class="fas ${isEventUnlocked ? 'fa-unlock' : 'fa-lock'}" style="font-size: 0.55rem;"></i> ${isEventUnlocked ? 'Desbloqueada' : 'Clave requerida'}
                                    </span>
                                ` : ''}
                            </div>

                            <!-- EVENT TITLE (Clean, Elegant & Accessible) -->
                            <div onclick="event.stopPropagation(); window.EventsController.openLiveEvent('${evt.id}', '${evt.type || (isEntreno ? 'entreno' : 'americana')}');" 
                                 title="Toca para ver información y pistas en directo"
                                 style="margin: 0 0 12px 0; cursor: pointer;"
                                 onmouseover="const h = this.querySelector('h3'); if(h) h.style.color='${themeColor}';"
                                 onmouseout="const h = this.querySelector('h3'); if(h) h.style.color='#0f172a';"
                            >
                                <h3 style="margin: 0; font-size: 1.28rem; font-weight: 950; color: #0f172a; line-height: 1.25; letter-spacing: -0.3px; text-transform: uppercase; word-break: break-word; transition: color 0.15s ease;">
                                    ${this.formatEventName(evt.name, evt)}
                                </h3>
                            </div>

                            <!-- DESCRIPTION TEASER NOTICE (Single clean gateway to description modal) -->
                            ${evt.description && evt.description.trim() ? `
                                <div onclick="event.stopPropagation(); window.EventsController.openDescriptionModal('${evt.id}', '${evt.type || 'americana'}')" 
                                     title="Toca para leer el aviso completo"
                                     style="
                                        background: #f0f9ff;
                                        border: 1.5px solid #bae6fd;
                                        border-left: 3.5px solid #0284c7;
                                        border-radius: 10px;
                                        padding: 6px 10px;
                                        margin-bottom: 10px;
                                        cursor: pointer;
                                        display: flex;
                                        align-items: center;
                                        justify-content: space-between;
                                        gap: 8px;
                                        transition: background 0.15s;
                                     "
                                     onmouseover="this.style.background='#e0f2fe';"
                                     onmouseout="this.style.background='#f0f9ff';">
                                    <div style="display: flex; align-items: center; gap: 7px; overflow: hidden; min-width: 0;">
                                        <i class="fas fa-bullhorn" style="color: #0284c7; font-size: 0.78rem; flex-shrink: 0;"></i>
                                        <span style="font-size: 0.78rem; color: #334155; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                            ${evt.description.replace(/\n/g, ' ')}
                                        </span>
                                    </div>
                                    <span style="font-size: 0.6rem; font-weight: 950; color: #0284c7; text-transform: uppercase; white-space: nowrap; flex-shrink: 0; display: inline-flex; align-items: center; gap: 3px;">
                                        LEER <i class="fas fa-chevron-right" style="font-size: 0.55rem;"></i>
                                    </span>
                                </div>
                            ` : ''}

                            <!-- 🕒 & 👥 CLEAN 2-COLUMN ESSENTIAL GRID (HORARIO Y PLAZAS) -->
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-bottom: 12px;">
                                <!-- Columna 1: Horario -->
                                <div class="${tileClass}" style="background: #f8fafc; border-radius: 13px; padding: 10px 12px; display: flex; flex-direction: column; justify-content: center; gap: 3px; border: 1.5px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.03); min-width: 0;">
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 4px;">
                                        <span style="font-size: 0.58rem; font-weight: 850; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; display: flex; align-items: center; gap: 3px;">
                                            <i class="far fa-clock" style="color: ${timeIconColor}; font-size: 0.58rem;"></i> HORARIO
                                        </span>
                                        ${(!evt.name || !evt.name.toUpperCase().includes(categoryLabel)) && categoryLabel !== 'ABIERTO' ? `
                                            <span style="font-size: 0.52rem; font-weight: 900; color: ${categoryColor}; text-transform: uppercase;">
                                                <i class="fas ${categoryIcon}" style="font-size: 0.54rem;"></i> ${categoryLabel}
                                            </span>
                                        ` : ''}
                                    </div>
                                    <span style="font-weight: 950; font-size: 0.96rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.2px;">
                                        ${timeLabel}
                                    </span>
                                </div>

                                <!-- Columna 2: Plazas y Ocupación (Organizado verticalmente sin colisión) -->
                                <div class="${tileClass}" 
                                     onclick="event.stopPropagation(); ${(isEventPrivate && !isEventUnlocked) ? `window.EventsController.promptPrivatePassword('${evt.id}', '${evt.type || 'americana'}', 'inscritos')` : `window.EventsController.showInscritosModal('${evt.id}', '${evt.type || 'americana'}')`}" 
                                     title="Toca para ver la lista de jugadores inscritos"
                                     style="background: #f8fafc; border-radius: 13px; padding: 10px 12px; display: flex; flex-direction: column; justify-content: center; gap: 3px; border: 1.5px solid #e2e8f0; box-shadow: 0 2px 6px rgba(0,0,0,0.03); cursor: pointer; min-width: 0; position: relative; overflow: hidden;"
                                     onmouseover="this.style.borderColor='${themeColor}';"
                                     onmouseout="this.style.borderColor='#e2e8f0';"
                                >
                                    <!-- Línea 1 (Header): PLAZAS (izq) y COMPLETO/DISPONIBLE (der) -->
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 4px;">
                                        <span style="font-size: 0.58rem; font-weight: 850; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; display: flex; align-items: center; gap: 3px;">
                                            <i id="event-players-icon-${evt.id}" class="fas fa-users" style="color: ${capacityIconColor}; font-size: 0.58rem; flex-shrink: 0;"></i> PLAZAS
                                        </span>
                                        <span id="event-status-capacity-${evt.id}" style="font-size: 0.58rem; font-weight: 950; color: ${isFinished ? '#64748b' : (isFull ? '#dc2626' : '#16a34a')}; text-transform: uppercase; letter-spacing: 0.3px; flex-shrink: 0;">
                                            ${isFinished ? 'FINAL' : (isFull ? 'COMPLETO' : 'DISPONIBLE')}
                                        </span>
                                    </div>

                                    <!-- Línea 2 (Valor principal): 12 / 12 Plazas y Espera si aplica -->
                                    <div style="display: flex; align-items: baseline; justify-content: space-between; gap: 4px; min-width: 0;">
                                        <span id="event-players-label-${evt.id}" style="font-weight: 950; font-size: 0.96rem; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.2px;">
                                            ${playerCount} / ${maxPlayers} Plazas
                                        </span>
                                        <div id="event-waitlist-label-${evt.id}">
                                            ${(!isFinished && waitlist.length > 0) ? `<span style="font-size: 0.58rem; font-weight: 900; color: #d97706; text-transform: uppercase; line-height: 1;">+${waitlist.length} esp.</span>` : ''}
                                        </div>
                                    </div>

                                    <!-- Línea 3 (Progreso): Barra visual -->
                                    <div style="width: 100%; height: 5px; background: #e2e8f0; border-radius: 6px; overflow: hidden; margin-top: 1px;">
                                        <div id="event-progress-bar-${evt.id}" style="width: ${progress}%; height: 100%; background: ${progressColor}; box-shadow: 0 0 6px ${progressColor}55; transition: width 0.3s ease;"></div>
                                    </div>
                                </div>
                            </div>

                            <!-- 📍 LOCATION, GPS, CHAT & PRIMARY ACTION CTA (2-TIER RESPONSIVE ERGONOMIC LAYOUT) -->
                            <div style="display: flex; flex-direction: column; gap: 7px; padding-top: 2px;">
                                <!-- LÍNEA 1 (Utilidades): Sede Oficial con GPS + Botón Chat Directo -->
                                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;">
                                    <!-- Sede Oficial Box con GPS / Indicaciones directas -->
                                    <div class="${tileClass}" onclick="event.stopPropagation(); window.EventsController.openDirections('${(evt.sede || evt.location || 'Barcelona Pádel el Prat').replace(/'/g, "\\'")}')" 
                                         title="Navegar por GPS al club (Google Maps / Apple Maps)"
                                         style="display: flex; align-items: center; gap: 7px; background: #f8fafc; padding: 7px 10px; border-radius: 13px; border: 1.5px solid #e2e8f0; flex: 1; min-width: 0; cursor: pointer; height: 40px; box-sizing: border-box;"
                                         onmouseover="this.style.borderColor='#0284c7';"
                                         onmouseout="this.style.borderColor='#e2e8f0';">
                                        <div style="width: 26px; height: 26px; background: ${locIconBg}; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                            <i class="fas fa-location-arrow" style="color: ${locIconColor}; font-size: 0.72rem;"></i>
                                        </div>
                                        <div style="display: flex; flex-direction: column; min-width: 0; overflow: hidden; justify-content: center;">
                                            <div style="display: flex; align-items: center; gap: 3px; line-height: 1;">
                                                <span style="font-size: 0.54rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.3px;">${(evt.is_external || evt.external || evt.organizer_type === 'external' || evt.origin === 'external') ? 'Club' : 'Sede'}</span>
                                                <span style="font-size: 0.54rem; font-weight: 950; color: #0284c7; text-transform: uppercase;">GPS ↗</span>
                                            </div>
                                            <span style="font-size: 0.82rem; font-weight: 900; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px;">${evt.sede || evt.location || 'Bcn Pádel'}</span>
                                        </div>
                                    </div>

                                    <!-- 💬 CHAT DIRECTO DEL EVENTO -->
                                    <button type="button" 
                                            onclick="event.stopPropagation(); window.ChatView?.openEventChat({ id: '${evt.id}', name: '${(evt.name || '').replace(/'/g, "\\'")}', date: '${evt.date || ''}', category: '${evt.category || ''}', club: '${(evt.sede || evt.location || evt.club || '').replace(/'/g, "\\'")}', type: '${isEntreno ? 'entreno' : 'americana'}' });"
                                            title="Abrir Chat de este evento"
                                            style="background: #f7fee7; border: 1.5px solid #84cc16; color: #3f6212; border-radius: 13px; padding: 0 14px; height: 40px; font-weight: 950; font-size: 0.78rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px; transition: all 0.2s; white-space: nowrap; flex-shrink: 0; box-sizing: border-box;"
                                            onmouseover="this.style.background='#ecfccb';"
                                            onmouseout="this.style.background='#f7fee7';">
                                        <i class="fas fa-comment-dots" style="color: #65a30d; font-size: 0.78rem;"></i>
                                        <span>CHAT</span>
                                    </button>
                                </div>

                                <!-- LÍNEA 2 (Acción Principal de Juego / CTA Fila Completa) -->
                                <div style="display: flex; align-items: stretch; gap: 7px; width: 100%; position: relative;">
                                    ${isLive ? `<div style="position: absolute; inset: -3px; border-radius: 14px; background: #ef4444; opacity: 0.35; animation: status-breathe 1.2s ease-in-out infinite; filter: blur(4px); pointer-events: none;"></div>` : ''}

                                    ${(() => {
                                        if (isJoined && !isFinished && !isCancelled) {
                                            return `
                                                <!-- Botón Principal: ENTRAR AL ENTRENO / TORNEO -->
                                                <button type="button" 
                                                        onclick="event.stopPropagation(); window.EventsController.openLiveEvent('${evt.id}', '${evt.type || (isEntreno ? 'entreno' : 'americana')}');"
                                                        title="Entrar a ver pistas, marcador y partidos en directo"
                                                        aria-label="Entrar al evento"
                                                        class="btn-neon-enter-pulse"
                                                        style="
                                                            position: relative;
                                                            flex: 1 1 auto;
                                                            min-width: 0;
                                                            height: 46px;
                                                            background: linear-gradient(135deg, #CCFF00 0%, #84cc16 100%) !important;
                                                            color: #0b1329 !important;
                                                            padding: 0 12px;
                                                            border-radius: 12px;
                                                            font-size: 0.82rem;
                                                            font-weight: 950;
                                                            font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                                                            text-transform: uppercase;
                                                            letter-spacing: 0.3px;
                                                            display: flex;
                                                            align-items: center;
                                                            justify-content: center;
                                                            gap: 5px;
                                                            border: none;
                                                            cursor: pointer;
                                                            box-shadow: 0 4px 14px rgba(132, 204, 22, 0.4);
                                                            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                                                            box-sizing: border-box;
                                                        "
                                                        onmouseover="this.style.transform='scale(1.02)';"
                                                        onmouseout="this.style.transform='scale(1)';"
                                                        onmousedown="this.style.transform='scale(0.97)';"
                                                >
                                                    <span style="font-size: 0.85rem; flex-shrink: 0;">🎾</span>
                                                    <span style="color: #0b1329 !important; font-weight: 950; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${isEntreno ? 'ENTRAR AL ENTRENO' : 'ENTRAR AL TORNEO'}</span>
                                                    <i class="fas fa-arrow-right" style="font-size: 0.65rem; color: #0b1329 !important; flex-shrink: 0;"></i>
                                                </button>

                                                <!-- Botón Secundario: Estado INSCRITO / Baja -->
                                                <button id="event-fab-${evt.id}" 
                                                        onclick="event.stopPropagation(); ${fabAction}"
                                                        aria-label="Inscrito"
                                                        title="Estás dentro del evento. Toca para darte de baja si no puedes asistir"
                                                        style="
                                                            position: relative;
                                                            flex: 0 0 auto;
                                                            height: 46px;
                                                            background: #dcfce7 !important;
                                                            color: #15803d !important;
                                                            border: 1.5px solid #86efac !important;
                                                            padding: 0 12px;
                                                            border-radius: 12px;
                                                            font-size: 0.68rem;
                                                            font-weight: 900;
                                                            font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                                                            text-transform: uppercase;
                                                            letter-spacing: 0.3px;
                                                            display: flex;
                                                            align-items: center;
                                                            justify-content: center;
                                                            gap: 4px;
                                                            cursor: pointer;
                                                            white-space: nowrap;
                                                            transition: all 0.2s;
                                                            box-sizing: border-box;
                                                        "
                                                        onmouseover="this.style.background='#fee2e2 !important'; this.style.borderColor='#fca5a5 !important'; this.style.color='#dc2626 !important'; const s = this.querySelector('span'); if(s) s.innerText='BAJA';"
                                                        onmouseout="this.style.background='#dcfce7 !important'; this.style.borderColor='#86efac !important'; this.style.color='#15803d !important'; const s = this.querySelector('span'); if(s) s.innerText='INSCRITO';"
                                                >
                                                    <i id="event-fab-icon-${evt.id}" class="fas fa-check-circle" style="font-size: 0.72rem; color: #15803d !important;"></i>
                                                    <span id="event-fab-label-${evt.id}" style="color: #15803d !important; font-weight: 950;">INSCRITO</span>
                                                </button>
                                            `;
                                        }

                                        let ctaBg = 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)';
                                        let ctaTextColor = '#0b1329';
                                        let ctaBorder = 'none';
                                        let ctaShadow = '0 4px 14px rgba(132, 204, 22, 0.4)';

                                        if (isLive) {
                                            ctaBg = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
                                            ctaTextColor = '#ffffff';
                                            ctaShadow = '0 4px 14px rgba(239, 68, 68, 0.4)';
                                        } else if (isCancelled) {
                                            ctaBg = '#ef4444';
                                            ctaTextColor = '#ffffff';
                                            ctaShadow = '0 4px 14px rgba(239, 68, 68, 0.3)';
                                        } else if (isFinished || evt.status === 'finished') {
                                            ctaBg = '#0f172a';
                                            ctaTextColor = '#ffffff';
                                            ctaShadow = '0 2px 8px rgba(15, 23, 42, 0.22)';
                                        } else if (isWaitlistPending) {
                                            ctaBg = 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)';
                                            ctaTextColor = '#0b1329';
                                            ctaShadow = '0 4px 14px rgba(132, 204, 22, 0.4)';
                                        } else if (isInWaitlist) {
                                            ctaBg = '#f1f5f9';
                                            ctaTextColor = '#475569';
                                            ctaBorder = '1.5px solid #cbd5e1';
                                            ctaShadow = 'none';
                                        } else if (isGenderMismatch && !isJoined) {
                                            ctaBg = '#f1f5f9';
                                            ctaTextColor = '#94a3b8';
                                            ctaBorder = '1.5px solid #e2e8f0';
                                            ctaShadow = 'none';
                                        } else if (isFull && !isJoined) {
                                            ctaBg = '#fef08a';
                                            ctaTextColor = '#854d0e';
                                            ctaBorder = '1.5px solid #facc15';
                                            ctaShadow = '0 4px 12px rgba(234, 179, 8, 0.2)';
                                        } else if ((evt.playtomicUrl || evt.playtomic_url) && !isJoined) {
                                            ctaBg = 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)';
                                            ctaTextColor = '#ffffff';
                                            ctaBorder = 'none';
                                            ctaShadow = '0 4px 14px rgba(2, 132, 199, 0.4)';
                                            btnLabel = 'INSCRIBIRME (PLAYTOMIC)';
                                            btnIcon = 'fa-external-link-alt';
                                            fabAction = `window.open('${evt.playtomicUrl || evt.playtomic_url}', '_blank')`;
                                        }

                                        if (isCancelled || isFinished || evt.status === 'finished' || isLive) {
                                            const singleBtnText = isLive ? 'VER EN DIRECTO' : btnLabel;
                                            const singleBtnIcon = isLive ? 'fa-play' : btnIcon;
                                            return `
                                                <button id="event-fab-${evt.id}" 
                                                        onclick="event.stopPropagation(); ${fabAction}"
                                                        aria-label="${singleBtnText}"
                                                        style="
                                                            position: relative;
                                                            width: 100%;
                                                            height: 46px;
                                                            background: ${ctaBg} !important;
                                                            color: ${ctaTextColor} !important;
                                                            padding: 0 16px;
                                                            border-radius: 12px;
                                                            font-size: 0.78rem;
                                                            font-weight: 950;
                                                            font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                                                            text-transform: uppercase;
                                                            letter-spacing: 0.5px;
                                                            display: flex;
                                                            align-items: center;
                                                            justify-content: center;
                                                            gap: 6px;
                                                            border: ${ctaBorder};
                                                            cursor: pointer;
                                                            box-shadow: ${ctaShadow};
                                                            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                                                            box-sizing: border-box;
                                                            ${isLive ? 'animation: status-shake 0.5s ease-in-out infinite alternate;' : ''}
                                                        "
                                                        onmouseover="this.style.transform='scale(1.02)';"
                                                        onmouseout="this.style.transform='scale(1)';"
                                                        onmousedown="this.style.transform='scale(0.97)';">
                                                    <i id="event-fab-icon-${evt.id}" class="fas ${singleBtnIcon}" style="font-size: 0.82rem; color: ${ctaTextColor} !important; font-weight: 900;"></i>
                                                    <span id="event-fab-label-${evt.id}" style="color: ${ctaTextColor} !important; font-weight: 950; letter-spacing: 0.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${singleBtnText}</span>
                                                </button>
                                            `;
                                        }

                                        return `
                                            <!-- Botón Principal: ENTRAR AL ENTRENO / TORNEO (Azul Eléctrico Pista) -->
                                            <button type="button" 
                                                    onclick="event.stopPropagation(); window.EventsController.openLiveEvent('${evt.id}', '${evt.type || (isEntreno ? 'entreno' : 'americana')}');"
                                                    title="Entrar a ver pistas, marcador y partidos en directo"
                                                    aria-label="Entrar al evento"
                                                    class="btn-blue-enter-pulse"
                                                    style="
                                                        position: relative;
                                                        flex: 1 1 auto;
                                                        min-width: 0;
                                                        height: 46px;
                                                        background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%) !important;
                                                        color: #ffffff !important;
                                                        padding: 0 12px;
                                                        border-radius: 12px;
                                                        font-size: 0.74rem;
                                                        font-weight: 950;
                                                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                                                        text-transform: uppercase;
                                                        letter-spacing: 0.3px;
                                                        display: flex;
                                                        align-items: center;
                                                        justify-content: center;
                                                        gap: 5px;
                                                        border: none;
                                                        cursor: pointer;
                                                        box-shadow: 0 4px 14px rgba(2, 132, 199, 0.35);
                                                        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                                                        box-sizing: border-box;
                                                    "
                                                    onmouseover="this.style.transform='scale(1.02)';"
                                                    onmouseout="this.style.transform='scale(1)';"
                                                    onmousedown="this.style.transform='scale(0.97)';"
                                            >
                                                <span style="font-size: 0.85rem; flex-shrink: 0;">🎾</span>
                                                <span style="color: #ffffff !important; font-weight: 950; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${isEntreno ? 'ENTRAR AL ENTRENO' : 'ENTRAR AL TORNEO'}</span>
                                                <i class="fas fa-arrow-right" style="font-size: 0.65rem; color: #ffffff !important; flex-shrink: 0;"></i>
                                            </button>

                                            <!-- Botón CTA de Acción / Inscripción -->
                                            <button id="event-fab-${evt.id}" 
                                                    onclick="event.stopPropagation(); ${fabAction}"
                                                    aria-label="${btnLabel}"
                                                    style="
                                                        position: relative;
                                                        flex: 1 1 auto;
                                                        min-width: 0;
                                                        height: 46px;
                                                        background: ${ctaBg} !important;
                                                        color: ${ctaTextColor} !important;
                                                        padding: 0 12px;
                                                        border-radius: 12px;
                                                        font-size: 0.74rem;
                                                        font-weight: 950;
                                                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                                                        text-transform: uppercase;
                                                        letter-spacing: 0.3px;
                                                        display: flex;
                                                        align-items: center;
                                                        justify-content: center;
                                                        gap: 5px;
                                                        border: ${ctaBorder};
                                                        cursor: pointer;
                                                        box-shadow: ${ctaShadow};
                                                        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                                                        box-sizing: border-box;
                                                    "
                                                    onmouseover="this.style.transform='scale(1.02)';"
                                                    onmouseout="this.style.transform='scale(1)';"
                                                    onmousedown="this.style.transform='scale(0.97)';">
                                                <i id="event-fab-icon-${evt.id}" class="fas ${btnIcon}" style="font-size: 0.82rem; color: ${ctaTextColor} !important; font-weight: 900;"></i>
                                                <span id="event-fab-label-${evt.id}" style="color: ${ctaTextColor} !important; font-weight: 950; letter-spacing: 0.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${btnLabel}</span>
                                            </button>
                                        `;
                                    })()}

                                    <!-- Hidden anchor for smartUpdate status-badge compatibility -->
                                    <span id="event-status-badge-${evt.id}" style="display: none;"></span>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            `;
        }

        /**
         * Abre el modal de predicción horaria exacta y radar de lluvia/viento para un evento
         * @param {string|Object} eventId Id del evento o documento del evento
         */
        openEventWeather(eventId) {
            if (!eventId) return;
            let evt = (typeof eventId === 'object' && eventId !== null) ? eventId : null;
            if (!evt) {
                const all = (typeof this.getAllSortedEvents === 'function')
                    ? this.getAllSortedEvents()
                    : [...(this.state.americanas || []), ...(this.state.entrenos || [])];
                evt = all.find(e => String(e.id) === String(eventId) || String(e._id) === String(eventId)) || { id: eventId };
            }
            if (window.EventWeatherModal && typeof window.EventWeatherModal.open === 'function') {
                window.EventWeatherModal.open(evt);
            } else {
                console.warn('[EventsController] window.EventWeatherModal no está disponible');
            }
        }

        /**
         * Renderiza el tag interactivo del Radar Meteorológico para tarjetas de eventos
         * @param {Object} evt Datos del evento
         * @param {boolean} isDetailed Si es para la vista expandida/detallada
         */
        renderWeatherRadarTag(evt, isDetailed = false) {
            if (!evt) return '';

            let rainProb = evt.weatherRainProb !== undefined ? evt.weatherRainProb : (evt.maxRainProb || null);
            let temp = evt.weatherTemp !== undefined ? evt.weatherTemp : (evt.avgTemp || null);
            let riskLevel = evt.weatherRiskLevel || evt.riskLevel || null;

            // Consultar datos cacheados de WeatherService si existen
            if (rainProb === null && window.WeatherService) {
                try {
                    const loc = window.WeatherService.resolveLocation(evt);
                    const cacheKey = `sp_weather_forecast_hourly_${loc.lat.toFixed(4)}_${loc.lon.toFixed(4)}`;
                    const cached = window.WeatherService._getWeatherCache ? window.WeatherService._getWeatherCache(cacheKey) : null;
                    if (cached && Array.isArray(cached.time)) {
                        const dateStr = window.WeatherService._normalizeDate(evt.date || evt.normDate);
                        const startHour = window.WeatherService._extractHour(evt.time, 18);
                        for (let i = 0; i < cached.time.length; i++) {
                            if (cached.time[i].startsWith(dateStr)) {
                                const h = parseInt(cached.time[i].substring(11, 13), 10);
                                if (h === startHour) {
                                    temp = cached.temperature_2m ? Math.round(cached.temperature_2m[i]) : 22;
                                    rainProb = cached.precipitation_probability ? Math.round(cached.precipitation_probability[i]) : 0;
                                    if (rainProb >= 70) riskLevel = 'high';
                                    break;
                                }
                            }
                        }
                    }
                } catch (e) {
                    // Ignorar errores en cache check
                }
            }

            const displayTemp = (temp !== null && !isNaN(temp)) ? `${temp}ºC` : '22ºC';
            const isHighRain = (riskLevel === 'high' || (rainProb !== null && rainProb >= 70));

            // Tag con alerta activa de lluvia (>=70% o riesgo alto)
            if (isHighRain) {
                const probText = (rainProb !== null && !isNaN(rainProb)) ? `${rainProb}%` : '75%';
                return `
                    <span onclick="event.stopPropagation(); window.EventsController.openEventWeather('${evt.id}')" 
                          title="⚠️ Alta probabilidad de lluvia en tu horario. Toca para ver telemetría y radar"
                          style="cursor: pointer; background: rgba(239, 68, 68, 0.12); color: #dc2626; border: 1px solid rgba(239, 68, 68, 0.35); padding: ${isDetailed ? '2.5px 7px' : '1.5px 6px'}; border-radius: 7px; font-size: ${isDetailed ? '0.6rem' : '0.55rem'}; font-weight: 950; display: inline-flex; align-items: center; gap: 3.5px; animation: pulse 1.5s infinite; flex-shrink: 0; box-shadow: 0 1px 4px rgba(239,68,68,0.15); transition: transform 0.15s ease;"
                          onmouseover="this.style.transform='scale(1.05)';"
                          onmouseout="this.style.transform='scale(1)';">
                        <i class="fas fa-cloud-showers-heavy" style="color: #dc2626;"></i> ${probText} LLUVIA • RADAR
                    </span>
                `;
            }

            // Tag estándar informativo con temperatura y radar
            return `
                <span onclick="event.stopPropagation(); window.EventsController.openEventWeather('${evt.id}')" 
                      title="Ver predicción horaria exacta, viento y radar en vivo"
                      style="cursor: pointer; background: #f0f9ff; color: #0284c7; border: 1px solid #bae6fd; padding: ${isDetailed ? '2.5px 7px' : '1.5px 6px'}; border-radius: 7px; font-size: ${isDetailed ? '0.6rem' : '0.55rem'}; font-weight: 900; display: inline-flex; align-items: center; gap: 3.5px; flex-shrink: 0; transition: all 0.15s ease;"
                      onmouseover="this.style.background='#e0f2fe'; this.style.borderColor='#7dd3fc'; this.style.transform='scale(1.05)';"
                      onmouseout="this.style.background='#f0f9ff'; this.style.borderColor='#bae6fd'; this.style.transform='scale(1)';">
                    <i class="fas fa-cloud-sun" style="color: #0284c7;"></i> ${displayTemp} • RADAR
                </span>
            `;
        }

        async shareEvent(id, type = 'americana') {
            console.log("🔗 [EventsController] shareEvent triggered for:", id, type);
            let evt = null;

            // 1. Siempre obtener datos 100% frescos y actualizados de Firestore
            if (window.EventService) {
                try {
                    evt = await window.EventService.getById(type === 'entreno' ? 'entreno' : 'americana', id);
                } catch (e) {
                    console.warn("⚠️ [EventsController] Error al obtener evento fresco de Firestore:", e);
                }
            }

            // 2. Fallback a estado local
            if (!evt) {
                const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
                evt = events.find(e => e.id === id);
            }

            if (!evt) {
                console.warn("⚠️ Evento no encontrado para compartir:", id);
                return;
            }

            const rawCourts = parseInt(evt.max_courts || evt.courts || 0);
            const maxCourts = rawCourts > 0 ? rawCourts : (evt.max_players ? Math.max(1, Math.round(evt.max_players / 4)) : 4);

            // Normalización idéntica al Admin de Entrenos y Americanas
            const normalizedEvt = {
                ...evt,
                id: evt.id || id,
                type: evt.type || type,
                location: evt.sede || evt.location || evt.club || 'SomosPadel BCN',
                sede: evt.sede || evt.location || evt.club || 'SomosPadel BCN',
                organizer: evt.organizer || '',
                players: evt.players || evt.registeredPlayers || [],
                registeredPlayers: evt.registeredPlayers || evt.players || [],
                waitlist: evt.waitlist || [],
                waitlist_pending_user: evt.waitlist_pending_user || null,
                price_members: evt.price_members || evt.price_socio || evt.price || 10,
                price_external: evt.price_external || evt.price_no_socio || evt.price_externo || evt.price || 10,
                max_courts: maxCourts,
                courts: maxCourts,
                max_players: maxCourts * 4
            };

            if (window.WhatsAppService && typeof window.WhatsAppService.shareStartFromAdmin === 'function') {
                await window.WhatsAppService.shareStartFromAdmin(normalizedEvt);
                return;
            }

            // Fallback de seguridad en caso de no disponibilidad de WhatsAppService
            const fallbackCourts = parseInt(normalizedEvt.max_courts || maxCourts || 4);
            const maxPlayers = fallbackCourts * 4;
            const enrolledPlayers = normalizedEvt.players || [];
            const remaining = Math.max(0, maxPlayers - enrolledPlayers.length);
            const organizerLine = normalizedEvt.organizer ? `👤 *Organizador:* ${normalizedEvt.organizer}\n` : '';
            const enrolledLines = enrolledPlayers.length > 0
                ? `\n\n👥 *INSCRIPCIONES (${enrolledPlayers.length}/${maxPlayers}):*\n` + enrolledPlayers.map((p, i) => `${i + 1}. ${(typeof p === 'string' ? p : (p.name || 'Jugador'))}`).join('\n')
                : '';
            const waitlistList = this.getEventWaitlist(normalizedEvt);
            const waitlistLines = waitlistList.length > 0
                ? `\n\n⏳ *SUPLENTES / LISTA DE ESPERA (${waitlistList.length}):*\n` + waitlistList.map((p, i) => `R${i + 1}. ${p.name || 'Suplente'}${p._isPendingConfirm ? ' _(Confirmando plaza)_' : ''}`).join('\n')
                : '';
            const shareText = `🎾 *SOMOSPADEL BCN - CONVOCATORIA DE PÁDEL* 🎾\n\n🏆 *${normalizedEvt.name}*\n📅 *Fecha:* ${normalizedEvt.date}\n🕒 *Horario:* ${normalizedEvt.time || '19:30 - 21:30'}\n📍 *Sede:* ${normalizedEvt.location}\n${organizerLine}👥 *Plazas libres:* ${remaining} de ${maxPlayers} plazas\n💰 *Precio:* ${normalizedEvt.price_members}€${enrolledLines}${waitlistLines}\n\n⚡ ¡Apúntate antes de que se agoten las plazas!\n👉 ${window.location.origin}`;

            const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
            window.open(whatsappUrl, '_blank');
        }

        addToCalendar(id, type = 'americana') {
            const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
            const evt = events.find(e => e.id === id);
            if (!evt) return;

            const timeStr = this.formatEventTime(evt);
            const title = encodeURIComponent(`SomosPadel: ${evt.name}`);
            const location = encodeURIComponent(evt.sede || evt.location || 'Barcelona Pádel el Prat');
            const details = encodeURIComponent(`Torneo/Entreno SomosPadel BCN.\nHorario: ${timeStr}\nPrecio: ${evt.price_socio || evt.price_members || 10}€\n¡A darlo todo en pista!`);
            
            // Construir fecha ISO
            const times = this.getEventTimes(evt.date, evt.time, evt.time_end || evt.timeEnd);
            const normDate = (times && times.normDate) || evt.normDate || this.getTodayStr();
            const dateClean = normDate.replace(/-/g, '');
            let datesParam = `${dateClean}T180000Z/${dateClean}T200000Z`;
            if (times && times.start && times.end) {
                const pad = n => String(n).padStart(2, '0');
                const startStr = `${times.start.getFullYear()}${pad(times.start.getMonth()+1)}${pad(times.start.getDate())}T${pad(times.start.getHours())}${pad(times.start.getMinutes())}00`;
                const endStr = `${times.end.getFullYear()}${pad(times.end.getMonth()+1)}${pad(times.end.getDate())}${pad(times.end.getHours())}${pad(times.end.getMinutes())}00`;
                datesParam = `${startStr}/${endStr}`;
            }
            const gCalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${datesParam}&details=${details}&location=${location}`;
            window.open(gCalUrl, '_blank');
        }

        openDirections(sede) {
            const club = (sede || 'Barcelona Pádel el Prat').trim();
            const query = encodeURIComponent(`${club}, Barcelona`);
            const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
            const mapsUrl = isIOS 
                ? `maps://maps.apple.com/?q=${query}` 
                : `https://www.google.com/maps/dir/?api=1&destination=${query}`;
            
            console.log("🗺️ [EventsController] Opening directions to:", club);
            window.open(mapsUrl, '_blank');
        }

        openPosterModal(imageUrl, eventName, clubName) {
            const finalImg = (imageUrl && imageUrl.trim()) ? imageUrl.trim() : 'img/padel-event.jpg';
            const finalName = (eventName && eventName.trim()) ? eventName.trim() : 'Americana SomosPadel';
            const finalClub = (clubName && clubName.trim()) ? clubName.trim() : 'Sede Oficial';

            let overlay = document.getElementById('sp-americana-poster-modal');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'sp-americana-poster-modal';
                overlay.style.cssText = `
                    position: fixed;
                    inset: 0;
                    background: rgba(4, 7, 15, 0.92);
                    backdrop-filter: blur(14px);
                    -webkit-backdrop-filter: blur(14px);
                    z-index: 9999999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    box-sizing: border-box;
                    opacity: 0;
                    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                `;
                document.body.appendChild(overlay);

                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) this.closePosterModal();
                });

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && overlay.style.display !== 'none') {
                        this.closePosterModal();
                    }
                });
            }

            overlay.innerHTML = `
                <div style="
                    position: relative;
                    width: 100%;
                    max-width: 480px;
                    max-height: 92vh;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    background: #090e18;
                    border: 1.5px solid rgba(204, 255, 0, 0.45);
                    border-radius: 22px;
                    padding: 14px 14px 16px;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(204,255,0,0.2);
                    box-sizing: border-box;
                ">
                    <!-- Botón Cerrar Circular Flotante -->
                    <button type="button" onclick="window.EventsController.closePosterModal()"
                            aria-label="Cerrar cartel"
                            style="
                                position: absolute;
                                top: -14px;
                                right: -14px;
                                width: 38px;
                                height: 38px;
                                border-radius: 50%;
                                background: #0f172a;
                                color: #CCFF00;
                                border: 2px solid #CCFF00;
                                font-size: 1.1rem;
                                font-weight: 900;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                box-shadow: 0 4px 15px rgba(0,0,0,0.6);
                                z-index: 30;
                                transition: transform 0.15s;
                            "
                            onmouseover="this.style.transform='scale(1.1) rotate(90deg)';"
                            onmouseout="this.style.transform='scale(1) rotate(0deg)';">
                        ✕
                    </button>

                    <!-- Header del Lightbox -->
                    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding: 0 2px;">
                        <span style="background: #CCFF00; color: #000; font-size: 0.65rem; font-weight: 950; padding: 4px 10px; border-radius: 8px; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 5px;">
                            <i class="fas fa-file-image"></i> CARTEL OFICIAL
                        </span>
                        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 58%;">
                            <i class="fas fa-map-marker-alt" style="color: #38bdf8;"></i> ${finalClub}
                        </span>
                    </div>

                    <!-- Título del Evento -->
                    <h3 style="margin: 0 0 10px; font-size: 1.05rem; font-weight: 950; color: #fff; text-transform: uppercase; text-align: center; width: 100%; line-height: 1.25; letter-spacing: -0.3px;">
                        ${finalName}
                    </h3>

                    <!-- Contenedor del Cartel HD -->
                    <div style="
                        width: 100%;
                        max-height: 60vh;
                        overflow: hidden;
                        border-radius: 14px;
                        border: 1px solid rgba(255,255,255,0.1);
                        background: #000;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        box-shadow: inset 0 0 20px rgba(0,0,0,0.7);
                    ">
                        <img src="${finalImg}" 
                             alt="Cartel ${finalName}" 
                             style="
                                width: 100%;
                                height: auto;
                                max-height: 60vh;
                                object-fit: contain;
                                display: block;
                             "
                             onerror="this.src='img/padel-event.jpg'"
                        />
                    </div>

                    <!-- Botones de Acción al pie del Modal -->
                    <div style="display: flex; gap: 10px; width: 100%; margin-top: 14px;">
                        <a href="${finalImg}" target="_blank" rel="noopener noreferrer" download
                           style="
                                flex: 1;
                                padding: 11px 12px;
                                background: rgba(255,255,255,0.08);
                                border: 1px solid rgba(255,255,255,0.2);
                                border-radius: 12px;
                                color: #fff;
                                font-weight: 900;
                                font-size: 0.78rem;
                                text-decoration: none;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                gap: 6px;
                           ">
                            <i class="fas fa-external-link-alt"></i> ABRIR IMAGEN
                        </a>
                        <button type="button" onclick="window.EventsController.closePosterModal()"
                                style="
                                    flex: 1;
                                    padding: 11px 12px;
                                    background: #CCFF00;
                                    color: #000;
                                    border: none;
                                    border-radius: 12px;
                                    font-weight: 950;
                                    font-size: 0.78rem;
                                    cursor: pointer;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    gap: 6px;
                                    box-shadow: 0 4px 14px rgba(204,255,0,0.3);
                                ">
                            <i class="fas fa-check"></i> CERRAR
                        </button>
                    </div>
                </div>
            `;

            overlay.style.display = 'flex';
            requestAnimationFrame(() => {
                overlay.style.opacity = '1';
            });
        }

        closePosterModal() {
            const overlay = document.getElementById('sp-americana-poster-modal');
            if (overlay) {
                overlay.style.opacity = '0';
                setTimeout(() => {
                    overlay.style.display = 'none';
                }, 250);
            }
        }

        async _ensureHtml2Canvas() {
            if (typeof window.html2canvas !== 'undefined') return true;
            return new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
                s.onload = () => resolve(true);
                s.onerror = () => {
                    console.warn("No se pudo cargar html2canvas CDN.");
                    resolve(false);
                };
                document.head.appendChild(s);
            });
        }

        async shareInstagram(id, type = 'americana') {
            console.log("📸 [EventsController] shareInstagram triggered for:", id, type);
            if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(25);

            let evt = null;
            if (window.EventService) {
                try {
                    evt = await window.EventService.getById(type === 'entreno' ? 'entreno' : 'americana', id);
                } catch (e) {
                    console.warn("⚠️ [EventsController] Error al obtener evento fresco:", e);
                }
            }

            if (!evt) {
                const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
                evt = events.find(e => e.id === id);
            }

            if (!evt) {
                console.warn("⚠️ Evento no encontrado para compartir en Instagram:", id);
                return;
            }

            const rawCourts = parseInt(evt.max_courts || evt.courts || 0);
            const maxCourts = rawCourts > 0 ? rawCourts : (evt.max_players ? Math.max(1, Math.round(evt.max_players / 4)) : 4);

            const normalizedEvt = {
                ...evt,
                id: evt.id || id,
                type: evt.type || type,
                name: evt.name || 'Convocatoria SomosPadel',
                location: evt.sede || evt.location || evt.club || 'SomosPadel BCN',
                sede: evt.sede || evt.location || evt.club || 'SomosPadel BCN',
                club: evt.club || evt.sede || evt.location || 'SomosPadel BCN',
                organizer: evt.organizer || '',
                organizer_type: evt.organizer_type || (evt.is_external ? 'external' : 'official'),
                players: evt.players || evt.registeredPlayers || [],
                registeredPlayers: evt.registeredPlayers || evt.players || [],
                price_members: (evt.price_members !== undefined) ? evt.price_members : (evt.price_socio || evt.price || 10),
                price_external: (evt.price_external !== undefined) ? evt.price_external : (evt.price_no_socio || evt.price_externo || evt.price || 10),
                max_courts: maxCourts,
                courts: maxCourts,
                max_players: maxCourts * 4,
                level: evt.level || (evt.min_level ? `${evt.min_level} - ${evt.max_level || 4.5}` : '2 - 4.5'),
                time: evt.time || '19:30',
                time_end: evt.time_end || '',
                category: evt.category || 'Mixto',
                pair_mode: evt.pair_mode || 'twister',
                image_url: evt.image_url || 'img/padel-event.jpg',
                description: evt.description || evt.perk || evt.promo || ''
            };

            this.openInstagramStoryModal(normalizedEvt);
        }

        openInstagramStoryModal(evt) {
            let overlay = document.getElementById('sp-instagram-story-modal');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'sp-instagram-story-modal';
                overlay.style.cssText = `
                    position: fixed;
                    inset: 0;
                    background: rgba(4, 7, 15, 0.95);
                    backdrop-filter: blur(16px);
                    -webkit-backdrop-filter: blur(16px);
                    z-index: 9999999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 14px;
                    box-sizing: border-box;
                    opacity: 0;
                    overflow-y: auto;
                    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                `;
                document.body.appendChild(overlay);

                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) this.closeInstagramStoryModal();
                });

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && overlay.style.display !== 'none') {
                        this.closeInstagramStoryModal();
                    }
                });
            }

            const rawDate = evt.date || evt.normDate || '';
            let dayName = 'SÁB';
            let dayNum = '19';
            let fullDateHeader = 'PRÓXIMO PARTIDO';
            if (rawDate) {
                const d = new Date(rawDate.includes('T') ? rawDate : rawDate + 'T12:00:00');
                if (!isNaN(d.getTime())) {
                    const dNames = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
                    const mNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
                    dayName = dNames[d.getDay()];
                    dayNum = d.getDate().toString();
                    fullDateHeader = `${dayName} ${dayNum} DE ${mNames[d.getMonth()].toUpperCase()}`;
                }
            }

            const isEntreno = (evt.type === 'entreno') || (evt.name && evt.name.toUpperCase().includes('ENTRENO'));
            const isTwister = (evt.pair_mode === 'individual') || (evt.modality === 'twister') || (evt.name && evt.name.toUpperCase().includes('TWISTER'));
            const maxCourts = parseInt(evt.max_courts || evt.courts || 4);
            const maxPlayers = maxCourts * 4;
            const players = evt.players || evt.registeredPlayers || [];
            const filled = players.length;
            const isFull = filled >= maxPlayers;
            const statusText = isFull ? 'COMPLETO' : `${Math.max(0, maxPlayers - filled)} LIBRES`;
            const statusColor = isFull ? '#dc2626' : '#16a34a';
            const progressPct = Math.min(100, Math.round((filled / Math.max(1, maxPlayers)) * 100));

            const numSoc = (evt.price_members !== undefined) ? evt.price_members : (evt.price_socio || evt.price || 10);
            const numExt = (evt.price_external !== undefined) ? evt.price_external : (evt.price_no_socio || evt.price_externo || evt.price || 10);
            const sede = evt.sede || evt.location || evt.club || 'SomosPadel BCN';
            const level = evt.level || (evt.min_level ? `${evt.min_level} - ${evt.max_level || 4.5}` : '2 - 4.5');
            const timeStr = this.formatEventTime(evt);
            const category = (evt.category || 'Mixto').toUpperCase();
            const organizer = evt.organizer || (evt.organizer_type === 'external' ? (evt.club || 'Club Asociado') : 'SomosPadel BCN');
            const perk = (evt.description && evt.description.length < 90) ? evt.description : (evt.perk || evt.promo || '');
            const imgUrl = (evt.image_url && evt.image_url.trim()) ? evt.image_url.trim() : 'img/padel-event.jpg';

            overlay.innerHTML = `
                <div style="
                    position: relative;
                    width: 100%;
                    max-width: 410px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    background: #090e18;
                    border: 1.5px solid rgba(225, 48, 108, 0.35);
                    border-radius: 26px;
                    padding: 16px 14px 18px;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.95), 0 0 35px rgba(225,48,108,0.25);
                    box-sizing: border-box;
                    margin: auto;
                ">
                    <!-- Botón Cerrar Flotante -->
                    <button type="button" onclick="window.EventsController.closeInstagramStoryModal()"
                            aria-label="Cerrar ventana de Instagram"
                            style="
                                position: absolute;
                                top: -12px;
                                right: -12px;
                                width: 36px;
                                height: 36px;
                                border-radius: 50%;
                                background: #0f172a;
                                color: #ffffff;
                                border: 2px solid #E1306C;
                                font-size: 1rem;
                                font-weight: 900;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                box-shadow: 0 4px 15px rgba(0,0,0,0.6);
                                z-index: 40;
                                transition: transform 0.15s;
                            "
                            onmouseover="this.style.transform='scale(1.1) rotate(90deg)';"
                            onmouseout="this.style.transform='scale(1) rotate(0deg)';">
                        ✕
                    </button>

                    <!-- Header del Modal -->
                    <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding: 0 4px;">
                        <span style="background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%); color: #fff; font-size: 0.68rem; font-weight: 950; padding: 4px 10px; border-radius: 8px; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 8px rgba(225,48,108,0.35);">
                            <i class="fab fa-instagram"></i> INSTAGRAM STORY FLYER
                        </span>
                        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 800;">
                            Formato Stories 9:16 HD
                        </span>
                    </div>

                    <!-- CONTENEDOR CAPTURABLE DEL FLYER (DISEÑO BLANCO PRO CALIBRADO A 9:16 / 1080x1920 HD) -->
                    <div id="instagram-story-capture-card" style="
                        width: 360px;
                        height: 640px;
                        min-height: 640px;
                        max-height: 640px;
                        background: #ffffff;
                        border-radius: 20px;
                        overflow: hidden;
                        border: 1.5px solid #e2e8f0;
                        box-shadow: 0 18px 40px rgba(0,0,0,0.28);
                        display: flex;
                        flex-direction: column;
                        position: relative;
                        box-sizing: border-box;
                        font-family: 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        -webkit-font-smoothing: antialiased;
                    ">
                        <!-- Story Header Tag con Marca SomosPadel BCN en Verde Oficial -->
                        <div style="background: #ffffff; padding: 10px 14px 8px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; flex-shrink: 0;">
                            <div style="display: flex; align-items: center; gap: 7px;">
                                <span style="font-size: 1.05rem; line-height: 1;">🎾</span>
                                <span style="font-size: 0.74rem; font-weight: 950; color: #16a34a; letter-spacing: 1.2px; text-transform: uppercase;">SOMOSPADEL BARCELONA</span>
                            </div>
                            <span style="font-size: 0.62rem; font-weight: 850; color: #0284c7; background: #f0f9ff; padding: 3px 8px; border-radius: 6px; border: 1px solid #bae6fd; letter-spacing: 0.4px;">
                                ${fullDateHeader}
                            </span>
                        </div>

                        <!-- Image Area con Floating Badges Pro -->
                        <div style="height: 165px; background: url('${imgUrl}') no-repeat center/cover; position: relative; margin: 8px 12px 4px; border-radius: 14px; overflow: hidden; border: 1px solid #e2e8f0; flex-shrink: 0;">
                            <!-- Degradado suave hacia la base de la foto -->
                            <div style="position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.05) 45%, rgba(255,255,255,0.7) 85%, #ffffff 100%);"></div>

                            <!-- Caja de Fecha Blanca (Arriba a la Izquierda) -->
                            <div style="position: absolute; top: 8px; left: 8px;">
                                <div style="background: #ffffff; width: 48px; height: 50px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 1.5px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.12);">
                                    <span style="font-size: 0.52rem; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">${dayName}</span>
                                    <span style="font-size: 1.35rem; font-weight: 950; color: #0f172a; line-height: 1;">${dayNum}</span>
                                </div>
                            </div>

                            <!-- Badges Top Right (Cartel, WhatsApp, Instagram y Precios) -->
                            <div style="position: absolute; top: 8px; right: 8px; display: flex; align-items: center; gap: 4px; z-index: 10;">
                                <div style="background: #ffffff; height: 30px; padding: 0 8px; border-radius: 9px; border: 1.5px solid #e2e8f0; color: #0f172a; display: flex; align-items: center; gap: 4px; font-size: 0.62rem; font-weight: 950; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                                    <i class="fas fa-file-image" style="color: #16a34a; font-size: 0.72rem;"></i>
                                    <span>CARTEL</span>
                                </div>
                                <div style="background: #ffffff; width: 30px; height: 30px; border-radius: 9px; border: 1.5px solid #e2e8f0; color: #22c55e; display: flex; align-items: center; justify-content: center; font-size: 0.95rem; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                                    <i class="fab fa-whatsapp"></i>
                                </div>
                                <div style="background: #ffffff; width: 30px; height: 30px; border-radius: 9px; border: 1.5px solid #e2e8f0; display: flex; align-items: center; justify-content: center; font-size: 0.95rem; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                                    <i class="fab fa-instagram" style="background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;"></i>
                                </div>
                                <div style="background: #ffffff; border-radius: 9px; padding: 3px 8px; border: 1.5px solid #e2e8f0; box-shadow: 0 2px 8px rgba(0,0,0,0.08); display: flex; align-items: center; gap: 6px;">
                                    <div style="display: flex; flex-direction: column; align-items: center; line-height: 1;">
                                        <span style="font-size: 0.44rem; font-weight: 900; color: #64748b;">SOCIO</span>
                                        <span style="font-size: 0.78rem; font-weight: 950; color: #16a34a; margin-top: 1px;">${numSoc}€</span>
                                    </div>
                                    <div style="width: 1px; height: 15px; background: #e2e8f0;"></div>
                                    <div style="display: flex; flex-direction: column; align-items: center; line-height: 1;">
                                        <span style="font-size: 0.44rem; font-weight: 900; color: #64748b;">NO SOCIO</span>
                                        <span style="font-size: 0.78rem; font-weight: 950; color: #0f172a; margin-top: 1px;">${numExt}€</span>
                                    </div>
                                </div>
                            </div>

                            <!-- Badges de Modalidad en la base de la foto -->
                            <div style="position: absolute; bottom: 8px; left: 8px; right: 8px; display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                                ${isEntreno ? `
                                    <span style="background: linear-gradient(135deg, #7c3aed, #4f46e5); color: #ffffff; padding: 4px 9px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; box-shadow: 0 2px 6px rgba(124,58,237,0.35);"><i class="fas fa-user-ninja"></i> ENTRENO</span>
                                ` : `
                                    <span style="background: linear-gradient(135deg, #10b981, #059669); color: #ffffff; padding: 4px 9px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; box-shadow: 0 2px 6px rgba(16,185,129,0.35);"><i class="fas fa-trophy"></i> AMERICANA</span>
                                `}
                                ${isTwister ? `
                                    <span style="background: linear-gradient(135deg, #0284c7, #2563eb); color: #ffffff; padding: 4px 9px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; box-shadow: 0 2px 6px rgba(2,132,199,0.35);"><i class="fas fa-wind"></i> TWISTER</span>
                                ` : `
                                    <span style="background: linear-gradient(135deg, #ec4899, #8b5cf6); color: #ffffff; padding: 4px 9px; border-radius: 7px; font-size: 0.6rem; font-weight: 950; box-shadow: 0 2px 6px rgba(236,72,153,0.35);"><i class="fas fa-lock"></i> PAREJA FIJA</span>
                                `}
                                <span style="background: #ffffff; color: #0f172a; padding: 4px 9px; border-radius: 7px; border: 1.5px solid #e2e8f0; font-size: 0.6rem; font-weight: 900; box-shadow: 0 2px 6px rgba(0,0,0,0.06);"><i class="fas fa-table-tennis" style="color: #16a34a; font-size: 0.62rem;"></i> ${maxCourts} PISTAS</span>
                            </div>
                        </div>

                        <!-- Card Content: Fondo Blanco y Letra Negra con detalles Pro -->
                        <div style="padding: 4px 14px 12px; display: flex; flex-direction: column; justify-content: space-between; flex: 1; box-sizing: border-box; gap: 6px;">
                            <!-- Badges Strip Informativos con sus Colores -->
                            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 5px;">
                                <span style="background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; padding: 3px 8px; border-radius: 6px; font-size: 0.62rem; font-weight: 950;">
                                    🎾 SOMOSPADEL BCN
                                </span>
                                <span style="background: #f0f9ff; color: #0284c7; border: 1px solid #bae6fd; padding: 3px 8px; border-radius: 6px; font-size: 0.62rem; font-weight: 950;">
                                    ✓ VERIFICADO
                                </span>
                                <span style="background: #fefce8; color: #a16207; border: 1px solid #fef08a; padding: 3px 8px; border-radius: 6px; font-size: 0.62rem; font-weight: 900;">
                                    🎓 NIVEL ${level}
                                </span>
                                ${organizer ? `
                                    <span style="background: #f8fafc; color: #334155; border: 1px solid #e2e8f0; padding: 3px 8px; border-radius: 6px; font-size: 0.6rem; font-weight: 900;">
                                        👤 Organiza: ${organizer}
                                    </span>
                                ` : ''}
                            </div>

                            <!-- Gran Título en Negro Pro -->
                            <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.25rem; font-weight: 950; color: #0f172a; text-transform: uppercase; margin: 0; line-height: 1.15; letter-spacing: -0.3px;">
                                ${this.formatEventName(evt.name, evt)}
                            </h2>

                            <!-- Promo / Perk Banner Opcional -->
                            ${perk ? `
                                <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 9px; padding: 5px 9px; display: flex; align-items: center; gap: 6px; color: #1d4ed8; font-size: 0.7rem; font-weight: 800;">
                                    <i class="fas fa-bullhorn" style="color: #2563eb;"></i>
                                    <span>${perk}</span>
                                </div>
                            ` : ''}

                            <!-- Grid de Horario y Género/Categoría -->
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 7px;">
                                <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 6px 9px; display: flex; align-items: center; gap: 7px; color: #0f172a; font-size: 0.76rem; font-weight: 900;">
                                    <i class="far fa-clock" style="color: #d97706; font-size: 0.88rem;"></i>
                                    <span>${timeStr}</span>
                                </div>
                                <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 6px 9px; display: flex; align-items: center; gap: 7px; color: #0f172a; font-size: 0.76rem; font-weight: 900;">
                                    <i class="fas fa-venus-mars" style="color: #7c3aed; font-size: 0.88rem;"></i>
                                    <span>${category}</span>
                                </div>
                            </div>

                            <!-- Plazas y Barra de Ocupación Visual Clara -->
                            <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 7px 10px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; font-size: 0.76rem; font-weight: 900;">
                                    <span style="color: #0f172a;"><i class="fas fa-users" style="color: #2563eb;"></i> ${filled} / ${maxPlayers} Plazas</span>
                                    <span style="color: ${statusColor}; font-weight: 950;">${statusText}</span>
                                </div>
                                <div style="width: 100%; height: 7px; background: #e2e8f0; border-radius: 4px; overflow: hidden;">
                                    <div style="width: ${progressPct}%; height: 100%; background: ${isFull ? '#dc2626' : 'linear-gradient(90deg, #22c55e, #16a34a)'}; border-radius: 4px;"></div>
                                </div>
                            </div>

                            <!-- Sede Oficial con Pin Rojo -->
                            <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 6px 10px; display: flex; align-items: center; gap: 7px; color: #334155; font-size: 0.74rem; font-weight: 800;">
                                <i class="fas fa-map-marker-alt" style="color: #ef4444; font-size: 0.85rem;"></i>
                                <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Sede: <strong style="color: #0f172a;">${sede}</strong></span>
                            </div>

                            <!-- Story Call To Action Banner Deportivo Pro -->
                            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; border-radius: 12px; padding: 9px 12px; text-align: center; font-weight: 950; font-size: 0.78rem; letter-spacing: 0.4px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);">
                                📲 ¡RESERVA TU PLAZA EN EL LINK DE LA BIO!
                            </div>
                            <div style="text-align: center; color: #64748b; font-size: 0.62rem; font-weight: 800; margin-top: 1px; letter-spacing: 0.5px;">
                                @somospadelbcn • somospadel.com
                            </div>
                        </div>
                    </div>

                    <!-- BOTONES DE ACCIÓN PARA INSTAGRAM (MODO AVANZADO DIRECTO) -->
                    <div style="display: flex; flex-direction: column; gap: 9px; width: 100%; max-width: 360px; margin-top: 14px;">
                        <!-- Botón Principal 1: Abrir directo en App Instagram Stories -->
                        <button id="btn-direct-ig-action" 
                                onclick="window.EventsController.launchDirectInstagram(window._lastInstagramEvent)" 
                                style="
                                    width: 100%;
                                    padding: 13px 14px;
                                    background: linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%);
                                    color: #ffffff;
                                    border: none;
                                    border-radius: 14px;
                                    font-weight: 950;
                                    font-size: 0.88rem;
                                    cursor: pointer;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    gap: 9px;
                                    box-shadow: 0 6px 22px rgba(225,48,108,0.5);
                                    transition: transform 0.15s, box-shadow 0.15s;
                                "
                                onmouseover="this.style.transform='scale(1.02)';"
                                onmouseout="this.style.transform='scale(1)';"
                                onmousedown="this.style.transform='scale(0.98)';">
                            <i class="fab fa-instagram" style="font-size: 1.25rem;"></i>
                            <span>⚡ ABRIR EN APP INSTAGRAM</span>
                        </button>

                        <!-- Botón 2: Compartir mediante Menú del Sistema -->
                        <button id="btn-share-ig-action" 
                                onclick="window.EventsController.executeInstagramShare(window._lastInstagramEvent)" 
                                style="
                                    width: 100%;
                                    padding: 10px 14px;
                                    background: rgba(255,255,255,0.08);
                                    border: 1.5px solid rgba(225,48,108,0.45);
                                    color: #ffffff;
                                    border-radius: 13px;
                                    font-weight: 900;
                                    font-size: 0.8rem;
                                    cursor: pointer;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    gap: 8px;
                                    backdrop-filter: blur(8px);
                                    transition: transform 0.15s, background 0.15s;
                                "
                                onmouseover="this.style.background='rgba(225,48,108,0.18)';"
                                onmouseout="this.style.background='rgba(255,255,255,0.08)';"
                                onmousedown="this.style.transform='scale(0.98)';">
                            <i class="fas fa-share-nodes" style="color: #E1306C; font-size: 0.95rem;"></i>
                            <span>📲 Menú Compartir del Móvil</span>
                        </button>

                        <div style="display: flex; gap: 8px; width: 100%;">
                            <!-- Botón 3: Guardar en Galería -->
                            <button onclick="window.EventsController.downloadInstagramStory(window._lastInstagramEvent)" 
                                    style="
                                        flex: 1;
                                        padding: 9px;
                                        background: rgba(255,255,255,0.06);
                                        border: 1px solid rgba(255,255,255,0.18);
                                        color: #ffffff;
                                        border-radius: 11px;
                                        font-weight: 850;
                                        font-size: 0.73rem;
                                        cursor: pointer;
                                        display: flex;
                                        align-items: center;
                                        justify-content: center;
                                        gap: 6px;
                                    ">
                                <i class="fas fa-download" style="color: #38bdf8;"></i> Guardar Foto HD
                            </button>

                            <!-- Botón 4: Copiar Texto -->
                            <button onclick="window.EventsController.copyInstagramCaption(window._lastInstagramEvent)" 
                                    style="
                                        flex: 1;
                                        padding: 9px;
                                        background: rgba(255,255,255,0.06);
                                        border: 1px solid rgba(255,255,255,0.18);
                                        color: #ffffff;
                                        border-radius: 11px;
                                        font-weight: 850;
                                        font-size: 0.73rem;
                                        cursor: pointer;
                                        display: flex;
                                        align-items: center;
                                        justify-content: center;
                                        gap: 6px;
                                    ">
                                <i class="fas fa-copy" style="color: #22c55e;"></i> Copiar Texto
                            </button>
                        </div>

                        <!-- Micro-Guía de Asistencia Pro -->
                        <div style="background: rgba(225,48,108,0.08); border: 1px dashed rgba(225,48,108,0.35); border-radius: 12px; padding: 8px 10px; display: flex; align-items: center; gap: 8px; margin-top: 2px;">
                            <i class="fas fa-bolt" style="color: #E1306C; font-size: 0.95rem; flex-shrink: 0;"></i>
                            <div style="font-size: 0.65rem; color: #cbd5e1; line-height: 1.25;">
                                <strong>Formato 1080x1920 HD:</strong> Calibrado para Historias de Instagram. Imagen nítida sin pixelación lista para publicar.
                            </div>
                        </div>
                    </div>
                </div>
            `;

            window._lastInstagramEvent = evt;
            this._cachedStoryCanvas = null;
            this._cachedStoryBlob = null;
            this._cachedStoryEventId = null;

            overlay.style.display = 'flex';
            requestAnimationFrame(() => {
                overlay.style.opacity = '1';
                // Pre-render silencioso inmediato para que el click sea instantáneo y no pierda user gesture
                setTimeout(() => {
                    this._getOrRenderStoryCanvas(evt).catch(err => console.warn("Pre-render story canvas:", err));
                }, 60);
            });
        }

        closeInstagramStoryModal() {
            const overlay = document.getElementById('sp-instagram-story-modal');
            if (overlay) {
                overlay.style.opacity = '0';
                setTimeout(() => {
                    overlay.style.display = 'none';
                }, 250);
            }
        }

        async _getOrRenderStoryCanvas(evt) {
            if (this._cachedStoryCanvas && this._cachedStoryBlob && this._cachedStoryEventId === evt.id) {
                return { canvas: this._cachedStoryCanvas, blob: this._cachedStoryBlob };
            }
            const cardEl = document.getElementById('instagram-story-capture-card');
            if (!cardEl) return { canvas: null, blob: null };

            await this._ensureHtml2Canvas();
            if (typeof html2canvas === 'undefined') throw new Error("html2canvas no disponible");

            // Calibrado exacto a 1080x1920 px HD: 360px * scale 3 = 1080px; 640px * scale 3 = 1920px (9:16 nativo)
            const canvas = await html2canvas(cardEl, {
                scale: 3,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#ffffff',
                logging: false,
                imageTimeout: 6000
            });

            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png', 1.0));
            this._cachedStoryCanvas = canvas;
            this._cachedStoryBlob = blob;
            this._cachedStoryEventId = evt.id;

            return { canvas, blob };
        }

        async launchDirectInstagram(evt) {
            if (!evt) return;
            const directBtn = document.getElementById('btn-direct-ig-action');
            const originalHtml = directBtn ? directBtn.innerHTML : '';
            if (directBtn) {
                directBtn.disabled = true;
                directBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparando Instagram Stories...';
            }

            try {
                const { canvas, blob } = await this._getOrRenderStoryCanvas(evt);
                if (!canvas || !blob) throw new Error("No se pudo renderizar la Story");

                const captionText = `🎾 ¡NUEVA CONVOCATORIA EN SOMOSPADEL BARCELONA! 🎾\n\n🏆 ${evt.name}\n📅 Fecha: ${evt.date}\n⏰ Horario: ${this.formatEventTime(evt)}\n📍 Sede: ${evt.sede || evt.location || 'SomosPadel BCN'}\n👥 Plazas: ${evt.players ? evt.players.length : 0} inscritos\n💰 Tarifa: ${evt.price_members || 10}€ socios / ${evt.price_external || 10}€ no socios\n\n📲 ¡Reserva tu plaza en el link de la bio @somospadelbcn!\n\n#SomosPadel #PadelBarcelona #AmericanasPadel #PadelAddict`;

                const fileName = `somospadel_story_${(evt.name || 'evento').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}.png`;
                const file = new File([blob], fileName, { type: 'image/png' });

                // 1. PRIORIDAD MÓVIL: Si el navegador soporta compartir archivos nativos, abre directo la hoja con Instagram Stories
                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: `SomosPadel: ${evt.name}`,
                            text: captionText,
                            files: [file]
                        });
                        if (window.NotificationService) {
                            window.NotificationService.show("🚀 ¡Flyer HD compartido para Instagram Stories!", "success");
                        }
                        return;
                    } catch (shareErr) {
                        if (shareErr.name === 'AbortError') return;
                        console.warn("Native file share fallback:", shareErr);
                    }
                }

                // 2. FALLBACK: Descargar copia HD limpia al dispositivo
                await this.downloadInstagramStory(evt, canvas, false);

                // 3. Intentar copiar imagen binaria al portapapeles o texto
                if (navigator.clipboard) {
                    try {
                        if (window.ClipboardItem) {
                            await navigator.clipboard.write([
                                new ClipboardItem({ 'image/png': blob })
                            ]);
                        } else if (navigator.clipboard.writeText) {
                            await navigator.clipboard.writeText(captionText);
                        }
                    } catch (clipErr) {
                        console.warn("ClipboardItem write:", clipErr);
                        try {
                            if (navigator.clipboard.writeText) await navigator.clipboard.writeText(captionText);
                        } catch (e) {}
                    }
                }

                if (window.NotificationService) {
                    window.NotificationService.show("🚀 ¡Flyer HD guardado! Abriendo cámara de Instagram Stories...", "success");
                }

                // 4. Deep link nativo a la cámara de Instagram Stories
                const ua = navigator.userAgent || navigator.vendor || window.opera || '';
                const isAndroid = /android/i.test(ua);
                const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;

                if (isAndroid) {
                    // Intent nativo directo a la cámara de Stories de Instagram
                    const intentUrl = 'intent://story-camera#Intent;package=com.instagram.android;scheme=instagram;end;';
                    window.location.href = intentUrl;
                    setTimeout(() => {
                        window.location.href = 'instagram://story-camera';
                    }, 500);
                    setTimeout(() => {
                        window.location.href = 'https://www.instagram.com/';
                    }, 1600);
                } else if (isIOS) {
                    // Esquema directo en iOS
                    window.location.href = 'instagram-stories://share?source_application=somospadel';
                    setTimeout(() => {
                        window.location.href = 'instagram://story-camera';
                    }, 500);
                    setTimeout(() => {
                        window.location.href = 'https://www.instagram.com/';
                    }, 1600);
                } else {
                    // Desktop: abre Instagram Web
                    window.open('https://www.instagram.com/', '_blank');
                }

            } catch (err) {
                console.error("Error en launchDirectInstagram:", err);
                if (window.NotificationService) {
                    window.NotificationService.show("Usa 'Guardar Foto HD' para subirla manualmente a Stories.", "warning");
                }
            } finally {
                if (directBtn) {
                    directBtn.disabled = false;
                    directBtn.innerHTML = originalHtml;
                }
            }
        }

        async executeInstagramShare(evt) {
            if (!evt) return;
            const shareBtn = document.getElementById('btn-share-ig-action');
            const originalHtml = shareBtn ? shareBtn.innerHTML : '';
            if (shareBtn) {
                shareBtn.disabled = true;
                shareBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparando Menú...';
            }

            try {
                const { canvas, blob } = await this._getOrRenderStoryCanvas(evt);
                if (!canvas || !blob) throw new Error("No se pudo obtener el gráfico");

                const captionText = `🎾 ¡NUEVA CONVOCATORIA EN SOMOSPADEL BARCELONA! 🎾\n\n🏆 ${evt.name}\n📅 Fecha: ${evt.date}\n⏰ Horario: ${this.formatEventTime(evt)}\n📍 Sede: ${evt.sede || evt.location || 'SomosPadel BCN'}\n👥 Plazas: ${evt.players ? evt.players.length : 0} inscritos\n💰 Tarifa: ${evt.price_members || 10}€ socios / ${evt.price_external || 10}€ no socios\n\n📲 ¡Reserva tu plaza en el link de la bio @somospadelbcn!\n\n#SomosPadel #PadelBarcelona #AmericanasPadel #PadelAddict`;

                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(captionText);
                    }
                } catch (e) {}

                const fileName = `somospadel_story_${(evt.name || 'evento').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}.png`;
                const file = new File([blob], fileName, { type: 'image/png' });

                if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try {
                        await navigator.share({
                            title: `SomosPadel: ${evt.name}`,
                            text: captionText,
                            files: [file]
                        });
                        if (window.NotificationService) {
                            window.NotificationService.show("¡Compartido con éxito en Stories!", "success");
                        }
                        return;
                    } catch (shareErr) {
                        if (shareErr.name === 'AbortError') return;
                        console.warn("Native file share fallback:", shareErr);
                    }
                }

                // Fallback si navigator.share no está disponible
                await this.downloadInstagramStory(evt, canvas, false);
                window.open('https://www.instagram.com/', '_blank');
                if (window.NotificationService) {
                    window.NotificationService.show("📸 Flyer HD guardado y texto copiado. Abriendo Instagram.", "success");
                }

            } catch (err) {
                console.error("Error en executeInstagramShare:", err);
                if (window.NotificationService) {
                    window.NotificationService.show("No se pudo abrir el menú nativo. Usa 'Guardar Foto HD'.", "warning");
                } else {
                    alert("No se pudo abrir el menú nativo. Usa 'Guardar Foto HD'.");
                }
            } finally {
                if (shareBtn) {
                    shareBtn.disabled = false;
                    shareBtn.innerHTML = originalHtml;
                }
            }
        }

        async downloadInstagramStory(evt, existingCanvas = null, showToast = true) {
            try {
                let canvas = existingCanvas;
                if (!canvas) {
                    const res = await this._getOrRenderStoryCanvas(evt);
                    canvas = res.canvas;
                }
                if (!canvas) return;

                const link = document.createElement('a');
                link.download = `somospadel_story_${(evt.name || 'evento').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}.png`;
                link.href = canvas.toDataURL('image/png', 1.0);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                if (showToast && window.NotificationService) {
                    window.NotificationService.show("📥 ¡Flyer 1080x1920 HD descargado en tu dispositivo!", "success");
                }
            } catch (e) {
                console.error("Error al descargar Story:", e);
            }
        }

        async copyInstagramCaption(evt) {
            if (!evt) return;
            const captionText = `🎾 ¡NUEVA CONVOCATORIA EN SOMOSPADEL BARCELONA! 🎾\n\n🏆 ${evt.name}\n📅 Fecha: ${evt.date}\n⏰ Horario: ${this.formatEventTime(evt)}\n📍 Sede: ${evt.sede || evt.location || 'SomosPadel BCN'}\n👥 Plazas: ${evt.players ? evt.players.length : 0} inscritos\n💰 Tarifa: ${evt.price_members || 10}€ socios / ${evt.price_external || 10}€ no socios\n\n📲 ¡Reserva tu plaza ahora en el link de la bio @somospadelbcn!\n\n#SomosPadel #PadelBarcelona #AmericanasPadel #PadelAddict`;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(captionText);
                }
                if (window.NotificationService) {
                    window.NotificationService.show("📋 ¡Texto y hashtags copiados para Instagram!", "success");
                } else {
                    alert("📋 ¡Texto de Instagram copiado al portapapeles!");
                }
            } catch (e) {
                console.warn("Clipboard error:", e);
            }
        }

        // ==========================================
        // 🔒 GESTIÓN DE AMERICANAS PRIVADAS CON PIN
        // ==========================================
        isAmericanaUnlocked(evt) {
            if (!evt) return true;
            const isPrivate = (evt.is_private === true || evt.is_private === 'true');
            if (!isPrivate) return true;

            // 1. Administrador siempre tiene acceso
            const user = this.state.currentUser;
            if (user && (user.role === 'admin' || user.role === 'super_admin' || user.role === 'admin_player')) {
                return true;
            }

            // 2. Si el jugador ya está inscrito en la convocatoria
            const players = evt.players || evt.registeredPlayers || [];
            if (user && players.some(p => (p.id === user.id || p.uid === user.id || p.name === user.name))) {
                return true;
            }

            // 3. Si el jugador ya introdujo la contraseña en este dispositivo
            const unlockKey = `unlocked_americana_${evt.id}`;
            if (localStorage.getItem(unlockKey) === 'true') {
                return true;
            }

            // 4. Si la americana no tiene clave configurada
            if (!evt.access_pin || !String(evt.access_pin).trim()) {
                return true;
            }

            return false;
        }

        promptPrivatePassword(id, type = 'americana', action = 'view') {
            const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
            const evt = events.find(e => e.id === id);
            if (!evt) return;

            if (this.isAmericanaUnlocked(evt)) {
                this._executeUnlockedAction(id, type, action);
                return;
            }

            let overlay = document.getElementById('sp-private-americana-modal');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'sp-private-americana-modal';
                overlay.style.cssText = `
                    position: fixed;
                    inset: 0;
                    background: rgba(4, 7, 15, 0.94);
                    backdrop-filter: blur(16px);
                    -webkit-backdrop-filter: blur(16px);
                    z-index: 99999999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    box-sizing: border-box;
                    opacity: 0;
                    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                `;
                document.body.appendChild(overlay);

                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) this.closePrivatePasswordModal();
                });

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && overlay.style.display !== 'none') {
                        this.closePrivatePasswordModal();
                    }
                });
            }

            overlay.innerHTML = `
                <div style="
                    position: relative;
                    width: 100%;
                    max-width: 390px;
                    background: #090e18;
                    border: 1.5px solid rgba(239, 68, 68, 0.45);
                    border-radius: 26px;
                    padding: 24px 20px 22px;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.95), 0 0 35px rgba(239, 68, 68, 0.25);
                    box-sizing: border-box;
                    text-align: center;
                    margin: auto;
                ">
                    <!-- Botón Cerrar -->
                    <button type="button" onclick="window.EventsController.closePrivatePasswordModal()" 
                            aria-label="Cerrar"
                            style="position: absolute; top: -12px; right: -12px; width: 36px; height: 36px; border-radius: 50%; background: #0f172a; color: #ffffff; border: 2px solid #ef4444; font-size: 1rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 15px rgba(0,0,0,0.6);">
                        ✕
                    </button>

                    <!-- Icono Candado Neón -->
                    <div style="width: 68px; height: 68px; margin: 0 auto 14px; border-radius: 20px; background: rgba(239, 68, 68, 0.12); border: 2px solid rgba(239, 68, 68, 0.4); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 25px rgba(239, 68, 68, 0.3);">
                        <i class="fas fa-lock" style="font-size: 2rem; color: #f87171;"></i>
                    </div>

                    <!-- Títulos -->
                    <div style="display: inline-block; background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.35); padding: 3px 10px; border-radius: 8px; font-size: 0.65rem; font-weight: 950; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 8px;">
                        🔒 AMERICANA PRIVADA
                    </div>
                    
                    <h3 style="color: #ffffff; font-size: 1.2rem; font-weight: 950; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: -0.3px;">
                        ${evt.name || 'Americana Exclusiva'}
                    </h3>
                    
                    <p style="color: #94a3b8; font-size: 0.78rem; line-height: 1.4; margin: 0 0 18px 0;">
                        Esta convocatoria está reservada para un grupo privado. Introduce la clave de acceso facilitada por el organizador para entrar a ver los partidos, resultados y participar.
                    </p>

                    <!-- Formulario de Clave -->
                    <form onsubmit="event.preventDefault(); window.EventsController.verifyPrivatePassword('${evt.id}', '${evt.type || 'americana'}', '${action}');" style="display: flex; flex-direction: column; gap: 12px;">
                        <div style="position: relative; width: 100%;">
                            <input type="password" id="sp-private-pin-input" 
                                   placeholder="Introduce la contraseña..." 
                                   autocomplete="off"
                                   style="
                                       width: 100%;
                                       padding: 13px 44px 13px 16px;
                                       background: rgba(15, 23, 42, 0.85);
                                       border: 1.5px solid rgba(255, 255, 255, 0.15);
                                       border-radius: 14px;
                                       color: #ffffff;
                                       font-size: 1rem;
                                       font-weight: 900;
                                       letter-spacing: 2px;
                                       text-align: center;
                                       box-sizing: border-box;
                                       outline: none;
                                       transition: border-color 0.2s, box-shadow 0.2s;
                                   "
                                   onfocus="this.style.borderColor='#f87171'; this.style.boxShadow='0 0 15px rgba(239, 68, 68, 0.3)';"
                                   onblur="this.style.borderColor='rgba(255, 255, 255, 0.15)'; this.style.boxShadow='none';">
                            
                            <button type="button" onclick="window.EventsController.togglePinVisibility()" 
                                    aria-label="Ver contraseña"
                                    style="position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; color: #94a3b8; font-size: 1rem; cursor: pointer; padding: 4px;">
                                <i id="sp-pin-eye-icon" class="fas fa-eye"></i>
                            </button>
                        </div>

                        <div id="sp-private-error-msg" style="display: none; color: #f87171; font-size: 0.72rem; font-weight: 800;">
                            <i class="fas fa-exclamation-circle"></i> Contraseña incorrecta. Pide la clave al organizador.
                        </div>

                        <button type="submit" id="sp-btn-unlock-private" style="
                            width: 100%;
                            padding: 13px;
                            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
                            color: #ffffff;
                            border: none;
                            border-radius: 14px;
                            font-size: 0.88rem;
                            font-weight: 950;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 8px;
                            box-shadow: 0 4px 18px rgba(239, 68, 68, 0.45);
                            transition: transform 0.15s, box-shadow 0.15s;
                        "
                        onmouseover="this.style.transform='scale(1.02)';"
                        onmouseout="this.style.transform='scale(1)';"
                        onmousedown="this.style.transform='scale(0.98)';">
                            <i class="fas fa-unlock"></i>
                            <span>DESBLOQUEAR Y ENTRAR</span>
                        </button>
                    </form>
                </div>
            `;

            overlay.style.display = 'flex';
            requestAnimationFrame(() => {
                overlay.style.opacity = '1';
                const pinInput = document.getElementById('sp-private-pin-input');
                if (pinInput) pinInput.focus();
            });
        }

        togglePinVisibility() {
            const input = document.getElementById('sp-private-pin-input');
            const icon = document.getElementById('sp-pin-eye-icon');
            if (!input || !icon) return;
            if (input.type === 'password') {
                input.type = 'text';
                icon.className = 'fas fa-eye-slash';
            } else {
                input.type = 'password';
                icon.className = 'fas fa-eye';
            }
        }

        closePrivatePasswordModal() {
            const overlay = document.getElementById('sp-private-americana-modal');
            if (overlay) {
                overlay.style.opacity = '0';
                setTimeout(() => {
                    overlay.style.display = 'none';
                }, 250);
            }
        }

        verifyPrivatePassword(id, type = 'americana', action = 'view') {
            const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
            const evt = events.find(e => e.id === id);
            if (!evt) return;

            const input = document.getElementById('sp-private-pin-input');
            const errorEl = document.getElementById('sp-private-error-msg');
            const enteredPin = (input?.value || '').trim();
            const expectedPin = String(evt.access_pin || evt.access_password || '').trim();

            if (enteredPin && (enteredPin.toLowerCase() === expectedPin.toLowerCase())) {
                localStorage.setItem(`unlocked_americana_${id}`, 'true');
                if (window.navigator?.vibrate) window.navigator.vibrate([30, 50, 30]);

                if (window.NotificationService) {
                    window.NotificationService.show("🔓 ¡Americana Desbloqueada con éxito!", "success");
                }

                this.closePrivatePasswordModal();
                this._executeUnlockedAction(id, type, action);

                // Re-renderizamos para reflejar el estado desbloqueado
                setTimeout(() => this.render(), 100);
            } else {
                if (window.navigator?.vibrate) window.navigator.vibrate(100);
                if (errorEl) errorEl.style.display = 'block';
                if (input) {
                    input.style.borderColor = '#ef4444';
                    input.select();
                }
            }
        }

        _executeUnlockedAction(id, type, action) {
            if (action === 'join') {
                this.joinEvent(id, type);
            } else if (action === 'inscritos') {
                this.showInscritosModal(id, type);
            } else if (action === 'results') {
                if (window.openResultsView) window.openResultsView(id, type);
            } else {
                this.openLiveEvent(id, type);
            }
        }

        openDescriptionModal(id, type = 'americana') {
            const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
            const evt = events.find(e => e.id === id) || {};
            const title = evt.name || 'Americana SomosPadel';
            const club = evt.sede || evt.location || evt.club || 'Sede Oficial';
            const desc = (evt.description && evt.description.trim()) ? evt.description.trim() : 'No hay notas o avisos adicionales para esta convocatoria.';

            let modal = document.getElementById('sp-description-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'sp-description-modal';
                modal.style.cssText = `
                    position: fixed;
                    inset: 0;
                    background: rgba(4, 7, 15, 0.92);
                    backdrop-filter: blur(14px);
                    -webkit-backdrop-filter: blur(14px);
                    z-index: 9999999;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 16px;
                    box-sizing: border-box;
                    opacity: 0;
                    transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1);
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                `;
                document.body.appendChild(modal);

                modal.addEventListener('click', (e) => {
                    if (e.target === modal) this.closeDescriptionModal();
                });

                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && modal.style.display !== 'none') {
                        this.closeDescriptionModal();
                    }
                });
            }

            modal.innerHTML = `
                <div style="
                    position: relative;
                    width: 100%;
                    max-width: 480px;
                    max-height: 90vh;
                    display: flex;
                    flex-direction: column;
                    background: #090e18;
                    border: 1.5px solid rgba(56, 189, 248, 0.45);
                    border-radius: 22px;
                    padding: 16px 16px 18px;
                    box-shadow: 0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(56, 189, 248, 0.15);
                    box-sizing: border-box;
                ">
                    <!-- Botón Cerrar Circular Flotante -->
                    <button type="button" onclick="window.EventsController.closeDescriptionModal()"
                            aria-label="Cerrar avisos"
                            style="
                                position: absolute;
                                top: -14px;
                                right: -14px;
                                width: 38px;
                                height: 38px;
                                border-radius: 50%;
                                background: #0f172a;
                                color: #38bdf8;
                                border: 2px solid #38bdf8;
                                font-size: 1.1rem;
                                font-weight: 900;
                                cursor: pointer;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                box-shadow: 0 4px 15px rgba(0,0,0,0.6);
                                z-index: 30;
                                transition: transform 0.15s;
                            "
                            onmouseover="this.style.transform='scale(1.1) rotate(90deg)';"
                            onmouseout="this.style.transform='scale(1) rotate(0deg)';">
                        ✕
                    </button>

                    <!-- Header -->
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding: 0 2px;">
                        <span style="background: rgba(56, 189, 248, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.4); font-size: 0.65rem; font-weight: 950; padding: 4px 10px; border-radius: 8px; letter-spacing: 0.5px; display: inline-flex; align-items: center; gap: 5px;">
                            <i class="fas fa-bullhorn"></i> AVISOS DEL ORGANIZADOR
                        </span>
                        <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 50%;">
                            <i class="fas fa-map-marker-alt" style="color: #38bdf8;"></i> ${club}
                        </span>
                    </div>

                    <!-- Título -->
                    <h3 style="margin: 0 0 10px; font-size: 1.1rem; font-weight: 950; color: #fff; text-transform: uppercase; line-height: 1.25; letter-spacing: -0.3px;">
                        ${title}
                    </h3>

                    ${evt.organizer ? `
                        <div style="margin-bottom: 12px; background: rgba(204, 255, 0, 0.08); border: 1px solid rgba(204, 255, 0, 0.25); border-radius: 12px; padding: 8px 12px; display: flex; align-items: center; gap: 8px;">
                            <i class="fas fa-user-tie" style="color: #CCFF00; font-size: 0.9rem;"></i>
                            <div style="font-size: 0.8rem; color: #f1f5f9;">
                                <span style="color: #94a3b8; font-weight: 700;">Organizado por:</span> <strong style="color: #CCFF00; font-weight: 900;">${evt.organizer}</strong>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Caja de Contenido de la Descripción -->
                    <div style="
                        background: rgba(15, 23, 42, 0.75);
                        border: 1px solid rgba(255, 255, 255, 0.08);
                        border-radius: 14px;
                        padding: 16px;
                        color: #f1f5f9;
                        font-size: 0.92rem;
                        line-height: 1.6;
                        overflow-y: auto;
                        max-height: 52vh;
                        white-space: pre-wrap;
                        word-break: break-word;
                        box-shadow: inset 0 2px 10px rgba(0,0,0,0.5);
                    ">${desc}</div>

                    <!-- Botón Cerrar Inferior -->
                    <div style="margin-top: 14px; width: 100%;">
                        <button type="button" onclick="window.EventsController.closeDescriptionModal()"
                                style="
                                    width: 100%;
                                    padding: 12px 16px;
                                    background: linear-gradient(135deg, #0284c7, #2563eb);
                                    color: #ffffff;
                                    border: none;
                                    border-radius: 12px;
                                    font-weight: 950;
                                    font-size: 0.82rem;
                                    cursor: pointer;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    gap: 6px;
                                    box-shadow: 0 4px 15px rgba(2, 132, 199, 0.4);
                                    letter-spacing: 0.5px;
                                ">
                            <i class="fas fa-check"></i> ENTENDIDO
                        </button>
                    </div>
                </div>
            `;

            modal.style.display = 'flex';
            requestAnimationFrame(() => {
                modal.style.opacity = '1';
            });
        }

        closeDescriptionModal() {
            const modal = document.getElementById('sp-description-modal');
            if (modal) {
                modal.style.opacity = '0';
                setTimeout(() => {
                    modal.style.display = 'none';
                }, 250);
            }
        }

        async openLiveEvent(id, type = 'americana', action = null) {
            const events = type === 'entreno' ? this.state.entrenos : this.state.americanas;
            const evt = events?.find(e => e.id === id);
            if (evt && !this.isAmericanaUnlocked(evt)) {
                this.promptPrivatePassword(id, type, 'view');
                return;
            }

            if (!window.ControlTowerView && window.ControlTowerViewClass) {
                window.ControlTowerView = new window.ControlTowerViewClass();
            }
            if (window.ControlTowerView) {
                window.ControlTowerView.prepareLoad(id, type, action);
                window.Router.navigate('live');
            } else {
                window.PremiumModal.alert({ title: "⏳ CARGANDO", message: "Cargando módulo de control de pista..." });
            }
        }

        async waitForService() {
            if (window.AmericanaService && (window.AmericanaService.db || window.AmericanaService._getCollectionService)) return true;
            
            console.log("⏳ [EventsController] Waiting for AmericanaService...");
            for (let i = 0; i < 50; i++) {
                if (window.AmericanaService && (window.AmericanaService.db || window.AmericanaService._getCollectionService)) {
                    console.log("✅ [EventsController] AmericanaService ready.");
                    return true;
                }
                await new Promise(r => setTimeout(r, 200));
            }
            console.error("❌ [EventsController] AmericanaService TIMEOUT. Check AppInit.");
            window.PremiumModal.alert({
                title: "⚠️ TIEMPO AGOTADO",
                message: "Los servicios de inscripción no están respondiendo. Por favor, recarga la página.",
                type: 'danger'
            });
            return false;
        }

        async findEventById(id, type = 'americana') {
            if (!id) return null;
            const events = type === 'entreno' ? (this.state.entrenos || []) : (this.state.americanas || []);
            let evt = events.find(e => (e && (e.id === id || e.doc_id === id || e.playtomic_id === id)));
            if (!evt && window.AmericanaService && Array.isArray(window.AmericanaService._cachedActiveEvents)) {
                evt = window.AmericanaService._cachedActiveEvents.find(e => (e && (e.id === id || e.doc_id === id || e.playtomic_id === id)));
            }
            if (!evt) {
                try {
                    const cached = localStorage.getItem('sp_cached_active_events_v2');
                    if (cached) {
                        const parsed = JSON.parse(cached);
                        if (Array.isArray(parsed)) {
                            evt = parsed.find(e => (e && (e.id === id || e.doc_id === id || e.playtomic_id === id)));
                        }
                    }
                } catch (_) {}
            }
            if (!evt && window.db) {
                try {
                    const col = type === 'entreno' ? 'entrenos' : 'americanas';
                    const docSnap = await window.db.collection(col).doc(id).get();
                    if (docSnap.exists) {
                        evt = { id: docSnap.id, ...docSnap.data() };
                    }
                } catch (_) {}
            }
            return evt || null;
        }

        async joinEvent(id, type = 'americana') {
            try {
                if (!this.state.currentUser) {
                    this.state.currentUser = (window.Store ? window.Store.getState('currentUser') : null) || window.currentUser || null;
                }
                if (!this.state.currentUser) {
                    window.PremiumModal.alert({ title: "🔒 ACCESO", message: "Inicia sesión para inscribirte." });
                    return;
                }

                if (type === 'entreno' && this.state.currentUser?.role === 'player_americanas') {
                    window.PremiumModal.alert({
                        title: "🏆 ACCESO EXCLUSIVO",
                        message: "Tu perfil de jugador está asignado exclusivamente a Americanas. No tienes acceso a inscripciones de entrenos."
                    });
                    return;
                }

                const evt = await this.findEventById(id, type);
                if (!evt) {
                    if (window.Router) {
                        window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
                    }
                    return;
                }

                // Redirección directa a Playtomic si la americana está vinculada
                const playtomicLink = evt.playtomicUrl || evt.playtomic_url;
                if (playtomicLink) {
                    window.open(playtomicLink, '_blank');
                    return;
                }

                // 🛑 Comprobación exclusiva: Los entrenamientos son solo para jugadores de equipos SomosPadel
                if (type === 'entreno') {
                    const u = this.state.currentUser || {};
                    const role = (u.role || '').toLowerCase().trim();
                    const isStaff = ['admin', 'super_admin', 'superadmin', 'captain'].includes(role);
                    const isTeamPlayer = (role === 'player_somospadel') || 
                                         (Array.isArray(u.team_somospadel) && u.team_somospadel.length > 0) ||
                                         (typeof u.team_somospadel === 'string' && u.team_somospadel.trim() !== '');

                    if (!isStaff && !isTeamPlayer) {
                        window.PremiumModal.alert({
                            title: "🔒 EXCLUSIVO EQUIPOS SOMOSPADEL",
                            message: "Los entrenamientos oficiales están reservados para los jugadores de los equipos de SomosPadel BCN. Como jugador de perfil raso, si deseas optar a una plaza vacante debes realizar una petición previa a capitanía o administración.",
                            type: 'warning'
                        });
                        return;
                    }
                }

                // 🛑 Comprobación estricta de género del jugador
                const genderCheck = this.checkGenderEligibility(evt, this.state.currentUser);
                if (!genderCheck.eligible) {
                    window.PremiumModal.alert({
                        title: genderCheck.title,
                        message: genderCheck.message,
                        type: 'warning'
                    });
                    return;
                }

                if (!this.isAmericanaUnlocked(evt)) {
                    this.promptPrivatePassword(id, type, 'join');
                    return;
                }

                const mode = (evt.pair_mode || evt.format || '').toLowerCase();
                const isFixed = mode === 'fixed' || (evt.name || '').toUpperCase().includes('FIJA');

                if (await this.waitForService()) {
                    // 🛡️ PREVENT DOUBLE-CLICK SPAM (429 Protection)
                    if (this.isJoining) return;
                    this.isJoining = true;

                    let partnerName = null;
                    let partnerId = null;

                    if (isFixed) {
                        const choice = await window.PremiumModal.confirm({
                            title: "🎾 PAREJA FIJA",
                            message: "¿Te apuntas solo o con tu compañero habitual?",
                            confirmText: "ELEGIR PAREJA",
                            cancelText: "SOLO"
                        });

                        if (choice) {
                            const playersSvc = window.createService('players');
                            const allPlayers = await playersSvc.getAll();
                            const currentUid = this.state.currentUser.uid || this.state.currentUser.id;
                            const items = allPlayers
                                .filter(p => p.id !== currentUid)
                                .map(p => ({
                                    id: p.id,
                                    name: p.name || 'Sin nombre',
                                    sub: `Nivel: ${p.level || p.self_rate_level || '3.5'} • ${p.phone || 'SP Player'}`,
                                    image: p.photo_url || p.photo
                                }));

                            const selectedPartner = await window.PremiumModal.selector({
                                title: "🔍 BUSCAR COMPAÑERO",
                                message: "Selecciona a tu compañero de la base de datos:",
                                items: items,
                                placeholder: "Escribe nombre o teléfono..."
                            });

                            if (!selectedPartner) {
                                this.isJoining = false;
                                return;
                            }

                            // Validar también el género del compañero en eventos masculinos o femeninos
                            if (genderCheck.catType === 'male' || genderCheck.catType === 'female') {
                                const partnerFull = allPlayers.find(p => (p.id === selectedPartner.id || p.uid === selectedPartner.id));
                                if (partnerFull) {
                                    const partnerGenderCheck = this.checkGenderEligibility(evt, partnerFull);
                                    if (!partnerGenderCheck.eligible) {
                                        window.PremiumModal.alert({
                                            title: "⛔ COMPAÑERO NO VÁLIDO",
                                            message: `El jugador seleccionado (${selectedPartner.name}) no cumple con la categoría del evento (${genderCheck.catType === 'male' ? 'debe ser chico' : 'debe ser chica'}).`,
                                            type: 'warning'
                                        });
                                        this.isJoining = false;
                                        return;
                                    }
                                }
                            }

                            partnerName = selectedPartner.name;
                            partnerId = selectedPartner.id;
                        } else {
                            const confirmSolo = await window.PremiumModal.confirm({
                                title: "⚖️ APUNTARSE SOLO",
                                message: "Te apuntarás sin pareja. El sistema o el admin te asignarán una más adelante. ¿Continuar?",
                                confirmText: "SÍ, APUNTARME"
                            });
                            if (!confirmSolo) {
                                this.isJoining = false;
                                return;
                            }
                        }
                    } else {
                        const confirmed = await window.PremiumModal.confirm({
                            title: "🎾 INSCRIBIRSE",
                            message: "¿Quieres apuntarte a este evento?",
                            confirmText: "SÍ, APUNTARME"
                        });
                        if (!confirmed) {
                            this.isJoining = false;
                            return;
                        }
                    }

                    const userToJoin = {
                        ...this.state.currentUser,
                        uid: this.state.currentUser.uid || this.state.currentUser.id,
                        id: this.state.currentUser.uid || this.state.currentUser.id
                    };

                    const res = await window.AmericanaService.addPlayer(id, userToJoin, type, partnerName, partnerId);
                    
                    this.isJoining = false; 

                    if (res.success) {
                        this.onDataUpdate();
                        // 🎊 CONFETTI FEEDBACK (Punto 6)
                        if (window.confetti) {
                            window.confetti({
                                particleCount: 100,
                                spread: 70,
                                origin: { y: 0.6 },
                                colors: ['#CCFF00', '#00E36D', '#ffffff']
                            });
                        }
                        try {
                            window.dispatchEvent(new CustomEvent('eventModified', { detail: { eventId: id, type } }));
                            if (window.DashboardView && typeof window.DashboardView.refreshDynamicCarousels === 'function') {
                                window.DashboardView.refreshDynamicCarousels(true);
                            }
                        } catch (_) {}
                    }

                    window.PremiumModal.alert({
                        title: res.success ? "✅ ÉXITO" : "❌ ERROR",
                        message: res.success ? (partnerName ? `Inscrito correctamente con ${partnerName}.` : "Te has inscrito correctamente.") : "Error: " + res.error,
                        type: res.success ? 'success' : 'error'
                    });
                }
            } catch (err) {
                this.isJoining = false; 
                console.error("Error joining event:", err);
                const msg = err.message || "Error desconocido";
                window.PremiumModal.alert({ title: "❌ ERROR", message: "Error al intentar apuntarse: " + msg, type: 'error' });
            }
        }

        async registerInEvent(id, type = null) {
            let resolvedType = type;
            if (!resolvedType) {
                if (this._currentInscritosEventId === id && this._currentInscritosType) {
                    resolvedType = this._currentInscritosType;
                } else if ((this.state.entrenos || []).some(e => e && (e.id === id || e.doc_id === id))) {
                    resolvedType = 'entreno';
                } else {
                    resolvedType = 'americana';
                }
            }
            return this.joinEvent(id, resolvedType);
        }

        async leaveEvent(id, type = 'americana') {
            try {
                if (!this.state.currentUser) {
                    window.PremiumModal.alert({ title: "🔒 ACCESO", message: "Inicia sesión." });
                    return;
                }
                if (await this.waitForService()) {
                    const confirmed = await window.PremiumModal.confirm({
                        title: "👋 DARSE DE BAJA",
                        message: "¿Seguro que quieres borrarte del evento?",
                        confirmText: "SÍ, BORRARME",
                        confirmColor: "#FF3B30",
                        type: 'danger'
                    });
                    if (!confirmed) return;

                    const userUid = this.state.currentUser.uid || this.state.currentUser.id;
                    const res = await window.AmericanaService.removePlayer(id, userUid, type);
                    
                    if (res.success) {
                        this.onDataUpdate(); // 🚀 REFRESH INSTANTÁNEO
                        try {
                            window.dispatchEvent(new CustomEvent('eventModified', { detail: { eventId: id, type } }));
                            if (window.DashboardView && typeof window.DashboardView.refreshDynamicCarousels === 'function') {
                                window.DashboardView.refreshDynamicCarousels(true);
                            }
                        } catch (_) {}
                    }

                    window.PremiumModal.alert({
                        title: res.success ? "✅ TRÁMITE REALIZADO" : "❌ ERROR",
                        message: res.success ? "Baja tramitada correctamente." : "Error: " + res.error,
                        type: res.success ? 'success' : 'error'
                    });
                }
            } catch (err) {
                console.error("Error leaving event:", err);
                window.PremiumModal.alert({ title: "❌ ERROR", message: "Error al tramitar la baja: " + err.message, type: 'error' });
            }
        }

        async joinWaitlist(id, type = 'americana') {
            try {
                if (!this.state.currentUser) {
                    this.state.currentUser = (window.Store ? window.Store.getState('currentUser') : null) || window.currentUser || null;
                }
                if (!this.state.currentUser) {
                    window.PremiumModal.alert({ title: "🔒 ACCESO", message: "Inicia sesión." });
                    return;
                }

                if (type === 'entreno' && this.state.currentUser?.role === 'player_americanas') {
                    window.PremiumModal.alert({
                        title: "🏆 ACCESO EXCLUSIVO",
                        message: "Tu perfil de jugador está asignado exclusivamente a Americanas."
                    });
                    return;
                }

                const evt = await this.findEventById(id, type);
                if (!evt) {
                    if (window.Router) {
                        window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
                    }
                    return;
                }

                // 🛑 Comprobación estricta de género para lista de espera
                const genderCheck = this.checkGenderEligibility(evt, this.state.currentUser);
                if (!genderCheck.eligible) {
                    window.PremiumModal.alert({
                        title: genderCheck.title,
                        message: genderCheck.message,
                        type: 'warning'
                    });
                    return;
                }

                if (!this.isAmericanaUnlocked(evt)) {
                    this.promptPrivatePassword(id, type, 'join');
                    return;
                }

                const confirmed = await window.PremiumModal.confirm({
                    title: "⏳ LISTA DE ESPERA",
                    message: "El evento está lleno. ¿Quieres entrar en lista de espera? Te avisaremos si queda una plaza libre.",
                    confirmText: "ENTRAR EN ESPERA",
                    type: 'warning'
                });
                if (confirmed) {
                    const userToJoin = {
                        ...this.state.currentUser,
                        uid: this.state.currentUser.uid || this.state.currentUser.id
                    };
                    const res = await window.AmericanaService.addToWaitlist(id, userToJoin, type);
                    if (res.success) {
                        this.onDataUpdate();
                    }
                    window.PremiumModal.alert({
                        title: res.success ? "✅ REGISTRADO" : "❌ ERROR",
                        message: res.success ? "Estás en lista de espera. ¡Suerte!" : "Error: " + res.error,
                        type: res.success ? 'success' : 'error'
                    });
                }
            } catch (err) {
                window.PremiumModal.alert({ title: "❌ ERROR", message: err.message, type: 'error' });
            }
        }

        async confirmWaitlist(id, type = 'americana') {
            try {
                if (!this.state.currentUser) return;
                const confirmed = await window.PremiumModal.confirm({
                    title: "✨ CONFIRMAR PLAZA",
                    message: "¡Ha quedado una plaza libre para ti! ¿Confirmas tu asistencia ahora?",
                    confirmText: "SÍ, CONFIRMAR YA",
                    type: 'success'
                });
                if (confirmed) {
                    const userUid = this.state.currentUser.uid || this.state.currentUser.id;
                    const res = await window.AmericanaService.confirmWaitlist(id, userUid, type);
                    
                    if (res.success) {
                        this.onDataUpdate();
                        if (window.confetti) {
                            window.confetti({
                                particleCount: 150,
                                spread: 100,
                                origin: { y: 0.6 },
                                colors: ['#CCFF00', '#38bdf8', '#ffffff']
                            });
                        }
                    }

                    window.PremiumModal.alert({
                        title: res.success ? "🎾 ¡DENTRO!" : "❌ ERROR",
                        message: res.success ? "¡Bienvenido al evento!" : "Error: " + res.error,
                        type: res.success ? 'success' : 'error'
                    });
                }
            } catch (err) {
                window.PremiumModal.alert({ title: "❌ ERROR", message: err.message, type: 'error' });
            }
        }

        async leaveWaitlist(id, type = 'americana') {
            try {
                if (!this.state.currentUser) return;
                const confirmed = await window.PremiumModal.confirm({
                    title: "⏳ SALIR DE ESPERA",
                    message: "¿Seguro que quieres salir de la lista de espera?",
                    type: 'warning'
                });
                if (!confirmed) return;

                const userUid = this.state.currentUser.uid || this.state.currentUser.id;
                const res = await window.AmericanaService.leaveWaitlist(id, userUid, type);
                if (res.success) {
                    this.onDataUpdate();
                }
                window.PremiumModal.alert({
                    title: "ℹ️ INFO",
                    message: res.success ? "Has salido de la lista de espera." : "Error: " + res.error
                });
            } catch (err) {
                console.error("Error leaving waitlist:", err);
            }
        }

        openInscritosModal(id, type, silent = false) {
            return this.showInscritosModal(id, type, silent);
        }

        async showInscritosModal(id, type, silent = false) {
            this._currentInscritosEventId = id;
            this._currentInscritosType = type;

            let evt = await this.findEventById(id, type);
            if (!evt) {
                if (window.Router) {
                    window.Router.navigate(type === 'entreno' ? 'entrenos' : 'americanas');
                }
                return;
            }

            if (!this.isAmericanaUnlocked(evt)) {
                this.promptPrivatePassword(id, type, 'inscritos');
                return;
            }

            let modal = document.getElementById('inscritos-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'inscritos-modal';
                document.body.appendChild(modal);
            }
            modal.style.cssText = `position: fixed; inset: 0; background: #f8fafc; z-index: 30000; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; font-family: 'Outfit', sans-serif; color: #0f172a; display: flex; flex-direction: column;`;
            if (!silent) {
                modal.innerHTML = `
<div style="padding: 100px; text-align: center; color: #0f172a;"><div class="loader"></div><p style="margin-top:20px; font-weight:900; letter-spacing:2px; color: #0f172a;">CARGANDO JUGADORES...</p></div>
                `;
            }
            modal.style.display = 'block';

            try {
            // ✅ FIX V3: LECTURA DIRECTA ULTRA-SEGURA CON TIMEOUT (nunca bloquea la UI en 'CARGANDO JUGADORES...')
            try {
                const collectionName = type === 'entreno' ? 'entrenos' : 'americanas';
                if (window.db && typeof window.db.collection === 'function') {
                    const freshPromise = (window.safeFirestoreGet)
                        ? window.safeFirestoreGet(window.db.collection(collectionName).doc(id), null, 1500)
                        : Promise.race([
                            window.db.collection(collectionName).doc(id).get(),
                            new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout 1.5s")), 1500))
                        ]);
                    const freshDoc = await freshPromise;
                    if (freshDoc && freshDoc.exists) {
                        const freshData = { id: freshDoc.id, ...freshDoc.data() };
                        console.log(`✅ [Inscritos] Lectura fresca OK: players=${(freshData.players || []).length}, registeredPlayers=${(freshData.registeredPlayers || []).length}`);
                        evt = freshData;
                    }
                }
            } catch (freshErr) {
                console.warn(`⚠️ [Inscritos] Lectura fresca omitida o timeout, usando datos locales:`, freshErr);
            }

            // ✅ FIX V2: Robust player list — prioriza players, luego registeredPlayers
            const rawList = (evt.players && evt.players.length > 0)
                ? evt.players
                : (evt.registeredPlayers && evt.registeredPlayers.length > 0)
                    ? evt.registeredPlayers
                    : [];
            
            console.log(`📋 [Inscritos] rawList tiene ${rawList.length} entradas para evento: ${evt.name || id}`);

            // DEDUPLICATE UNIQUE IDS (TITULARES)
            const seenIds = new Set();
            const uniqueRawList = rawList.filter(p => {
                const uid = (typeof p === 'string') ? p : (p.uid || p.id);
                if (!uid || seenIds.has(uid)) return false;
                seenIds.add(uid);
                return true;
            });

            // ✅ CARGA Y DEDUPLICACIÓN DE SUPLENTES / RESERVAS (WAITLIST + PENDING)
            const rawWaitlistCombined = [];
            if (evt.waitlist_pending_user && typeof evt.waitlist_pending_user === 'object') {
                rawWaitlistCombined.push({ ...evt.waitlist_pending_user, isPendingConfirm: true });
            }
            if (Array.isArray(evt.waitlist)) {
                evt.waitlist.forEach(p => {
                    if (p) rawWaitlistCombined.push(typeof p === 'string' ? { id: p, uid: p, name: p } : { ...p });
                });
            }
            const seenWaitlistIds = new Set();
            const uniqueWaitlist = rawWaitlistCombined.filter(p => {
                const uid = (typeof p === 'string') ? p : (p.uid || p.id);
                if (!uid || seenWaitlistIds.has(uid) || seenIds.has(uid)) return false;
                seenWaitlistIds.add(uid);
                return true;
            });
            console.log(`⏳ [Inscritos] waitlist tiene ${uniqueWaitlist.length} reservas para evento: ${evt.name || id}`);

            // Evitar re-render y saltos de scroll si los datos de inscritos no han cambiado
            const pendingUidSig = evt.waitlist_pending_user ? (evt.waitlist_pending_user.uid || evt.waitlist_pending_user.id || '') : '';
            const currentSig = `${id}_${uniqueRawList.length}_${uniqueWaitlist.length}_${pendingUidSig}_` + 
                uniqueRawList.map(p => (typeof p === 'string' ? p : `${p.uid || p.id}_${p.partner_id || ''}_${p.level || ''}`)).join('|') +
                '_WL_' + uniqueWaitlist.map(p => (typeof p === 'string' ? p : `${p.uid || p.id}`)).join('|') +
                '_FP_' + (evt.fixed_pairs || []).map(fp => `${fp.player1_id || fp.player1_name || ''}_${fp.player2_id || fp.player2_name || ''}`).join('|');
            if (silent && this._lastInscritosSignature === currentSig) {
                return;
            }
            this._lastInscritosSignature = currentSig;

            const savedScrollTop = (modal && modal.scrollTop) ? modal.scrollTop : 0;
            const prevTab = window._currentBattleTab || 'roster';
            const prevFilter = window._battleFilter || 'all';
            const prevSearch = window._battleSearchQuery || '';

            if (!silent) {
                modal.innerHTML = `
<div style="padding: 100px; text-align: center; color: #0f172a;"><div class="loader"></div><p style="margin-top:20px; font-weight:900; letter-spacing:2px; color: #0f172a;">CARGANDO BASE DE DATOS...</p></div>
                `;
            }

            const dbPlayers = [];
            const waitlistPlayers = [];
            try {
                // ✅ FIX V2: Referencia ultra-segura a FieldPath con triple fallback
                let FieldPath = null;
                if (window.FirebaseFirestore && window.FirebaseFirestore.FieldPath) {
                    FieldPath = window.FirebaseFirestore.FieldPath;
                } else if (window.firebase && window.firebase.firestore && window.firebase.firestore.FieldPath) {
                    FieldPath = window.firebase.firestore.FieldPath;
                } else if (typeof firebase !== 'undefined' && firebase.firestore && firebase.firestore.FieldPath) {
                    FieldPath = firebase.firestore.FieldPath;
                }
                console.log(`🔑 [Inscritos] FieldPath disponible: ${!!FieldPath}`);

                // Extraer IDs para la consulta batch (titulares + reservas)
                const confirmedUids = uniqueRawList
                    .map(p => (typeof p === 'string') ? p : (p.uid || p.id))
                    .filter(id => id && typeof id === 'string' && id.length > 0); 

                const waitlistUids = uniqueWaitlist
                    .map(p => (typeof p === 'string') ? p : (p.uid || p.id))
                    .filter(id => id && typeof id === 'string' && id.length > 0);

                const allUids = Array.from(new Set([...confirmedUids, ...waitlistUids]));

                const fetchedRawMap = new Map();

                if (allUids.length > 0 && FieldPath && window.db) {
                    const chunks = [];
                    for (let i = 0; i < allUids.length; i += 30) {
                        chunks.push(allUids.slice(i, i + 30));
                    }

                    for (const chunk of chunks) {
                        if (chunk.length === 0) continue;
                        try {
                            const queryPromise = Promise.race([
                                window.db.collection('players').where(FieldPath.documentId(), 'in', chunk).get(),
                                new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout chunk")), 1800))
                            ]);
                            const snap = await queryPromise;
                            if (snap) {
                                snap.forEach(doc => {
                                    fetchedRawMap.set(doc.id, { id: doc.id, ...doc.data() });
                                });
                            }
                        } catch (chunkErr) { console.warn("Notice fetching chunk:", chunkErr); }
                    }
                } else if (allUids.length > 0 && !FieldPath && window.db) {
                    console.warn(`⚠️ [Inscritos] FieldPath no disponible, buscando jugadores con timeout...`);
                    for (const uid of allUids.slice(0, 10)) {
                        try {
                            const queryPromise = Promise.race([
                                window.db.collection('players').doc(uid).get(),
                                new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout single")), 800))
                            ]);
                            const doc = await queryPromise;
                            if (doc && doc.exists) {
                                fetchedRawMap.set(doc.id, { id: doc.id, ...doc.data() });
                            }
                        } catch (e) { /* skip */ }
                    }
                }

                // 1. Procesar Titulares Confirmados
                uniqueRawList.forEach(raw => {
                    const rid = (typeof raw === 'string') ? raw : (raw.uid || raw.id);
                    let pData = fetchedRawMap.get(rid);
                    if (pData) {
                        pData = { ...pData };
                    } else if (typeof raw === 'object') {
                        pData = {
                            id: rid, uid: rid,
                            name: raw.name || 'Jugador',
                            level: raw.level || '3.5',
                            joinedAt: raw.joinedAt || null,
                            partner_name: raw.partner_name || null,
                            partner_id: raw.partner_id || null,
                            team_somospadel: raw.team_somospadel || []
                        };
                    } else {
                        pData = { id: rid, uid: rid, name: 'Jugador', level: '3.5', joinedAt: null };
                    }

                    if (typeof raw === 'object') {
                        pData.joinedAt = pData.joinedAt || raw.joinedAt || null;
                        pData.partner_name = pData.partner_name || raw.partner_name || null;
                        pData.partner_id = pData.partner_id || raw.partner_id || null;
                        if (!pData.name || pData.name === 'Jugador') pData.name = raw.name || pData.name;
                    }
                    dbPlayers.push(pData);
                });

                // ✅ Sincronización robusta con evt.fixed_pairs
                const eventFixedPairs = Array.isArray(evt.fixed_pairs) ? evt.fixed_pairs : [];
                if (eventFixedPairs.length > 0) {
                    eventFixedPairs.forEach(fp => {
                        const p1Id = String(fp.player1_id || (fp.player1 && (fp.player1.id || fp.player1.uid)) || (fp.p1 && (fp.p1.id || fp.p1.uid)) || '');
                        const p2Id = String(fp.player2_id || (fp.player2 && (fp.player2.id || fp.player2.uid)) || (fp.p2 && (fp.p2.id || fp.p2.uid)) || '');
                        const p1Name = String(fp.player1_name || (fp.player1 && fp.player1.name) || (fp.p1 && fp.p1.name) || '').trim().toUpperCase();
                        const p2Name = String(fp.player2_name || (fp.player2 && fp.player2.name) || (fp.p2 && fp.p2.name) || '').trim().toUpperCase();

                        const p1 = dbPlayers.find(p => {
                            const pid = String(p.id || p.uid || '');
                            if (p1Id && pid === p1Id) return true;
                            if (p1Name && String(p.name || '').trim().toUpperCase() === p1Name) return true;
                            return false;
                        });

                        const p2 = dbPlayers.find(p => {
                            const pid = String(p.id || p.uid || '');
                            if (p2Id && pid === p2Id) return true;
                            if (p2Name && String(p.name || '').trim().toUpperCase() === p2Name) return true;
                            return false;
                        });

                        if (p1 && p2 && p1 !== p2) {
                            p1.partner_id = p2.id || p2.uid;
                            p1.partner_name = p2.name;
                            p2.partner_id = p1.id || p1.uid;
                            p2.partner_name = p1.name;
                        }
                    });
                }

                // Sincronizar nombres mutuos si partner_name coincide con name de otro jugador
                dbPlayers.forEach(p => {
                    if (p.partner_name && !p.partner_id) {
                        const targetName = String(p.partner_name).trim().toUpperCase();
                        const other = dbPlayers.find(o => o !== p && String(o.name || '').trim().toUpperCase() === targetName);
                        if (other) {
                            p.partner_id = other.id || other.uid;
                            if (!other.partner_name) other.partner_name = p.name;
                            if (!other.partner_id) other.partner_id = p.id || p.uid;
                        }
                    }
                });

                // Ordenar titulares por hora de inscripción
                dbPlayers.sort((a, b) => {
                    const timeA = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
                    const timeB = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
                    return timeA - timeB;
                });

                // 2. Procesar Suplentes / Reservas
                uniqueWaitlist.forEach((raw, idx) => {
                    const rid = (typeof raw === 'string') ? raw : (raw.uid || raw.id);
                    let pData = fetchedRawMap.get(rid);
                    if (pData) {
                        pData = { ...pData };
                    } else if (typeof raw === 'object') {
                        pData = {
                            id: rid, uid: rid,
                            name: raw.name || 'Suplente',
                            level: raw.level || '3.5',
                            joinedAt: raw.joinedAt || null,
                            team_somospadel: raw.team_somospadel || []
                        };
                    } else {
                        pData = { id: rid, uid: rid, name: 'Suplente', level: '3.5', joinedAt: null };
                    }

                    if (typeof raw === 'object') {
                        pData.joinedAt = pData.joinedAt || raw.joinedAt || null;
                        if (!pData.name || pData.name === 'Jugador' || pData.name === 'Suplente') pData.name = raw.name || pData.name;
                    }

                    pData.isPendingConfirm = Boolean(raw && raw.isPendingConfirm);
                    pData.waitlistIndex = idx + 1;
                    waitlistPlayers.push(pData);
                });

                // Ordenar suplentes por fecha o posición
                waitlistPlayers.sort((a, b) => {
                    const timeA = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
                    const timeB = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
                    if (timeA && timeB && timeA !== timeB) return timeA - timeB;
                    return (a.waitlistIndex || 0) - (b.waitlistIndex || 0);
                });

                // Registrar en el mapa global para acceso instantáneo por ID
                window._currentInscritosPlayersMap = {};
                [...dbPlayers, ...waitlistPlayers].forEach(p => {
                    const pid = p.id || p.uid;
                    if (pid) window._currentInscritosPlayersMap[pid] = p;
                });

                console.log(`✅ [Inscritos] ${dbPlayers.length} titulares y ${waitlistPlayers.length} reservas procesados para el modal.`);
            } catch (e) { console.error("Error fetching players in batch:", e); }

            // ⚡ QUERY OFICIAL RONDA 1 (Sincronización con cruces de Torre de Control)
            let round1Matches = [];
            let hasOfficialRound1 = false;
            try {
                const matchCol = (evt.type === 'entreno' || type === 'entreno') ? 'entrenos_matches' : 'matches';
                if (window.db && typeof window.db.collection === 'function') {
                    const colRef = window.db.collection(matchCol);
                    if (colRef && typeof colRef.where === 'function') {
                        let mSnap = await Promise.race([
                            colRef.where('americana_id', '==', evt.id).where('round', '==', 1).get(),
                            new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout round 1")), 1500))
                        ]).catch(() => null);
                        if (mSnap && mSnap.empty) {
                            mSnap = await Promise.race([
                                colRef.where('americana_id', '==', evt.id).where('round', '==', '1').get(),
                                new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout round 1 string")), 1500))
                            ]).catch(() => null);
                        }
                        if (mSnap && !mSnap.empty) {
                            round1Matches = mSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                        }
                    }
                }
                if (round1Matches.length === 0 && window.ControlTowerView?.currentAmericanaDoc?.id === evt.id && Array.isArray(window.ControlTowerView?.allMatches)) {
                    round1Matches = window.ControlTowerView.allMatches.filter(m => parseInt(m.round) === 1);
                }
            } catch (errM) {
                console.warn("⚠️ [Inscritos] Error consultando partidos de Ronda 1:", errM);
                if (window.ControlTowerView?.currentAmericanaDoc?.id === evt.id && Array.isArray(window.ControlTowerView?.allMatches)) {
                    round1Matches = window.ControlTowerView.allMatches.filter(m => parseInt(m.round) === 1);
                }
            }

            if (round1Matches.length > 0) {
                const courtMap = new Map();
                round1Matches.forEach(m => {
                    const cNum = parseInt(m.court || 1);
                    if (!courtMap.has(cNum)) courtMap.set(cNum, m);
                });
                round1Matches = Array.from(courtMap.values()).sort((a, b) => parseInt(a.court || 1) - parseInt(b.court || 1));
                hasOfficialRound1 = round1Matches.length > 0;
                console.log(`⚡ [Inscritos] Encontrados ${round1Matches.length} partidos oficiales de Ronda 1.`);
            }

            // --- REDESIGN: NEON BROADCAST WITH PAIR GROUPING ---
            const eventLocation = evt.sede || evt.location || evt.club || evt.venue || 'Barcelona Pádel el Prat';
            const isEntrenoModal = (evt.type === 'entreno' || type === 'entreno');
            const eventTitle = this.formatEventName(evt.name || (isEntrenoModal ? 'Entreno Masculino' : 'Torneo Americano'), evt).toUpperCase();
            const eventPriceText = isEntrenoModal 
                ? `${evt.price || evt.price_socio || evt.price_members || 6.5}€`
                : `${evt.price_members || 18}€ / ${evt.price_external || 22}€`;

            const maxCourts = parseInt(evt.max_courts || evt.courts || 4);
            const maxPlayers = maxCourts * 4;

            const processedIds = new Set();
            const finalGroups = [];

            // 1. Agrupar primero las parejas explícitas de eventFixedPairs presentes en dbPlayers
            const eventFixedPairsList = Array.isArray(evt.fixed_pairs) ? evt.fixed_pairs : [];
            if (eventFixedPairsList.length > 0) {
                eventFixedPairsList.forEach(fp => {
                    const p1Id = String(fp.player1_id || (fp.player1 && (fp.player1.id || fp.player1.uid)) || (fp.p1 && (fp.p1.id || fp.p1.uid)) || '');
                    const p2Id = String(fp.player2_id || (fp.player2 && (fp.player2.id || fp.player2.uid)) || (fp.p2 && (fp.p2.id || fp.p2.uid)) || '');
                    const p1Name = String(fp.player1_name || (fp.player1 && fp.player1.name) || (fp.p1 && fp.p1.name) || '').trim().toUpperCase();
                    const p2Name = String(fp.player2_name || (fp.player2 && fp.player2.name) || (fp.p2 && fp.p2.name) || '').trim().toUpperCase();

                    const p1 = dbPlayers.find(p => {
                        const pid = String(p.id || p.uid || '');
                        if (processedIds.has(pid)) return false;
                        if (p1Id && pid === p1Id) return true;
                        if (p1Name && String(p.name || '').trim().toUpperCase() === p1Name) return true;
                        return false;
                    });

                    const p2 = dbPlayers.find(p => {
                        const pid = String(p.id || p.uid || '');
                        if (processedIds.has(pid) || p === p1) return false;
                        if (p2Id && pid === p2Id) return true;
                        if (p2Name && String(p.name || '').trim().toUpperCase() === p2Name) return true;
                        return false;
                    });

                    if (p1 && p2) {
                        finalGroups.push({ type: 'pair', p1, p2 });
                        processedIds.add(String(p1.id || p1.uid || ''));
                        processedIds.add(String(p2.id || p2.uid || ''));
                    }
                });
            }

            // Robust bidirectional matching para el resto de jugadores
            const findPartner = (player, currentIdx) => {
                const myId = String(player.id || player.uid || '');
                const myPartnerId = String(player.partner_id || '');
                const myPartnerName = (player.partner_name || '').trim().toUpperCase();

                return dbPlayers.find((other, otherIdx) => {
                    const otherId = String(other.id || other.uid || '');
                    if (otherIdx === currentIdx || processedIds.has(otherId)) return false;

                    const otherPartnerId = String(other.partner_id || '');
                    const otherPartnerName = (other.partner_name || '').trim().toUpperCase();
                    const otherName = (other.name || '').trim().toUpperCase();
                    const myName = (player.name || '').trim().toUpperCase();

                    // Option A: Direct ID Link (either way)
                    if (myPartnerId && myPartnerId === otherId) return true;
                    if (otherPartnerId && otherPartnerId === myId) return true;

                    // Option B: Name Match Fallback
                    if (myPartnerName && (myPartnerName === otherName || otherName.includes(myPartnerName) || myPartnerName.includes(otherName))) return true;
                    if (otherPartnerName && (otherPartnerName === myName || myName.includes(otherPartnerName) || otherPartnerName.includes(myName))) return true;

                    return false;
                });
            };

            dbPlayers.forEach((p, idx) => {
                const pid = String(p.id || p.uid || '');
                if (processedIds.has(pid)) return;

                const partner = findPartner(p, idx);

                if (partner) {
                    finalGroups.push({ type: 'pair', p1: p, p2: partner });
                    processedIds.add(pid);
                    processedIds.add(String(partner.id || partner.uid || ''));
                } else {
                    finalGroups.push({ type: 'single', p1: p });
                    processedIds.add(pid);
                }
            });

            const totalPlayers = uniqueRawList.length;
            const avgLevel = totalPlayers > 0 ? (dbPlayers.reduce((acc, p) => acc + parseFloat(p.level || 3.5), 0) / totalPlayers).toFixed(2) : '3.50';
            const slotsLeft = Math.max(0, maxPlayers - totalPlayers);
            const fillPercent = maxPlayers > 0 ? Math.min(100, Math.round((totalPlayers / maxPlayers) * 100)) : 0;
            const pairsCount = finalGroups.filter(g => g.type === 'pair').length;
            const solosCount = finalGroups.filter(g => g.type !== 'pair').length;
            const levelsArr = dbPlayers.map(p => parseFloat(p.level || 3.5));
            const balanceScore = totalPlayers > 1 
                ? Math.min(99, Math.max(82, Math.round(100 - (Math.abs(Math.max(...levelsArr) - Math.min(...levelsArr)) * 4.5)))) 
                : 95;

            // Stats breakdown (Drive vs Revés counts & Level Range)
            let drivesCount = 0;
            let revesCount = 0;
            dbPlayers.forEach(p => {
                const pos = (p.position || '').toLowerCase();
                const lvl = parseFloat(p.level || 3.5);
                if (pos.includes('rev') || (!pos.includes('dri') && lvl > 3.6)) {
                    revesCount++;
                } else {
                    drivesCount++;
                }
            });
            const minLvl = levelsArr.length ? Math.min(...levelsArr).toFixed(1) : '3.0';
            const maxLvl = levelsArr.length ? Math.max(...levelsArr).toFixed(1) : '4.5';
            const levelRange = levelsArr.length ? `${minLvl} - ${maxLvl}` : '3.0 - 4.5';

            // --- CLEANUP & AUDIO CUE ---
            if (window._battleReadyTimer) {
                clearInterval(window._battleReadyTimer);
                window._battleReadyTimer = null;
            }

            // Web Audio API Synthesizer Helper
            window.playBattleAudio = function(type) {
                try {
                    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                    if (!AudioContextClass) return;
                    if (!window._battleAudioCtx) {
                        window._battleAudioCtx = new AudioContextClass();
                    }
                    const ctx = window._battleAudioCtx;
                    if (ctx.state === 'suspended') {
                        ctx.resume().catch(() => {});
                    }

                    if (type === 'tick') {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(640, ctx.currentTime);
                        osc.frequency.exponentialRampToValueAtTime(860, ctx.currentTime + 0.04);
                        gain.gain.setValueAtTime(0.06, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start();
                        osc.stop(ctx.currentTime + 0.05);
                    } else if (type === 'radio-jingle' || type === 'jingle' || type === 'stadium-chime') {
                        // Megafonía oficial de estadio de fútbol / pista (Sol4, Mi4, Do5 clásico)
                        const chimeNotes = [
                            { freq: 392.00, start: 0.00, duration: 0.18, gainVal: 0.14 },
                            { freq: 329.63, start: 0.16, duration: 0.18, gainVal: 0.14 },
                            { freq: 523.25, start: 0.32, duration: 0.38, gainVal: 0.16 }
                        ];
                        chimeNotes.forEach(tone => {
                            const osc = ctx.createOscillator();
                            const gain = ctx.createGain();
                            const startTime = ctx.currentTime + tone.start;
                            osc.type = 'sine';
                            osc.frequency.setValueAtTime(tone.freq, startTime);
                            gain.gain.setValueAtTime(tone.gainVal, startTime);
                            gain.gain.exponentialRampToValueAtTime(0.0001, startTime + tone.duration);
                            osc.connect(gain);
                            gain.connect(ctx.destination);
                            osc.start(startTime);
                            osc.stop(startTime + tone.duration);
                        });
                    } else if (type === 'fanfare') {
                        const freqs = [523.25, 659.25, 783.99, 1046.50]; // Do, Mi, Sol, Do alto
                        freqs.forEach((freq, idx) => {
                            const osc = ctx.createOscillator();
                            const gain = ctx.createGain();
                            const startTime = ctx.currentTime + (idx * 0.08);
                            osc.type = 'triangle';
                            osc.frequency.setValueAtTime(freq, startTime);
                            gain.gain.setValueAtTime(0.08, startTime);
                            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.38);
                            osc.connect(gain);
                            gain.connect(ctx.destination);
                            osc.start(startTime);
                            osc.stop(startTime + 0.38);
                        });
                    } else if (type === 'duel') {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sawtooth';
                        osc.frequency.setValueAtTime(320, ctx.currentTime);
                        osc.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + 0.16);
                        gain.gain.setValueAtTime(0.06, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start();
                        osc.stop(ctx.currentTime + 0.22);
                    }
                } catch(e) {}
            };

            // Global Safe Close Action
            window.closeBattleReadyModal = function() {
                if (window._battleReadyTimer) {
                    clearInterval(window._battleReadyTimer);
                    window._battleReadyTimer = null;
                }
                if (window._battleRouletteTimer) {
                    clearTimeout(window._battleRouletteTimer);
                }
                window._battleRouletteTimer = null;
                if (window._battleVoiceTimeout) {
                    clearTimeout(window._battleVoiceTimeout);
                    window._battleVoiceTimeout = null;
                }
                if (window._activeSpeakerAudio) {
                    try {
                        window._activeSpeakerAudio.pause();
                        window._activeSpeakerAudio.currentTime = 0;
                    } catch(e) {}
                    window._activeSpeakerAudio = null;
                }
                if (window.speechSynthesis) {
                    try { window.speechSynthesis.cancel(); } catch(e) {}
                }
                window._isBattleBroadcasting = false;

                const btn = document.getElementById('battle-voice-btn');
                const txt = document.getElementById('battle-voice-text');
                const eq = document.getElementById('battle-voice-eq');
                const icon = document.getElementById('battle-voice-icon');
                if (txt) txt.textContent = '📢 SPEAKER DE PISTA';
                if (eq) eq.style.display = 'none';
                if (icon) icon.style.display = 'inline-block';
                if (btn) {
                    btn.style.borderColor = '#0f172a';
                    btn.style.color = '#0f172a';
                    btn.style.background = '#ffffff';
                    btn.style.boxShadow = '0 2px 6px rgba(0,0,0,0.04)';
                }

                const confettiBox = document.getElementById('battle-roulette-confetti');
                if (confettiBox) confettiBox.innerHTML = '';

                const modalEl = document.getElementById('inscritos-modal');
                if (modalEl) modalEl.style.display = 'none';
                if (window.EventsController) {
                    window.EventsController._currentInscritosEventId = null;
                    window.EventsController._lastInscritosSignature = null;
                }
                if (document.fullscreenElement) {
                    document.exitFullscreen?.().catch(() => {});
                }
            };

            // Sound cue on modal load
            window.playBattleAudio('tick');

            // 📢 1. SPEAKER OFICIAL DE ESTADIO (AUDIO NEURAL REAL + ESTUDIO)
            window._isBattleBroadcasting = false;
            window._activeSpeakerAudio = null;

            window.toggleBattleVoiceBroadcast = function() {
                const btn = document.getElementById('battle-voice-btn');
                const txt = document.getElementById('battle-voice-text');
                const eq = document.getElementById('battle-voice-eq');
                const icon = document.getElementById('battle-voice-icon');

                const resetVoiceUI = () => {
                    window._isBattleBroadcasting = false;
                    if (window._battleVoiceTimeout) {
                        clearTimeout(window._battleVoiceTimeout);
                        window._battleVoiceTimeout = null;
                    }
                    if (window._activeSpeakerAudio) {
                        try {
                            window._activeSpeakerAudio.pause();
                            window._activeSpeakerAudio.currentTime = 0;
                        } catch(e) {}
                        window._activeSpeakerAudio = null;
                    }
                    if (window.speechSynthesis) {
                        try { window.speechSynthesis.cancel(); } catch(e) {}
                    }
                    if (txt) txt.textContent = '📢 SPEAKER DE PISTA';
                    if (eq) eq.style.display = 'none';
                    if (icon) icon.style.display = 'inline-block';
                    if (btn) {
                        btn.style.background = '#0f172a';
                        btn.style.color = '#ffffff';
                        btn.style.borderColor = '#0f172a';
                    }
                };

                // Si ya está sonando, pausar y restaurar
                if (window._isBattleBroadcasting || (window._activeSpeakerAudio && !window._activeSpeakerAudio.paused) || (window.speechSynthesis && window.speechSynthesis.speaking)) {
                    resetVoiceUI();
                    return;
                }

                // Determinar el archivo de locución de alta fidelidad humana según evento y sede
                const isPratVenue = (eventLocation || '').toLowerCase().includes('prat');
                let audioFile = '';
                if (isEntrenoModal) {
                    audioFile = isPratVenue ? './audio/speaker/entreno_bcn_prat.mp3' : './audio/speaker/entreno_general.mp3';
                } else {
                    audioFile = './audio/speaker/torneo_intro.mp3';
                }

                // Feedback visual instantáneo
                window._isBattleBroadcasting = true;
                if (txt) txt.textContent = '🔊 CONECTANDO...';
                if (eq) eq.style.display = 'inline-flex';
                if (icon) icon.style.display = 'none';

                // Tocar jingle/chime de megafonía de estadio
                window.playBattleAudio('stadium-chime');

                window._battleVoiceTimeout = setTimeout(() => {
                    try {
                        const audio = new Audio(audioFile);
                        window._activeSpeakerAudio = audio;

                        audio.onplay = () => {
                            window._isBattleBroadcasting = true;
                            if (txt) txt.textContent = '🔊 EMITIENDO...';
                            if (eq) eq.style.display = 'inline-flex';
                            if (icon) icon.style.display = 'none';
                            if (btn) {
                                btn.style.background = '#dc2626';
                                btn.style.borderColor = '#dc2626';
                                btn.style.color = '#ffffff';
                            }
                        };

                        audio.onended = () => {
                            resetVoiceUI();
                        };

                        audio.onerror = (err) => {
                            console.warn('Audio MP3 de speaker no disponible, recurriendo a voz de respaldo:', err);
                            fallbackSpeechSynth();
                        };

                        const playPromise = audio.play();
                        if (playPromise !== undefined) {
                            playPromise.catch((e) => {
                                console.warn('Error iniciando audio:', e);
                                fallbackSpeechSynth();
                            });
                        }
                    } catch(err) {
                        fallbackSpeechSynth();
                    }
                }, 480);

                function fallbackSpeechSynth() {
                    if (!window.speechSynthesis || !('speechSynthesis' in window)) {
                        resetVoiceUI();
                        return;
                    }
                    const currentHour = new Date().getHours();
                    const saludo = currentHour < 14 ? '¡Muy buenos días a todos!' : (currentHour < 20 ? '¡Muy buenas tardes a todos!' : '¡Muy buenas noches a todos!');
                    const speechText = `${saludo} ¡Atención a todas las pistas! ¡Todo listo para el ${evt.name || (isEntrenoModal ? 'Entreno Oficial' : 'Torneo Americano')}! Nos encontramos en directo en ${eventLocation}. ¡A calentar bien y que comience el mejor pádel!`;

                    const utterance = new SpeechSynthesisUtterance(speechText);
                    utterance.lang = 'es-ES';
                    const voices = window.speechSynthesis.getVoices() || [];
                    const esVoices = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('es'));
                    const maleKeywords = ['alvaro', 'álvaro', 'jorge', 'pablo', 'manuel', 'enrique', 'diego', 'carlos', 'david', 'male'];
                    let voice = esVoices.find(v => {
                        const n = (v.name || '').toLowerCase();
                        return maleKeywords.some(k => n.includes(k));
                    }) || esVoices[0];
                    if (voice) utterance.voice = voice;
                    utterance.pitch = 0.95;
                    utterance.rate = 1.04;

                    utterance.onstart = () => {
                        window._isBattleBroadcasting = true;
                        if (txt) txt.textContent = '🔊 EMITIENDO...';
                        if (eq) eq.style.display = 'inline-flex';
                        if (icon) icon.style.display = 'none';
                        if (btn) {
                            btn.style.background = '#dc2626';
                            btn.style.borderColor = '#dc2626';
                            btn.style.color = '#ffffff';
                        }
                    };
                    utterance.onend = utterance.onerror = () => {
                        resetVoiceUI();
                    };

                    try {
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(utterance);
                    } catch(e) {
                        resetVoiceUI();
                    }
                }
            };
            window.toggleVoiceBroadcast = window.toggleBattleVoiceBroadcast;

            // Global Share Convocatoria Action
            const eventFormattedTime = this.formatEventTime(evt);
            const formattedShareTitle = this.formatEventName(evt.name || 'Torneo', evt).toUpperCase();
            window.shareConvocatoriaBattleReady = function() {
                const eventTitle = formattedShareTitle;
                const timeText = eventFormattedTime;
                
                let playersList = '';
                const confirmedPairs = finalGroups.filter(g => g.type === 'pair');
                const soloPlayers = finalGroups.filter(g => g.type !== 'pair');

                if (confirmedPairs.length > 0) {
                    playersList += `*👥 Parejas Confirmadas (${confirmedPairs.length}):*\n`;
                    confirmedPairs.forEach((g, i) => {
                        const l1 = parseFloat(g.p1.level || 3.5).toFixed(2);
                        const l2 = parseFloat(g.p2.level || 3.5).toFixed(2);
                        playersList += `${i + 1}. 🤝 *${g.p1.name}* (LVL ${l1}) & *${g.p2.name}* (LVL ${l2})\n`;
                    });
                    if (soloPlayers.length > 0) {
                        playersList += `\n*🔍 Buscan Pareja / Individuales (${soloPlayers.length}):*\n`;
                        soloPlayers.forEach((g, i) => {
                            const l1 = parseFloat(g.p1.level || 3.5).toFixed(2);
                            playersList += `${i + 1}. 🎾 *${g.p1.name}* (LVL ${l1}) · _(Busca Pareja)_\n`;
                        });
                    }
                } else {
                    playersList = `*Jugadores Confirmados:*\n` + dbPlayers.map((p, i) => `${i + 1}. ${p.name} (LVL ${parseFloat(p.level || 3.5).toFixed(2)})`).join('\n');
                }

                let waitlistText = '';
                if (waitlistPlayers.length > 0) {
                    waitlistText = `\n\n*⏳ Lista de Espera / Suplentes (${waitlistPlayers.length}):*\n` +
                        waitlistPlayers.map((p, i) => `R${i + 1}. ${p.name} (LVL ${parseFloat(p.level || 3.5).toFixed(2)})${p.isPendingConfirm ? ' · _(Confirmando plaza)_' : ''}`).join('\n');
                }
                const eventShareLink = (window.WhatsAppService && typeof window.WhatsAppService.getEventCanonicalUrl === 'function')
                    ? window.WhatsAppService.getEventCanonicalUrl({ ...evt, type: type || evt.type })
                    : window.location.origin;
                const shareText = `🎾 *SOMOSPADEL BCN • CONVOCATORIA OFICIAL* 🎾\n` +
                    `🏆 *${eventTitle}*\n` +
                    `🕒 Horario: ${timeText} | 📍 ${eventLocation}\n` +
                    `👥 Inscritos: ${totalPlayers}/${maxPlayers} ${slotsLeft > 0 ? `(¡Quedan ${slotsLeft} plazas!)` : '🔥 ¡COMPLETO!'}\n` +
                    `📊 Nivel Medio: ${avgLevel} LVL | ⚖️ Equilibrio: ${balanceScore}%\n\n` +
                    `${playersList}` +
                    waitlistText + `\n\n` +
                    `${slotsLeft > 0 ? `👉 ¡Entra a la App y reserva tu plaza antes de que se agoten!` : (waitlistPlayers.length > 0 ? `⏳ Plazas completas. Puedes apuntarte en lista de reserva desde la app.` : `🔥 ¡Nos vemos en la pista!`)}\n` +
                    `📲 ${eventShareLink}`;

                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(shareText).catch(() => {});
                    }
                } catch (_) {}

                if (window.WhatsAppService && typeof window.WhatsAppService.shareText === 'function') {
                    window.WhatsAppService.shareText(shareText, `Convocatoria SomosPadel - ${eventTitle}`);
                } else if (navigator.share) {
                    navigator.share({
                        title: `Convocatoria SomosPadel - ${eventTitle}`,
                        text: shareText
                    }).catch(() => {});
                } else {
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
                }
            };

            // 🤝 Matchmaking Express: Proponer Pareja
            window.proposePairChallenge = function(targetPlayerName, targetPlayerLevel) {
                const safeName = targetPlayerName || 'Compañero';
                const lvl = targetPlayerLevel || '3.5';
                const eventName = (evt.name || (isEntrenoModal ? 'Entreno Oficial' : 'Torneo Americano')).toUpperCase();
                const text = `🎾 *¡HOLA ${safeName.toUpperCase()}!* 🎾\n\n` +
                    `Te he visto en la convocatoria de SomosPadel para el evento *${eventName}* (📍 ${eventLocation}).\n` +
                    `Veo que estás buscando pareja (Nivel ${lvl} LVL). ¿Te gustaría que juguemos juntos como pareja? 🔥\n\n` +
                    `¡Avísame y cerramos pareja oficial en la app! 🏆`;

                if (navigator.share) {
                    navigator.share({ title: 'Proponer Pareja SomosPadel', text }).catch(() => {});
                } else if (navigator.clipboard) {
                    navigator.clipboard.writeText(text).then(() => {
                        alert('¡Mensaje para proponer pareja copiado al portapapeles! Envíalo por WhatsApp 🚀');
                    });
                } else {
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                }
            };

            // 📸 2. GENERADOR OFICIAL DE CARTEL / STORY HD PARA REDES ("POSTER CREATOR")
            window.generateConvocatoriaStory = function() {
                const storyBtn = document.getElementById('battle-story-btn');
                const storyTxt = document.getElementById('battle-story-text');
                if (storyTxt) storyTxt.textContent = 'GENERANDO...';
                if (storyBtn) storyBtn.style.opacity = '0.7';

                window.playBattleAudio('tick');

                setTimeout(() => {
                    try {
                        const canvas = document.createElement('canvas');
                        canvas.width = 1080;
                        canvas.height = 1920;
                        const ctx = canvas.getContext('2d');

                        // Safe roundRect helper
                        const roundRect = (x, y, w, h, r) => {
                            ctx.beginPath();
                            ctx.moveTo(x + r, y);
                            ctx.lineTo(x + w - r, y);
                            ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                            ctx.lineTo(x + w, y + h - r);
                            ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                            ctx.lineTo(x + r, y + h);
                            ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                            ctx.lineTo(x, y + r);
                            ctx.quadraticCurveTo(x, y, x + r, y);
                            ctx.closePath();
                        };

                        // 1. Sport Gradient Background
                        const bgGrad = ctx.createLinearGradient(0, 0, 0, 1920);
                        bgGrad.addColorStop(0, '#040914');
                        bgGrad.addColorStop(0.3, '#0b1d3a');
                        bgGrad.addColorStop(0.7, '#07152b');
                        bgGrad.addColorStop(1, '#020611');
                        ctx.fillStyle = bgGrad;
                        ctx.fillRect(0, 0, 1080, 1920);

                        // Ambient Glow Top (Cyan)
                        const topGlow = ctx.createRadialGradient(250, 200, 10, 250, 200, 600);
                        topGlow.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
                        topGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
                        ctx.fillStyle = topGlow;
                        ctx.fillRect(0, 0, 1080, 700);

                        // Ambient Glow Bottom (Emerald)
                        const botGlow = ctx.createRadialGradient(850, 1700, 10, 850, 1700, 600);
                        botGlow.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
                        botGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
                        ctx.fillStyle = botGlow;
                        ctx.fillRect(0, 1200, 1080, 720);

                        // Subtle Outer Court Border Watermark
                        ctx.save();
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
                        ctx.lineWidth = 4;
                        roundRect(50, 50, 980, 1820, 32);
                        ctx.stroke();
                        ctx.restore();

                        // 2. Header Top Badge
                        roundRect(310, 70, 460, 44, 22);
                        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                        ctx.fill();
                        ctx.strokeStyle = '#38bdf8';
                        ctx.lineWidth = 2;
                        ctx.stroke();

                        ctx.fillStyle = '#38bdf8';
                        ctx.font = 'bold 18px Montserrat, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('🎾 SOMOSPADEL BCN • CONVOCATORIA', 540, 98);

                        // 3. Event Title
                        ctx.fillStyle = '#ffffff';
                        ctx.font = '900 46px Montserrat, sans-serif';
                        ctx.textAlign = 'center';
                        const rawTitle = (evt.name || (isEntrenoModal ? 'ENTRENO OFICIAL' : 'TORNEO AMERICANO')).toUpperCase();
                        const displayTitle = rawTitle.length > 32 ? rawTitle.substring(0, 30) + '...' : rawTitle;
                        ctx.fillText(displayTitle, 540, 165);

                        // 4. Metadata Badges Row (Date, Club, Time, Price)
                        const metaY = 205;
                        const metaItems = [
                            { icon: '📅', text: evt.date || 'HOY' },
                            { icon: '🕒', text: eventFormattedTime || '16:30' },
                            { icon: '📍', text: eventLocation.length > 20 ? eventLocation.substring(0, 18) + '...' : eventLocation },
                            { icon: '💶', text: eventPriceText || '15€' }
                        ];
                        const metaWidth = 210;
                        const metaGap = 16;
                        const metaStartX = 540 - ((4 * metaWidth + 3 * metaGap) / 2);

                        metaItems.forEach((m, idx) => {
                            const mx = metaStartX + idx * (metaWidth + metaGap);
                            roundRect(mx, metaY, metaWidth, 42, 10);
                            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
                            ctx.fill();
                            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
                            ctx.lineWidth = 1;
                            ctx.stroke();

                            ctx.fillStyle = '#e2e8f0';
                            ctx.font = 'bold 16px Outfit, Montserrat, sans-serif';
                            ctx.textAlign = 'center';
                            ctx.fillText(`${m.icon} ${m.text}`, mx + metaWidth / 2, metaY + 26);
                        });

                        // 5. KPI Stats Strip (4 cards)
                        const kpiY = 275;
                        const kpis = [
                            { label: 'NIVEL MEDIO', val: `${avgLevel} LVL`, color: '#10b981' },
                            { label: 'EQUILIBRIO', val: `${balanceScore}% EQ`, color: '#38bdf8' },
                            { label: 'INSCRITOS', val: `${totalPlayers}/${maxPlayers}`, color: '#f59e0b' },
                            { label: 'PLAZAS', val: slotsLeft > 0 ? `${slotsLeft} LIBRES` : 'COMPLETO', color: slotsLeft > 0 ? '#4ade80' : '#f87171' }
                        ];
                        const kpiWidth = 210;
                        const kpiGap = 16;
                        const kpiStartX = 540 - ((4 * kpiWidth + 3 * kpiGap) / 2);

                        kpis.forEach((k, idx) => {
                            const kx = kpiStartX + idx * (kpiWidth + kpiGap);
                            roundRect(kx, kpiY, kpiWidth, 70, 14);
                            ctx.fillStyle = '#0f223d';
                            ctx.fill();
                            ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
                            ctx.lineWidth = 1.5;
                            ctx.stroke();

                            ctx.fillStyle = '#94a3b8';
                            ctx.font = 'bold 13px Montserrat, sans-serif';
                            ctx.textAlign = 'center';
                            ctx.fillText(k.label, kx + kpiWidth / 2, kpiY + 24);

                            ctx.fillStyle = k.color;
                            ctx.font = '900 22px Montserrat, sans-serif';
                            ctx.fillText(k.val, kx + kpiWidth / 2, kpiY + 54);
                        });

                        // 6. Section Divider: JUGADORES CONFIRMADOS
                        ctx.fillStyle = '#38bdf8';
                        ctx.font = '900 24px Montserrat, sans-serif';
                        ctx.textAlign = 'left';
                        ctx.fillText(`⚔️ CUADRO DE JUGADORES (${totalPlayers}/${maxPlayers})`, 80, 385);

                        ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(80, 395);
                        ctx.lineTo(1000, 395);
                        ctx.stroke();

                        // 7. Grid of Player Cards (2 Columns, up to 16-24 slots)
                        const gridStartY = 415;
                        const colWidth = 445;
                        const cardHeight = 68;
                        const rowGap = 12;
                        const colGap = 30;
                        const maxSlotsToShow = Math.min(24, Math.max(16, maxPlayers));

                        for (let i = 0; i < maxSlotsToShow; i++) {
                            const col = i % 2;
                            const row = Math.floor(i / 2);
                            const cx = 80 + col * (colWidth + colGap);
                            const cy = gridStartY + row * (cardHeight + rowGap);

                            if (cy + cardHeight > 1700) break;

                            const player = dbPlayers[i];
                            if (player) {
                                // Confirmed Player Card
                                roundRect(cx, cy, colWidth, cardHeight, 14);
                                ctx.fillStyle = 'rgba(15, 34, 61, 0.9)';
                                ctx.fill();
                                ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
                                ctx.lineWidth = 1.5;
                                ctx.stroke();

                                // Number badge
                                roundRect(cx + 8, cy + 14, 38, 38, 10);
                                ctx.fillStyle = '#0f172a';
                                ctx.fill();
                                ctx.strokeStyle = '#38bdf8';
                                ctx.lineWidth = 1.5;
                                ctx.stroke();

                                ctx.fillStyle = '#38bdf8';
                                ctx.font = '900 16px Montserrat, sans-serif';
                                ctx.textAlign = 'center';
                                ctx.fillText(`${i + 1}`, cx + 27, cy + 39);

                                // Player Name
                                const pName = (player.name || 'Jugador').toUpperCase();
                                const shortName = pName.length > 17 ? pName.substring(0, 15) + '..' : pName;
                                ctx.fillStyle = '#ffffff';
                                ctx.font = 'bold 20px Montserrat, sans-serif';
                                ctx.textAlign = 'left';
                                ctx.fillText(shortName, cx + 58, cy + 34);

                                // Position
                                const pPos = (player.position || (parseFloat(player.level || 3.5) > 3.6 ? 'Revés' : 'Drive')).toUpperCase();
                                ctx.fillStyle = '#94a3b8';
                                ctx.font = 'bold 13px Outfit, sans-serif';
                                ctx.fillText(`${pPos.includes('REV') ? '⚡' : '🛡️'} ${pPos}`, cx + 58, cy + 54);

                                // Level Badge
                                const lvlVal = parseFloat(player.level || 3.5).toFixed(2);
                                roundRect(cx + colWidth - 95, cy + 16, 85, 34, 8);
                                ctx.fillStyle = '#064e3b';
                                ctx.fill();
                                ctx.strokeStyle = '#10b981';
                                ctx.lineWidth = 1.5;
                                ctx.stroke();

                                ctx.fillStyle = '#34d399';
                                ctx.font = '900 16px Montserrat, sans-serif';
                                ctx.textAlign = 'center';
                                ctx.fillText(`${lvlVal} LVL`, cx + colWidth - 52, cy + 39);
                            } else {
                                // Empty / Available Slot Card
                                roundRect(cx, cy, colWidth, cardHeight, 14);
                                ctx.fillStyle = 'rgba(16, 185, 129, 0.06)';
                                ctx.fill();
                                ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
                                ctx.lineWidth = 1.5;
                                ctx.setLineDash([6, 4]);
                                ctx.stroke();
                                ctx.setLineDash([]);

                                roundRect(cx + 8, cy + 14, 38, 38, 10);
                                ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
                                ctx.fill();
                                ctx.fillStyle = '#34d399';
                                ctx.font = 'bold 22px Montserrat, sans-serif';
                                ctx.textAlign = 'center';
                                ctx.fillText('+', cx + 27, cy + 41);

                                ctx.fillStyle = '#a7f3d0';
                                ctx.font = 'bold 18px Montserrat, sans-serif';
                                ctx.textAlign = 'left';
                                ctx.fillText(`PLAZA LIBRE #${i + 1}`, cx + 58, cy + 34);

                                ctx.fillStyle = '#6ee7b7';
                                ctx.font = 'bold 13px Outfit, sans-serif';
                                ctx.fillText('¡TOCA PARA APUNTARTE!', cx + 58, cy + 54);
                            }
                        }

                        // 8. Footer Call To Action Banner
                        const footY = 1740;
                        roundRect(80, footY, 920, 80, 20);
                        const footGrad = ctx.createLinearGradient(80, footY, 1000, footY);
                        if (slotsLeft > 0) {
                            footGrad.addColorStop(0, '#059669');
                            footGrad.addColorStop(1, '#0284c7');
                        } else {
                            footGrad.addColorStop(0, '#0284c7');
                            footGrad.addColorStop(1, '#4f46e5');
                        }
                        ctx.fillStyle = footGrad;
                        ctx.fill();
                        ctx.strokeStyle = '#ffffff';
                        ctx.lineWidth = 2;
                        ctx.stroke();

                        ctx.fillStyle = '#ffffff';
                        ctx.font = '900 26px Montserrat, sans-serif';
                        ctx.textAlign = 'center';
                        if (slotsLeft > 0) {
                            ctx.fillText(`⚡ ¡QUEDAN ${slotsLeft} PLAZAS LIBRES! • APÚNTATE EN LA APP`, 540, footY + 49);
                        } else {
                            ctx.fillText(`🔥 ¡AFORO COMPLETO! • SOMOSPADEL BCN`, 540, footY + 49);
                        }

                        // Sub-footer text
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
                        ctx.font = 'bold 15px Montserrat, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('SOMOSPADEL BARCELONA • www.somospadelbarcelona.com', 540, 1855);

                        // Play fanfare cue
                        window.playBattleAudio('fanfare');

                        // Export to Image & Share / Download
                        canvas.toBlob(async (blob) => {
                            if (storyTxt) storyTxt.textContent = 'CARTEL STORY HD';
                            if (storyBtn) storyBtn.style.opacity = '1';

                            if (!blob) {
                                alert('Error generando imagen de cartel');
                                return;
                            }

                            const fileName = `Convocatoria-SomosPadel-${(evt.name || 'Torneo').replace(/[^a-zA-Z0-9]/g, '_')}.png`;
                            const file = new File([blob], fileName, { type: 'image/png' });

                            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                                try {
                                    await navigator.share({
                                        files: [file],
                                        title: `Convocatoria SomosPadel - ${evt.name || 'Pádel'}`,
                                        text: `🎾 Convocatoria oficial para ${evt.name || 'Torneo Americano'}. ¡Nos vemos en la pista!`
                                    });
                                    return;
                                } catch (shareErr) {
                                    if (shareErr.name === 'AbortError') return;
                                }
                            }

                            // Direct download fallback
                            const link = document.createElement('a');
                            link.href = URL.createObjectURL(blob);
                            link.download = fileName;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            setTimeout(() => URL.revokeObjectURL(link.href), 3000);
                        }, 'image/png');

                    } catch (err) {
                        console.error('Error al crear cartel Story HD:', err);
                        if (storyTxt) storyTxt.textContent = 'CARTEL STORY HD';
                        if (storyBtn) storyBtn.style.opacity = '1';
                        alert('No se pudo generar el cartel: ' + err.message);
                    }
                }, 100);
            };

            // 🏟️ 3. SELECTOR DE VISTA TÁCTICA: MODO TARJETAS vs MODO PISTAS
            window._battleDisplayMode = 'cards';
            window.setBattleDisplayMode = function(mode) {
                window._battleDisplayMode = mode || 'cards';
                const cardsEl = document.getElementById('battle-cards-container');
                const courtsEl = document.getElementById('battle-courts-container');
                const btnCards = document.getElementById('battle-mode-cards-btn');
                const btnCourts = document.getElementById('battle-mode-courts-btn');

                if (mode === 'courts') {
                    if (cardsEl) cardsEl.style.display = 'none';
                    if (courtsEl) courtsEl.style.display = 'block';
                    if (btnCards) {
                        btnCards.style.background = 'transparent';
                        btnCards.style.color = '#64748b';
                        btnCards.style.boxShadow = 'none';
                    }
                    if (btnCourts) {
                        btnCourts.style.background = '#0f172a';
                        btnCourts.style.color = '#ffffff';
                        btnCourts.style.boxShadow = '0 2px 6px rgba(0,0,0,0.12)';
                    }
                } else {
                    if (cardsEl) cardsEl.style.display = 'flex';
                    if (courtsEl) courtsEl.style.display = 'none';
                    if (btnCards) {
                        btnCards.style.background = '#0f172a';
                        btnCards.style.color = '#ffffff';
                        btnCards.style.boxShadow = '0 2px 6px rgba(0,0,0,0.12)';
                    }
                    if (btnCourts) {
                        btnCourts.style.background = 'transparent';
                        btnCourts.style.color = '#64748b';
                        btnCourts.style.boxShadow = 'none';
                    }
                }
                window.playBattleAudio?.('tick');
            };

            // Global Toggle Fullscreen TV Mode
            window.toggleBattleReadyFullscreen = function() {
                const modalEl = document.getElementById('inscritos-modal');
                if (!modalEl) return;
                if (!document.fullscreenElement) {
                    modalEl.requestFullscreen?.().catch(() => {});
                } else {
                    document.exitFullscreen?.().catch(() => {});
                }
            };

            // Active State Filters & Search
            window._battleFilter = 'all';
            window._battleSearchQuery = '';

            window.applyBattleReadyVisibility = function() {
                const allCards = document.querySelectorAll('.battle-ready-item');
                const allCourts = document.querySelectorAll('.battle-court-card');
                const filter = window._battleFilter || 'all';
                const query = (window._battleSearchQuery || '').trim().toLowerCase();

                let visibleConfirmed = 0;
                let visibleWaitlist = 0;

                allCards.forEach(card => {
                    const cardType = card.getAttribute('data-filter-type');
                    const cardNames = (card.getAttribute('data-player-names') || '').toLowerCase();
                    const cardLevels = (card.getAttribute('data-player-levels') || '').toLowerCase();

                    let matchesType = false;
                    if (filter === 'all') {
                        matchesType = true;
                    } else if (filter === 'confirmed' || filter === 'inscritos' || filter === 'titulares') {
                        matchesType = (cardType === 'pair' || cardType === 'solo');
                    } else if (filter === 'waitlist' || filter === 'reserve' || filter === 'reservas') {
                        matchesType = (cardType === 'waitlist');
                    } else if (filter === 'pair' || filter === 'parejas') {
                        matchesType = (cardType === 'pair');
                    } else if (filter === 'solo' || filter === 'buscando') {
                        matchesType = (cardType === 'solo');
                    } else if (filter === 'vacant' || filter === 'libres' || filter === 'plazas') {
                        matchesType = (cardType === 'vacant');
                    } else {
                        matchesType = (cardType === filter);
                    }

                    const matchesQuery = (!query || cardNames.includes(query) || cardLevels.includes(query) || (cardType === 'vacant' && query.includes('libre')));

                    if (matchesType && matchesQuery) {
                        card.style.display = 'block';
                        if (cardType === 'waitlist') visibleWaitlist++;
                        else visibleConfirmed++;
                    } else {
                        card.style.display = 'none';
                    }
                });

                const secConfirmed = document.getElementById('battle-section-confirmed');
                const secWaitlist = document.getElementById('battle-section-waitlist');
                const emptyWaitlistMsg = document.getElementById('battle-empty-waitlist');

                if (secConfirmed) {
                    secConfirmed.style.display = (filter === 'waitlist' || filter === 'reservas') ? 'none' : 'flex';
                }
                if (secWaitlist) {
                    secWaitlist.style.display = (filter === 'confirmed' || filter === 'titulares' || filter === 'inscritos' || filter === 'pair' || filter === 'solo' || filter === 'vacant') ? 'none' : 'flex';
                }
                if (emptyWaitlistMsg) {
                    emptyWaitlistMsg.style.display = (visibleWaitlist === 0 && (filter === 'waitlist' || filter === 'reservas' || filter === 'all')) ? 'block' : 'none';
                }

                allCourts.forEach(court => {
                    const courtNames = (court.getAttribute('data-player-names') || '').toLowerCase();
                    const matchesQuery = (!query || courtNames.includes(query));
                    const matchesFilter = (filter === 'all' || filter === 'titulares' || filter === 'confirmed' || filter === 'inscritos' || filter === 'pair' || filter === 'solo');
                    if (matchesFilter && matchesQuery) {
                        court.style.display = 'block';
                    } else {
                        court.style.display = 'none';
                    }
                });
            };

            window.filterBattleReady = function(type) {
                // Soporte robusto de alias
                let normType = type;
                if (type === 'confirmed' || type === 'inscritos') normType = 'titulares';
                if (type === 'waitlist' || type === 'reserve') normType = 'reservas';

                window._battleFilter = normType;
                const pills = document.querySelectorAll('.battle-filter-pill');
                pills.forEach(p => p.classList.remove('active'));

                const activePill = document.getElementById(`battle-pill-${normType}`) || 
                                   document.getElementById(`battle-pill-${type}`) ||
                                   (normType === 'titulares' ? (document.getElementById('battle-pill-titulares') || document.getElementById('battle-pill-confirmed')) : null) ||
                                   (normType === 'reservas' ? (document.getElementById('battle-pill-reservas') || document.getElementById('battle-pill-waitlist')) : null);
                if (activePill) activePill.classList.add('active');
                window.applyBattleReadyVisibility();
            };

            window.searchBattleReady = function(query) {
                window._battleSearchQuery = query;
                window.applyBattleReadyVisibility();
            };

            // 🎯 Battle Ready Tab Switcher (Safe handler / Direct Roster)
            window.switchBattleReadyTab = function(tab) {
                window._currentBattleTab = tab || 'roster';
                const viewEl = document.getElementById('battle-view-roster');
                if (viewEl) viewEl.style.display = 'block';
            };

            // Live Countdown Calculation
            const parseTargetTime = () => {
                try {
                    const now = new Date();
                    let dateStr = evt.date;
                    if (!dateStr) {
                        dateStr = now.toISOString().split('T')[0];
                    }
                    const timeStr = (evt.time || '18:00').trim();
                    const match = timeStr.match(/(\d{1,2})[:.](\d{2})/);
                    let h = 18, m = 0;
                    if (match) {
                        h = parseInt(match[1], 10);
                        m = parseInt(match[2], 10);
                    }
                    const target = new Date(dateStr);
                    target.setHours(h, m, 0, 0);
                    return target;
                } catch (e) {
                    return null;
                }
            };

            window.updateBattleCountdown = function() {
                const badgeEl = document.getElementById('battle-countdown-badge');
                if (!badgeEl) return;
                const target = parseTargetTime();
                if (!target || isNaN(target.getTime())) {
                    badgeEl.innerHTML = `<i class="far fa-clock" style="color:#0284c7;"></i> HOY ${evt.time || ''}`;
                    return;
                }
                const diff = target.getTime() - Date.now();
                if (diff <= 0) {
                    badgeEl.innerHTML = `<span style="color:#16a34a; font-weight:1000;"><i class="fas fa-play"></i> ¡A PISTA! EN CURSO</span>`;
                } else {
                    const totalSecs = Math.floor(diff / 1000);
                    const hrs = Math.floor(totalSecs / 3600);
                    const mins = Math.floor((totalSecs % 3600) / 60);
                    const secs = totalSecs % 60;
                    const pad = n => String(n).padStart(2, '0');
                    badgeEl.innerHTML = `<i class="far fa-clock" style="color:#0284c7;"></i> COMIENZA EN: <b style="color:#0f172a;">${pad(hrs)}:${pad(mins)}:${pad(secs)}</b>`;
                }
            };
            window._battleReadyTimer = setInterval(window.updateBattleCountdown, 1000);

            const currentUid = this.state.currentUser ? (this.state.currentUser.uid || this.state.currentUser.id) : null;

            const renderNeonPlayer = (player, badgeText, badgeColor = '#0284c7') => {
                if (!player) return '';
                const pid = player.id || player.uid;
                const isPlaytomic = player.is_playtomic || player.source === 'playtomic' || (player.name && player.name.toLowerCase().includes('playtomic')) || (pid && String(pid).includes('playtomic')) || (player.playtomic_status === 'confirmed') || (evt && evt.is_external && evt.playtomic_id);
                const photo = player.photo_url || player.photoURL || player.picture || 'img/logo_somospadel.png';
                const level = parseFloat(player.level || 3.5).toFixed(2);
                const playtomicLevel = player.playtomic_level ? parseFloat(player.playtomic_level).toFixed(2) : (isPlaytomic ? level : null);
                const teams = Array.isArray(player.team_somospadel) ? player.team_somospadel : (player.team_somospadel ? [player.team_somospadel] : []);
                const position = player.position || (level > 3.6 ? 'Revés' : 'Drive');
                const isRev = position.toLowerCase().includes('rev');
                const posIcon = isRev ? '⚡ Revés' : '🛡️ Drive';
                const streak = player.streak || (parseFloat(level) > 3.5 ? 3 : 1);
                
                let rawName = (player.display_name || player.name || 'Jugador').trim();
                if (/^jugador\s+playtomic\s+\d+$/i.test(rawName)) {
                    const numM = rawName.match(/\d+/);
                    rawName = `Plaza Playtomic #${numM ? numM[0] : '1'}`;
                }
                const displayName = rawName.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const safeNameAttr = rawName.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                const isMe = currentUid && (pid === currentUid);

                return `
                    <div class="player-roster-row" data-player-name="${safeNameAttr}" onclick="event.stopPropagation(); window.cotillearJugador('${pid}')" title="Toca para cotillear perfil de ${safeNameAttr}" style="display: flex; align-items: center; gap: 9px; padding: 6px 8px; position: relative; border-radius: 10px; cursor: pointer; transition: background 0.15s ease;">
                        <!-- Avatar -->
                        <div style="position: relative; flex-shrink: 0;">
                            <div style="width: 38px; height: 38px; border-radius: 10px; background: url('${photo}') center/cover; border: 2px solid ${isPlaytomic ? '#0072FF' : badgeColor}; box-shadow: 0 1px 4px rgba(0,0,0,0.06);"></div>
                            <span style="position: absolute; bottom: -3px; right: -3px; background: #0f172a; color: #f59e0b; font-size: 0.5rem; font-weight: 950; padding: 1px 3px; border-radius: 4px; border: 1px solid #e2e8f0;">🔥${streak}W</span>
                        </div>
                        <!-- Info -->
                        <div style="flex: 1; min-width: 0;">
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span style="font-weight: 950; font-size: 0.84rem; color: #0f172a; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.2px;">${displayName}</span>
                                ${isMe ? `<span style="background: #CCFF00; color: #0f172a; font-size: 0.5rem; font-weight: 1000; padding: 1px 4px; border-radius: 4px;">TÚ</span>` : ''}
                            </div>
                            <div style="display: flex; align-items: center; gap: 5px; margin-top: 2px; flex-wrap: wrap;">
                                ${playtomicLevel ? `
                                <span onclick="event.stopPropagation(); if (typeof window.openPlaytomicInfoModal === 'function') window.openPlaytomicInfoModal('${pid}')" style="background: linear-gradient(135deg, #0284c7, #0072FF); color: #ffffff; border: 1px solid #00C6FF; font-weight: 950; font-size: 0.60rem; padding: 1.5px 6px; border-radius: 4px; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 1px 3px rgba(0,114,255,0.22); cursor: pointer;" title="Nivel oficial verificado en Playtomic. Toca para ver detalles">
                                    <i class="fas fa-check-circle" style="color: #67e8f9; font-size: 0.52rem;"></i> ${playtomicLevel} <small style="font-weight: 900; font-size: 0.46rem; letter-spacing: 0.3px; background: rgba(255,255,255,0.22); padding: 0.5px 3px; border-radius: 3px;">PLAYTOMIC</small>
                                </span>
                                ` : `
                                <span style="background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; font-weight: 950; font-size: 0.62rem; padding: 1px 5px; border-radius: 4px;">${level} <small style="font-weight: 800;">LVL</small></span>
                                `}
                                <span style="background: #f1f5f9; color: #334155; font-size: 0.56rem; font-weight: 800; padding: 1px 5px; border-radius: 4px; border: 1px solid #e2e8f0;">${posIcon}</span>
                                ${teams.length > 0 ? `<span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; font-size: 0.5rem; font-weight: 900; padding: 1px 4px; border-radius: 4px;">${teams[0].toUpperCase()}</span>` : ''}
                            </div>
                        </div>
                        <!-- Actions & Badge -->
                        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0;">
                            <div style="display: flex; align-items: center; gap: 3px;">
                                ${isPlaytomic ? `<span style="background: linear-gradient(135deg, #00C6FF, #0072FF); color: #ffffff; font-size: 0.46rem; font-weight: 1000; padding: 1px 5px; border-radius: 4px; letter-spacing: 0.3px; box-shadow: 0 1px 2px rgba(0,114,255,0.2);">🎾 OFICIAL</span>` : ''}
                                <div style="background: ${badgeColor}; color: #ffffff; font-size: 0.48rem; font-weight: 1000; padding: 1px 6px; border-radius: 4px; letter-spacing: 0.4px;">${badgeText}</div>
                            </div>
                            <div style="display: flex; align-items: center; gap: 4px;">
                                ${!isMe ? (isPlaytomic ? `
                                <button onclick="event.stopPropagation(); window.openPlaytomicInfoModal('${pid}')" 
                                        style="background: linear-gradient(135deg, #00C6FF, #0072FF); border: 1px solid #00C6FF; color: #ffffff; font-size: 0.55rem; font-weight: 950; padding: 2px 7px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 3px; transition: all 0.2s; box-shadow: 0 1px 4px rgba(0,198,255,0.3);"
                                        title="Plaza Oficial Playtomic • 12.48 € Pagada">
                                    <i class="fas fa-check-circle" style="font-size: 0.54rem;"></i> PLAYTOMIC
                                </button>
                                ` : `
                                <button onclick="event.stopPropagation(); window.openDirectChatWithPlayer('${pid}')" 
                                        style="background: #0284c7; border: 1px solid #0284c7; color: #ffffff; font-size: 0.55rem; font-weight: 950; padding: 2px 6px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 3px; transition: all 0.2s; box-shadow: 0 1px 3px rgba(2,132,199,0.2);"
                                        onmouseover="this.style.background='#0369a1';"
                                        onmouseout="this.style.background='#0284c7';"
                                        title="Abrir chat privado con ${displayName}">
                                    <i class="fas fa-comment-dots" style="font-size: 0.54rem;"></i> CHAT
                                </button>
                                `) : ''}
                                <button onclick="event.stopPropagation(); window.cotillearJugador('${pid}')" 
                                        style="background: #f8fafc; border: 1px solid #cbd5e1; color: #0284c7; font-size: 0.55rem; font-weight: 950; padding: 2px 6px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 3px; transition: all 0.2s;"
                                        onmouseover="this.style.background='#0284c7'; this.style.color='#ffffff'; this.style.borderColor='#0284c7';"
                                        onmouseout="this.style.background='#f8fafc'; this.style.color='#0284c7'; this.style.borderColor='#cbd5e1';">
                                    <i class="fas fa-eye" style="font-size: 0.54rem;"></i> COTILLEAR
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            };

            // 🧬 QUÍMICA DE PAREJA & TARJETAS DE ROSTER (COMPACTAS & MODERNAS)
            const cardsHtml = finalGroups.map((group, idx) => {
                if (group.type === 'pair') {
                    const p1Name = (group.p1 && group.p1.name) || 'Jugador 1';
                    const p2Name = (group.p2 && group.p2.name) || 'Jugador 2';
                    const pNames = `${p1Name} ${p2Name}`.replace(/"/g, '&quot;');
                    const pLevels = `${(group.p1 && group.p1.level) || '3.5'} ${(group.p2 && group.p2.level) || '3.5'}`;

                    const getPos = (p) => {
                        if (!p) return 'Drive';
                        if (typeof p.position === 'string' && p.position.trim()) return p.position.trim();
                        const lvlNum = parseFloat(String((p && p.level) || 3.5).replace(',', '.')) || 3.5;
                        return lvlNum > 3.6 ? 'Revés' : 'Drive';
                    };
                    const pos1 = getPos(group.p1).toLowerCase();
                    const pos2 = getPos(group.p2).toLowerCase();
                    const isRev1 = pos1.includes('rev');
                    const isRev2 = pos2.includes('rev');
                    const isDri1 = pos1.includes('dri');
                    const isDri2 = pos2.includes('dri');

                    let synergyScore = 88;
                    let synergyBadge = '⚡ 88% QUÍMICA';
                    let synergyColor = '#0284c7';

                    if ((isRev1 && isDri2) || (isDri1 && isRev2)) {
                        synergyScore = 98;
                        synergyBadge = '⚡ 98% PERFECTA';
                        synergyColor = '#16a34a';
                    } else if (isDri1 && isDri2) {
                        synergyScore = 75;
                        synergyBadge = '⚠️ 75% DOBLE DRIVE';
                        synergyColor = '#ea580c';
                    } else if (isRev1 && isRev2) {
                        synergyScore = 78;
                        synergyBadge = '⚠️ 78% DOBLE REVÉS';
                        synergyColor = '#e11d48';
                    }

                    return `
                    <div class="battle-ready-item neon-pair-card" data-filter-type="pair" data-player-names="${pNames}" data-player-levels="${pLevels}" style="
                        background: #ffffff;
                        border: 1px solid #e2e8f0;
                        border-left: 3.5px solid #0284c7;
                        border-radius: 14px;
                        padding: 4px;
                        position: relative;
                        overflow: hidden;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.03);
                        margin-bottom: 8px;
                        transition: transform 0.15s, box-shadow 0.15s;
                    " onmouseover="this.style.boxShadow='0 4px 14px rgba(2, 132, 199, 0.12)'; this.style.transform='translateY(-1px)';" onmouseout="this.style.boxShadow='0 2px 8px rgba(0,0,0,0.03)'; this.style.transform='none';">
                        ${(() => {
                            const l1 = parseFloat(String(group.p1?.playtomic_level || group.p1?.level || 3.5).replace(',', '.')) || 3.5;
                            const l2 = parseFloat(String(group.p2?.playtomic_level || group.p2?.level || 3.5).replace(',', '.')) || 3.5;
                            const pairAvg = ((l1 + l2) / 2).toFixed(2);
                            const id1 = String(group.p1?.id || group.p1?.uid || '');
                            const id2 = String(group.p2?.id || group.p2?.uid || '');
                            const fpMatch = Array.isArray(evt.fixed_pairs) ? evt.fixed_pairs.find(fp => {
                                const fp1 = String(fp.player1_id || '');
                                const fp2 = String(fp.player2_id || '');
                                return (fp1 === id1 && fp2 === id2) || (fp1 === id2 && fp2 === id1);
                            }) : null;
                            const pairCourt = group.p1?.court || group.p2?.court || fpMatch?.current_court || null;

                            return `
                            <div style="display: flex; justify-content: space-between; align-items: center; padding: 3px 8px 4px; border-bottom: 1px solid #f1f5f9; gap: 6px; flex-wrap: wrap; background: #fafafa; border-radius: 10px 10px 0 0;">
                                <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                                    <span style="font-size: 0.55rem; font-weight: 1000; color: #0284c7; text-transform: uppercase; letter-spacing: 0.5px;">👥 PAREJA CONFIRMADA</span>
                                    <span style="font-size: 0.54rem; font-weight: 1000; color: #0369a1; background: linear-gradient(135deg, #e0f2fe, #bae6fd); border: 1px solid #7dd3fc; padding: 1.5px 7px; border-radius: 5px; display: inline-flex; align-items: center; gap: 3px; box-shadow: 0 1px 2px rgba(2,132,199,0.12);" title="Nivel medio de la pareja">
                                        <i class="fas fa-chart-line" style="font-size: 0.5rem; color: #0284c7;"></i> MEDIA <b style="font-size: 0.63rem; color: #0c4a6e;">${pairAvg}</b>
                                    </span>
                                    ${pairCourt ? `
                                    <span style="font-size: 0.52rem; font-weight: 1000; color: #15803d; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 1.5px 6px; border-radius: 5px; display: inline-flex; align-items: center; gap: 3px;">
                                        🎾 PISTA <b>${pairCourt}</b>
                                    </span>` : ''}
                                </div>
                                <span style="font-size: 0.52rem; font-weight: 900; color: ${synergyColor}; background: #ffffff; border: 1px solid #e2e8f0; padding: 1px 5px; border-radius: 4px; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">${synergyBadge}</span>
                            </div>
                            `;
                        })()}
                        ${renderNeonPlayer(group.p1, 'J1', '#0284c7')}
                        <div style="height: 1px; background: #f8fafc; margin: 0 8px;"></div>
                        ${renderNeonPlayer(group.p2, 'J2', '#0284c7')}
                    </div>
                    `;
                } else {
                    const p1Name = (group.p1 && group.p1.name) || 'Jugador';
                    const pNames = String(p1Name).replace(/"/g, '&quot;');
                    const pLevels = `${(group.p1 && group.p1.level) || '3.5'}`;
                    const partnerSearchName = group.p1 && group.p1.partner_name ? String(group.p1.partner_name).replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
                    const rawP1Name = (group.p1 && group.p1.name) || 'Jugador';
                    const safeP1NameAttr = rawP1Name.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                    const p1Lvl = (group.p1 && group.p1.level) || '3.5';
                    const p1Pid = (group.p1 && (group.p1.id || group.p1.uid)) || '';
                    const isSingleMe = currentUid && (p1Pid === currentUid);

                    return `
                    <div class="battle-ready-item neon-single-card" data-filter-type="solo" data-player-names="${pNames}" data-player-levels="${pLevels}" style="
                        background: #ffffff;
                        border: 1px solid #fed7aa;
                        border-left: 3.5px solid #f59e0b;
                        border-radius: 14px;
                        padding: 4px;
                        position: relative;
                        overflow: hidden;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.03);
                        margin-bottom: 8px;
                        transition: transform 0.15s, box-shadow 0.15s;
                    " onmouseover="this.style.boxShadow='0 4px 14px rgba(245, 158, 11, 0.12)'; this.style.transform='translateY(-1px)';" onmouseout="this.style.boxShadow='0 2px 8px rgba(0,0,0,0.03)'; this.style.transform='none';">
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 2px 8px 3px; border-bottom: 1px solid #fff7ed;">
                            <span style="font-size: 0.55rem; font-weight: 1000; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px;">🔍 BUSCA PAREJA</span>
                            <span style="font-size: 0.52rem; font-weight: 800; color: #78350f;">#${idx + 1} Individual</span>
                        </div>
                        ${renderNeonPlayer(group.p1, `#${idx + 1}`, '#ca8a04')}
                        
                        <!-- PARTNER PROPOSAL STRIP (COMPACT) -->
                        <div style="padding: 4px 8px; font-size: 0.62rem; color: #854d0e; font-weight: 800; display: flex; align-items: center; justify-content: space-between; border-top: 1px dashed #fde68a; background: #fffbeb; border-radius: 8px; margin: 2px 4px 3px; gap: 6px; flex-wrap: wrap;">
                            <span style="display: flex; align-items: center; gap: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 140px;">
                                <i class="fas fa-search" style="color: #ca8a04; font-size: 0.6rem;"></i> ${partnerSearchName ? `Busca: <b style="color: #0f172a;">${partnerSearchName}</b>` : 'Busca compañero'}
                            </span>
                            <div style="display: flex; align-items: center; gap: 4px; flex-wrap: wrap;">
                                ${!isSingleMe ? `
                                <button onclick="event.stopPropagation(); window.openDirectChatWithPlayer('${p1Pid}')" 
                                        style="background: #0284c7; color:#ffffff; border: none; padding: 3px 8px; border-radius: 6px; cursor: pointer; font-size: 0.55rem; font-weight: 950; box-shadow: 0 1px 4px rgba(2,132,199,0.25); display: inline-flex; align-items: center; gap: 3px; transition: all 0.2s;"
                                        onmouseover="this.style.background='#0369a1';" onmouseout="this.style.background='#0284c7';"
                                        title="Abrir chat privado 1 a 1 con ${safeP1NameAttr}">
                                    <i class="fas fa-comment-dots"></i> CHAT PRIVADO
                                </button>
                                ` : ''}
                                <button onclick="event.stopPropagation(); window.proposePairChallenge('${safeP1NameAttr}', '${p1Lvl}')" 
                                        style="background: #16a34a; color:#ffffff; border: none; padding: 3px 8px; border-radius: 6px; cursor: pointer; font-size: 0.55rem; font-weight: 950; box-shadow: 0 1px 4px rgba(22,163,74,0.2); display: inline-flex; align-items: center; gap: 3px; transition: all 0.2s;"
                                        onmouseover="this.style.background='#15803d';" onmouseout="this.style.background='#16a34a';">
                                    <i class="fab fa-whatsapp"></i> PROPONER PAREJA
                                </button>
                            </div>
                        </div>
                    </div>
                    `;
                }
            }).join('');

            // ⏳ SUPLENTES / RESERVAS CARDS (COMPACTAS & MODERNAS)
            const waitlistCardsHtml = waitlistPlayers.map((player, idx) => {
                const pid = player.id || player.uid;
                const isPlaytomic = Boolean(
                    player.is_playtomic ||
                    player.source === 'playtomic' ||
                    (player.name && player.name.toLowerCase().includes('playtomic')) ||
                    (pid && String(pid).includes('playtomic')) ||
                    (player.playtomic_status === 'confirmed')
                );
                const photo = player.photo_url || player.photoURL || player.picture || 'img/logo_somospadel.png';
                const level = parseFloat(player.level || 3.5).toFixed(2);
                const teams = Array.isArray(player.team_somospadel) ? player.team_somospadel : (player.team_somospadel ? [player.team_somospadel] : []);
                const position = player.position || (level > 3.6 ? 'Revés' : 'Drive');
                const isRev = position.toLowerCase().includes('rev');
                const posIcon = isRev ? '⚡ Revés' : '🛡️ Drive';
                const streak = player.streak || (parseFloat(level) > 3.5 ? 3 : 1);
                const rawName = (player.name || 'Suplente').trim();
                const displayName = rawName.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const pNames = String(displayName).replace(/"/g, '&quot;');
                const pLevels = `${level}`;
                const isMe = currentUid && (pid === currentUid);

                // Formatear hora de espera
                let waitTimeText = '';
                if (player.joinedAt) {
                    try {
                        const d = new Date(player.joinedAt);
                        const h = String(d.getHours()).padStart(2, '0');
                        const m = String(d.getMinutes()).padStart(2, '0');
                        waitTimeText = `Desde ${h}:${m}h`;
                    } catch(e) {}
                }
                if (!waitTimeText) waitTimeText = 'En espera';

                return `
                <div class="battle-ready-item neon-waitlist-card" data-filter-type="waitlist" data-player-names="${pNames}" data-player-levels="${pLevels}" style="
                    background: #ffffff;
                    border: 1px solid #fed7aa;
                    border-left: 3.5px solid #ea580c;
                    border-radius: 14px;
                    padding: 4px;
                    position: relative;
                    overflow: hidden;
                    box-shadow: 0 2px 8px rgba(234, 88, 12, 0.04);
                    margin-bottom: 8px;
                    transition: transform 0.15s, box-shadow 0.15s;
                " onmouseover="this.style.boxShadow='0 4px 14px rgba(234, 88, 12, 0.12)'; this.style.transform='translateY(-1px)';" onmouseout="this.style.boxShadow='0 2px 8px rgba(234, 88, 12, 0.04)'; this.style.transform='none';">
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 2px 8px 3px; border-bottom: 1px solid #ffedd5;">
                        <span style="font-size: 0.55rem; font-weight: 1000; color: #ea580c; text-transform: uppercase; letter-spacing: 0.5px;">⏳ RESERVA #${idx + 1}${player.isPendingConfirm ? ' · CONFIRMANDO' : ''}</span>
                        <span style="font-size: 0.52rem; font-weight: 800; color: #9a3412;"><i class="far fa-clock"></i> ${waitTimeText}</span>
                    </div>

                    <div class="player-roster-row" onclick="event.stopPropagation(); window.cotillearJugador('${pid}')" title="Toca para cotillear perfil" style="display: flex; align-items: center; gap: 9px; padding: 6px 8px; position: relative; border-radius: 10px; cursor: pointer; transition: background 0.15s ease;">
                        <!-- Avatar -->
                        <div style="position: relative; flex-shrink: 0;">
                            <div style="width: 38px; height: 38px; border-radius: 10px; background: url('${photo}') center/cover; border: 2px solid #ea580c; box-shadow: 0 1px 4px rgba(0,0,0,0.06);"></div>
                            <span style="position: absolute; bottom: -3px; right: -3px; background: #0f172a; color: #f59e0b; font-size: 0.5rem; font-weight: 950; padding: 1px 3px; border-radius: 4px; border: 1px solid #e2e8f0;">🔥${streak}W</span>
                        </div>
                        <!-- Info -->
                        <div style="flex: 1; min-width: 0;">
                            <div style="display: flex; align-items: center; gap: 5px;">
                                <span style="font-weight: 950; font-size: 0.84rem; color: #0f172a; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.2px;">${displayName}</span>
                                ${isMe ? `<span style="background: #ea580c; color: #ffffff; font-size: 0.5rem; font-weight: 1000; padding: 1px 4px; border-radius: 4px;">TÚ</span>` : ''}
                            </div>
                            <div style="display: flex; align-items: center; gap: 4px; margin-top: 2px; flex-wrap: wrap;">
                                <span style="background: #fff7ed; color: #c2410c; border: 1px solid #ffedd5; font-weight: 950; font-size: 0.62rem; padding: 1px 5px; border-radius: 4px;">${level} <small style="font-weight: 800;">LVL</small></span>
                                <span style="background: #f1f5f9; color: #334155; font-size: 0.56rem; font-weight: 800; padding: 1px 5px; border-radius: 4px; border: 1px solid #e2e8f0;">${posIcon}</span>
                                ${teams.length > 0 ? `<span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; font-size: 0.5rem; font-weight: 900; padding: 1px 4px; border-radius: 4px;">${teams[0].toUpperCase()}</span>` : ''}
                            </div>
                        </div>
                        <!-- Cotillear Button -->
                        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0;">
                            <div style="background: #ea580c; color: #ffffff; font-size: 0.48rem; font-weight: 1000; padding: 1px 6px; border-radius: 4px; letter-spacing: 0.4px;">SUPLENTE</div>
                            <div style="display: flex; align-items: center; gap: 4px;">
                                ${!isMe ? (isPlaytomic ? `
                                <button onclick="event.stopPropagation(); window.openPlaytomicInfoModal('${pid}')" 
                                        style="background: linear-gradient(135deg, #00C6FF, #0072FF); border: 1px solid #00C6FF; color: #ffffff; font-size: 0.55rem; font-weight: 950; padding: 2px 7px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 3px; transition: all 0.2s; box-shadow: 0 1px 4px rgba(0,198,255,0.3);"
                                        title="Plaza Oficial Playtomic • 12.48 € Pagada">
                                    <i class="fas fa-check-circle" style="font-size: 0.54rem;"></i> PLAYTOMIC
                                </button>
                                ` : `
                                <button onclick="event.stopPropagation(); window.openDirectChatWithPlayer('${pid}')" 
                                        style="background: #0284c7; border: 1px solid #0284c7; color: #ffffff; font-size: 0.55rem; font-weight: 950; padding: 2px 6px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 3px; transition: all 0.2s; box-shadow: 0 1px 3px rgba(2,132,199,0.2);"
                                        onmouseover="this.style.background='#0369a1';"
                                        onmouseout="this.style.background='#0284c7';"
                                        title="Abrir chat privado con ${displayName}">
                                    <i class="fas fa-comment-dots" style="font-size: 0.54rem;"></i> CHAT
                                </button>
                                `) : ''}
                                <button onclick="event.stopPropagation(); window.cotillearJugador('${pid}')" 
                                        style="background: #fff7ed; border: 1px solid #fdba74; color: #c2410c; font-size: 0.55rem; font-weight: 950; padding: 2px 6px; border-radius: 5px; cursor: pointer; display: flex; align-items: center; gap: 3px; transition: all 0.2s;"
                                        onmouseover="this.style.background='#ea580c'; this.style.color='#ffffff'; this.style.borderColor='#ea580c';"
                                        onmouseout="this.style.background='#fff7ed'; this.style.color='#c2410c'; this.style.borderColor='#fdba74';">
                                    <i class="fas fa-eye" style="font-size: 0.54rem;"></i> COTILLEAR
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                `;
            }).join('');

            // Vacant Slot Cards (COMPACTAS)
            const safeEventId = String(evt.id || id || '').replace(/'/g, "\\'");
            const resolvedEventType = (type === 'entreno' || evt.type === 'entreno' || (this.state.entrenos || []).some(e => e && e.id === (evt.id || id)))
                ? 'entreno'
                : (type || evt.type || 'americana');
            const safeEventType = String(resolvedEventType).replace(/'/g, "\\'");

            let vacantSlotsHtml = '';
            for (let i = 0; i < slotsLeft; i++) {
                const slotNum = totalPlayers + i + 1;
                vacantSlotsHtml += `
                    <div class="battle-ready-item vacant-slot-card" data-filter-type="vacant" data-player-names="libre disponible vacante plaza" data-player-levels="" onclick="if(window.closeBattleReadyModal) window.closeBattleReadyModal(); else { const m = document.getElementById('inscritos-modal'); if(m) m.style.display = 'none'; } if(window.EventsController) window.EventsController.joinEvent('${safeEventId}', '${safeEventType}');" style="
                        background: #f0fdf4;
                        border: 1.5px dashed #22c55e;
                        border-radius: 14px;
                        padding: 7px 10px;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        cursor: pointer;
                        transition: all 0.15s ease;
                        position: relative;
                        overflow: hidden;
                        margin-bottom: 8px;
                        box-shadow: 0 1px 4px rgba(34, 197, 94, 0.04);
                    " onmouseover="this.style.background='#dcfce7'; this.style.borderColor='#16a34a'; this.style.transform='translateY(-1px)';" onmouseout="this.style.background='#f0fdf4'; this.style.borderColor='#22c55e'; this.style.transform='none';">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <div style="width: 32px; height: 32px; border-radius: 8px; background: #ffffff; border: 1.5px dashed #16a34a; display: flex; align-items: center; justify-content: center; color: #16a34a; font-size: 0.85rem; flex-shrink: 0;">
                                <i class="fas fa-plus"></i>
                            </div>
                            <div>
                                <div style="font-weight: 950; font-size: 0.8rem; color: #0f172a; letter-spacing: 0.2px;">PLAZA LIBRE #${slotNum}</div>
                                <div style="font-size: 0.6rem; color: #15803d; font-weight: 800;">Toca para apuntarte</div>
                            </div>
                        </div>
                        <div style="background: #16a34a; color: #ffffff; font-size: 0.58rem; font-weight: 1000; padding: 4px 8px; border-radius: 6px; letter-spacing: 0.4px; white-space: nowrap;">
                            ¡APUNTARME!
                        </div>
                    </div>
                `;
            }

            // 🏟️ PREMIER PADEL COURTS GENERATION (SINCRONIZADO CON RONDA 1 OFICIAL O PREVIA PROVISIONAL)
            const resolveCourtPlayer = (pid, rawName, defaultPos) => {
                let p = null;
                const sId = pid ? String(pid).trim() : '';
                if (sId && window._currentInscritosPlayersMap && window._currentInscritosPlayersMap[sId]) {
                    p = window._currentInscritosPlayersMap[sId];
                } else if (sId) {
                    p = dbPlayers.find(pl => String(pl.id || pl.uid) === sId) ||
                        waitlistPlayers.find(pl => String(pl.id || pl.uid) === sId);
                }
                if (!p && rawName) {
                    const cleanName = String(rawName).trim().toUpperCase();
                    p = dbPlayers.find(pl => String(pl.name || '').trim().toUpperCase() === cleanName) ||
                        waitlistPlayers.find(pl => String(pl.name || '').trim().toUpperCase() === cleanName);
                }
                if (p) {
                    return { ...p, position: p.position || defaultPos };
                }
                if (sId || rawName) {
                    return {
                        id: sId || ('temp_' + Math.random().toString(36).substr(2, 6)),
                        uid: sId,
                        name: (rawName || 'Jugador').trim(),
                        level: '3.5',
                        position: defaultPos,
                        photo_url: 'img/logo_somospadel.png'
                    };
                }
                return null;
            };

            const provisionalCourtsCount = Math.max(1, Math.ceil(Math.max(totalPlayers + slotsLeft, maxPlayers) / 4));
            const totalCourtsNeeded = hasOfficialRound1 ? Math.max(round1Matches.length, 1) : provisionalCourtsCount;

            const assignedPlayerSlots = [];
            finalGroups.filter(g => g.type === 'pair').forEach(pairGroup => {
                assignedPlayerSlots.push({ player: pairGroup.p1, isPair: true, pairPartner: pairGroup.p2 });
                assignedPlayerSlots.push({ player: pairGroup.p2, isPair: true, pairPartner: pairGroup.p1 });
            });
            finalGroups.filter(g => g.type !== 'pair').forEach(soloGroup => {
                assignedPlayerSlots.push({ player: soloGroup.p1, isPair: false });
            });

            const renderCourtPlayerSlot = (slot, defaultPos, slotIndex) => {
                if (slot && slot.player) {
                    const p = slot.player;
                    const pid = p.id || p.uid;
                    const photo = p.photo_url || p.photoURL || 'img/logo_somospadel.png';
                    const rawName = (p.name || 'Jugador').trim();
                    const displayName = rawName.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                    const level = parseFloat(p.level || 3.5).toFixed(2);
                    const position = p.position || defaultPos;
                    const posLabel = position.toLowerCase().includes('rev') ? '⚡ Revés' : '🛡️ Drive';

                    return `
                        <div class="court-player-slot filled" onclick="event.stopPropagation(); window.cotillearJugador('${pid}')" title="Toca para cotillear perfil" style="
                            background: rgba(15, 23, 42, 0.9);
                            backdrop-filter: blur(6px);
                            border: 1px solid rgba(255,255,255,0.22);
                            border-radius: 10px;
                            padding: 6px 7px;
                            display: flex;
                            align-items: center;
                            gap: 7px;
                            cursor: pointer;
                            box-shadow: 0 3px 8px rgba(0,0,0,0.3);
                            transition: transform 0.15s, background 0.15s;
                            min-width: 0;
                            overflow: hidden;
                            box-sizing: border-box;
                        " onmouseover="this.style.transform='scale(1.02)'; this.style.background='rgba(15,23,42,1)';" onmouseout="this.style.transform='scale(1)'; this.style.background='rgba(15,23,42,0.9)';">
                            <div style="width: 30px; height: 30px; border-radius: 8px; background: url('${photo}') center/cover; border: 1.5px solid #38bdf8; flex-shrink: 0;"></div>
                            <div style="min-width: 0; flex: 1; overflow: hidden;">
                                <div style="font-size: 0.70rem; font-weight: 950; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: uppercase; display: block; max-width: 100%;">${displayName}</div>
                                <div style="display: flex; align-items: center; gap: 4px; margin-top: 2px;">
                                    <span style="background: #10b981; color: #ffffff; font-size: 0.54rem; font-weight: 950; padding: 0 4px; border-radius: 4px; flex-shrink: 0;">${level}</span>
                                    <span style="color: rgba(255,255,255,0.75); font-size: 0.52rem; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${posLabel}</span>
                                </div>
                            </div>
                        </div>
                    `;
                } else {
                    return `
                        <div class="court-player-slot vacant" onclick="if(window.closeBattleReadyModal) window.closeBattleReadyModal(); else { const m = document.getElementById('inscritos-modal'); if(m) m.style.display = 'none'; } if(window.EventsController) window.EventsController.joinEvent('${safeEventId}', '${safeEventType}');" style="
                            background: rgba(255, 255, 255, 0.12);
                            border: 1.5px dashed rgba(255, 255, 255, 0.55);
                            border-radius: 10px;
                            padding: 7px 8px;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 6px;
                            cursor: pointer;
                            color: #ffffff;
                            font-size: 0.66rem;
                            font-weight: 900;
                            transition: all 0.15s;
                            min-width: 0;
                            overflow: hidden;
                            box-sizing: border-box;
                        " onmouseover="this.style.background='rgba(34,197,94,0.3)'; this.style.borderColor='#4ade80';" onmouseout="this.style.background='rgba(255,255,255,0.12)'; this.style.borderColor='rgba(255,255,255,0.55)';">
                            <i class="fas fa-plus-circle" style="color: #4ade80; font-size: 0.8rem; flex-shrink: 0;"></i>
                            <span style="letter-spacing: 0.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Plaza Libre</span>
                        </div>
                    `;
                }
            };

            const structuredCourtsList = [];
            let courtsHtml = '';
            for (let c = 0; c < totalCourtsNeeded; c++) {
                const courtNum = c + 1;
                let s1 = null, s2 = null, s3 = null, s4 = null;

                if (hasOfficialRound1) {
                    const m = round1Matches.find(match => parseInt(match.court || 0) === courtNum) || round1Matches[c] || null;
                    if (m) {
                        const idA1 = (m.team_a_ids && m.team_a_ids[0]) || m.player_a1_id || m.p1_a_id;
                        const nameA1 = (m.team_a_names && m.team_a_names[0]) || m.player_a1_name || (Array.isArray(m.team_a) ? m.team_a[0] : (typeof m.team_a === 'string' ? m.team_a.split('/')[0] : null));
                        const idA2 = (m.team_a_ids && m.team_a_ids[1]) || m.player_a2_id || m.p2_a_id;
                        const nameA2 = (m.team_a_names && m.team_a_names[1]) || m.player_a2_name || (Array.isArray(m.team_a) ? m.team_a[1] : (typeof m.team_a === 'string' ? m.team_a.split('/')[1] : null));

                        const idB1 = (m.team_b_ids && m.team_b_ids[0]) || m.player_b1_id || m.p1_b_id;
                        const nameB1 = (m.team_b_names && m.team_b_names[0]) || m.player_b1_name || (Array.isArray(m.team_b) ? m.team_b[0] : (typeof m.team_b === 'string' ? m.team_b.split('/')[0] : null));
                        const idB2 = (m.team_b_ids && m.team_b_ids[1]) || m.player_b2_id || m.p2_b_id;
                        const nameB2 = (m.team_b_names && m.team_b_names[1]) || m.player_b2_name || (Array.isArray(m.team_b) ? m.team_b[1] : (typeof m.team_b === 'string' ? m.team_b.split('/')[1] : null));

                        const pA1 = resolveCourtPlayer(idA1, nameA1, '⚡ Revés');
                        const pA2 = resolveCourtPlayer(idA2, nameA2, '🛡️ Drive');
                        const pB1 = resolveCourtPlayer(idB1, nameB1, '⚡ Revés');
                        const pB2 = resolveCourtPlayer(idB2, nameB2, '🛡️ Drive');

                        s1 = pA1 ? { player: pA1, isPair: true, pairPartner: pA2 } : null;
                        s2 = pA2 ? { player: pA2, isPair: true, pairPartner: pA1 } : null;
                        s3 = pB1 ? { player: pB1, isPair: true, pairPartner: pB2 } : null;
                        s4 = pB2 ? { player: pB2, isPair: true, pairPartner: pB1 } : null;
                    }
                }

                // Fallback a asignación provisional si no hay match oficial para esta pista
                if (!s1 && !s2 && !s3 && !s4) {
                    s1 = assignedPlayerSlots[c * 4 + 0] || null;
                    s2 = assignedPlayerSlots[c * 4 + 1] || null;
                    s3 = assignedPlayerSlots[c * 4 + 2] || null;
                    s4 = assignedPlayerSlots[c * 4 + 3] || null;
                }

                const courtPlayers = [s1, s2, s3, s4].filter(s => s && s.player).map(s => s.player);
                const courtPlayerNames = courtPlayers.map(p => p.name || '').join(' ').replace(/"/g, '&quot;');
                const courtAvgLvl = courtPlayers.length > 0 
                    ? (courtPlayers.reduce((acc, p) => acc + parseFloat(p.level || 3.5), 0) / courtPlayers.length).toFixed(2)
                    : avgLevel;

                structuredCourtsList.push({
                    courtNum,
                    avgLvl: courtAvgLvl,
                    teamA: [s1 ? s1.player : null, s2 ? s2.player : null],
                    teamB: [s3 ? s3.player : null, s4 ? s4.player : null]
                });

                courtsHtml += `
                    <div class="battle-court-card" data-player-names="${courtPlayerNames}" style="
                        background: #ffffff;
                        border: 1.5px solid #cbd5e1;
                        border-radius: 18px;
                        padding: 12px;
                        box-shadow: 0 4px 16px rgba(0,0,0,0.04);
                        box-sizing: border-box;
                    ">
                        <!-- Court Header -->
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding: 0 2px;">
                            <div style="display: flex; align-items: center; gap: 6px;">
                                <span style="background: #0f172a; color: #38bdf8; font-weight: 1000; font-size: 0.70rem; padding: 3px 8px; border-radius: 7px; letter-spacing: 0.5px;">
                                    🎾 PISTA ${courtNum}
                                </span>
                                ${hasOfficialRound1 ? `
                                    <span style="background: #10b981; color: #ffffff; font-size: 0.52rem; font-weight: 1000; padding: 2px 6px; border-radius: 5px; letter-spacing: 0.4px;">
                                        ⚡ OFICIAL R1
                                    </span>
                                ` : `
                                    <span style="background: #fff7ed; color: #c2410c; border: 1px solid #fdba74; font-size: 0.52rem; font-weight: 950; padding: 1px 5px; border-radius: 5px;">
                                        🕒 PROVISIONAL
                                    </span>
                                `}
                                <span style="font-size: 0.62rem; color: #64748b; font-weight: 800;">CÉSPED PREMIER</span>
                            </div>
                            <div style="font-size: 0.60rem; color: #0284c7; font-weight: 950; background: #f0f9ff; border: 1px solid #bae6fd; padding: 2px 7px; border-radius: 6px;">
                                NIVEL: ${courtAvgLvl} LVL
                            </div>
                        </div>

                        <!-- Court Simulation Box -->
                        <div style="
                            background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%);
                            border: 2px solid #ffffff;
                            border-radius: 14px;
                            position: relative;
                            padding: 10px 8px;
                            box-shadow: inset 0 0 20px rgba(0,0,0,0.25);
                            box-sizing: border-box;
                        ">
                            <!-- Center Net Divider Line -->
                            <div style="position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; background: rgba(255,255,255,0.7); transform: translateX(-50%); z-index: 1;"></div>
                            
                            <!-- Center Net Pill -->
                            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #0f172a; color: #38bdf8; border: 1.5px solid #38bdf8; font-size: 0.50rem; font-weight: 1000; padding: 2px 6px; border-radius: 6px; z-index: 5; letter-spacing: 1px; box-shadow: 0 2px 8px rgba(0,0,0,0.4);">
                                RED 🎾
                            </div>

                            <!-- 2 Teams Grid -->
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; position: relative; z-index: 2;">
                                <!-- Team Left (Team A) -->
                                <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0; overflow: hidden;">
                                    <div style="font-size: 0.54rem; font-weight: 1000; color: rgba(255,255,255,0.9); text-transform: uppercase; letter-spacing: 0.5px;">PAREJA A</div>
                                    ${renderCourtPlayerSlot(s1, '⚡ Revés', 1)}
                                    ${renderCourtPlayerSlot(s2, '🛡️ Drive', 2)}
                                </div>

                                <!-- Team Right (Team B) -->
                                <div style="display: flex; flex-direction: column; gap: 6px; min-width: 0; overflow: hidden;">
                                    <div style="font-size: 0.54rem; font-weight: 1000; color: rgba(255,255,255,0.9); text-transform: uppercase; letter-spacing: 0.5px; text-align: right;">PAREJA B</div>
                                    ${renderCourtPlayerSlot(s3, '⚡ Revés', 3)}
                                    ${renderCourtPlayerSlot(s4, '🛡️ Drive', 4)}
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }

            // 🎾 COMPARTIR CRUCES POR WHATSAPP (OPCIÓN 1: FORMATO TEXTO)
            window.shareCourtsWhatsAppText = function() {
                const eventName = (evt.name || (isEntrenoModal ? 'Entreno SomosPadel' : 'Torneo Americano')).toUpperCase();
                const eventDate = evt.date || new Date().toISOString().split('T')[0];
                const eventTime = eventFormattedTime || (evt.time || '18:00');
                const badgeRonda = hasOfficialRound1 ? 'CRUCES RONDA 1' : 'CRUCES RONDA 1 (Previa Provisional)';

                let text = `🎾 *SOMOSPADEL BCN • ${badgeRonda}* 🎾\n`;
                text += `🏆 *${eventName}*\n`;
                text += `📅 ${eventDate} | 🕒 ${eventTime} | 📍 ${eventLocation}\n`;
                if (waitlistPlayers.length > 0) {
                    text += `⏳ *SUPLENTES / LISTA DE ESPERA (${waitlistPlayers.length}):*\n`;
                    waitlistPlayers.forEach((p, idx) => {
                        text += `R${idx + 1}. *${p.name || 'Suplente'}* (LVL ${parseFloat(p.level || 3.5).toFixed(2)})${p.isPendingConfirm ? ' · _(Confirmando plaza)_' : ''}\n`;
                    });
                    text += `\n`;
                }

                text += `----------------------------------\n`;

                structuredCourtsList.forEach(c => {
                    const pA1 = c.teamA[0] ? `*${c.teamA[0].name}* (LVL ${parseFloat(c.teamA[0].level || 3.5).toFixed(1)})` : '_Plaza Libre_';
                    const pA2 = c.teamA[1] ? `*${c.teamA[1].name}* (LVL ${parseFloat(c.teamA[1].level || 3.5).toFixed(1)})` : '_Plaza Libre_';
                    const pB1 = c.teamB[0] ? `*${c.teamB[0].name}* (LVL ${parseFloat(c.teamB[0].level || 3.5).toFixed(1)})` : '_Plaza Libre_';
                    const pB2 = c.teamB[1] ? `*${c.teamB[1].name}* (LVL ${parseFloat(c.teamB[1].level || 3.5).toFixed(1)})` : '_Plaza Libre_';

                    text += `🎾 *PISTA ${c.courtNum}* (Nivel Medio: ${c.avgLvl} LVL)\n`;
                    text += `🔵 *Pareja A:* ${pA1} & ${pA2}\n`;
                    text += `⚔️ *VS*\n`;
                    text += `🔴 *Pareja B:* ${pB1} & ${pB2}\n\n`;
                });

                if (waitlistPlayers.length > 0) {
                    text += `⏳ *SUPLENTES / LISTA DE ESPERA (${waitlistPlayers.length}):*\n`;
                    waitlistPlayers.forEach((p, idx) => {
                        text += `R${idx + 1}. *${p.name || 'Suplente'}* (LVL ${parseFloat(p.level || 3.5).toFixed(2)})${p.isPendingConfirm ? ' · _(Confirmando plaza)_' : ''}\n`;
                    });
                    text += `\n`;
                }

                text += `----------------------------------\n`;
                text += `📲 Sigue los marcadores y clasificación en directo en la app:\n`;
                text += `https://somospadel.com\n`;
                text += `🔥 ¡Mucho pádel y a darlo todo!`;

                if (navigator.share) {
                    navigator.share({
                        title: `Cruces Ronda 1 - ${eventName}`,
                        text: text
                    }).catch(() => {});
                } else if (navigator.clipboard) {
                    navigator.clipboard.writeText(text).then(() => {
                        alert('¡Cruces de pistas copiados al portapapeles! Ya puedes pegarlos en WhatsApp 🚀');
                    }).catch(() => {
                        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                    });
                } else {
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                }
            };

            // 📸 COMPARTIR CRUCES POR WHATSAPP (OPCIÓN 2: FORMATO IMAGEN VISUAL HD RECTANGULAR DE ALTA DEFINICIÓN)
            window.shareCourtsWhatsAppImage = async function() {
                const btnIds = ['btn-share-courts-img-header', 'battle-courts-img-btn'];
                const btns = btnIds.map(id => document.getElementById(id)).filter(Boolean);
                const origContents = btns.map(b => b.innerHTML);

                btns.forEach(b => {
                    b.innerHTML = '<i class="fas fa-spinner fa-spin"></i> GENERANDO IMAGEN HD...';
                    b.style.opacity = '0.75';
                    b.disabled = true;
                });

                let exportPoster = null;

                try {
                    // Asegurar html2canvas si no está cargado
                    if (typeof window.html2canvas === 'undefined') {
                        await new Promise((resolve, reject) => {
                            const s = document.createElement('script');
                            s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
                            s.onload = resolve;
                            s.onerror = () => reject(new Error('No se pudo cargar la librería html2canvas'));
                            document.head.appendChild(s);
                        });
                    }

                    const captureArea = document.getElementById('battle-courts-capture-area');
                    if (!captureArea && structuredCourtsList.length === 0) {
                        throw new Error('No se encontró el contenedor de pistas para capturar.');
                    }

                    window.playBattleAudio?.('tick');

                    // =========================================================================
                    // 🌟 CREACIÓN DEL PÓSTER OFF-SCREEN DEDICADO DE ALTA RESOLUCIÓN (1180px)
                    // Disposición rectangular equilibrada (2 columnas) para máxima legibilidad
                    // =========================================================================
                    const exportWidth = 1180;
                    exportPoster = document.createElement('div');
                    exportPoster.id = 'battle-courts-export-poster';
                    exportPoster.style.cssText = `
                        position: fixed;
                        left: -9999px;
                        top: 0;
                        width: ${exportWidth}px;
                        background: #ffffff;
                        padding: 28px 32px;
                        box-sizing: border-box;
                        font-family: 'Montserrat', system-ui, -apple-system, sans-serif;
                        color: #0f172a;
                        z-index: -9999;
                    `;

                    // Helper para renderizar slots en el póster HD sin recortes
                    const renderPosterPlayerSlot = (p, defaultPos) => {
                        if (p) {
                            const photo = p.photo_url || p.photoURL || 'img/logo_somospadel.png';
                            const rawName = (p.name || 'Jugador').trim();
                            const displayName = rawName.replace(/</g, '&lt;').replace(/>/g, '&gt;');
                            const level = parseFloat(p.level || 3.5).toFixed(2);
                            const position = p.position || defaultPos;
                            const posLabel = position.toLowerCase().includes('rev') ? '⚡ Revés' : '🛡️ Drive';

                            return `
                                <div style="
                                    background: rgba(15, 23, 42, 0.94);
                                    border: 1.5px solid rgba(255,255,255,0.24);
                                    border-radius: 12px;
                                    padding: 8px 12px;
                                    display: flex;
                                    align-items: center;
                                    gap: 10px;
                                    box-shadow: 0 4px 10px rgba(0,0,0,0.3);
                                    box-sizing: border-box;
                                    min-width: 0;
                                ">
                                    <div style="width: 38px; height: 38px; border-radius: 10px; background: url('${photo}') center/cover; border: 2px solid #38bdf8; flex-shrink: 0;"></div>
                                    <div style="min-width: 0; flex: 1; overflow: hidden;">
                                        <div style="font-size: 0.82rem; font-weight: 1000; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: uppercase; letter-spacing: 0.3px;">
                                            ${displayName}
                                        </div>
                                        <div style="display: flex; align-items: center; gap: 6px; margin-top: 3px;">
                                            <span style="background: #10b981; color: #ffffff; font-size: 0.62rem; font-weight: 1000; padding: 1px 6px; border-radius: 4px; flex-shrink: 0;">${level} LVL</span>
                                            <span style="color: rgba(255,255,255,0.85); font-size: 0.60rem; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${posLabel}</span>
                                        </div>
                                    </div>
                                </div>
                            `;
                        } else {
                            return `
                                <div style="
                                    background: rgba(255, 255, 255, 0.14);
                                    border: 2px dashed rgba(255, 255, 255, 0.6);
                                    border-radius: 12px;
                                    padding: 11px 12px;
                                    display: flex;
                                    align-items: center;
                                    justify-content: center;
                                    gap: 8px;
                                    color: #ffffff;
                                    font-size: 0.78rem;
                                    font-weight: 950;
                                    box-sizing: border-box;
                                    min-width: 0;
                                ">
                                    <span style="color: #4ade80; font-size: 0.95rem;">➕</span>
                                    <span style="letter-spacing: 0.4px;">Plaza Libre</span>
                                </div>
                            `;
                        }
                    };

                    // Tarjetas de pistas formateadas en el póster
                    const posterCardsHtml = structuredCourtsList.map((c, idx) => {
                        const isOddLast = (structuredCourtsList.length % 2 !== 0) && (idx === structuredCourtsList.length - 1);
                        const gridSpanStyle = isOddLast ? 'grid-column: span 2; max-width: 550px; justify-self: center; width: 100%;' : '';

                        return `
                            <div style="
                                background: #ffffff;
                                border: 2px solid #cbd5e1;
                                border-radius: 16px;
                                padding: 14px;
                                box-shadow: 0 4px 16px rgba(0,0,0,0.05);
                                box-sizing: border-box;
                                ${gridSpanStyle}
                            ">
                                <!-- Court Header -->
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding: 0 2px;">
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        <span style="background: #0f172a; color: #38bdf8; font-weight: 1000; font-size: 0.76rem; padding: 4px 10px; border-radius: 8px; letter-spacing: 0.5px;">
                                            🎾 PISTA ${c.courtNum}
                                        </span>
                                        ${hasOfficialRound1 ? `
                                            <span style="background: #10b981; color: #ffffff; font-size: 0.60rem; font-weight: 1000; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.4px;">
                                                ⚡ OFICIAL R1
                                            </span>
                                        ` : `
                                            <span style="background: #fff7ed; color: #c2410c; border: 1px solid #fdba74; font-size: 0.60rem; font-weight: 950; padding: 2px 7px; border-radius: 6px;">
                                                🕒 PROVISIONAL
                                            </span>
                                        `}
                                        <span style="font-size: 0.68rem; color: #64748b; font-weight: 800;">CÉSPED PREMIER AZUL</span>
                                    </div>
                                    <div style="font-size: 0.68rem; color: #0284c7; font-weight: 950; background: #f0f9ff; border: 1px solid #bae6fd; padding: 3px 9px; border-radius: 6px;">
                                        NIVEL MEDIO: ${c.avgLvl} LVL
                                    </div>
                                </div>

                                <!-- Court Simulation Box (Proporción reglamentaria césped de pádel) -->
                                <div style="
                                    background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%);
                                    border: 2px solid #ffffff;
                                    border-radius: 14px;
                                    position: relative;
                                    padding: 12px 14px;
                                    box-shadow: inset 0 0 24px rgba(0,0,0,0.25);
                                    box-sizing: border-box;
                                ">
                                    <!-- Center Net Divider Line -->
                                    <div style="position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; background: rgba(255,255,255,0.7); transform: translateX(-50%); z-index: 1;"></div>
                                    
                                    <!-- Center Net Pill -->
                                    <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #0f172a; color: #38bdf8; border: 1.5px solid #38bdf8; font-size: 0.58rem; font-weight: 1000; padding: 3px 8px; border-radius: 6px; z-index: 5; letter-spacing: 1px; box-shadow: 0 2px 8px rgba(0,0,0,0.4);">
                                        RED 🎾
                                    </div>

                                    <!-- 2 Teams Grid (Espacio holgado de más de 235px por pareja) -->
                                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 18px; position: relative; z-index: 2;">
                                        <!-- Team Left (Team A) -->
                                        <div style="display: flex; flex-direction: column; gap: 8px; min-width: 0; overflow: hidden;">
                                            <div style="font-size: 0.60rem; font-weight: 1000; color: rgba(255,255,255,0.95); text-transform: uppercase; letter-spacing: 0.5px;">PAREJA A</div>
                                            ${renderPosterPlayerSlot(c.teamA[0], '⚡ Revés')}
                                            ${renderPosterPlayerSlot(c.teamA[1], '🛡️ Drive')}
                                        </div>

                                        <!-- Team Right (Team B) -->
                                        <div style="display: flex; flex-direction: column; gap: 8px; min-width: 0; overflow: hidden;">
                                            <div style="font-size: 0.60rem; font-weight: 1000; color: rgba(255,255,255,0.95); text-transform: uppercase; letter-spacing: 0.5px; text-align: right;">PAREJA B</div>
                                            ${renderPosterPlayerSlot(c.teamB[0], '⚡ Revés')}
                                            ${renderPosterPlayerSlot(c.teamB[1], '🛡️ Drive')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('');

                    // Cabecera deportiva de gala
                    const posterHeaderHtml = `
                        <div style="background: #0f172a; border-radius: 16px; padding: 18px 22px; margin-bottom: 20px; color: #ffffff; display: flex; justify-content: space-between; align-items: center; border-left: 6px solid #38bdf8; box-shadow: 0 6px 18px rgba(0,0,0,0.06);">
                            <div style="flex: 1; min-width: 0;">
                                <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                                    <span style="font-size: 0.74rem; font-weight: 1000; background: #38bdf8; color: #0f172a; padding: 3px 9px; border-radius: 6px; letter-spacing: 0.8px;">SOMOSPADEL BCN</span>
                                    <span style="font-size: 0.74rem; font-weight: 1000; background: ${hasOfficialRound1 ? '#10b981' : '#f59e0b'}; color: #ffffff; padding: 3px 9px; border-radius: 6px; letter-spacing: 0.5px;">
                                        ${hasOfficialRound1 ? '⚡ CRUCES OFICIALES • RONDA 1' : '🕒 PREVIA PROVISIONAL • R1'}
                                    </span>
                                    <span style="font-size: 0.70rem; font-weight: 900; background: rgba(255,255,255,0.12); color: #cbd5e1; padding: 3px 8px; border-radius: 6px;">
                                        ${structuredCourtsList.length} ${structuredCourtsList.length === 1 ? 'PISTA' : 'PISTAS'}
                                    </span>
                                </div>
                                <div style="font-family: 'Montserrat', sans-serif; font-size: 1.35rem; font-weight: 1000; text-transform: uppercase; color: #ffffff; letter-spacing: 0.4px; line-height: 1.2;">
                                    ${eventTitle}
                                </div>
                            </div>
                            <div style="font-size: 0.76rem; color: #94a3b8; font-weight: 800; text-align: right; line-height: 1.5; flex-shrink: 0; padding-left: 16px;">
                                <div style="display: flex; align-items: center; justify-content: flex-end; gap: 8px;">
                                    <span>📅 ${evt.date || ''}</span>
                                    <span>🕒 ${eventFormattedTime || (evt.time || '18:00')}</span>
                                </div>
                                <div style="color: #38bdf8; font-weight: 900; margin-top: 2px;">📍 ${eventLocation}</div>
                            </div>
                        </div>
                    `;

                    // Pie deportivo de gala
                    const posterFooterHtml = `
                        <div style="margin-top: 20px; padding: 12px 18px; background: #f1f5f9; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; color: #475569; font-size: 0.74rem; font-weight: 800; border: 1px solid #cbd5e1;">
                            <div>
                                🎾 <b>SOMOSPADEL BARCELONA</b> • Sigue los marcadores y clasificación en directo en <b>somospadel.com</b>
                            </div>
                            <div style="color: #0284c7; font-weight: 900; letter-spacing: 0.4px;">
                                ⚡ PÁDEL DE COMPETICIÓN & AMISTAD
                            </div>
                        </div>
                    `;

                    const gridColumns = structuredCourtsList.length === 1 ? '1fr' : 'repeat(2, 1fr)';

                    exportPoster.innerHTML = `
                        ${posterHeaderHtml}
                        <div style="display: grid; grid-template-columns: ${gridColumns}; gap: 18px;">
                            ${posterCardsHtml}
                        </div>
                        ${posterFooterHtml}
                    `;

                    document.body.appendChild(exportPoster);

                    const canvas = await window.html2canvas(exportPoster, {
                        scale: 2,
                        useCORS: true,
                        backgroundColor: '#ffffff',
                        width: exportWidth,
                        windowWidth: exportWidth,
                        logging: false
                    });

                    canvas.toBlob(async (blob) => {
                        if (!blob) {
                            alert('No se pudo generar la imagen de las pistas.');
                            return;
                        }

                        const cleanEvtName = (evt.name || 'evento').replace(/[^a-zA-Z0-9]/g, '_');
                        const fileName = `cruces_ronda1_somospadel_${cleanEvtName}.png`;
                        const file = new File([blob], fileName, { type: 'image/png' });

                        if (navigator.canShare && navigator.canShare({ files: [file] })) {
                            try {
                                await navigator.share({
                                    files: [file],
                                    title: `Cruces Ronda 1 - ${(evt.name || 'SomosPadel').toUpperCase()}`,
                                    text: `🎾 Cruces oficiales de Ronda 1 en SomosPadel. ¡A darlo todo!`
                                });
                                window.playBattleAudio?.('fanfare');
                                return;
                            } catch (shareErr) {
                                if (shareErr.name === 'AbortError') return;
                                console.warn('navigator.share con archivo falló, recurriendo a descarga:', shareErr);
                            }
                        }

                        // Descarga automática como fallback si el sistema no admite compartir archivos directamente
                        const link = document.createElement('a');
                        link.href = URL.createObjectURL(blob);
                        link.download = fileName;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        setTimeout(() => URL.revokeObjectURL(link.href), 3500);

                        window.playBattleAudio?.('fanfare');
                        alert('¡Imagen de las pistas generada y descargada! Ya puedes adjuntarla en tu grupo de WhatsApp 🚀');
                    }, 'image/png');

                } catch (err) {
                    console.error('Error generando imagen de pistas:', err);
                    alert('Error al generar la imagen de las pistas: ' + err.message);
                } finally {
                    if (exportPoster && exportPoster.parentNode) {
                        exportPoster.parentNode.removeChild(exportPoster);
                    }
                    setTimeout(() => {
                        btns.forEach((b, i) => {
                            b.innerHTML = origContents[i] || '<i class="fas fa-camera"></i> WhatsApp Imagen HD';
                            b.style.opacity = '1';
                            b.disabled = false;
                        });
                    }, 1000);
                }
            };

            // 🎰 Sorteo / Ruleta (Safe Handler)
            window.startBattleRoulette = function() {
                console.log('Battle Roulette safe handler');
            };

            // ⚔️ AI Duel Arena (Safe Handlers)
            window.renderDuelArena = window.updateBattleDuel = function() {
                console.log('Battle Duel safe handler');
            };

            window.sendBattleDuelChallenge = function(name1, name2, prob1, prob2) {
                const safeName1 = name1 || 'Jugador 1';
                const safeName2 = name2 || 'Jugador 2';
                const safeProb1 = (prob1 !== undefined && !isNaN(prob1)) ? prob1 : 50;
                const safeProb2 = (prob2 !== undefined && !isNaN(prob2)) ? prob2 : (100 - safeProb1);

                const text = `⚔️ *¡DESAFÍO SOMOSPADEL BCN!* ⚔️\n\n` +
                    `Hola *${safeName2}*, reto directo en *${(evt.name || 'Torneo').toUpperCase()}*:\n\n` +
                    `🎾 ${safeName1}: ${safeProb1}%\n` +
                    `🎾 ${safeName2}: ${safeProb2}%\n\n` +
                    `¿Te atreves a resolverlo en la pista? ¡Prepara la pala! 🔥🏆`;

                if (navigator.share) {
                    navigator.share({ title: 'Desafío SomosPadel', text }).catch(() => {});
                } else if (navigator.clipboard) {
                    navigator.clipboard.writeText(text).then(() => {
                        alert('¡Mensaje copiado al portapapeles! 🚀');
                    });
                } else {
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                }
            };

            // 🏟️ HEADERS & CAPTURE POSTER BLOCKS PARA MODO PISTAS
            const courtsHeaderHtml = `
                <div style="
                    background: ${hasOfficialRound1 ? 'linear-gradient(135deg, #0f172a 0%, #064e3b 100%)' : 'linear-gradient(135deg, #0f172a 0%, #431407 100%)'};
                    border: 1.5px solid ${hasOfficialRound1 ? '#10b981' : '#f97316'};
                    border-radius: 14px;
                    padding: 10px 14px;
                    margin-bottom: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 8px;
                    box-shadow: 0 4px 14px rgba(0,0,0,0.12);
                ">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 1.2rem;">${hasOfficialRound1 ? '⚡' : '🕒'}</span>
                        <div>
                            <div style="font-weight: 1000; font-size: 0.82rem; color: ${hasOfficialRound1 ? '#34d399' : '#fdba74'}; letter-spacing: 0.5px; text-transform: uppercase;">
                                ${hasOfficialRound1 ? 'CRUCES OFICIALES • RONDA 1' : 'PREVIA PROVISIONAL • PENDIENTE DE SORTEO R1'}
                            </div>
                            <div style="font-size: 0.62rem; color: rgba(255,255,255,0.75); font-weight: 700;">
                                ${hasOfficialRound1 ? 'Sincronizado con los cruces generados en Torre de Control' : 'Distribución provisional según parejas confirmadas y titulares'}
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <button onclick="window.shareCourtsWhatsAppText()" style="
                            background: #25D366;
                            color: #ffffff;
                            border: none;
                            padding: 6px 12px;
                            border-radius: 8px;
                            font-weight: 950;
                            font-size: 0.68rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            gap: 5px;
                            box-shadow: 0 2px 6px rgba(37,211,102,0.3);
                            transition: transform 0.15s;
                        " onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'" title="Compartir cruces en texto para WhatsApp">
                            <i class="fab fa-whatsapp" style="font-size: 0.85rem;"></i>
                            <span>WhatsApp Texto</span>
                        </button>
                        <button id="btn-share-courts-img-header" onclick="window.shareCourtsWhatsAppImage()" style="
                            background: linear-gradient(135deg, #0284c7 0%, #06b6d4 100%);
                            color: #ffffff;
                            border: none;
                            padding: 6px 12px;
                            border-radius: 8px;
                            font-weight: 950;
                            font-size: 0.68rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            gap: 5px;
                            box-shadow: 0 2px 6px rgba(2,132,199,0.3);
                            transition: transform 0.15s;
                        " onmouseover="this.style.transform='scale(1.03)'" onmouseout="this.style.transform='scale(1)'" title="Generar y compartir imagen HD de las pistas">
                            <i class="fas fa-camera" style="font-size: 0.8rem;"></i>
                            <span>WhatsApp Imagen HD</span>
                        </button>
                    </div>
                </div>
            `;

            const capturePosterHeaderHtml = `
                <div style="background: #0f172a; border-radius: 14px; padding: 12px 14px; margin-bottom: 14px; color: #ffffff; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-left: 4px solid #38bdf8;">
                    <div>
                        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 3px;">
                            <span style="font-size: 0.62rem; font-weight: 1000; background: #38bdf8; color: #0f172a; padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px;">SOMOSPADEL BCN</span>
                            <span style="font-size: 0.62rem; font-weight: 1000; background: ${hasOfficialRound1 ? '#10b981' : '#f59e0b'}; color: #ffffff; padding: 2px 7px; border-radius: 4px; letter-spacing: 0.4px;">
                                ${hasOfficialRound1 ? '⚡ CRUCES OFICIALES • RONDA 1' : '🕒 PREVIA PROVISIONAL • R1'}
                            </span>
                        </div>
                        <div style="font-family: 'Montserrat', sans-serif; font-size: 0.95rem; font-weight: 1000; text-transform: uppercase; color: #ffffff; letter-spacing: 0.3px;">
                            ${eventTitle}
                        </div>
                    </div>
                    <div style="font-size: 0.64rem; color: #94a3b8; font-weight: 800; text-align: right; line-height: 1.4;">
                        <div>📅 ${evt.date || ''} | 🕒 ${this.formatEventTime(evt)}</div>
                        <div>📍 ${eventLocation}</div>
                    </div>
                </div>
            `;

            const capturePosterFooterHtml = `
                <div style="margin-top: 12px; text-align: center; font-size: 0.62rem; color: #64748b; font-weight: 800; padding: 6px; border-top: 1px dashed #cbd5e1;">
                    🎾 SOMOSPADEL BARCELONA • Sigue los marcadores y clasificación en directo en <b>somospadel.com</b>
                </div>
            `;

            modal.innerHTML = `
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@800;900;1000&family=Outfit:wght@600;700;800;900&display=swap');
                    
                    .battle-stats-grid {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 8px;
                        margin-bottom: 12px;
                    }
                    @media (min-width: 640px) {
                        .battle-stats-grid {
                            grid-template-columns: repeat(4, 1fr);
                        }
                    }

                    .battle-courts-grid {
                        display: grid;
                        grid-template-columns: 1fr;
                        gap: 14px;
                    }
                    @media (min-width: 768px) {
                        .battle-courts-grid {
                            grid-template-columns: repeat(2, 1fr) !important;
                            gap: 16px !important;
                        }
                    }

                    .battle-filter-pill {
                        background: #ffffff;
                        border: 1.5px solid #cbd5e1;
                        color: #475569;
                        padding: 6px 13px;
                        border-radius: 10px;
                        font-size: 0.72rem;
                        font-weight: 900;
                        cursor: pointer;
                        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                        white-space: nowrap;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.02);
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                    }
                    .battle-filter-pill:hover {
                        color: #0f172a;
                        background: #f8fafc;
                        border-color: #94a3b8;
                    }
                    .battle-filter-pill.active {
                        background: #0f172a !important;
                        color: #ffffff !important;
                        border-color: #0f172a !important;
                        box-shadow: 0 3px 10px rgba(15,23,42,0.18) !important;
                    }

                    .player-roster-row:hover {
                        background: #f1f5f9 !important;
                    }

                    .battle-pills-row {
                        display: flex;
                        align-items: center;
                        gap: 6px;
                        overflow-x: auto;
                        overflow-y: hidden;
                        scrollbar-width: none !important;
                        -ms-overflow-style: none !important;
                        -webkit-overflow-scrolling: touch;
                        padding-bottom: 2px;
                    }
                    .battle-pills-row::-webkit-scrollbar {
                        display: none !important;
                        width: 0 !important;
                        height: 0 !important;
                    }
                    .scrolling-text { display: inline-block; animation: marquee 35s linear infinite; }
                    @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
                    #inscritos-modal::-webkit-scrollbar { width: 6px; }
                    #inscritos-modal::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                    #inscritos-modal::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
                    
                    @keyframes soundWave {
                        0%, 100% { height: 4px; }
                        50% { height: 14px; }
                    }
                    .eq-bar {
                        width: 3px;
                        height: 4px;
                        background: #38bdf8;
                        border-radius: 2px;
                        display: inline-block;
                        animation: soundWave 0.7s ease-in-out infinite;
                    }
                    .eq-bar:nth-child(2) { animation-delay: 0.15s; }
                    .eq-bar:nth-child(3) { animation-delay: 0.3s; }
                    .eq-bar:nth-child(4) { animation-delay: 0.45s; }

                    @keyframes confettiFall {
                        0% { transform: translateY(-10px) rotate(0deg); opacity: 1; }
                        100% { transform: translateY(240px) rotate(480deg); opacity: 0; }
                    }
                    @keyframes pulseBadge {
                        0%, 100% { transform: scale(1); opacity: 1; }
                        50% { transform: scale(1.06); opacity: 0.85; }
                    }

                    /* 📡 STICKY TOP NAVIGATION BAR (COMPACT & RESPONSIVE BROADCAST BAR) */
                    .battle-top-bar {
                        position: sticky;
                        top: 0;
                        z-index: 30010;
                        background: #ffffff !important;
                        border-bottom: 1px solid #e2e8f0;
                        box-shadow: 0 2px 10px rgba(0,0,0,0.04);
                        box-sizing: border-box;
                        width: 100%;
                    }

                    .battle-top-header-row {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        min-width: 0;
                    }

                    .battle-top-status {
                        display: flex;
                        align-items: center;
                        gap: 6px;
                        flex-wrap: wrap;
                        min-width: 0;
                    }

                    .battle-badge-broadcast {
                        background: #0f172a;
                        color: #38bdf8;
                        padding: 3px 8px;
                        border-radius: 6px;
                        font-weight: 950;
                        font-size: 0.64rem;
                        letter-spacing: 1px;
                        flex-shrink: 0;
                    }

                    .battle-badge-live {
                        display: flex;
                        align-items: center;
                        gap: 5px;
                        flex-shrink: 0;
                    }

                    .battle-live-dot {
                        width: 7px;
                        height: 7px;
                        background: #dc2626;
                        border-radius: 50%;
                        animation: pulseBadge 1.2s infinite;
                    }

                    .battle-live-text {
                        font-size: 0.62rem;
                        font-weight: 950;
                        color: #dc2626;
                        letter-spacing: 0.5px;
                    }

                    .battle-countdown-badge {
                        background: #f8fafc;
                        border: 1px solid #cbd5e1;
                        padding: 3px 8px;
                        border-radius: 6px;
                        font-size: 0.65rem;
                        font-weight: 900;
                        color: #0f172a;
                        display: flex;
                        align-items: center;
                        gap: 5px;
                        white-space: nowrap;
                    }

                    .battle-top-actions {
                        display: flex;
                        align-items: center;
                        gap: 6px;
                        flex-shrink: 0;
                    }

                    .battle-action-btn {
                        border-radius: 12px;
                        font-size: 0.7rem;
                        font-weight: 950;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 6px;
                        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                        white-space: nowrap;
                        box-sizing: border-box;
                    }

                    .battle-btn-speaker {
                        background: #0f172a;
                        border: 1px solid #0f172a;
                        color: #ffffff;
                        padding: 6px 12px;
                        box-shadow: 0 2px 8px rgba(15,23,42,0.15);
                    }

                    .battle-btn-chat {
                        background: #0f172a;
                        border: 1.5px solid #CCFF00;
                        color: #CCFF00;
                        padding: 6px 12px;
                        box-shadow: 0 0 10px rgba(204,255,0,0.25);
                    }

                    .battle-btn-chat:hover {
                        background: #1e293b;
                        box-shadow: 0 0 14px rgba(204,255,0,0.45);
                    }

                    .battle-btn-fullscreen {
                        background: #ffffff;
                        border: 1px solid #cbd5e1;
                        color: #0f172a;
                        width: 34px;
                        height: 34px;
                        border-radius: 10px;
                        font-size: 0.85rem;
                        flex-shrink: 0;
                    }

                    .battle-btn-fullscreen:hover {
                        background: #f1f5f9;
                        border-color: #94a3b8;
                    }

                    /* ❌ BOTÓN CERRAR CON MÁXIMA ACCESIBILIDAD Y PRIORIDAD */
                    .battle-close-btn {
                        background: #fee2e2;
                        border: 1px solid #fca5a5;
                        color: #dc2626;
                        width: 36px;
                        height: 36px;
                        border-radius: 10px;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        font-size: 0.95rem;
                        font-weight: 900;
                        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                        flex-shrink: 0;
                        box-shadow: 0 2px 6px rgba(220, 38, 38, 0.12);
                    }

                    .battle-close-btn:hover,
                    .battle-close-btn:active {
                        background: #dc2626;
                        color: #ffffff;
                        border-color: #dc2626;
                        transform: scale(1.05);
                        box-shadow: 0 4px 12px rgba(220, 38, 38, 0.28);
                    }

                    /* 🖥️ ESCRITORIO / TABLET ANCHA (> 768px): 1 FILA INTEGRADA */
                    @media (min-width: 769px) {
                        .battle-top-bar {
                            padding: 8px 16px;
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                            gap: 12px;
                        }
                        .battle-top-header-row {
                            flex: 1;
                            justify-content: flex-start;
                        }
                        .battle-close-btn-mobile {
                            display: none !important;
                        }
                        .battle-close-btn-desktop {
                            display: inline-flex !important;
                        }
                    }

                    /* 📱 MÓVIL (<= 768px): ESTRUCTURA EN 2 NIVELES CON "X" SIEMPRE VISIBLE Y ACCESIBLE */
                    @media (max-width: 768px) {
                        .battle-top-bar {
                            padding: 8px 10px;
                            display: flex;
                            flex-direction: column;
                            gap: 7px;
                        }
                        .battle-top-header-row {
                            width: 100%;
                            justify-content: space-between;
                            align-items: center;
                        }
                        .battle-close-btn-mobile {
                            display: inline-flex !important;
                            width: 38px;
                            height: 38px;
                            font-size: 1.05rem;
                        }
                        .battle-close-btn-desktop {
                            display: none !important;
                        }
                        .battle-top-actions {
                            width: 100%;
                            display: flex;
                            align-items: center;
                            gap: 6px;
                        }
                        .battle-btn-speaker {
                            flex: 1;
                            min-width: 0;
                            padding: 8px 10px;
                            font-size: 0.68rem;
                        }
                        .battle-btn-chat {
                            flex: 1.4;
                            min-width: 0;
                            padding: 8px 10px;
                            font-size: 0.68rem;
                        }
                        .battle-btn-fullscreen {
                            width: 38px;
                            height: 38px;
                            flex-shrink: 0;
                        }
                    }

                    @media (max-width: 420px) {
                        .battle-badge-broadcast {
                            font-size: 0.58rem;
                            padding: 2px 6px;
                        }
                        .battle-countdown-badge {
                            font-size: 0.62rem;
                            padding: 2px 6px;
                        }
                        .chat-text-long {
                            display: none !important;
                        }
                    }
                </style>

                <!-- STICKY TOP NAVIGATION BAR (COMPACT BROADCAST BAR) -->
                <div id="battle-top-bar" class="battle-top-bar">
                    <!-- FILA 1 (MÓVIL) / IZQUIERDA (DESKTOP): IDENTIDAD EN VIVO Y CERRAR RÁPIDO EN MÓVIL -->
                    <div class="battle-top-header-row">
                        <div class="battle-top-status">
                            <span class="battle-badge-broadcast">BROADCAST</span>
                            <div class="battle-badge-live">
                                <div class="battle-live-dot"></div>
                                <span class="battle-live-text">LIVE</span>
                            </div>
                            <div id="battle-countdown-badge" class="battle-countdown-badge">
                                <i class="far fa-clock" style="color:#0284c7;"></i> CALCULANDO...
                            </div>
                        </div>

                        <!-- ❌ BOTÓN CERRAR MÓVIL: Siempre visible y fijado en la esquina superior derecha -->
                        <button class="battle-close-btn battle-close-btn-mobile" onclick="window.closeBattleReadyModal()" title="Cerrar ventana" aria-label="Cerrar">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <!-- FILA 2 (MÓVIL) / DERECHA (DESKTOP): ACCIONES Y CERRAR EN DESKTOP -->
                    <div class="battle-top-actions">
                        <!-- 📢 SPEAKER OFICIAL DE ESTADIO -->
                        <button id="battle-voice-btn" class="battle-action-btn battle-btn-speaker" onclick="window.toggleBattleVoiceBroadcast()" title="Megafonía Oficial de Pista">
                            <i class="fas fa-bullhorn" id="battle-voice-icon" style="color: #38bdf8; font-size: 0.75rem;"></i>
                            <span id="battle-voice-text">SPEAKER</span>
                            <div id="battle-voice-eq" style="display: none; align-items: flex-end; gap: 2px; height: 12px;">
                                <span class="eq-bar"></span>
                                <span class="eq-bar"></span>
                                <span class="eq-bar"></span>
                                <span class="eq-bar"></span>
                            </div>
                        </button>

                        <!-- 💬 CHAT DEL EVENTO -->
                        <button class="battle-action-btn battle-btn-chat" onclick="window.ChatView?.openEventChat({ id: '${evt.id}', name: '${(evt.name || '').replace(/'/g, "\\'")}', date: '${evt.date || ''}', category: '${evt.category || ''}', club: '${(eventLocation || '').replace(/'/g, "\\'")}', type: '${isEntrenoModal ? 'entreno' : 'americana'}' });" 
                                title="Chat oficial de los participantes">
                            <i class="fas fa-comment-dots" style="color: #CCFF00; font-size: 0.75rem;"></i>
                            <span>CHAT<span class="chat-text-long"> DEL EVENTO</span></span>
                        </button>

                        <!-- ⛶ PANTALLA COMPLETA TV -->
                        <button class="battle-action-btn battle-btn-fullscreen" onclick="window.toggleBattleReadyFullscreen()" title="Pantalla Completa TV" aria-label="Pantalla Completa">
                            <i class="fas fa-expand"></i>
                        </button>

                        <!-- ❌ BOTÓN CERRAR DESKTOP -->
                        <button class="battle-close-btn battle-close-btn-desktop" onclick="window.closeBattleReadyModal()" title="Cerrar ventana" aria-label="Cerrar">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                <div class="broadcast-container" style="padding: 6px 10px 50px; max-width: 1400px; margin: 0 auto; width: 100%; box-sizing: border-box;">
                    
                    <!-- ULTRA COMPACT HEADER & CAPACITY -->
                    <div class="broadcast-header" style="
                        background: #ffffff; 
                        border: 1px solid #e2e8f0;
                        border-radius: 12px; 
                        padding: 7px 10px; 
                        margin-bottom: 6px;
                        box-shadow: 0 1px 4px rgba(0,0,0,0.02);
                    ">
                        <!-- TOP ROW: TITLE & BADGES INLINE -->
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px; margin-bottom: 4px;">
                            <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">
                                <span style="background: #0f172a; color: #38bdf8; font-size: 0.58rem; font-weight: 950; padding: 2px 6px; border-radius: 5px;">
                                    ${isEntrenoModal ? '🎾 ENTRENO' : '🏆 TORNEO'}
                                </span>
                                <span style="font-family: 'Montserrat', sans-serif; font-size: 0.88rem; font-weight: 1000; text-transform: uppercase; color: #0f172a;">
                                    ${eventTitle}
                                </span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 4px; font-size: 0.60rem; font-weight: 800; color: #475569;">
                                <span>🕒 ${this.formatEventTime(evt)}</span>
                                <span>•</span>
                                <span>📍 ${eventLocation}</span>
                                <span>•</span>
                                <span style="color: #d97706; font-weight: 900;">${eventPriceText}</span>
                            </div>
                        </div>

                        <!-- CAPACITY METER COMPACT -->
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px; font-size: 0.68rem; font-weight: 900;">
                            <div style="display: flex; align-items: center; gap: 5px; color: #0f172a;">
                                <i class="fas fa-users" style="color: #0284c7; font-size: 0.72rem;"></i>
                                <span>${totalPlayers}/${maxPlayers} Inscritos (${fillPercent}%)</span>
                                ${waitlistPlayers.length > 0 ? `<span style="background: #fff7ed; color: #ea580c; border: 1px solid #ffedd5; font-size: 0.58rem; font-weight: 950; padding: 1px 5px; border-radius: 4px;">+${waitlistPlayers.length} RESERVAS</span>` : ''}
                            </div>
                            <div>
                                ${slotsLeft > 0 ? `
                                    <span style="color: #059669; font-size: 0.60rem; font-weight: 950;">⚡ ¡QUEDAN ${slotsLeft} PLAZAS!</span>
                                ` : `
                                    <span style="color: #dc2626; font-size: 0.60rem; font-weight: 950;">🔥 ¡COMPLETO!</span>
                                `}
                            </div>
                        </div>
                        <div style="width: 100%; height: 3px; background: #e2e8f0; border-radius: 99px; overflow: hidden;">
                            <div style="width: ${fillPercent}%; height: 100%; background: linear-gradient(90deg, #10b981 0%, #06b6d4 100%); border-radius: 99px;"></div>
                        </div>
                    </div>

                    <!-- 1. ULTRA COMPACT STATS STRIP (1 SOLA FILA DELGADA) -->
                    <div class="battle-stats-grid" style="display: flex; align-items: center; justify-content: space-between; gap: 4px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 5px 8px; margin-bottom: 6px; font-size: 0.64rem;">
                        <div style="display: flex; align-items: center; gap: 3px; font-weight: 900; color: #0f172a;">
                            <span style="color: #059669;">📈</span> <span>${avgLevel} LVL</span>
                        </div>
                        <span style="color: #e2e8f0;">|</span>
                        <div style="display: flex; align-items: center; gap: 3px; font-weight: 900; color: #0f172a;">
                            <span style="color: #0284c7;">⚖️</span> <span>${balanceScore}% EQ</span>
                        </div>
                        <span style="color: #e2e8f0;">|</span>
                        <div style="display: flex; align-items: center; gap: 3px; font-weight: 900; color: #0f172a;">
                            <span style="color: #d97706;">👥</span> <span>${pairsCount}P • ${solosCount}S</span>
                        </div>
                        <span style="color: #e2e8f0;">|</span>
                        <div style="display: flex; align-items: center; gap: 3px; font-weight: 900; color: ${slotsLeft > 0 ? '#16a34a' : (waitlistPlayers.length > 0 ? '#ea580c' : '#dc2626')};">
                            <span>🎟️</span> <span>${slotsLeft > 0 ? `${slotsLeft} Libres` : (waitlistPlayers.length > 0 ? `+${waitlistPlayers.length} Res.` : 'Lleno')}</span>
                        </div>
                    </div>

                    <!-- ACTION ROWS: WHATSAPP SHARE CONVOCATORIA + CARTEL STORY + CRUCES DE PISTAS -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px;">
                        <button onclick="window.shareConvocatoriaBattleReady()" style="
                            background: #25D366;
                            color: #ffffff;
                            border: none;
                            padding: 6px 10px;
                            border-radius: 8px;
                            font-weight: 900;
                            font-size: 0.65rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 5px;
                            transition: opacity 0.2s;
                        " title="Compartir texto de convocatoria completa para WhatsApp">
                            <i class="fab fa-whatsapp" style="font-size: 0.85rem;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">COMPARTIR CONVOCATORIA</span>
                        </button>

                        <button id="battle-story-btn" onclick="window.generateConvocatoriaStory()" style="
                            background: linear-gradient(135deg, #833ab4 0%, #fd1d1d 50%, #fcb045 100%);
                            color: #ffffff;
                            border: none;
                            padding: 6px 10px;
                            border-radius: 8px;
                            font-weight: 900;
                            font-size: 0.65rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 5px;
                            transition: opacity 0.2s;
                        " title="Generar cartel oficial en formato Story para redes">
                            <i class="fas fa-camera" style="font-size: 0.75rem;"></i>
                            <span id="battle-story-text" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Cartel Story</span>
                        </button>
                    </div>

                    <!-- BOTONERA COMPARTIR CRUCES DE PISTAS (TEXTO + IMAGEN VISUAL) -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px;">
                        <button onclick="window.shareCourtsWhatsAppText()" style="
                            background: #128C7E;
                            color: #ffffff;
                            border: none;
                            padding: 6px 10px;
                            border-radius: 8px;
                            font-weight: 900;
                            font-size: 0.65rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 5px;
                            transition: opacity 0.2s;
                            box-shadow: 0 1px 4px rgba(0,0,0,0.06);
                        " title="Compartir distribución de pistas y cruces en texto para WhatsApp">
                            <i class="fab fa-whatsapp" style="font-size: 0.85rem;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">CRUCES TEXTO</span>
                        </button>

                        <button id="battle-courts-img-btn" onclick="window.shareCourtsWhatsAppImage()" style="
                            background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
                            color: #ffffff;
                            border: none;
                            padding: 6px 10px;
                            border-radius: 8px;
                            font-weight: 900;
                            font-size: 0.65rem;
                            cursor: pointer;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 5px;
                            transition: opacity 0.2s;
                            box-shadow: 0 1px 4px rgba(0,0,0,0.06);
                        " title="Generar y compartir imagen HD de las pistas para WhatsApp">
                            <i class="fas fa-image" style="font-size: 0.75rem;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">PISTAS IMAGEN HD</span>
                        </button>
                    </div>

                    <!-- TACTICAL VIEW TOGGLE: CARDS vs COURTS (MINI SWITCH 26px) -->
                    <div style="display: flex; background: #f1f5f9; padding: 2px; border-radius: 8px; border: 1px solid #cbd5e1; margin-bottom: 8px;">
                        <button id="battle-mode-cards-btn" class="battle-view-mode-btn active" onclick="window.setBattleDisplayMode('cards')" style="
                            flex: 1;
                            padding: 4px 6px;
                            border-radius: 6px;
                            font-weight: 900;
                            font-size: 0.64rem;
                            cursor: pointer;
                            border: none;
                            transition: all 0.2s;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 4px;
                            background: #0f172a;
                            color: #ffffff;
                        ">
                            <span>🃏</span> <span>Modo Tarjetas</span>
                        </button>
                        <button id="battle-mode-courts-btn" class="battle-view-mode-btn" onclick="window.setBattleDisplayMode('courts')" style="
                            flex: 1;
                            padding: 4px 6px;
                            border-radius: 6px;
                            font-weight: 900;
                            font-size: 0.64rem;
                            cursor: pointer;
                            border: none;
                            transition: all 0.2s;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            gap: 4px;
                            background: transparent;
                            color: #64748b;
                        ">
                            <span>🎾</span> <span>Modo Pistas</span>
                        </button>
                    </div>

                    <!-- ROSTER DIRECT VIEW (SEARCH, FILTERS, CARDS GRID & COURTS SIMULATION) -->
                    <div id="battle-view-roster" style="display: block;">
                        <!-- SEARCH BAR & FILTER PILLS -->
                        <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;">
                            <div style="position: relative; width: 100%;">
                                <i class="fas fa-search" style="position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #64748b; font-size: 0.8rem;"></i>
                                <input type="text" id="battle-search-input" placeholder="Buscar jugador o nivel..." oninput="window.searchBattleReady(this.value)" 
                                       style="width: 100%; box-sizing: border-box; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 9px 14px 9px 38px; color: #0f172a; font-size: 0.82rem; font-weight: 800; outline: none; transition: all 0.2s;"
                                       onfocus="this.style.borderColor='#0284c7'; this.style.boxShadow='0 0 0 3px rgba(2,132,199,0.12)';"
                                       onblur="this.style.borderColor='#cbd5e1'; this.style.boxShadow='none';">
                            </div>

                            <div class="battle-pills-row">
                                <button id="battle-pill-all" class="battle-filter-pill active" onclick="window.filterBattleReady('all')">Todos (${totalPlayers + waitlistPlayers.length + slotsLeft})</button>
                                <button id="battle-pill-titulares" class="battle-filter-pill" onclick="window.filterBattleReady('titulares')">Titulares (${totalPlayers})</button>
                                <button id="battle-pill-reservas" class="battle-filter-pill" onclick="window.filterBattleReady('reservas')">Reservas ⏳ (${waitlistPlayers.length})</button>
                                <button id="battle-pill-pair" class="battle-filter-pill" onclick="window.filterBattleReady('pair')">Parejas (${pairsCount})</button>
                                <button id="battle-pill-solo" class="battle-filter-pill" onclick="window.filterBattleReady('solo')">Buscando 🔍 (${solosCount})</button>
                                <button id="battle-pill-vacant" class="battle-filter-pill" onclick="window.filterBattleReady('vacant')">Plazas Libres 🎟️ (${slotsLeft})</button>
                            </div>
                        </div>

                        <!-- CARDS VIEW CONTAINER (TITULARES Y RESERVAS ORGANIZADOS) -->
                        <div id="battle-cards-container" style="display: flex; flex-direction: column; gap: 14px; margin-bottom: 30px;">
                            <!-- 1. SECCIÓN: TITULARES CONFIRMADOS -->
                            <div id="battle-section-confirmed" style="display: flex; flex-direction: column; gap: 8px;">
                                <div id="battle-header-confirmed" style="display: flex; justify-content: space-between; align-items: center; padding: 2px 4px 6px; border-bottom: 2px solid #e2e8f0;">
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <span style="font-size: 0.8rem; font-weight: 1000; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                                            ⚔️ TITULARES CONFIRMADOS
                                        </span>
                                        <span style="background: #0f172a; color: #38bdf8; font-size: 0.62rem; font-weight: 1000; padding: 1px 7px; border-radius: 99px;">
                                            ${totalPlayers} / ${maxPlayers}
                                        </span>
                                    </div>
                                    <span style="font-size: 0.62rem; font-weight: 800; color: #64748b;">
                                        ${pairsCount} Parejas • ${solosCount} Individuales
                                    </span>
                                </div>
                                <div class="broadcast-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px;">
                                    ${cardsHtml}
                                    ${vacantSlotsHtml}
                                </div>
                            </div>

                            <!-- 2. SECCIÓN: SUPLENTES / RESERVAS -->
                            <div id="battle-section-waitlist" style="display: flex; flex-direction: column; gap: 8px;">
                                <div id="battle-header-waitlist" style="display: flex; justify-content: space-between; align-items: center; padding: 2px 4px 6px; border-bottom: 2px solid #fed7aa;">
                                    <div style="display: flex; align-items: center; gap: 6px;">
                                        <span style="font-size: 0.8rem; font-weight: 1000; color: #ea580c; text-transform: uppercase; letter-spacing: 0.5px;">
                                            ⏳ LISTA DE ESPERA / RESERVAS
                                        </span>
                                        <span style="background: #ea580c; color: #ffffff; font-size: 0.62rem; font-weight: 1000; padding: 1px 7px; border-radius: 99px;">
                                            ${waitlistPlayers.length}
                                        </span>
                                    </div>
                                    <span style="font-size: 0.62rem; font-weight: 800; color: #9a3412;">
                                        Entran por orden ante bajas
                                    </span>
                                </div>
                                ${waitlistPlayers.length > 0 ? `
                                    <div class="broadcast-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 10px;">
                                        ${waitlistCardsHtml}
                                    </div>
                                ` : `
                                    <div id="battle-empty-waitlist" style="background: #ffffff; border: 1.5px dashed #fed7aa; border-radius: 14px; padding: 14px; text-align: center; color: #9a3412; font-size: 0.74rem; font-weight: 800;">
                                        <i class="far fa-clock" style="font-size: 1rem; margin-bottom: 3px; display: block; color: #ea580c;"></i>
                                        No hay suplentes en lista de espera para este evento.
                                    </div>
                                `}
                            </div>
                        </div>

                        <!-- COURTS VIEW CONTAINER (CÉSPED PREMIER PADEL) -->
                        <div id="battle-courts-container" style="display: none; margin-bottom: 30px;">
                            ${courtsHeaderHtml}
                            <div id="battle-courts-capture-area" style="background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 18px; padding: 14px; box-shadow: 0 4px 20px rgba(0,0,0,0.03);">
                                ${capturePosterHeaderHtml}
                                <div class="battle-courts-grid">
                                    ${courtsHtml}
                                </div>
                                ${capturePosterFooterHtml}
                            </div>
                        </div>
                    </div>

                    <!-- FOOTER CLOSE BUTTON -->
                    <div style="display: flex; justify-content: center; gap: 14px; padding-bottom: 30px;">
                        <button onclick="window.closeBattleReadyModal()" 
                                style="background: #0f172a; color: #ffffff; border: 1.5px solid #0f172a; padding: 11px 36px; border-radius: 12px; font-weight: 950; cursor: pointer; text-transform: uppercase; font-size: 0.8rem; box-shadow: 0 4px 14px rgba(15,23,42,0.15); transition: all 0.2s;"
                                onmouseover="this.style.background='#1e293b';"
                                onmouseout="this.style.background='#0f172a';">
                            CERRAR VISTA
                        </button>
                    </div>
                </div>

                <!-- TICKER INFERIOR MARQUEE -->
                <div style="position: fixed; bottom: 0; left: 0; width: 100%; height: 34px; background: #0f172a; border-top: 1px solid #1e293b; display: flex; align-items: center; overflow: hidden; z-index: 30001; box-shadow: 0 -4px 16px rgba(0,0,0,0.12);">
                    <div class="scrolling-text" style="white-space: nowrap; font-weight: 900; font-size: 0.74rem; color: #ffffff; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${dbPlayers.map(p => {
                            const tickerName = String(p.name || 'Jugador').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                            const tickerLvl = parseFloat(p.level || 3.5).toFixed(2);
                            return `• <span style="color: #ffffff;">${tickerName}</span> (<span style="color: #38bdf8;">LVL ${tickerLvl}</span>)`;
                        }).join('  &nbsp;&nbsp;&nbsp;&nbsp;  ')} 
                        ${waitlistPlayers.length > 0 ? `&nbsp;&nbsp;&nbsp;&nbsp; ⏳ <span style="color: #ea580c; font-weight: 950;">RESERVAS (${waitlistPlayers.length}):</span> ` + waitlistPlayers.map((p, idx) => `<span style="color: #fed7aa;">#${idx + 1} ${String(p.name || 'Suplente').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`).join(', ') : ''}
                        &nbsp;&nbsp;&nbsp;&nbsp; 🎾 <span style="color: #38bdf8; font-weight: 950;">SOMOSPADEL BCN</span> • <span style="color: ${slotsLeft > 0 ? '#4ade80' : '#f87171'}; font-weight: 950;">${slotsLeft > 0 ? `¡QUEDAN ${slotsLeft} PLAZAS LIBRES!` : '¡EVENTO COMPLETO!'}</span> • INSCRIPCIONES ABIERTAS EN LA APP &nbsp;&nbsp;&nbsp;&nbsp;
                    </div>
                </div>
            `;

            modal.style.display = 'block';
            window.updateBattleCountdown();

            // Sincronizar el selector de perfil de locutor con el estado actual
            const voiceProfileSel = document.getElementById('battle-voice-profile-select');
            if (voiceProfileSel && window._battleVoiceProfile) {
                voiceProfileSel.value = window._battleVoiceProfile;
            }

            // Preservar y restaurar la posición de scroll y estado interactivo
            if (savedScrollTop > 0) {
                requestAnimationFrame(() => {
                    if (modal) modal.scrollTop = savedScrollTop;
                });
            }
            if (prevTab && window.switchBattleReadyTab) {
                window.switchBattleReadyTab(prevTab);
            }
            if (prevSearch && window.searchBattleReady) {
                const searchInp = document.getElementById('battle-search-input');
                if (searchInp) searchInp.value = prevSearch;
                window.searchBattleReady(prevSearch);
            }
            if (prevFilter && prevFilter !== 'all' && window.filterBattleReady) {
                window.filterBattleReady(prevFilter);
            }
            } catch (renderErr) {
                console.error('❌ [Inscritos] Error renderizando modal:', renderErr);
                const errMsg = String((renderErr && renderErr.message) || 'Error inesperado cargando la convocatoria').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const fallbackModal = document.getElementById('inscritos-modal');
                if (fallbackModal) {
                    fallbackModal.innerHTML = `
                        <div style="padding: 40px 20px; max-width: 440px; margin: 40px auto; text-align: center; background: #ffffff; border: 1.5px solid #fecaca; border-radius: 20px; box-shadow: 0 12px 30px rgba(0,0,0,0.08);">
                            <div style="font-size: 2rem; margin-bottom: 10px;">⚠️</div>
                            <h3 style="margin: 0 0 8px; font-weight: 950; color: #0f172a;">No se pudieron mostrar los jugadores</h3>
                            <p style="margin: 0 0 18px; font-size: 0.82rem; color: #64748b; font-weight: 600;">${errMsg}</p>
                            <div style="display: flex; gap: 10px; justify-content: center;">
                                <button onclick="window.EventsController?.showInscritosModal('${String(id).replace(/'/g, "\\'")}', '${String(type || 'entreno').replace(/'/g, "\\'")}')" style="background: #0284c7; color: #ffffff; border: none; padding: 10px 18px; border-radius: 10px; font-weight: 900; cursor: pointer;">REINTENTAR</button>
                                <button onclick="if(window.closeBattleReadyModal){window.closeBattleReadyModal();}else{const m=document.getElementById('inscritos-modal');if(m)m.style.display='none';}" style="background: #0f172a; color: #ffffff; border: none; padding: 10px 18px; border-radius: 10px; font-weight: 900; cursor: pointer;">CERRAR</button>
                            </div>
                        </div>
                    `;
                }
            }
        }

        _renderEventTabHeader(eventId, tabId, label, icon) {
            const activeTab = this.state.eventTabs[eventId] || 'info';
            const isActive = activeTab === tabId;
            return `
                <button onclick="event.stopPropagation(); window.EventsController.setEventTab('${eventId}', '${tabId}')" 
                        style="flex:1; background: ${isActive ? 'rgba(204,255,0,0.1)' : 'transparent'}; border: 1.5px solid ${isActive ? '#CCFF00' : 'transparent'}; color: ${isActive ? '#CCFF00' : '#888'}; padding: 8px 5px; border-radius: 10px; font-size: 0.65rem; font-weight: 900; display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; transition: all 0.2s;">
                    <i class="fas ${icon}" style="font-size: 0.8rem;"></i> ${label}
                </button>
            `;
        }

        _renderEventTabContent(evt) {
            const activeTab = this.state.eventTabs[evt.id] || 'info';

            // Precios reales
            const priceSoc = evt.price_members || evt.price_socio || evt.price_member || '18';
            const priceExt = evt.price_external || evt.price_externo || evt.price_externa || '22';

            if (activeTab === 'info') {
                return `
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; font-size: 0.8rem; color: #ccc;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <i class="fas fa-calendar-check" style="color: #84cc16;"></i>
                            <span>${(evt.players || evt.registeredPlayers || []).length} Apuntados</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <i class="fas fa-euro-sign" style="color: #eab308;"></i>
                            <span style="font-size: 0.9rem; color: #fff;">Precio: <span style="color:#CCFF00; font-weight:950;">SOC ${priceSoc}€</span> / <span style="color:#FF2D55; font-weight:950;">EXT ${priceExt}€</span></span>
                        </div>
                    </div>
                `;
            }

            const cache = this.state.matchCache[evt.id];

            if (activeTab === 'rank') {
                if (!cache) {
                    return `<div style="text-align:center; padding:15px; color:#888;"><i class="fas fa-spinner fa-spin"></i> Cargando Ranking...</div>`;
                }

                let rankData = [];
                if (window.StandingsService) {
                    rankData = window.StandingsService.calculate(cache.matches).slice(0, 3);
                }

                if (rankData.length === 0) {
                    return `<div style="text-align:center; padding:15px; color:#666; font-size:0.75rem;">No hay partidos finalizados todavía.</div>`;
                }

                return `
                    <div style="background: rgba(0,0,0,0.2); border-radius: 12px; padding: 10px; font-size: 0.75rem;">
                         <div style="display:flex; justify-content:space-between; margin-bottom: 8px; color: #CCFF00; font-weight: 900; font-size: 0.6rem; text-transform: uppercase; letter-spacing:1px;">
                            <span>TOP 3 JUGADORES</span>
                            <span>PTS</span>
                        </div>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            ${rankData.map((p, idx) => `
                                <div style="display:flex; justify-content:space-between; align-items:center; background: rgba(255,255,255,0.03); padding: 5px 10px; border-radius: 8px;">
                                    <div style="display:flex; align-items:center; gap:8px;">
                                        <span style="color:#888; font-weight:900; width:15px;">${idx + 1}.</span>
                                        <span style="color:#fff; font-weight:700;">${p.name.split(' ')[0]}</span>
                                    </div>
                                    <span style="color:#CCFF00; font-weight:900;">${p.points}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            }

            if (activeTab === 'draws') {
                if (!cache) {
                    return `<div style="text-align:center; padding:15px; color:#888;"><i class="fas fa-spinner fa-spin"></i> Cargando Cuadros...</div>`;
                }

                const totalRounds = new Set(cache.matches.map(m => m.round)).size;
                const totalMatches = cache.matches.length;

                return `
                    <div style="background: rgba(0,0,0,0.2); border-radius: 12px; padding: 15px; display: flex; align-items: center; justify-content: space-between;">
                        <div style="text-align: left;">
                            <div style="color: #fff; font-weight: 900; font-size: 0.8rem; margin-bottom: 2px;">ESTADO TORNEO</div>
                            <div style="color: #888; font-size: 0.65rem;">${totalRounds} Rondas • ${totalMatches} Partidos</div>
                        </div>
                        <i class="fas fa-sitemap" style="font-size: 1.5rem; color: #CCFF00; opacity: 0.8;"></i>
                    </div>
                `;
            }

            return '';
        }

        smartUpdate(events) {
            const user = this.state.currentUser;
            const uid = user ? (user.uid || user.id) : '-';

            // 0. Si no hay eventos, o si falta alguna tarjeta en el DOM, forzar render completo
            if (!events || events.length === 0) {
                return false;
            }

            // Purgar tarjetas del DOM que ya no están activas en events (ej. pasaron a finished o cancelled)
            const activeIds = new Set(events.map(e => String(e.id)));
            const domCards = document.querySelectorAll('[id^="event-card-"]');
            domCards.forEach(card => {
                const cardId = card.id.replace('event-card-', '');
                if (!activeIds.has(cardId)) {
                    card.remove();
                }
            });

            const allCardsPresent = events.every(evt => document.getElementById(`event-card-${evt.id}`));
            if (!allCardsPresent) {
                return false; // Algún nuevo evento requiere renderizado completo
            }

            let updatedCount = 0;
            events.forEach(evt => {
                const card = document.getElementById(`event-card-${evt.id}`);
                if (!card) return;

                const isEntreno = evt.type === 'entreno' || (evt.name && evt.name.toUpperCase().includes('ENTRENO'));

                // 1. Update Player Count & Capacity
                const players = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
                const occDeclared = parseInt(evt.occupied_players || 0);
                const occFromSpots = (evt.max_players !== undefined && evt.spots_left !== undefined)
                    ? Math.max(0, parseInt(evt.max_players || 0) - parseInt(evt.spots_left || 0))
                    : 0;
                const playerCount = Math.max(players.length, occDeclared, occFromSpots);
                const maxCourts = parseInt(evt.max_courts || evt.courts || 4);
                const maxPlayers = maxCourts * 4;
                const isFull = playerCount >= maxPlayers;
                const waitlist = this.getEventWaitlist(evt);
                const rawWaitlist = Array.isArray(evt.waitlist) ? evt.waitlist : [];
                const isMinCard = card.classList.contains('card-view-minimized');
                const fullCourts = Math.floor(playerCount / 4);

                const playersLabel = document.getElementById(`event-players-label-${evt.id}`);
                if (playersLabel) {
                    const newText = (isEntreno && isMinCard)
                        ? `${playerCount}/${maxPlayers} (${fullCourts}/${maxCourts}P)`
                        : `${playerCount} / ${maxPlayers} Plazas`;
                    if (playersLabel.innerText !== newText) {
                        playersLabel.innerText = newText;
                        playersLabel.style.color = isFull ? '#dc2626' : (isEntreno && isMinCard ? '#be123c' : '#0f172a');
                        const icon = document.getElementById(`event-players-icon-${evt.id}`);
                        if (icon) icon.style.color = isFull ? '#dc2626' : (isEntreno ? '#ff007f' : '#ec4899');
                    }
                }
                const isFinished = evt.status === 'finished' || evt.status === 'completed' || evt.status === 'finalizado' || this.isEventFinished(evt);

                const wlLabel = document.getElementById(`event-waitlist-label-${evt.id}`);
                if (wlLabel) {
                    let newWl = '';
                    if (!isFinished && waitlist.length > 0) {
                        if (isEntreno) {
                            newWl = isMinCard
                                ? `<span style="background:#fff7ed; color:#c2410c; border:1px solid #fdba74; padding:1.5px 5px; border-radius:6px; font-size:0.64rem; font-weight:950;">⏳ +${waitlist.length} RES.</span>`
                                : `<span style="font-size: 0.62rem; font-weight: 950; color: #c2410c; background: #fff7ed; border: 1px solid #fdba74; padding: 2px 7px; border-radius: 7px;">⏳ +${waitlist.length} SUPL.</span>`;
                        } else {
                            newWl = `<span style="font-size: 0.58rem; font-weight: 900; color: #d97706; text-transform: uppercase; line-height: 1;">+${waitlist.length} esp.</span>`;
                        }
                    }
                    if (wlLabel.innerHTML !== newWl) wlLabel.innerHTML = newWl;
                }

                const wlStrip = document.getElementById(`event-waitlist-strip-${evt.id}`);
                if (wlStrip && isEntreno) {
                    const newStrip = !isFinished ? this.renderEntrenoWaitlistStrip(evt, waitlist) : '';
                    if (wlStrip.innerHTML !== newStrip) wlStrip.innerHTML = newStrip;
                }

                const avatarsEl = document.getElementById(`event-avatars-${evt.id}`);
                if (avatarsEl && isEntreno) {
                    avatarsEl.innerHTML = this.buildEntrenoAvatarsHtml(players, playerCount);
                }

                const courtDotsEl = document.getElementById(`event-court-dots-${evt.id}`);
                if (courtDotsEl && isEntreno) {
                    courtDotsEl.innerHTML = this.buildEntrenoCourtDotsHtml(playerCount, maxCourts);
                }

                // 2. Update FAB & Actions
                const isJoined = players.some(p => String(p.uid || p.id) === String(uid));
                const isLive = evt.status === 'live';
                const isCancelled = evt.status === 'cancelled';
                const isPairing = evt.status === 'pairing';
                const isWaitlistPending = Boolean(evt.waitlist_pending_user && String(evt.waitlist_pending_user.uid || evt.waitlist_pending_user.id) === String(uid));
                const isInWaitlist = rawWaitlist.some(p => String(p.uid || p.id) === String(uid));
                const waitlistPos = rawWaitlist.findIndex(p => String(p.uid || p.id) === String(uid)) + 1;

                let btnLabel = 'ENTRAR';
                let btnIcon = 'fa-play';
                let btnColor = '#CCFF00';
                let cardAction = `window.EventsController.openLiveEvent('${evt.id}', '${evt.type || 'americana'}')`;
                let fabAction = cardAction;

                const curUserSmart = this.state.currentUser || {};
                const curRoleSmart = (curUserSmart.role || '').toLowerCase().trim();
                const isStaffSmart = ['admin', 'super_admin', 'superadmin', 'captain'].includes(curRoleSmart);
                const isTeamSmart = (curRoleSmart === 'player_somospadel') || 
                                    (Array.isArray(curUserSmart.team_somospadel) && curUserSmart.team_somospadel.length > 0) ||
                                    (typeof curUserSmart.team_somospadel === 'string' && curUserSmart.team_somospadel.trim() !== '');
                const isEntrenoLockedForUserSmart = isEntreno && !isStaffSmart && !isTeamSmart;

                // Gender Check in smartUpdate
                const genderCheck = this.checkGenderEligibility(evt, this.state.currentUser);
                const isGenderMismatch = !genderCheck.eligible;

                if (isCancelled) {
                    btnLabel = 'ANULADO'; btnIcon = 'fa-ban'; btnColor = '#ef4444';
                    cardAction = "window.PremiumModal.alert({ title: '⛔ ANULADO', message: 'Este evento ha sido cancelado por la organización.', type: 'error' })";
                    fabAction = cardAction;
                } else if (isFinished) {
                    btnLabel = isEntreno ? 'FINALIZADO' : 'FINALIZADA'; btnIcon = 'fa-history'; btnColor = '#475569';
                    cardAction = `window.openResultsView('${evt.id}', '${evt.type || (isEntreno ? 'entreno' : 'americana')}')`;
                    fabAction = cardAction;
                } else if (isLive) {
                    btnLabel = 'LIVE'; btnIcon = 'fa-broadcast-tower'; btnColor = '#FF2D55';
                } else if (isWaitlistPending) {
                    btnLabel = '¡NUEVA PLAZA! CONFIRMAR'; btnIcon = 'fa-star'; btnColor = '#CCFF00';
                    fabAction = `window.EventsController.confirmWaitlist('${evt.id}', '${evt.type || 'americana'}')`;
                } else if (isEntrenoLockedForUserSmart && !isJoined) {
                    btnLabel = 'SOLO EQUIPOS'; btnIcon = 'fa-lock'; btnColor = '#4b5563';
                    fabAction = `window.PremiumModal.alert({ title: '🔒 EXCLUSIVO EQUIPOS SOMOSPADEL', message: 'Los entrenamientos oficiales son exclusivos para jugadores de los equipos de SomosPadel BCN. Como jugador de perfil raso, si deseas optar a una plaza vacante debes realizar una petición previa a capitanía o administración.', type: 'warning' })`;
                } else if (isGenderMismatch && !isJoined) {
                    btnLabel = genderCheck.buttonLabel || (genderCheck.mismatchCase === 'male' ? 'SOLO CHICOS' : 'SOLO CHICAS');
                    btnIcon = 'fa-lock';
                    btnColor = '#4b5563';
                    const safeTitle = (genderCheck.title || '⚠️ RESTRICCIÓN').replace(/'/g, "\\'");
                    const safeMsg = (genderCheck.message || 'Género no válido.').replace(/'/g, "\\'");
                    fabAction = `window.PremiumModal.alert({ title: '${safeTitle}', message: '${safeMsg}', type: 'warning' })`;
                } else if (isInWaitlist) {
                    btnLabel = `ESPERA (${waitlistPos})`; btnIcon = 'fa-hourglass-half'; btnColor = '#94a3b8';
                    fabAction = `window.EventsController.leaveWaitlist('${evt.id}', '${evt.type || 'americana'}')`;
                } else if (isFull && !isJoined) {
                    btnLabel = 'LISTA ESPERA'; btnIcon = 'fa-clock'; btnColor = '#eab308';
                    fabAction = `window.EventsController.joinWaitlist('${evt.id}', '${evt.type || 'americana'}')`;
                } else if (!isJoined && !isFull) {
                    btnLabel = 'APUNTARME'; btnIcon = 'fa-plus'; btnColor = '#CCFF00';
                    fabAction = `window.EventsController.joinEvent('${evt.id}', '${evt.type || 'americana'}')`;
                } else if (isJoined) {
                    btnLabel = 'INSCRITO'; btnIcon = 'fa-check-circle'; btnColor = '#4ade80';
                    fabAction = `window.EventsController.leaveEvent('${evt.id}', '${evt.type || 'americana'}')`;
                }

                // Comprobación de Privacidad (Americana Privada con Contraseña)
                const isEventPrivate = (evt.is_private === true || evt.is_private === 'true');
                const isEventUnlocked = this.isAmericanaUnlocked(evt);

                if (isEventPrivate && !isEventUnlocked) {
                    btnLabel = 'CLAVE ACCESO 🔒';
                    btnIcon = 'fa-key';
                    btnColor = '#ef4444';
                    cardAction = `window.EventsController.promptPrivatePassword('${evt.id}', '${evt.type || 'americana'}', 'view')`;
                    fabAction = `window.EventsController.promptPrivatePassword('${evt.id}', '${evt.type || 'americana'}', 'join')`;
                }

                card.setAttribute('onclick', cardAction);

                const fab = document.getElementById(`event-fab-${evt.id}`);
                const fabLabel = document.getElementById(`event-fab-label-${evt.id}`);
                const fabIcon = document.getElementById(`event-fab-icon-${evt.id}`);

                let ctaBg = '#CCFF00';
                let ctaTextColor = '#000000';
                let ctaShadow = '0 6px 18px rgba(204, 255, 0, 0.45)';

                if (isEventPrivate && !isEventUnlocked) {
                    ctaBg = '#ef4444';
                    ctaTextColor = '#ffffff';
                    ctaShadow = '0 6px 18px rgba(239, 68, 68, 0.45)';
                } else if (isLive) {
                    ctaBg = '#FF2D55';
                    ctaTextColor = '#ffffff';
                    ctaShadow = '0 6px 18px rgba(255, 45, 85, 0.5)';
                } else if (isCancelled) {
                    ctaBg = '#ef4444';
                    ctaTextColor = '#ffffff';
                    ctaShadow = '0 6px 18px rgba(239, 68, 68, 0.4)';
                } else if (isFinished) {
                    ctaBg = '#475569';
                    ctaTextColor = '#ffffff';
                    ctaShadow = '0 6px 18px rgba(0, 0, 0, 0.3)';
                } else if (isJoined) {
                    ctaBg = '#dcfce7';
                    ctaTextColor = '#15803d';
                    ctaShadow = 'none';
                } else if (isWaitlistPending) {
                    ctaBg = 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)';
                    ctaTextColor = '#0b1329';
                    ctaShadow = '0 4px 14px rgba(132, 204, 22, 0.4)';
                } else if (isInWaitlist) {
                    ctaBg = '#f1f5f9';
                    ctaTextColor = '#475569';
                    ctaShadow = 'none';
                } else if (isGenderMismatch && !isJoined) {
                    ctaBg = '#f1f5f9';
                    ctaTextColor = '#94a3b8';
                    ctaShadow = 'none';
                } else if (isFull && !isJoined) {
                    ctaBg = '#fef08a';
                    ctaTextColor = '#854d0e';
                    ctaShadow = '0 4px 12px rgba(234, 179, 8, 0.2)';
                } else {
                    // !isJoined && !isFull -> 'APUNTARME'
                    ctaBg = 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)';
                    ctaTextColor = '#0b1329';
                    ctaShadow = '0 4px 14px rgba(132, 204, 22, 0.4)';
                }

                if (fab) {
                    const isMinCard = card.classList.contains('card-view-minimized');
                    let displayLabel = btnLabel;
                    if (isMinCard) {
                        displayLabel = isFinished ? btnLabel : (isCancelled ? 'ANULADO' : (isLive ? 'LIVE' : (isGenderMismatch && !isJoined ? btnLabel : (btnLabel === 'CLAVE ACCESO 🔒' ? 'CLAVE' : (isJoined ? 'INSCRITO' : (isInWaitlist ? `ESPERA (${waitlistPos})` : (isFull && !isJoined ? 'ESPERA' : 'UNIRME')))))));
                    }
                    if (fabLabel && fabLabel.innerText !== displayLabel) {
                        fabLabel.innerText = displayLabel;
                    }
                    fab.setAttribute('onclick', `event.stopPropagation(); ${fabAction}`);
                    fab.style.setProperty('background', ctaBg, 'important');
                    fab.style.setProperty('color', ctaTextColor, 'important');
                    fab.style.boxShadow = ctaShadow;
                    if (isJoined) {
                        fab.style.border = '1px solid rgba(34, 197, 94, 0.4)';
                    } else if (isGenderMismatch && !isJoined) {
                        fab.style.border = '1px solid rgba(255, 255, 255, 0.15)';
                    } else {
                        fab.style.border = 'none';
                    }
                    if (fabLabel) {
                        fabLabel.style.setProperty('color', ctaTextColor, 'important');
                        fabLabel.style.fontWeight = '950';
                    }
                    if (fabIcon) {
                        fabIcon.className = `fas ${btnIcon}`;
                        fabIcon.style.setProperty('color', ctaTextColor, 'important');
                    }
                    fab.style.animation = isLive ? 'pulse-border 2s infinite' : '';
                }

                // 2B. Update Progress Bar & Capacity State
                const progressBar = document.getElementById(`event-progress-bar-${evt.id}`);
                if (progressBar) {
                    const progress = Math.min((playerCount / maxPlayers) * 100, 100);
                    const progressColor = isFull ? '#FF3B30' : (progress > 80 ? '#eab308' : '#CCFF00');
                    progressBar.style.width = `${progress}%`;
                    progressBar.style.background = progressColor;
                    progressBar.style.boxShadow = `0 0 10px ${progressColor}55`;
                }

                const statusCapacity = document.getElementById(`event-status-capacity-${evt.id}`);
                if (statusCapacity) {
                    const statusText = isFull ? 'COMPLETO' : 'DISPONIBLE';
                    statusCapacity.innerText = statusText;
                    statusCapacity.style.color = isFull ? '#FF3B30' : (isEntreno ? '#a855f7' : '#CCFF00');
                }

                // 3. Update Status Badge
                const statusBadge = document.getElementById(`event-status-badge-${evt.id}`);
                if (statusBadge) {
                    let statusBg = '';
                    let statusColorText = '#fff';
                    let statusGlowColor = 'rgba(0,0,0,0.3)';

                    if (isLive) {
                        statusBg = 'linear-gradient(135deg, #FF2D55, #ff0844)';
                        statusGlowColor = '#FF2D5566';
                    } else if (isCancelled) {
                        statusBg = 'linear-gradient(135deg, #666, #444)';
                    } else if (isFinished) {
                        statusBg = 'linear-gradient(135deg, #555, #333)';
                    } else if (isPairing) {
                        statusBg = 'linear-gradient(135deg, #38bdf8, #0284c7)';
                        statusColorText = '#fff';
                        statusGlowColor = 'rgba(56, 189, 248, 0.4)';
                    } else {
                        if (isEntreno) {
                            statusBg = 'linear-gradient(135deg, #8b5cf6, #6366f1)';
                            statusColorText = '#fff';
                            statusGlowColor = 'rgba(139,92,246,0.4)';
                        } else {
                            statusBg = 'linear-gradient(135deg, #CCFF00, #a3e600)';
                            statusColorText = '#000';
                            statusGlowColor = '#CCFF0055';
                        }
                    }

                    const badgeText = isLive ? 'EN VIVO' : (isCancelled ? 'ANULADO' : (isPairing ? 'EMPAREJANDO' : (isFinished ? 'FINALIZADO' : 'ABIERTA')));
                    const badgeIcon = isLive ? 'fa-broadcast-tower' : (isCancelled ? 'fa-skull-crossbones' : (isFinished ? 'fa-flag-checkered' : (isPairing ? 'fa-shuffle' : 'fa-bolt')));
                    const iconAnim = isLive ? 'animation: status-dot-ping 0.8s ease-in-out infinite; text-shadow: 0 0 8px #fff;' : (!isFinished && !isCancelled ? 'animation: status-dot-ping 1.5s ease-in-out infinite; text-shadow: 0 0 6px #000;' : 'opacity: 0.6;');

                    statusBadge.style.background = statusBg;
                    statusBadge.style.color = statusColorText;
                    statusBadge.style.boxShadow = `0 6px 20px ${statusGlowColor}`;
                    statusBadge.style.animation = isLive ? 'status-shake 0.5s ease-in-out infinite alternate' : '';
                    statusBadge.innerHTML = `<i class="fas ${badgeIcon}" style="font-size: 0.75rem; ${iconAnim}"></i> ${badgeText}`;
                }

                updatedCount++;
            });

            const totalBadge = document.getElementById('events-total-badge');
            if (totalBadge && totalBadge.innerText !== String(events.length)) {
                totalBadge.innerText = String(events.length);
            }

            return updatedCount > 0 && updatedCount === events.length;
        }

        async refreshInstantly(btnEl = null, silent = false) {
            if (!this.isCurrentRouteActive()) return;
            if (this._isRefreshing) return;
            this._isRefreshing = true;

            const icon = document.getElementById('instant-refresh-icon');
            const label = document.getElementById('instant-refresh-label');
            const btn = btnEl || document.getElementById('btn-instant-refresh');

            if (!silent) {
                if (window.navigator && window.navigator.vibrate) window.navigator.vibrate(25);
                if (icon) icon.classList.add('fa-spin');
                if (label) {
                    label.textContent = 'SYNC...';
                    label.style.color = '#72a800';
                }
                if (btn) {
                    btn.style.borderColor = '#72a800';
                    btn.style.background = '#f0fdf4';
                }
            }

            try {
                console.log("⚡ [EventsController] Sincronizando datos frescos con Firestore...");
                let snapA = null, snapE = null;
                try {
                    [snapA, snapE] = await Promise.all([
                        window.db.collection('americanas').get({ source: 'server' }),
                        window.db.collection('entrenos').get({ source: 'server' })
                    ]);
                } catch (serverErr) {
                    console.warn("⚠️ [EventsController] Fallback a get() estándar:", serverErr);
                    [snapA, snapE] = await Promise.all([
                        window.db.collection('americanas').get(),
                        window.db.collection('entrenos').get()
                    ]);
                }

                if (snapA && snapE) {
                    this.state.americanas = snapA.docs.map(d => ({ id: d.id, ...d.data() }));
                    this.state.entrenos = snapE.docs.map(d => ({ id: d.id, ...d.data(), type: 'entreno' }));
                    try {
                        const comb = [...(this.state.americanas || []), ...(this.state.entrenos || [])];
                        if (comb.length > 0) localStorage.setItem('sp_cached_active_events_v2', JSON.stringify(comb));
                    } catch (_) {}
                    this.state.loading = false;
                }

                const currentTab = this.state.activeTab;
                if (currentTab === 'events' || currentTab === 'entrenos') {
                    const todayStr = this.getTodayStr();
                    const events = this.getAllSortedEvents().filter(e => {
                        const isEnt = e.type === 'entreno' || (e.name || e.title || '').toLowerCase().includes('entreno');
                        const isCorrectType = (currentTab === 'entrenos' ? isEnt : !isEnt);
                        if (e.status === 'finished' || e.status === 'cancelled') return false;
                        return isCorrectType && (e.status === 'live' || e.normDate >= todayStr);
                    });

                    const totalBadge = document.getElementById('events-total-badge');
                    if (totalBadge) totalBadge.textContent = `${events.length}`;

                    const patchOk = this.smartUpdate(events);
                    if (!patchOk) {
                        this.render();
                    }
                }

                // Si el modal de inscritos está abierto para un evento, refrescarlo silenciosamente
                const inscritosModal = document.getElementById('inscritos-modal');
                if (inscritosModal && inscritosModal.style.display !== 'none' && this._currentInscritosEventId) {
                    this.showInscritosModal(this._currentInscritosEventId, this._currentInscritosType, true);
                }

                if (!silent) {
                    if (icon) {
                        icon.classList.remove('fa-spin', 'fa-arrows-rotate');
                        icon.classList.add('fa-check');
                        icon.style.color = '#16a34a';
                    }
                    if (label) {
                        label.textContent = '¡LISTO!';
                        label.style.color = '#16a34a';
                    }
                    if (btn) {
                        btn.style.borderColor = '#22c55e';
                        btn.style.background = '#dcfce7';
                    }

                    setTimeout(() => {
                        if (icon) {
                            icon.classList.remove('fa-check');
                            icon.classList.add('fa-arrows-rotate');
                            icon.style.color = '#72a800';
                        }
                        if (label) {
                            label.textContent = 'SYNC';
                            label.style.color = '#64748b';
                        }
                        if (btn) {
                            btn.style.borderColor = '#e2e8f0';
                            btn.style.background = '#f8fafc';
                        }
                    }, 1200);
                }
            } catch (err) {
                console.error("❌ [EventsController] Error en refreshInstantly:", err);
                if (!silent) {
                    if (icon) icon.classList.remove('fa-spin');
                    if (label) label.textContent = 'ERROR';
                    setTimeout(() => {
                        if (label) label.textContent = 'SYNC';
                    }, 1500);
                }
            } finally {
                this._isRefreshing = false;
            }
        }

        startAutoRefreshPolling() {
            if (this._pollingInterval) clearInterval(this._pollingInterval);

            // Polling en segundo plano cada 6.5 segundos
            this._pollingInterval = setInterval(async () => {
                if (!this.isCurrentRouteActive()) {
                    this.stopAutoRefreshPolling();
                    return;
                }
                if (!this.state.viewInitialized) return;
                if (this.state.activeTab !== 'events' && this.state.activeTab !== 'entrenos') return;
                if (document.hidden) return; // Si la app no está en pantalla, no gastar lecturas
                if (this._isRefreshing) return;

                await this.refreshInstantly(null, true);

                // Micro destello en el dot LIVE
                const dot = document.getElementById('instant-refresh-dot');
                if (dot) {
                    dot.style.transform = 'scale(1.4)';
                    setTimeout(() => { if (dot) dot.style.transform = 'scale(1)'; }, 350);
                }
            }, 6500);

            console.log("⏱️ [EventsController] Auto-refresh en segundo plano iniciado (6.5s).");
        }

        stopAutoRefreshPolling() {
            if (this._pollingInterval) {
                clearInterval(this._pollingInterval);
                this._pollingInterval = null;
                console.log("🛑 [EventsController] Auto-refresh en segundo plano detenido.");
            }
        }
    }

    window.EventsController = new EventsController();
    window.renderClubBenefitsModal = () => window.EventsController?.renderClubBenefitsModal();

    window.toggleWeatherDetails = (id) => {
        if (window.EventsController?.toggleWeatherDetails) window.EventsController.toggleWeatherDetails(id);
        else if (window.DashboardView?.toggleWeatherDetails) window.DashboardView.toggleWeatherDetails(id);
    };
    window.toggleTacticalHUD = () => {
        if (window.EventsController?.toggleTacticalHUD) window.EventsController.toggleTacticalHUD();
        else if (window.DashboardView?.toggleTacticalHUD) window.DashboardView.toggleTacticalHUD();
    };

    /**
     * 👁️ Función global para cotillear el perfil completo / carta FUT de un jugador
     * @param {Object|string} playerOrId Objeto jugador o UID
     * @param {Event} [e] Evento DOM opcional para stopPropagation
     */
    window.cotillearJugador = (playerOrId, e) => {
        let event = e;
        let targetId = playerOrId;

        // Si el primer parámetro es un Event DOM
        if (playerOrId && (typeof playerOrId.stopPropagation === 'function' || playerOrId.target)) {
            event = playerOrId;
            targetId = playerOrId.currentTarget?.dataset?.playerId || playerOrId.target?.dataset?.playerId || null;
        }

        if (event && typeof event.stopPropagation === 'function') {
            event.stopPropagation();
        }
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }

        if (!targetId) return;

        try {
            let player = targetId;
            if (typeof targetId === 'string') {
                if (String(targetId).includes('playtomic') || String(targetId).startsWith('pt_')) {
                    if (typeof window.openPlaytomicInfoModal === 'function') {
                        window.openPlaytomicInfoModal(targetId);
                        return;
                    }
                }
                player = (window._currentInscritosPlayersMap && window._currentInscritosPlayersMap[targetId]) || 
                         (window.EventsController?.state?.users?.find?.(u => (u.id === targetId || u.uid === targetId))) ||
                         { id: targetId, uid: targetId, name: 'Jugador' };
            }
            if (player && (player.is_playtomic || player.source === 'playtomic' || String(player.name).toLowerCase().includes('playtomic'))) {
                if (typeof window.openPlaytomicInfoModal === 'function') {
                    window.openPlaytomicInfoModal(player.id || targetId);
                    return;
                }
            }
            if (typeof window.PlayerView?.haptic === 'function') window.PlayerView.haptic(20);

            const cardPayload = {
                user: {
                    id: player.id || player.uid || targetId,
                    uid: player.uid || player.id || targetId,
                    name: player.name || player.displayName || 'Jugador',
                    level: player.level || player.nivel || 3.5,
                    photo_url: player.photo_url || player.photoURL || player.avatar || 'img/logo_somospadel.png',
                    side_preference: player.side_preference || null,
                    play_preference: player.play_preference || null,
                    preferred_side: player.preferred_side || null,
                    position: player.position || player.posicion || null,
                    streak: player.streak || 1,
                    team_somospadel: player.team_somospadel || []
                },
                stats: player.stats || undefined
            };

            const pUid = cardPayload.user.id || cardPayload.user.uid;

            // 1. Prioridad: PadelFutCard (carta interactiva FIFA style)
            if (window.PadelFutCard && typeof window.PadelFutCard.open === 'function') {
                window.PadelFutCard.open(cardPayload);
                return;
            }

            // 2. Fallback: openFutCardFromPlayer
            if (typeof window.openFutCardFromPlayer === 'function') {
                window.openFutCardFromPlayer(player);
                return;
            }

            // 3. Fallback: PlayerView modal
            if (window.PlayerView && typeof window.PlayerView.openPlayerModal === 'function') {
                window.PlayerView.openPlayerModal(pUid);
                return;
            }

            // 4. Fallback: PlayerController
            if (window.PlayerController && typeof window.PlayerController.showPlayerProfile === 'function') {
                window.PlayerController.showPlayerProfile(pUid);
                return;
            }

            // 5. Fallback: Router navigation
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate('profile', { id: pUid });
                return;
            }
        } catch(err) {
            console.error('[cotillearJugador] Error:', err);
        }
    };

    /**
     * Abre inmediatamente un chat privado 1 a 1 con el jugador especificado.
     * @param {Object|string} playerOrId ID o payload del jugador
     * @param {Event} [e] Evento DOM opcional para stopPropagation
     */
    window.openDirectChatWithPlayer = async (playerOrId, e) => {
        let event = e;
        let targetId = playerOrId;

        // Cerrar cualquier modal que pudiera estar activo (carta FUT, quick actions, etc.)
        const futModal = document.getElementById('padel-fut-card-modal');
        if (futModal) futModal.remove();
        const actionModal = document.getElementById('sp-player-action-modal');
        if (actionModal) actionModal.remove();

        if (playerOrId && (typeof playerOrId.stopPropagation === 'function' || playerOrId.target)) {
            event = playerOrId;
            targetId = playerOrId.currentTarget?.dataset?.playerId || playerOrId.target?.dataset?.playerId || null;
        }

        if (event && typeof event.stopPropagation === 'function') {
            event.stopPropagation();
        }
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }

        if (!targetId) return;

        try {
            let player = targetId;
            if (typeof targetId === 'string') {
                const pId = targetId.trim();
                const futData = (window.PadelFutCard?.currentData?.userId === pId) ? window.PadelFutCard.currentData : null;
                player = futData ||
                         (window._currentInscritosPlayersMap && window._currentInscritosPlayersMap[pId]) || 
                         (window.allUsersCache && window.allUsersCache.find(u => (u.id === pId || u.uid === pId))) ||
                         (window.ChatService?._playersCache && window.ChatService._playersCache.find(p => (p.id === pId || p.uid === pId))) ||
                         (window.EventsController?.state?.users?.find?.(u => (u.id === pId || u.uid === pId))) ||
                         { id: pId, uid: pId, name: 'Jugador' };
            }

            const targetUid = player.id || player.uid || player.userId;
            const currentUser = (window.Store && typeof window.Store.getState === 'function' && window.Store.getState('currentUser')) || 
                                window.currentUser || 
                                (window.ChatView && typeof window.ChatView.getCurrentUser === 'function' && window.ChatView.getCurrentUser()) ||
                                null;
            const myUid = currentUser ? (currentUser.id || currentUser.uid) : null;

            if (targetUid && myUid && targetUid === myUid) {
                if (typeof window.alert === 'function') window.alert("¡Ese eres tú! No puedes abrir un chat privado contigo mismo.");
                else if (typeof alert === 'function') alert("¡Ese eres tú! No puedes abrir un chat privado contigo mismo.");
                return;
            }

            if (typeof window.PlayerView?.haptic === 'function') window.PlayerView.haptic(20);

            const targetUserPayload = {
                id: targetUid,
                uid: targetUid,
                name: player.name || player.displayName || 'Jugador',
                photo_url: player.photo_url || player.photoURL || player.avatar || player.photoUrl || 'img/logo_somospadel.png',
                level: player.level || player.nivel || 3.5
            };

            if (window.ChatView && typeof window.ChatView.openDirectChat === 'function') {
                await window.ChatView.openDirectChat(targetUserPayload);
            } else {
                console.warn("[openDirectChatWithPlayer] ChatView no inicializado");
                alert("El chat de SomosPadel se está cargando. Inténtalo de nuevo en unos segundos.");
            }
        } catch (err) {
            console.error("❌ Error en openDirectChatWithPlayer:", err);
        }
    };
})();
