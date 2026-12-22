/**
 * admin-results.js
 * Unified Controller for Results Management (Americanas & Entrenos).
 * Mobile-First Responsive Scoreboard + Optimistic Score Persistence.
 */

window.AdminViews = window.AdminViews || {};

window.AdminController = Object.assign({
    currentRound: 1,
    activeEvent: null,
    activeTab: 'matches', // 'matches', 'standings', 'stats'
    matchesBuffer: [],
    isOfflineEmergency: false,
    _pendingScoreSaves: {},
    _scoreSaveTimers: {},
    _autoRoundResolvedForEvent: null,
    _cascadeCheckedKey: null
}, window.AdminController || {});

/**
 * Normaliza fechas YYYY-MM-DD o DD/MM/YYYY (+ hora opcional) a timestamp comparable.
 */
function parseAdminEventTimestamp(evt) {
    if (!evt || !evt.date) return 0;
    let isoDate = String(evt.date).trim();
    if (isoDate.includes('/')) {
        const parts = isoDate.split('/');
        if (parts.length === 3) {
            const [d, m, y] = parts;
            isoDate = `${y.length === 2 ? '20' + y : y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        }
    }
    let timePart = '12:00';
    if (evt.time && typeof evt.time === 'string') {
        const cleanTime = evt.time.split('-')[0].trim();
        if (/^\d{1,2}:\d{2}$/.test(cleanTime)) {
            const [hh, mm] = cleanTime.split(':');
            timePart = `${String(hh).padStart(2, '0')}:${mm}`;
        }
    }
    const ts = Date.parse(`${isoDate}T${timePart}:00`);
    return Number.isNaN(ts) ? 0 : ts;
}

function escapeHtmlAttr(val) {
    return String(val == null ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

/**
 * Persiste cambios de un partido en Firestore con fallback entre wrapper y colecciones.
 */
async function persistAdminMatchPatch(matchId, patch, forcedType = null) {
    const evt = window.AdminController.activeEvent;
    const type = forcedType || (evt && evt.type) || 'americana';

    if (String(matchId).startsWith('emergency_') || window.AdminController.isOfflineEmergency) {
        if (evt) {
            try {
                localStorage.setItem(`emergency_matches_${evt.id}`, JSON.stringify(window.AdminController.matchesBuffer || []));
            } catch (_) {}
        }
        return true;
    }

    const primaryCollName = (type === 'entreno') ? 'entrenos_matches' : 'matches';
    const secondaryCollName = (type === 'entreno') ? 'matches' : 'entrenos_matches';
    const wrapperColl = (type === 'entreno')
        ? (window.FirebaseDB && window.FirebaseDB.entrenos_matches)
        : (window.FirebaseDB && window.FirebaseDB.matches);

    let lastErr = null;

    if (wrapperColl && typeof wrapperColl.update === 'function') {
        try {
            await wrapperColl.update(matchId, patch);
            return true;
        } catch (err) {
            lastErr = err;
        }
    }

    if (window.db) {
        try {
            await window.db.collection(primaryCollName).doc(matchId).update(patch);
            return true;
        } catch (err1) {
            lastErr = err1;
            try {
                await window.db.collection(secondaryCollName).doc(matchId).update(patch);
                return true;
            } catch (err2) {
                lastErr = err2;
            }
        }
    }

    if (lastErr) throw lastErr;
    return false;
}

/**
 * Sincroniza caché local rápida (NO activa modo emergencia offline).
 */
function saveAdminMatchesCache(eventId, matches) {
    if (!eventId || !Array.isArray(matches)) return;
    try {
        localStorage.setItem(`sp_cached_matches_${eventId}`, JSON.stringify(matches));
        if (window.AdminController.isOfflineEmergency) {
            localStorage.setItem(`emergency_matches_${eventId}`, JSON.stringify(matches));
        }
    } catch (_) {}
}

/**
 * Generic Entry Point
 * @param {string} forcedType - Optional, forces 'americana' or 'entreno' context
 */
window.loadResultsView = async function (forcedType = null) {
    const content = document.getElementById('content-area');
    const titleEl = document.getElementById('page-title');
    if (!content) return;

    if (titleEl) {
        titleEl.textContent = forcedType === 'entreno'
            ? 'Resultados Entrenos'
            : (forcedType === 'americana' ? 'Resultados & Marcadores' : 'Centro de Control de Resultados');
    }
    content.innerHTML = '<div class="loader"></div>';

    let events = [];
    if (!forcedType || forcedType === 'entreno') {
        const ent = await EventService.getAll('entreno');
        events.push(...ent.map(e => ({ ...e, type: 'entreno' })));
    }
    if (!forcedType || forcedType === 'americana') {
        const am = await EventService.getAll('americana');
        events.push(...am.map(e => ({ ...e, type: 'americana' })));
    }

    // Priorizar eventos activos (live/pairing o dentro de ventana +30m), luego más recientes
    const statusWeight = (e) => {
        if (e.status === 'live') return 0;
        if (e.status === 'pairing') return 1;
        if (e.status === 'open') return 2;
        if (e.status === 'finished') return 3;
        return 4;
    };

    events.sort((a, b) => {
        const wa = statusWeight(a);
        const wb = statusWeight(b);
        if (wa !== wb) return wa - wb;
        return parseAdminEventTimestamp(b) - parseAdminEventTimestamp(a);
    });

    let activeEvent = events[0];
    if (window.selectedEventId) {
        const found = events.find(e => e.id === window.selectedEventId);
        if (found) activeEvent = found;
    }

    if (!activeEvent) {
        content.innerHTML = `<div class="glass-card-enterprise text-center" style="padding: 3rem 1.5rem;"><p style="margin:0; font-weight:700; color:#64748b;">No hay eventos disponibles para mostrar resultados.</p></div>`;
        return;
    }

    const prevEventId = window.AdminController.activeEvent && window.AdminController.activeEvent.id;
    if (prevEventId !== activeEvent.id) {
        window.AdminController._autoRoundResolvedForEvent = null;
        window.AdminController._cascadeCheckedKey = null;
        window.AdminController.currentRound = 1;
    }
    window.AdminController.activeEvent = activeEvent;

    // 2. Render UI
    renderResultsFrame(content, activeEvent, events);

    // 3. Load Matches
    renderMatchesGrid(activeEvent.id, activeEvent.type, window.AdminController.currentRound);

    // 4. Clean legacy interval if any
    if (window.AdminController.statusInterval) {
        clearInterval(window.AdminController.statusInterval);
        window.AdminController.statusInterval = null;
    }
};

// Aliases for Sidebar access
window.AdminViews.americanas_results = () => window.loadResultsView('americana');
window.AdminViews.entrenos_results = () => window.loadResultsView('entreno');
window.AdminViews.matches = () => window.loadResultsView();

/**
 * Actualiza pestañas de rondas (resaltado activo + indicador de estado por ronda)
 */
function syncRoundTabsUI(activeRound = window.AdminController.currentRound) {
    const tabsWrap = document.getElementById('round-tabs-container');
    if (!tabsWrap) return;

    const evt = window.AdminController.activeEvent;
    const matches = window.AdminController.matchesBuffer || [];
    const maxBufferRound = matches.length > 0
        ? Math.max(...matches.map(m => parseInt(m.round, 10) || 1))
        : 1;
    const totalRounds = Math.max(6, parseInt(evt && evt.rounds_count, 10) || 6, maxBufferRound, parseInt(activeRound, 10) || 1);

    // Si faltan botones para rondas extra (ej: R7, R8), reconstruir la tira
    const existingButtons = tabsWrap.querySelectorAll('.btn-round-tab');
    if (existingButtons.length !== totalRounds) {
        const roundsArr = [];
        for (let r = 1; r <= totalRounds; r++) roundsArr.push(r);
        tabsWrap.innerHTML = roundsArr.map(r => `
            <button type="button" class="btn-round-tab ${Number(activeRound) === r ? 'active' : ''}"
                    data-round="${r}"
                    onclick="window.Actions.switchRound(${r})">
                <span class="round-tab-label">R${r}</span>
                <span class="round-tab-full">RONDA ${r}</span>
                <span class="round-tab-dot" id="round-dot-${r}"></span>
            </button>
        `).join('');
    }

    let activeBtnEl = null;
    tabsWrap.querySelectorAll('.btn-round-tab').forEach(btn => {
        const rNum = parseInt(btn.dataset.round, 10);
        const isTarget = rNum === Number(activeRound);
        btn.classList.toggle('active', isTarget);
        if (isTarget) activeBtnEl = btn;

        const rMatches = matches.filter(m => (parseInt(m.round, 10) || 1) === rNum);
        const dot = btn.querySelector('.round-tab-dot');
        if (dot) {
            if (rMatches.length === 0) {
                dot.className = 'round-tab-dot is-empty';
                dot.textContent = '';
            } else if (rMatches.every(m => m.status === 'finished' || m.status === 'finalizado')) {
                dot.className = 'round-tab-dot is-done';
                dot.textContent = '✓';
            } else {
                dot.className = 'round-tab-dot is-live';
                dot.textContent = `${rMatches.filter(m => m.status !== 'finished' && m.status !== 'finalizado').length}`;
            }
        }
    });

    if (activeBtnEl && typeof activeBtnEl.scrollIntoView === 'function') {
        try {
            activeBtnEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        } catch (_) {}
    }
}

// Helper: Render Frame
function renderResultsFrame(container, activeEvent, allEvents) {
    const isEntreno = activeEvent.type === 'entreno';
    const color = isEntreno ? '#FF2D55' : '#CCFF00';

    if (window.AdminController.eventUnsubscribe) {
        window.AdminController.eventUnsubscribe();
        window.AdminController.eventUnsubscribe = null;
    }

    const collectionName = isEntreno ? 'entrenos' : 'americanas';

    if (window.db) {
        window.AdminController.eventUnsubscribe = window.db.collection(collectionName).doc(activeEvent.id)
            .onSnapshot(doc => {
                if (doc.exists) {
                    const newData = doc.data();
                    window.AdminController.activeEvent = { ...activeEvent, ...newData };

                    const badge = document.getElementById('event-status-badge');
                    if (badge) {
                        const status = newData.status || 'open';
                        const baseColor = isEntreno ? '#FF2D55' : '#CCFF00';
                        const badgeText = (isEntreno ? 'ENTRENO' : 'TORNEO') + ' • ' + status.toUpperCase();

                        badge.style.color = baseColor;
                        badge.innerHTML = `<span style="width: 6px; height: 6px; border-radius: 50%; background: ${baseColor}; display: inline-block; box-shadow: 0 0 8px ${baseColor};"></span> ${badgeText}`;

                        const titleEl = document.getElementById('event-title-header');
                        if (titleEl && newData.name) titleEl.innerText = newData.name;

                        const courtLabel = document.getElementById('telemetry-courts-label');
                        if (courtLabel && newData.max_courts !== undefined) courtLabel.innerText = `${newData.max_courts} pistas`;

                        const courtInput = document.getElementById('quick-courts');
                        if (courtInput && newData.max_courts !== undefined) courtInput.value = newData.max_courts;

                        const reopenBtn = document.getElementById('btn-reopen-grace-header');
                        if (reopenBtn) {
                            reopenBtn.style.display = status === 'finished' ? 'inline-flex' : 'none';
                        }
                    }
                }
            }, err => {
                console.warn("⚠️ [admin-results] Error escuchando evento en tiempo real:", err?.message || err);
            });
    }

    const totalRounds = Math.max(6, parseInt(activeEvent.rounds_count, 10) || 6);
    const roundsList = [];
    for (let r = 1; r <= totalRounds; r++) roundsList.push(r);

    const formatBadgeHtml = (activeEvent.pair_mode === 'swiss' || (activeEvent.name && activeEvent.name.toUpperCase().includes('SUIZ')))
        ? '<i class="fas fa-flag" style="color: #ef4444;"></i> 🇨🇭 Suizo'
        : ((activeEvent.pair_mode === 'rotating' || activeEvent.pair_mode === 'twister')
            ? '<i class="fas fa-shuffle" style="color: #A78BFA;"></i> 🌪️ Twister'
            : '<i class="fas fa-user-friends" style="color: #60A5FA;"></i> 🔒 Parejas Fijas');

    container.innerHTML = `
        <div class="dashboard-header-pro results-control-header" data-event-type="${isEntreno ? 'entreno' : 'americana'}">
            <div class="results-header-top">
                
                <!-- COLUMNA IZQUIERDA: INFO & METADATA -->
                <div class="results-header-info">
                    <div class="results-brand-row">
                        <div class="results-event-icon">
                            ${isEntreno ? '🏋️' : '🏆'}
                        </div>
                        <div class="results-title-wrap">
                            <span id="event-status-badge" class="results-status-pill" style="color: ${color}; background: rgba(${isEntreno ? '255,45,85' : '204,255,0'}, 0.1); border-color: rgba(${isEntreno ? '255,45,85' : '204,255,0'}, 0.3);">
                                <span style="width: 6px; height: 6px; border-radius: 50%; background: ${color}; display: inline-block; box-shadow: 0 0 8px ${color};"></span>
                                ${isEntreno ? 'ENTRENO' : 'TORNEO'} • ${(activeEvent.status || 'OPEN').toUpperCase()}
                            </span>
                            <h1 id="event-title-header">${escapeHtmlAttr(activeEvent.name || 'Evento')}</h1>
                        </div>
                    </div>

                    <!-- Telemetry Chips Row -->
                    <div class="results-telemetry-row">
                        <div class="results-telemetry-chip">
                            <i class="fas fa-map-marker-alt" style="color: #60A5FA;"></i>
                            <span>${escapeHtmlAttr(activeEvent.location || activeEvent.club || 'Sede SomosPadel')}</span>
                        </div>
                        <div class="results-telemetry-chip">
                            ${formatBadgeHtml}
                        </div>
                        <div class="results-telemetry-chip">
                            <i class="fas fa-table-tennis-paddle-ball" style="color: #F59E0B;"></i>
                            <span id="telemetry-courts-label">${activeEvent.max_courts || 4} pistas</span>
                        </div>
                        ${activeEvent.time ? `
                        <div class="results-telemetry-chip">
                            <i class="fas fa-clock" style="color: #34d399;"></i>
                            <span>${escapeHtmlAttr(activeEvent.time)}${activeEvent.time_end && !String(activeEvent.time).includes('-') ? ' - ' + escapeHtmlAttr(activeEvent.time_end) : ''}</span>
                        </div>` : ''}
                    </div>
                </div>

                <!-- COLUMNA DERECHA: SELECTOR DE EVENTO & STEPPER -->
                <div class="results-selector-col">
                    <div class="results-event-select-wrap">
                        <select id="event-selector" class="pro-input" onchange="window.locationSelectEvent(this.value)">
                            ${allEvents.map(e => {
                                const tag = e.status === 'live' ? '🟢 ' : (e.status === 'finished' ? '🏁 ' : '');
                                return `<option value="${escapeHtmlAttr(e.id)}" ${e.id === activeEvent.id ? 'selected' : ''}>${tag}[${e.type.substring(0, 3).toUpperCase()}] ${escapeHtmlAttr(e.name)} (${escapeHtmlAttr(e.date || '')})</option>`;
                            }).join('')}
                        </select>
                    </div>

                    <div class="results-courts-stepper">
                        <span class="results-courts-label">Gestionar Pistas</span>
                        <div class="results-courts-controls">
                            <button type="button" class="courts-step-btn" onclick="window.Actions.adjustCourts(-1)" aria-label="Menos pistas">−</button>
                            <input type="number" id="quick-courts" class="courts-stepper-input" value="${activeEvent.max_courts || 4}" readonly tabindex="-1">
                            <button type="button" class="courts-step-btn" onclick="window.Actions.adjustCourts(1)" aria-label="Más pistas">+</button>
                        </div>
                    </div>
                </div>

            </div>

            <div class="results-header-divider"></div>

            <!-- FILAS INFERIORES: TABS & ACTION BUTTONS -->
            <div class="results-toolbar-row">
                
                <!-- TABS DE RESULTADOS -->
                <div class="results-tabs-bar">
                    <button type="button" onclick="window.setTab('matches')" class="tab-btn ${window.AdminController.activeTab === 'matches' ? 'active' : ''}" id="tab-matches" style="background:${window.AdminController.activeTab === 'matches' ? color : 'transparent'}; color:${window.AdminController.activeTab === 'matches' ? '#000' : '#94a3b8'};">PARTIDOS</button>
                    <button type="button" onclick="window.setTab('standings')" class="tab-btn ${window.AdminController.activeTab === 'standings' ? 'active' : ''}" id="tab-standings" style="background:${window.AdminController.activeTab === 'standings' ? color : 'transparent'}; color:${window.AdminController.activeTab === 'standings' ? '#000' : '#94a3b8'};">POSICIONES</button>
                    <button type="button" onclick="window.setTab('stats')" class="tab-btn ${window.AdminController.activeTab === 'stats' ? 'active' : ''}" id="tab-stats" style="background:${window.AdminController.activeTab === 'stats' ? color : 'transparent'}; color:${window.AdminController.activeTab === 'stats' ? '#000' : '#94a3b8'};">ESTADÍSTICAS</button>
                </div>

                <!-- ACCIONES DEL EVENTO -->
                <div class="results-actions-wrap">
                    <div class="results-actions-row">
                        <button type="button" id="btn-reopen-grace-header"
                            onclick="window.Actions.reopenEventGrace()"
                            class="results-action-btn results-btn-reopen"
                            style="display: ${activeEvent.status === 'finished' ? 'inline-flex' : 'none'};"
                            title="Reabrir evento durante 30 minutos para terminar de anotar resultados">
                            <i class="fas fa-clock-rotate-left"></i> +30 MIN ACTIVO
                        </button>

                        <button type="button" onclick="window.Actions.generateRound()"
                            class="results-action-btn results-btn-next-round"
                            title="Generar siguiente ronda automáticamente">
                            <i class="fas fa-wand-magic-sparkles"></i> ⚡ ROND+1
                        </button>

                        <button type="button" onclick="window.Actions.openManualRoundModal()"
                            class="results-action-btn results-btn-manual"
                            title="Definir o editar manualmente los partidos y pistas de esta ronda">
                            <i class="fas fa-sliders"></i> ✍️ Ronda Manual
                        </button>

                        <div class="results-tools-wrapper" id="tools-dropdown-wrapper">
                            <button type="button" onclick="window.Actions.toggleToolsDropdown(event)" id="btn-tools-dropdown"
                                class="results-action-btn results-btn-tools">
                                <i class="fas fa-tools"></i> HERRAMIENTAS <i class="fas fa-chevron-down" style="font-size: 0.55rem; opacity: 0.75;"></i>
                            </button>
                            
                            <!-- MENÚ FLOTANTE HERRAMIENTAS -->
                            <div id="tools-dropdown-menu" class="results-tools-menu" style="display: none;">
                                <div class="results-tools-header">
                                    <span>🛠️ Herramientas de Control</span>
                                    <button type="button" class="results-tools-close" onclick="window.Actions.toggleToolsDropdown()" aria-label="Cerrar">✕</button>
                                </div>

                                <div class="results-tool-item">
                                    <button type="button" onclick="window.Actions.sanitizeCurrentRound(); window.Actions.toggleToolsDropdown()" class="results-tool-btn tool-amber">
                                        <span class="results-tool-icon"><i class="fas fa-broom"></i></span>
                                        <span>Sanear Ronda</span>
                                    </button>
                                    <p class="action-help-text" style="display: none;">Limpia partidos duplicados o fantasma si hubo micro-cortes de red.</p>
                                </div>

                                <div class="results-tool-item">
                                    <button type="button" onclick="window.Actions.repairCurrentRound(); window.Actions.toggleToolsDropdown()" class="results-tool-btn tool-green">
                                        <span class="results-tool-icon"><i class="fas fa-wrench"></i></span>
                                        <span>Reparar Pistas</span>
                                    </button>
                                    <p class="action-help-text" style="display: none;">Detecta jugadores sin partido y reconstruye sus pistas de juego.</p>
                                </div>

                                ${activeEvent.pair_mode === 'rotating' || activeEvent.pair_mode === 'twister' || activeEvent.pair_mode === 'swiss' || activeEvent.type === 'entreno' ? `
                                <div class="results-tool-item">
                                    <button type="button" onclick="window.Actions.resetEvent(true); window.Actions.toggleToolsDropdown()" class="results-tool-btn tool-orange">
                                        <span class="results-tool-icon"><i class="fas fa-dice"></i></span>
                                        <span>Reiniciar con Azar</span>
                                    </button>
                                    <p class="action-help-text" style="display: none;">Reinicia y regenera la Ronda 1 con parejas al 100% de azar (social).</p>
                                </div>
                                ` : ''}

                                <div class="results-tools-sep"></div>

                                <div class="results-tool-item">
                                    <button type="button" onclick="window.Actions.resetEvent(); window.Actions.toggleToolsDropdown()" class="results-tool-btn tool-red">
                                        <span class="results-tool-icon"><i class="fas fa-rotate"></i></span>
                                        <span>Reiniciar Balanceado</span>
                                    </button>
                                    <p class="action-help-text" style="display: none;">⚠️ Borra TODOS los partidos y regenera la Ronda 1 por niveles.</p>
                                </div>

                                <div id="btn-purge-safe-wrapper" class="results-tool-item" style="display: none;">
                                    <button type="button" id="btn-purge-safe" onclick="window.Actions.purgeFutureRoundsFromUI(); window.Actions.toggleToolsDropdown()" class="results-tool-btn tool-red">
                                        <span class="results-tool-icon"><i class="fas fa-trash-alt"></i></span>
                                        <span>Borrar Posteriores</span>
                                    </button>
                                    <p class="action-help-text" style="display: none;">Elimina rondas siguientes para corregir resultados anteriores.</p>
                                </div>

                                ${activeEvent.status !== 'finished' ? `
                                <div class="results-tool-item">
                                    <button type="button" onclick="window.Actions.finishEvent(); window.Actions.toggleToolsDropdown()" class="results-tool-btn tool-slate">
                                        <span class="results-tool-icon"><i class="fas fa-flag-checkered"></i></span>
                                        <span>Finalizar Evento</span>
                                    </button>
                                </div>` : ''}
                            </div>
                        </div>

                        <button type="button" onclick="window.Actions.shareStandings()"
                            class="results-action-btn results-btn-share"
                            title="Copiar clasificación para WhatsApp">
                            <i class="fas fa-share-nodes"></i> COMPARTIR
                        </button>

                        <button type="button" onclick="window.Actions.toggleHelpMode()" id="btn-toggle-help"
                            class="results-action-btn results-btn-help"
                            title="Activar Modo Ayuda">
                            <i class="fas fa-question"></i>
                        </button>
                    </div>
                </div>

            </div>

            <!-- PESTAÑAS DE RONDAS -->
            <div id="round-tabs-container" class="results-round-tabs" style="display: ${window.AdminController.activeTab === 'matches' ? 'flex' : 'none'};">
                ${roundsList.map(r => `
                    <button type="button" class="btn-round-tab ${window.AdminController.currentRound === r ? 'active' : ''}"
                            data-round="${r}"
                            onclick="window.Actions.switchRound(${r})">
                        <span class="round-tab-label">R${r}</span>
                        <span class="round-tab-full">RONDA ${r}</span>
                        <span class="round-tab-dot" id="round-dot-${r}"></span>
                    </button>`).join('')}
            </div>

        </div>

        <div id="results-main-layout" class="results-main-layout ${window.AdminController.activeTab !== 'matches' ? 'is-single-col' : ''}">
            <div id="matches-grid"><div class="loader"></div></div>
            <div id="results-sidebar-column" class="results-sidebar-col" style="display: ${window.AdminController.activeTab === 'matches' ? 'flex' : 'none'};">
                <!-- CLASIFICACIÓN -->
                <div id="sidebar-container" class="glass-card-enterprise results-side-card">
                    <h3 class="results-side-title"><i class="fas fa-ranking-star" style="color:#eab308;"></i> CLASIFICACIÓN EN VIVO</h3>
                    <div id="standings-list"></div>
                </div>
                <!-- PRESENCIA EN TIEMPO REAL -->
                <div class="glass-card-enterprise results-side-card" style="border-color: rgba(16,185,129,0.35);">
                    <h3 class="results-side-title" style="color:#059669 !important;">
                        <i class="fas fa-satellite-dish"></i> RADAR DE PRESENCIA
                    </h3>
                    <div id="presence-list">
                        <div style="color:#64748b; font-size:0.78rem; text-align:center; padding:10px;">Cargando presencias...</div>
                    </div>
                    <div style="margin-top:8px; font-size:0.65rem; color:#94a3b8; text-align:center;">Actualización automática cada 30s</div>
                </div>
            </div>
        </div>
    `;

    startPresenceRadar(activeEvent);
}

async function renderMatchesGrid(eventId, type, round) {
    const container = document.getElementById('matches-grid');
    if (!container) return;

    // Clear previous Firestore match listeners
    if (window.AdminController.matchesUnsubscribers) {
        window.AdminController.matchesUnsubscribers.forEach(u => u && u());
    }
    window.AdminController.matchesUnsubscribers = [];
    if (window.AdminController.matchesUnsubscribe) {
        window.AdminController.matchesUnsubscribe();
        window.AdminController.matchesUnsubscribe = null;
    }

    if (!container.querySelector('.admin-match-card') && !container.querySelector('.smart-grid')) {
        container.innerHTML = '<div class="loader"></div>';
    }

    // Comprobar si el evento fue puesto explícitamente en modo emergencia local
    const explicitEmergency = localStorage.getItem(`sp_emergency_mode_${eventId}`) === '1';
    window.AdminController.isOfflineEmergency = explicitEmergency;

    // Precarga instantánea desde caché local (sin activar erróneamente modo emergencia)
    let preloaded = null;
    try {
        const raw = explicitEmergency
            ? (localStorage.getItem(`emergency_matches_${eventId}`) || localStorage.getItem(`sp_cached_matches_${eventId}`))
            : localStorage.getItem(`sp_cached_matches_${eventId}`);
        if (raw) preloaded = JSON.parse(raw);
    } catch (_) {}

    if (preloaded && Array.isArray(preloaded) && preloaded.length > 0) {
        window.AdminController.matchesBuffer = preloaded;
    } else if (!Array.isArray(window.AdminController.matchesBuffer)) {
        window.AdminController.matchesBuffer = [];
    }

    const resolveInitialActiveRoundIfNeeded = (buffer) => {
        if (window.AdminController._autoRoundResolvedForEvent === eventId) return;
        if (!Array.isArray(buffer) || buffer.length === 0) return;

        window.AdminController._autoRoundResolvedForEvent = eventId;
        const roundsPresent = [...new Set(buffer.map(m => parseInt(m.round, 10) || 1))].sort((a, b) => a - b);
        let bestRound = roundsPresent[roundsPresent.length - 1] || 1;
        for (const rNum of roundsPresent) {
            const rMatches = buffer.filter(m => (parseInt(m.round, 10) || 1) === rNum);
            if (rMatches.some(m => m.status !== 'finished' && m.status !== 'finalizado')) {
                bestRound = rNum;
                break;
            }
        }
        round = bestRound;
        window.AdminController.currentRound = bestRound;
    };

    const updateUI = () => {
        const gridContainer = document.getElementById('matches-grid');
        if (!gridContainer) return;

        const currentR = window.AdminController.currentRound || round || 1;
        syncRoundTabsUI(currentR);
        renderStandingsInternal(window.AdminController.matchesBuffer);

        // Actualizar visibilidad de "Borrar Posteriores"
        const maxR = window.AdminController.matchesBuffer.length > 0
            ? Math.max(...window.AdminController.matchesBuffer.map(m => parseInt(m.round, 10) || 1))
            : 1;
        const btnPurgeWrapper = document.getElementById('btn-purge-safe-wrapper');
        if (btnPurgeWrapper) btnPurgeWrapper.style.display = (currentR < maxR) ? 'flex' : 'none';

        if (window.AdminController.activeTab === 'standings') {
            gridContainer.innerHTML = `<div class="glass-card-enterprise results-full-standings-card">
                <h2 class="results-section-heading"><i class="fas fa-trophy" style="color:#eab308;"></i> Clasificación General</h2>
                <div id="standings-full-target"></div>
            </div>`;
            renderStandingsInternal(window.AdminController.matchesBuffer, document.getElementById('standings-full-target'), true);
            return;
        }

        if (window.AdminController.activeTab === 'stats') {
            renderFullStatsView(gridContainer, window.AdminController.matchesBuffer);
            return;
        }

        const roundMatches = window.AdminController.matchesBuffer
            .filter(m => (parseInt(m.round, 10) || 1) === Number(currentR))
            .sort((a, b) => (parseInt(a.court, 10) || 0) - (parseInt(b.court, 10) || 0));

        // Limpiar aviso offline si ya volvimos a estar online
        const existingBanner = gridContainer.querySelector('#emergency-offline-notice');
        if (!window.AdminController.isOfflineEmergency && existingBanner) {
            existingBanner.remove();
        }

        if (roundMatches.length === 0) {
            gridContainer.innerHTML = `
            <div class="glass-card-enterprise results-empty-round">
                <div style="font-size: 2.2rem; margin-bottom: 8px;">🎾</div>
                <h3 style="margin: 0 0 6px 0; font-weight: 900; color: #0f172a;">Sin partidos en Ronda ${currentR}</h3>
                <p style="margin: 0 0 16px 0; color: #64748b; font-size: 0.88rem;">Pulsa <b>⚡ ROND+1</b> o <b>✍️ Ronda Manual</b> para crear los cruces de esta ronda.</p>
                <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                    <button type="button" onclick="window.Actions.generateRound(${currentR})" class="btn-primary-pro" style="padding: 12px 20px; font-weight: 900; border-radius: 12px;">
                        ⚡ GENERAR RONDA ${currentR}
                    </button>
                    <button type="button" onclick="window.Actions.openManualRoundForRound(${currentR})" class="btn-outline-pro" style="padding: 12px 18px; font-weight: 800; border-radius: 12px;">
                        ✍️ DEFINIR A MANO
                    </button>
                </div>
            </div>`;
            return;
        }

        // Eliminar estado vacío o loader si existía
        const loaderOrEmpty = gridContainer.querySelector('.loader, .results-empty-round');
        if (loaderOrEmpty) loaderOrEmpty.remove();

        if (window.AdminController.isOfflineEmergency && !gridContainer.querySelector('#emergency-offline-notice')) {
            gridContainer.insertAdjacentHTML('afterbegin', `
                <div id="emergency-offline-notice" class="results-offline-banner">
                    <span>⚠️ <b>MODO LOCAL OFFLINE:</b> Sin conexión con Firebase. Los resultados se guardan en este dispositivo.</span>
                    <span class="results-offline-pill">LOCAL</span>
                </div>
            `);
        }

        let grid = gridContainer.querySelector('.smart-grid');
        if (!grid) {
            gridContainer.insertAdjacentHTML('beforeend', `<div class="smart-grid admin-matches-smart-grid"></div>`);
            grid = gridContainer.querySelector('.smart-grid');
        }

        const validIds = new Set();

        roundMatches.forEach(match => {
            validIds.add(String(match.id));
            const cardId = `card-${match.id}`;
            const el = document.getElementById(cardId);
            const isFinished = match.status === 'finished' || match.status === 'finalizado';

            if (el) {
                const wasFinished = el.dataset.finished === '1';
                if (wasFinished !== isFinished) {
                    // Si cambió estado (en juego <-> finalizado), re-renderizar tarjeta completa para mantener botones 100% sincronizados
                    el.outerHTML = renderMatchCard(match);
                } else {
                    const scoreA = parseInt(match.score_a, 10) || 0;
                    const scoreB = parseInt(match.score_b, 10) || 0;

                    const sA_el = document.getElementById(`score-a-${match.id}`);
                    const sB_el = document.getElementById(`score-b-${match.id}`);
                    if (sA_el) {
                        if (sA_el.innerText !== String(scoreA)) sA_el.innerText = String(scoreA);
                        sA_el.classList.toggle('is-leading', scoreA > scoreB);
                    }
                    if (sB_el) {
                        if (sB_el.innerText !== String(scoreB)) sB_el.innerText = String(scoreB);
                        sB_el.classList.toggle('is-leading', scoreB > scoreA);
                    }

                    const nameAEl = document.getElementById(`name-a-${match.id}`);
                    const nameBEl = document.getElementById(`name-b-${match.id}`);
                    const teamAStr = formatMatchTeamNames(match.teamA || match.team_a_names);
                    const teamBStr = formatMatchTeamNames(match.teamB || match.team_b_names);
                    if (nameAEl && nameAEl.innerText !== teamAStr) nameAEl.innerText = teamAStr;
                    if (nameBEl && nameBEl.innerText !== teamBStr) nameBEl.innerText = teamBStr;

                    const btnFinish = document.getElementById(`btn-finish-${match.id}`);
                    if (btnFinish && !isFinished) {
                        btnFinish.classList.toggle('is-ready', scoreA > 0 || scoreB > 0);
                    }
                }
            } else {
                grid.insertAdjacentHTML('beforeend', renderMatchCard(match));
            }
        });

        grid.querySelectorAll('.admin-match-card').forEach(card => {
            const id = card.id.replace('card-', '');
            if (!validIds.has(id)) card.remove();
        });

        // Prompt de siguiente ronda cuando todos los partidos de la última ronda han finalizado
        const maxMatchRound = Math.max(...window.AdminController.matchesBuffer.map(m => parseInt(m.round, 10) || 1));
        const isCurrentRoundFinished = roundMatches.length > 0 && roundMatches.every(m => m.status === 'finished' || m.status === 'finalizado');

        const existingPrompt = document.getElementById('admin-next-round-prompt');
        if (existingPrompt) existingPrompt.remove();

        if (isCurrentRoundFinished && Number(currentR) === maxMatchRound) {
            const promptHTML = `
                <div id="admin-next-round-prompt" class="glass-card-enterprise results-next-round-cta">
                    <h2 style="margin: 0 0 8px 0; font-weight: 950; font-size: 1.2rem; color: #0f172a !important;">🎯 RONDA ${currentR} COMPLETADA</h2>
                    <p style="color: #475569 !important; margin: 0 0 16px 0; font-size: 0.9rem;">Todos los partidos de esta ronda están confirmados. ¿Generamos la Ronda ${Number(currentR) + 1}?</p>
                    <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                        <button type="button" onclick="window.Actions.generateRound(${Number(currentR) + 1})" class="btn-primary-pro" style="padding: 13px 24px; font-size: 0.92rem; font-weight: 900; border-radius: 12px;">
                            🚀 GENERAR RONDA ${Number(currentR) + 1}
                        </button>
                        <button type="button" onclick="window.Actions.openManualRoundForRound(${Number(currentR) + 1})" class="btn-outline-pro" style="padding: 13px 20px; font-size: 0.9rem; font-weight: 800; border-radius: 12px;">
                            ✍️ DEFINIR RONDA ${Number(currentR) + 1} A MANO
                        </button>
                    </div>
                </div>
            `;
            grid.insertAdjacentHTML('beforeend', promptHTML);
        }
    };

    if (window.AdminController.matchesBuffer.length > 0) {
        resolveInitialActiveRoundIfNeeded(window.AdminController.matchesBuffer);
        updateUI();
    }

    // Si estamos en modo emergencia explícito con partidos locales `emergency_`, no sobrescribir con snapshot vacío
    if (explicitEmergency && window.AdminController.matchesBuffer.some(m => String(m.id).startsWith('emergency_'))) {
        return;
    }

    const primaryColl = (type === 'entreno') ? 'entrenos_matches' : 'matches';

    let snapshotFired = false;
    const fallbackTimer = setTimeout(async () => {
        if (snapshotFired) return;
        console.warn("⚠️ [admin-results] Tiempo de espera agotado conectando a Firestore (6.5s). Revisando caché...");

        if (window.AdminController.matchesBuffer && window.AdminController.matchesBuffer.length > 0) {
            window.AdminController.isOfflineEmergency = true;
            updateUI();
            return;
        }

        if (window.CacheService) {
            try {
                const cached = await window.CacheService.get('matches', `event_${eventId}`);
                if (cached && Array.isArray(cached) && cached.length > 0) {
                    window.AdminController.matchesBuffer = cached;
                    window.AdminController.isOfflineEmergency = true;
                    resolveInitialActiveRoundIfNeeded(cached);
                    updateUI();
                    return;
                }
            } catch (_) {}
        }

        container.innerHTML = `
            <div class="glass-card-enterprise text-center" style="padding: 2rem 1.25rem; border: 1.5px solid #f59e0b !important; max-width: 620px; margin: 1.5rem auto; border-radius: 18px;">
                <div style="font-size: 2.5rem; margin-bottom: 0.6rem;">⚡</div>
                <h3 style="color: #b45309 !important; margin: 0 0 8px 0; font-weight: 900; font-size: 1.15rem;">
                    CONEXIÓN LENTA O SIN ACCESO A FIREBASE
                </h3>
                <p style="color: #475569 !important; font-size: 0.88rem; line-height: 1.5; margin: 0 auto 1.4rem auto;">
                    No hemos recibido respuesta de la nube a tiempo. Puedes reintentar o continuar anotando resultados en Modo Local sin interrupciones.
                </p>
                <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                    <button type="button" onclick="window.loadResultsView('${type}')" class="btn-primary-pro" style="padding: 12px 22px; font-weight:900; border-radius: 12px;">
                        🔄 REINTENTAR CONEXIÓN
                    </button>
                    <button type="button" onclick="window.Actions.startLocalEmergencyMode()" class="btn-outline-pro" style="padding: 12px 20px; font-weight:800; border-radius: 12px;">
                        ⚡ MODO LOCAL (OFFLINE)
                    </button>
                </div>
            </div>`;
    }, 6500);

    try {
        const sub = window.db.collection(primaryColl)
            .where('americana_id', '==', eventId)
            .onSnapshot(snap => {
                snapshotFired = true;
                clearTimeout(fallbackTimer);

                // Conectado en vivo: limpiar bandera de emergencia
                window.AdminController.isOfflineEmergency = false;
                try { localStorage.removeItem(`sp_emergency_mode_${eventId}`); } catch (_) {}

                const pendingMap = window.AdminController._pendingScoreSaves || {};
                const freshDocs = snap.docs.map(d => {
                    const data = { id: d.id, ...d.data() };
                    // Respetar ediciones optimistas que aún estén enviándose a Firestore
                    if (pendingMap[d.id]) {
                        Object.assign(data, pendingMap[d.id]);
                    }
                    return data;
                });

                window.AdminController.matchesBuffer = freshDocs;
                resolveInitialActiveRoundIfNeeded(freshDocs);

                try {
                    if (window.CacheService && freshDocs.length > 0) {
                        window.CacheService.set('matches', `event_${eventId}`, freshDocs);
                    }
                    saveAdminMatchesCache(eventId, freshDocs);
                } catch (_) {}

                updateUI();
            }, async err => {
                snapshotFired = true;
                clearTimeout(fallbackTimer);
                console.error("❌ Error en onSnapshot de partidos:", err);

                if (window.CacheService) {
                    try {
                        const cached = await window.CacheService.get('matches', `event_${eventId}`);
                        if (cached && Array.isArray(cached) && cached.length > 0) {
                            window.AdminController.matchesBuffer = cached;
                            window.AdminController.isOfflineEmergency = true;
                            resolveInitialActiveRoundIfNeeded(cached);
                            updateUI();
                            return;
                        }
                    } catch (_) {}
                }

                try {
                    const localRaw = localStorage.getItem(`emergency_matches_${eventId}`) || localStorage.getItem(`sp_cached_matches_${eventId}`);
                    if (localRaw) {
                        const parsed = JSON.parse(localRaw);
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            window.AdminController.matchesBuffer = parsed;
                            window.AdminController.isOfflineEmergency = true;
                            resolveInitialActiveRoundIfNeeded(parsed);
                            updateUI();
                            return;
                        }
                    }
                } catch (_) {}

                const msg = err?.message || String(err || '');
                container.innerHTML = `
                    <div class="glass-card-enterprise text-center" style="padding: 2rem 1.25rem; border: 1.5px solid #ef4444 !important; max-width: 620px; margin: 1.5rem auto; border-radius: 16px;">
                        <i class="fas fa-exclamation-triangle" style="font-size: 2.4rem; color: #ef4444 !important; margin-bottom: 0.8rem;"></i>
                        <h3 style="color: #dc2626 !important; margin: 0 0 8px 0; font-weight: 900; font-size: 1.15rem;">
                            NO SE PUDIERON CARGAR LOS PARTIDOS
                        </h3>
                        <p style="color: #475569 !important; font-size: 0.88rem; line-height: 1.5; margin: 0 auto 1.4rem auto;">
                            ${escapeHtmlAttr(msg)}
                        </p>
                        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
                            <button type="button" onclick="window.loadResultsView('${type}')" class="btn-primary-pro" style="padding: 12px 22px; font-weight:900; border-radius: 12px;">🔄 REINTENTAR</button>
                            <button type="button" onclick="window.Actions.startLocalEmergencyMode()" class="btn-outline-pro" style="padding: 12px 20px; font-weight:800; border-radius: 12px;">⚡ MODO LOCAL (OFFLINE)</button>
                        </div>
                    </div>`;
            });

        window.AdminController.matchesUnsubscribers = [sub];
    } catch (e) {
        container.innerHTML = `<div class="glass-card-enterprise" style="padding:1.5rem; color:#dc2626 !important;">Error: ${escapeHtmlAttr(e.message)}</div>`;
    }
}

// Exponer globalmente para llamadas desde window.setTab, switchRound y módulos externos
window.renderMatchesGrid = renderMatchesGrid;

function formatMatchPlayerShort(fullName) {
    if (!fullName) return '';
    const parts = String(fullName).trim().split(/\s+/);
    if (parts.length <= 2) return parts.join(' ');
    return `${parts[0]} ${parts[1]}`;
}

function formatMatchTeamNames(names) {
    if (!names) return 'Equipo';
    if (Array.isArray(names)) return names.map(n => formatMatchPlayerShort(n)).filter(Boolean).join(' / ') || 'Equipo';
    if (typeof names === 'string' && names.includes(' / ')) {
        return names.split(' / ').map(n => formatMatchPlayerShort(n)).filter(Boolean).join(' / ');
    }
    return formatMatchPlayerShort(names);
}

function renderMatchCard(match) {
    const isFinished = match.status === 'finished' || match.status === 'finalizado';
    const sA = parseInt(match.score_a, 10) || 0;
    const sB = parseInt(match.score_b, 10) || 0;

    const teamA = formatMatchTeamNames(match.teamA || match.team_a_names);
    const teamB = formatMatchTeamNames(match.teamB || match.team_b_names);

    const presenceCache = window._presenceCache || {};
    const teamAIds = match.team_a_ids || [];
    const teamBIds = match.team_b_ids || [];
    const aPresent = teamAIds.some(id => presenceCache[id]);
    const bPresent = teamBIds.some(id => presenceCache[id]);
    const presenceBadgeA = aPresent ? '<span class="amc-presence-pill" title="Jugadores en el club"><i class="fas fa-location-dot"></i> EN CLUB</span>' : '';
    const presenceBadgeB = bPresent ? '<span class="amc-presence-pill" title="Jugadores en el club"><i class="fas fa-location-dot"></i> EN CLUB</span>' : '';

    const aWon = isFinished && sA > sB;
    const bWon = isFinished && sB > sA;
    const safeId = escapeHtmlAttr(match.id);

    return `
        <div id="card-${safeId}" data-finished="${isFinished ? '1' : '0'}" class="glass-card-enterprise match-card admin-match-card ${isFinished ? 'is-finished' : 'is-live'}">
            <!-- CABECERA DE PISTA Y UTILIDADES -->
            <div class="amc-header">
                <div class="amc-header-left">
                    <span class="amc-court-badge">PISTA ${escapeHtmlAttr(match.court || 1)}</span>
                    <div id="status-${safeId}" class="amc-status-wrap">
                        ${isFinished
                            ? '<span class="amc-status-pill is-done"><i class="fas fa-check"></i> FINALIZADO</span>'
                            : '<span class="amc-status-pill is-live">⚡ EN JUEGO</span>'}
                    </div>
                </div>
                <div class="amc-header-actions">
                    <button type="button" class="amc-icon-btn" onclick="window.Actions.swapPlayerInMatch('${safeId}')" title="Sustituir jugador en este partido" aria-label="Sustituir jugador">
                        <i class="fas fa-user-pen"></i>
                    </button>
                    ${window.OcrService ? `
                    <button type="button" class="amc-icon-btn" onclick="window.Actions.scanMatchScore('${safeId}')" title="Escanear marcador con cámara" aria-label="Escanear marcador">
                        <i class="fas fa-camera"></i>
                    </button>` : ''}
                    <button type="button" class="amc-icon-btn is-danger" onclick="window.Actions.deleteMatch('${safeId}')" title="Eliminar este partido" aria-label="Eliminar partido">
                        <i class="fas fa-trash-can"></i>
                    </button>
                </div>
            </div>

            <!-- MARCADOR VERTICAL TÁCTIL (MÓVIL & DESKTOP) -->
            <div class="amc-body">
                <!-- PAREJA A -->
                <div class="amc-team-row ${aWon ? 'is-winner' : ''}">
                    <div class="amc-team-info">
                        <div class="amc-team-meta">
                            <span class="amc-pair-tag">PAREJA A</span>
                            ${aWon ? '<span class="amc-win-tag"><i class="fas fa-trophy"></i> GANADOR</span>' : ''}
                            ${presenceBadgeA}
                        </div>
                        <div id="name-a-${safeId}" class="amc-team-names">${escapeHtmlAttr(teamA)}</div>
                    </div>
                    <div class="amc-stepper">
                        <button type="button" class="amc-step-btn amc-step-minus" onclick="window.Actions.adjustScore('${safeId}', 'score_a', -1)" aria-label="Restar juego Pareja A">−</button>
                        <button type="button" id="score-a-${safeId}" class="amc-score-display ${sA > sB ? 'is-leading' : ''}" onclick="window.Actions.manualScoreEdit('${safeId}', 'score_a')" title="Toca para elegir puntuación rápida">${sA}</button>
                        <button type="button" class="amc-step-btn amc-step-plus" onclick="window.Actions.adjustScore('${safeId}', 'score_a', 1)" aria-label="Sumar juego Pareja A">+</button>
                    </div>
                </div>

                <div class="amc-vs-divider"><span>VS</span></div>

                <!-- PAREJA B -->
                <div class="amc-team-row ${bWon ? 'is-winner' : ''}">
                    <div class="amc-team-info">
                        <div class="amc-team-meta">
                            <span class="amc-pair-tag">PAREJA B</span>
                            ${bWon ? '<span class="amc-win-tag"><i class="fas fa-trophy"></i> GANADOR</span>' : ''}
                            ${presenceBadgeB}
                        </div>
                        <div id="name-b-${safeId}" class="amc-team-names">${escapeHtmlAttr(teamB)}</div>
                    </div>
                    <div class="amc-stepper">
                        <button type="button" class="amc-step-btn amc-step-minus" onclick="window.Actions.adjustScore('${safeId}', 'score_b', -1)" aria-label="Restar juego Pareja B">−</button>
                        <button type="button" id="score-b-${safeId}" class="amc-score-display ${sB > sA ? 'is-leading' : ''}" onclick="window.Actions.manualScoreEdit('${safeId}', 'score_b')" title="Toca para elegir puntuación rápida">${sB}</button>
                        <button type="button" class="amc-step-btn amc-step-plus" onclick="window.Actions.adjustScore('${safeId}', 'score_b', 1)" aria-label="Sumar juego Pareja B">+</button>
                    </div>
                </div>

                <!-- BOTONES DE CONFIRMACIÓN / REAPERTURA -->
                <div class="amc-footer">
                    ${isFinished ? `
                        <div class="amc-confirmed-bar">
                            <span class="amc-confirmed-label"><i class="fas fa-circle-check"></i> RESULTADO CONFIRMADO</span>
                            <button type="button" class="amc-reopen-btn" onclick="window.Actions.finishMatch('${safeId}', false)">
                                <i class="fas fa-rotate-left"></i> CORREGIR
                            </button>
                        </div>
                    ` : `
                        <button type="button" id="btn-finish-${safeId}" class="amc-confirm-btn ${(sA > 0 || sB > 0) ? 'is-ready' : ''}"
                                onclick="window.Actions.finishMatch('${safeId}', true)">
                            <i class="fas fa-check-circle"></i> CONFIRMAR RESULTADO
                        </button>
                    `}
                </div>
            </div>
        </div>
    `;
}

function renderStandingsInternal(matches, targetEl = null, isFullView = false) {
    const container = targetEl || document.getElementById('standings-list');
    if (!container) return;

    const stats = {};
    const evt = window.AdminController.activeEvent;
    const isSwiss = evt && (evt.pair_mode === 'swiss' || (evt.name && evt.name.toUpperCase().includes('SUIZ')));
    const isIndividual = isSwiss || (evt && (evt.pair_mode === 'rotating' || evt.pair_mode === 'twister' || (evt.name && evt.name.toUpperCase().includes('TWISTER'))));

    (matches || []).forEach(m => {
        if (m.status === 'finished' || m.status === 'finalizado') {
            const sA = parseInt(m.score_a || 0, 10);
            const sB = parseInt(m.score_b || 0, 10);

            const processTeams = (namesGroup, fallbackTeamStr, scoreWon, scoreLost) => {
                let namesToProcess = [];
                if (Array.isArray(namesGroup) && namesGroup.length > 0) {
                    namesToProcess = isIndividual ? namesGroup : [namesGroup.join(' / ')];
                } else if (typeof namesGroup === 'string' && namesGroup.trim()) {
                    namesToProcess = isIndividual && namesGroup.includes(' / ')
                        ? namesGroup.split(' / ').map(s => s.trim())
                        : [namesGroup];
                } else if (typeof fallbackTeamStr === 'string' && fallbackTeamStr.trim()) {
                    namesToProcess = isIndividual && fallbackTeamStr.includes(' / ')
                        ? fallbackTeamStr.split(' / ').map(s => s.trim())
                        : [fallbackTeamStr];
                }

                namesToProcess.forEach(name => {
                    if (!name || name.includes('VACANTE')) return;
                    if (!stats[name]) stats[name] = { played: 0, games: 0, games_lost: 0, diff: 0, wins: 0 };
                    stats[name].played++;
                    stats[name].games += scoreWon;
                    stats[name].games_lost += scoreLost;
                    stats[name].diff = stats[name].games - stats[name].games_lost;
                    if (scoreWon > scoreLost) stats[name].wins++;
                });
            };

            processTeams(m.team_a_names, m.teamA, sA, sB);
            processTeams(m.team_b_names, m.teamB, sB, sA);
        }
    });

    const sorted = Object.entries(stats)
        .map(([k, v]) => ({ name: k, ...v }))
        .sort((a, b) => {
            if (b.games !== a.games) return b.games - a.games;
            if (b.diff !== a.diff) return b.diff - a.diff;
            return b.wins - a.wins;
        });

    if (sorted.length === 0) {
        container.innerHTML = '<div style="padding:1.2rem; color:#64748b !important; font-size:0.85rem; text-align:center;">Esperando partidos confirmados...</div>';
        return;
    }

    let headerBanner = '';
    if (isSwiss) {
        headerBanner = `
            <div class="results-swiss-banner">
                <span>🇨🇭 <b>SISTEMA SUIZO:</b> Puntos = Juegos Ganados</span>
                <span class="results-swiss-tag">${evt.rounds_count || 6} Rondas</span>
            </div>
        `;
    }

    const rowsHtml = sorted.map((s, i) => {
        const diffStr = s.diff > 0 ? `+${s.diff}` : `${s.diff}`;
        const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
        let courtPill = '';
        if (isSwiss) {
            const cNum = Math.floor(i / 4) + 1;
            courtPill = `<span class="results-standing-court">P${cNum}</span>`;
        }

        return `
            <div class="results-standing-row ${isFullView ? 'is-large' : ''}">
                <div class="results-standing-left">
                    <span class="results-standing-rank ${i < 3 ? 'is-top' : ''}">${medal}</span>
                    <div class="results-standing-name-wrap">
                        <span class="results-standing-name">${escapeHtmlAttr(s.name)}</span>
                        <span class="results-standing-sub">${s.played} PJ · ${s.wins}V · Dif ${diffStr}</span>
                    </div>
                    ${courtPill}
                </div>
                <div class="results-standing-pts">
                    <strong>${s.games}</strong>
                    <span>JUEGOS</span>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = headerBanner + rowsHtml;
}

/**
 * Teclado táctil rápido 0-12 (1 toque, sin abrir el teclado QWERTY del móvil)
 */
function openQuickScoreKeypad({ teamName, currentVal }) {
    return new Promise((resolve) => {
        const existing = document.getElementById('sp-quick-score-keypad');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.id = 'sp-quick-score-keypad';
        overlay.className = 'sp-score-keypad-overlay';

        const nums = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        overlay.innerHTML = `
            <div class="sp-score-keypad-card" role="dialog" aria-modal="true">
                <div class="sp-score-keypad-header">
                    <div>
                        <div class="sp-score-keypad-kicker">MARCADOR RÁPIDO</div>
                        <div class="sp-score-keypad-title">${escapeHtmlAttr(teamName)}</div>
                    </div>
                    <button type="button" class="sp-score-keypad-close" data-close="1" aria-label="Cerrar">✕</button>
                </div>
                <div class="sp-score-keypad-grid">
                    ${nums.map(n => `
                        <button type="button" class="sp-score-key ${Number(currentVal) === n ? 'is-current' : ''}" data-score="${n}">
                            ${n}
                        </button>
                    `).join('')}
                    <button type="button" class="sp-score-key is-custom" data-custom="1">13+</button>
                </div>
            </div>
        `;

        const cleanup = (val) => {
            overlay.remove();
            resolve(val);
        };

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay || e.target.closest('[data-close]')) {
                cleanup(null);
                return;
            }
            const scoreBtn = e.target.closest('[data-score]');
            if (scoreBtn) {
                cleanup(parseInt(scoreBtn.dataset.score, 10));
                return;
            }
            const customBtn = e.target.closest('[data-custom]');
            if (customBtn) {
                const raw = prompt(`Introduce los juegos para ${teamName}:`, String(currentVal || 0));
                if (raw === null) return;
                const parsed = parseInt(raw, 10);
                if (!Number.isNaN(parsed) && parsed >= 0) {
                    cleanup(parsed);
                }
            }
        });

        document.body.appendChild(overlay);
    });
}


// --- ACTIONS EXPOSED TO WINDOW ---
window.Actions = {
    startLocalEmergencyMode() {
        const evt = window.AdminController.activeEvent;
        if (!evt) return;

        const players = (Array.isArray(evt.players) && evt.players.length > 0)
            ? evt.players
            : (Array.isArray(evt.registeredPlayers) ? evt.registeredPlayers : []);

        const courts = parseInt(evt.max_courts || 2, 10);
        const requiredPlayers = courts * 4;

        const getPlayerName = (p, idx) => {
            if (!p) return `Jugador ${idx}`;
            if (typeof p === 'string') return p;
            return p.name || p.displayName || p.alias || p.fullName || `Jugador ${idx}`;
        };
        const getPlayerId = (p, idx) => {
            if (!p || typeof p === 'string') return `p_${idx}`;
            return p.id || p.uid || `p_${idx}`;
        };

        const playerList = [];
        for (let i = 1; i <= requiredPlayers; i++) {
            const p = players[i - 1];
            playerList.push({ id: getPlayerId(p, i), name: getPlayerName(p, i) });
        }

        const generatedMatches = [];
        for (let c = 1; c <= courts; c++) {
            const p1 = playerList[(c - 1) * 4] || { id: `p_${(c - 1) * 4 + 1}`, name: `Jugador ${(c - 1) * 4 + 1}` };
            const p2 = playerList[(c - 1) * 4 + 1] || { id: `p_${(c - 1) * 4 + 2}`, name: `Jugador ${(c - 1) * 4 + 2}` };
            const p3 = playerList[(c - 1) * 4 + 2] || { id: `p_${(c - 1) * 4 + 3}`, name: `Jugador ${(c - 1) * 4 + 3}` };
            const p4 = playerList[(c - 1) * 4 + 3] || { id: `p_${(c - 1) * 4 + 4}`, name: `Jugador ${(c - 1) * 4 + 4}` };

            generatedMatches.push({
                id: `emergency_${evt.id}_1_${c}`,
                americana_id: evt.id,
                round: 1,
                court: c,
                teamA: `${p1.name} / ${p2.name}`,
                teamB: `${p3.name} / ${p4.name}`,
                team_a_names: [p1.name, p2.name],
                team_b_names: [p3.name, p4.name],
                team_a_ids: [p1.id, p2.id],
                team_b_ids: [p3.id, p4.id],
                score_a: 0,
                score_b: 0,
                status: 'scheduled'
            });
        }

        window.AdminController.matchesBuffer = generatedMatches;
        window.AdminController.isOfflineEmergency = true;
        try {
            localStorage.setItem(`sp_emergency_mode_${evt.id}`, '1');
            localStorage.setItem(`emergency_matches_${evt.id}`, JSON.stringify(generatedMatches));
        } catch (_) {}
        renderMatchesGrid(evt.id, evt.type, 1);
    },

    generateEmergencyRound(round) {
        const evt = window.AdminController.activeEvent;
        if (!evt) return;

        const players = (Array.isArray(evt.players) && evt.players.length > 0)
            ? evt.players
            : (Array.isArray(evt.registeredPlayers) ? evt.registeredPlayers : []);

        const courts = parseInt(evt.max_courts || 2, 10);
        const requiredPlayers = courts * 4;

        const getPlayerName = (p, idx) => {
            if (!p) return `Jugador ${idx}`;
            if (typeof p === 'string') return p;
            return p.name || p.displayName || p.alias || p.fullName || `Jugador ${idx}`;
        };
        const getPlayerId = (p, idx) => {
            if (!p || typeof p === 'string') return `p_${idx}`;
            return p.id || p.uid || `p_${idx}`;
        };

        const playerList = [];
        for (let i = 1; i <= requiredPlayers; i++) {
            const p = players[i - 1];
            playerList.push({ id: getPlayerId(p, i), name: getPlayerName(p, i) });
        }

        const schedules = [
            [[[0, 1], [2, 3]], [[4, 5], [6, 7]]],
            [[[0, 2], [4, 6]], [[1, 3], [5, 7]]],
            [[[0, 3], [5, 6]], [[1, 2], [4, 7]]],
            [[[0, 4], [1, 5]], [[2, 6], [3, 7]]],
            [[[0, 5], [2, 7]], [[1, 6], [3, 4]]],
            [[[0, 6], [1, 7]], [[2, 4], [3, 5]]]
        ];

        const schedIdx = ((round - 1) % schedules.length);
        const roundConfig = schedules[schedIdx];

        const newMatches = [];
        for (let c = 1; c <= courts; c++) {
            let pA1, pA2, pB1, pB2;
            if (courts === 2 && roundConfig && roundConfig[c - 1]) {
                const courtCfg = roundConfig[c - 1];
                pA1 = playerList[courtCfg[0][0]] || playerList[0];
                pA2 = playerList[courtCfg[0][1]] || playerList[1];
                pB1 = playerList[courtCfg[1][0]] || playerList[2];
                pB2 = playerList[courtCfg[1][1]] || playerList[3];
            } else {
                const offset = (round - 1) * 2;
                pA1 = playerList[((c - 1) * 4 + offset) % playerList.length];
                pA2 = playerList[((c - 1) * 4 + 1 + offset) % playerList.length];
                pB1 = playerList[((c - 1) * 4 + 2 + offset) % playerList.length];
                pB2 = playerList[((c - 1) * 4 + 3 + offset) % playerList.length];
            }

            newMatches.push({
                id: `emergency_${evt.id}_${round}_${c}`,
                americana_id: evt.id,
                round: round,
                court: c,
                teamA: `${pA1.name} / ${pA2.name}`,
                teamB: `${pB1.name} / ${pB2.name}`,
                team_a_names: [pA1.name, pA2.name],
                team_b_names: [pB1.name, pB2.name],
                team_a_ids: [pA1.id, pA2.id],
                team_b_ids: [pB1.id, pB2.id],
                score_a: 0,
                score_b: 0,
                status: 'scheduled'
            });
        }

        const currentBuffer = (window.AdminController.matchesBuffer || []).filter(m => parseInt(m.round, 10) !== round);
        window.AdminController.matchesBuffer = [...currentBuffer, ...newMatches];
        window.AdminController.isOfflineEmergency = true;
        try {
            localStorage.setItem(`sp_emergency_mode_${evt.id}`, '1');
            localStorage.setItem(`emergency_matches_${evt.id}`, JSON.stringify(window.AdminController.matchesBuffer));
        } catch (_) {}

        this.switchRound(round);
    },

    async reopenEventGrace() {
        const evt = window.AdminController.activeEvent;
        if (!evt) return;
        const reopenedUntil = new Date(Date.now() + 30 * 60 * 1000).toISOString();
        try {
            if (window.EventService && typeof window.EventService.updateEvent === 'function') {
                await window.EventService.updateEvent(evt.type, evt.id, { status: 'live', reopened_until: reopenedUntil });
            } else if (window.db) {
                const colName = evt.type === 'entreno' ? 'entrenos' : 'americanas';
                await window.db.collection(colName).doc(evt.id).update({ status: 'live', reopened_until: reopenedUntil });
            }
            evt.status = 'live';
            evt.reopened_until = reopenedUntil;
            const reopenBtn = document.getElementById('btn-reopen-grace-header');
            if (reopenBtn) reopenBtn.style.display = 'none';
            if (window.NotificationService) {
                window.NotificationService.showToast('⏱️ Evento reabierto +30 min para introducir resultados', 'success');
            } else {
                alert('✅ Evento reabierto durante +30 minutos.');
            }
        } catch (err) {
            alert('❌ No se pudo reabrir el evento: ' + (err.message || err));
        }
    },

    openManualRoundModal() {
        const evt = window.AdminController.activeEvent;
        const currentR = window.AdminController.currentRound || 1;
        if (!evt) return alert("No hay evento activo seleccionado.");
        if (window.openManualRoundModal) {
            window.openManualRoundModal(evt.id, evt.type, currentR);
        } else {
            alert("Módulo ManualRoundModal no disponible.");
        }
    },

    openManualRoundForRound(targetRound) {
        const evt = window.AdminController.activeEvent;
        if (!evt) return alert("No hay evento activo seleccionado.");
        if (window.openManualRoundModal) {
            window.openManualRoundModal(evt.id, evt.type, targetRound);
        } else {
            alert("Módulo ManualRoundModal no disponible.");
        }
    },

    async purgeFutureRoundsFromUI() {
        const evt = window.AdminController.activeEvent;
        const round = window.AdminController.currentRound;

        const confirmed = await PremiumModal.confirm({
            title: "🛑 BORRADO DE SEGURIDAD",
            message: `¿Estás seguro de que deseas eliminar TODAS las rondas posteriores a la <b>Ronda ${round}</b>?<br><br>Esta acción es necesaria si quieres corregir resultados de la ronda actual que afecten a los cruces siguientes.`,
            confirmText: "SÍ, BORRAR POSTERIORES",
            cancelText: "CANCELAR",
            type: 'danger'
        });

        if (confirmed) {
            try {
                await MatchMakingService.purgeSubsequentRounds(evt.id, round, evt.type);
                PremiumModal.alert({ title: "ÉXITO", message: "Rondas posteriores eliminadas correctamente.", type: 'success' });
                window.loadResultsView(evt.type);
            } catch (e) {
                PremiumModal.alert({ title: "ERROR", message: e.message, type: 'danger' });
            }
        }
    },

    async generateRound(targetRound = null) {
        const evt = window.AdminController.activeEvent;
        if (!evt) return;
        const currentR = window.AdminController.currentRound || 1;
        const matches = window.AdminController.matchesBuffer || [];
        const maxMatchRound = matches.length > 0 ? Math.max(...matches.map(m => parseInt(m.round, 10) || 1)) : 1;

        const round = targetRound ? parseInt(targetRound, 10) : (matches.length > 0 ? maxMatchRound + 1 : currentR);

        if (window.AdminController.isOfflineEmergency && localStorage.getItem(`sp_emergency_mode_${evt.id}`) === '1') {
            this.generateEmergencyRound(round);
            return;
        }

        if (evt.status !== 'live' && evt.status !== 'pairing') {
            if (evt.status === 'open') {
                if (!confirm("⚠️ El evento está en estado 'ABIERTA'.\n\n¿Deseas pasarlo a 'EN JUEGO' ahora mismo y generar la Ronda " + round + "?")) {
                    return;
                }
                try {
                    await EventService.updateEvent(evt.type, evt.id, { status: 'live' });
                    evt.status = 'live';
                } catch (e) {
                    alert("No se pudo cambiar el estado del evento: " + e.message);
                    return;
                }
            } else if (evt.status === 'finished') {
                if (!confirm("⚠️ EL EVENTO FIGURA COMO 'FINALIZADO' POR HORARIO.\n\n¿Deseas REABRIRLO (+30 min activo) y generar la Ronda " + round + " para completar los partidos?")) {
                    return;
                }
                const reopenedUntil = new Date(Date.now() + 30 * 60 * 1000).toISOString();
                try {
                    if (window.EventService && typeof window.EventService.updateEvent === 'function') {
                        await window.EventService.updateEvent(evt.type, evt.id, { status: 'live', reopened_until: reopenedUntil });
                    } else {
                        const colName = evt.type === 'entreno' ? 'entrenos' : 'americanas';
                        await window.db.collection(colName).doc(evt.id).update({ status: 'live', reopened_until: reopenedUntil });
                    }
                    evt.status = 'live';
                    evt.reopened_until = reopenedUntil;
                } catch (reopenErr) {
                    if (confirm("No se pudo actualizar en la nube. ¿Deseas generar la Ronda " + round + " en Modo Local Offline?")) {
                        this.generateEmergencyRound(round);
                    }
                    return;
                }
            } else {
                alert(`⛔ Estado actual: ${String(evt.status).toUpperCase()}\n\nEl evento debe estar 'EN JUEGO' o 'EMPAREJAMIENTO' para generar rondas.`);
                return;
            }
        }

        try {
            if (window.PreFlightRoundVerifier) {
                window.PreFlightRoundVerifier.lastFixApplied = false;
            }

            await MatchMakingService.generateRound(evt.id, evt.type, round);

            if (window.PreFlightRoundVerifier && window.PreFlightRoundVerifier.lastFixApplied) {
                if (window.NotificationService && typeof window.NotificationService.showToast === 'function') {
                    window.NotificationService.showToast("🛡️ Ronda verificada: cruces optimizados sin repetición de compañeros", "success");
                }
            }

            window.AdminController.currentRound = round;
            window.AdminController._autoRoundResolvedForEvent = evt.id;
            syncRoundTabsUI(round);
            renderMatchesGrid(evt.id, evt.type, round);
        } catch (e) {
            console.warn("⚠️ MatchMakingService falló:", e);
            if (e.message && e.message.includes('sin finalizar') && confirm(e.message + "\n\n¿Quieres FORZAR la generación de la siguiente ronda?")) {
                try {
                    if (window.PreFlightRoundVerifier) {
                        window.PreFlightRoundVerifier.lastFixApplied = false;
                    }
                    await MatchMakingService.generateRound(evt.id, evt.type, round, true);
                    window.AdminController.currentRound = round;
                    window.AdminController._autoRoundResolvedForEvent = evt.id;
                    syncRoundTabsUI(round);
                    renderMatchesGrid(evt.id, evt.type, round);
                    return;
                } catch (err) {
                    console.warn("Fallo al forzar generación en servidor:", err);
                }
            }

            if (confirm(`No se pudo generar la ronda en Firebase (${e.message}).\n\n¿Deseas generar la Ronda ${round} en Modo Local Offline?`)) {
                this.generateEmergencyRound(round);
            }
        }
    },

    async sanitizeCurrentRound() {
        const evt = window.AdminController.activeEvent;
        const round = window.AdminController.currentRound;
        if (!confirm(`⚠️ ¿Deseas sanear la Ronda ${round}?\n\nSe eliminarán:\n- Partidos duplicados (misma pista/par)\n- Partidos fantasma sin finalizar si ya existe uno finalizado.`)) return;

        try {
            const res = await MatchMakingService.sanitizeRound(evt.id, evt.type, round);
            alert(`✅ Saneamiento completado.\n\nRegistros eliminados: ${res.deleted}`);
            window.loadResultsView(evt.type);
        } catch (e) {
            alert("❌ Error: " + e.message);
        }
    },

    async repairCurrentRound() {
        const evt = window.AdminController.activeEvent;
        const round = window.AdminController.currentRound;
        if (!confirm(`⚠️ ¿Deseas reparar la Ronda ${round}?\n\nSe buscarán jugadores sin partido y se restaurarán las pistas faltantes.`)) return;

        try {
            const res = await MatchMakingService.repairRound(evt.id, evt.type, round);
            if (res.repaired > 0) {
                alert(`✅ Reparación completada.\n\nPistas restauradas: ${res.repaired}`);
            } else {
                alert(res.message || "✅ No se han detectado pistas faltantes o jugadores sin asignar.");
            }
            window.loadResultsView(evt.type);
        } catch (e) {
            alert("❌ Error: " + e.message);
        }
    },

    switchRound(r) {
        const roundNum = parseInt(r, 10) || 1;
        window.AdminController.currentRound = roundNum;
        const evt = window.AdminController.activeEvent;
        if (evt) {
            window.AdminController._autoRoundResolvedForEvent = evt.id;
            syncRoundTabsUI(roundNum);
            renderMatchesGrid(evt.id, evt.type, roundNum);
        }
    },

    async recalculateLevels() {
        if (!window.LevelService || !window.LevelService.recalculateAllLevels) {
            if (window.PremiumModal) {
                window.PremiumModal.alert({ title: "❌ ERROR", message: "Motor de niveles ELO Pro no disponible. Recarga la página.", type: 'error' });
            } else {
                alert("Error: Motor de niveles no disponible.");
            }
            return;
        }
        await window.LevelService.recalculateAllLevels({ silent: false });
    },

    async simulateRound() {
        const evt = window.AdminController.activeEvent;
        const round = window.AdminController.currentRound;
        if (!evt) return;

        if (!evt.is_simulation && !confirm("¿Simular resultados aleatorios?")) return;

        try {
            await MatchMakingService.simulateRound(evt.id, round, evt.type);

            if (evt.is_simulation && round < 6) {
                const nextRound = round + 1;
                await MatchMakingService.generateRound(evt.id, evt.type, nextRound);
                await MatchMakingService.simulateRound(evt.id, nextRound, evt.type);

                for (let r = nextRound + 1; r <= 6; r++) {
                    await MatchMakingService.generateRound(evt.id, evt.type, r);
                    await MatchMakingService.simulateRound(evt.id, r, evt.type);
                }
                this.switchRound(6);
            } else {
                window.loadResultsView(evt.type);
            }
        } catch (e) { alert(e.message); }
    },

    /**
     * Desbloquea un partido finalizado en 1 paso si el admin toca +/- o el número directamente.
     */
    async _ensureMatchEditable(match) {
        if (!match) return false;
        if (match.status !== 'finished' && match.status !== 'finalizado') return true;

        const wantReopen = window.PremiumModal
            ? await PremiumModal.confirm({
                title: "🔓 REABRIR PARTIDO PARA EDITAR",
                message: "Este resultado ya estaba confirmado.<br><br>¿Quieres reabrirlo ahora para corregir el marcador? (Se revertirá el ajuste ELO previo hasta que vuelvas a confirmar).",
                confirmText: "SÍ, REABRIR Y EDITAR",
                cancelText: "CANCELAR",
                type: 'warning'
            })
            : confirm("Este partido ya está confirmado. ¿Deseas reabrirlo para editar el marcador?");

        if (!wantReopen) return false;

        if (window.LevelAdjustmentService) {
            try { await LevelAdjustmentService.rollbackMatchResults(match.id); }
            catch (e) { console.warn("Rollback ELO:", e); }
        }

        await this.checkAndPurge(match.id);

        match.status = 'live';
        try {
            await persistAdminMatchPatch(match.id, { status: 'live' });
        } catch (e) {
            console.warn("⚠️ Reapertura guardada en buffer local:", e);
        }

        const cardEl = document.getElementById(`card-${match.id}`);
        if (cardEl) cardEl.outerHTML = renderMatchCard(match);
        return true;
    },

    /**
     * Selector táctil 1-toque (0-12) sin desplegar teclado del móvil
     */
    async manualScoreEdit(matchId, field) {
        const match = window.AdminController.matchesBuffer.find(m => String(m.id) === String(matchId));
        if (!match) return;

        const canEdit = await this._ensureMatchEditable(match);
        if (!canEdit) return;

        const currentVal = parseInt(match[field], 10) || 0;
        const teamName = field === 'score_a'
            ? formatMatchTeamNames(match.teamA || match.team_a_names)
            : formatMatchTeamNames(match.teamB || match.team_b_names);

        const selected = await openQuickScoreKeypad({
            teamName: teamName || (field === 'score_a' ? 'Pareja A' : 'Pareja B'),
            currentVal
        });

        if (selected !== null && selected !== undefined) {
            await this.updateScore(matchId, field, selected, { skipFinishedPrompt: true });
        }
    },

    async scanMatchScore(matchId) {
        if (!window.OcrService) {
            if (window.NotificationService) {
                window.NotificationService.showToast("Escáner OCR no disponible en este dispositivo", "warning");
            } else {
                alert("Escáner OCR no disponible.");
            }
            return;
        }

        window.OcrService.captureAndScan(async (scoreA, scoreB) => {
            const sA = parseInt(scoreA, 10) || 0;
            const sB = parseInt(scoreB, 10) || 0;
            await this.updateScore(matchId, 'score_a', sA, { skipFinishedPrompt: true });
            await this.updateScore(matchId, 'score_b', sB, { skipFinishedPrompt: true });
        });
    },

    /**
     * Actualiza marcador de forma optimista en DOM + persistencia con debounce (o inmediata)
     */
    async updateScore(matchId, field, value, opts = {}) {
        const match = window.AdminController.matchesBuffer.find(m => String(m.id) === String(matchId));
        if (!match) return;

        if (!opts.skipFinishedPrompt && (match.status === 'finished' || match.status === 'finalizado')) {
            const canEdit = await this._ensureMatchEditable(match);
            if (!canEdit) return;
        }

        const cleanVal = Math.max(0, Math.min(99, parseInt(value, 10) || 0));
        match[field] = cleanVal;

        // 1. Actualizar DOM inmediatamente (0ms latencia en móvil)
        const sA = parseInt(match.score_a, 10) || 0;
        const sB = parseInt(match.score_b, 10) || 0;
        const sAEl = document.getElementById(`score-a-${matchId}`);
        const sBEl = document.getElementById(`score-b-${matchId}`);
        if (sAEl) {
            sAEl.innerText = String(sA);
            sAEl.classList.toggle('is-leading', sA > sB);
        }
        if (sBEl) {
            sBEl.innerText = String(sB);
            sBEl.classList.toggle('is-leading', sB > sA);
        }
        const btnFinish = document.getElementById(`btn-finish-${matchId}`);
        if (btnFinish) {
            btnFinish.classList.toggle('is-ready', sA > 0 || sB > 0);
        }

        // 2. Registrar en cola optimista y caché local
        const evt = window.AdminController.activeEvent;
        window.AdminController._pendingScoreSaves[matchId] = Object.assign(
            window.AdminController._pendingScoreSaves[matchId] || {},
            { [field]: cleanVal }
        );
        if (evt) saveAdminMatchesCache(evt.id, window.AdminController.matchesBuffer);

        // 3. Persistir en Firestore (con debounce para ráfagas de pulsaciones + / -)
        const flushSave = async () => {
            const patch = window.AdminController._pendingScoreSaves[matchId];
            delete window.AdminController._scoreSaveTimers[matchId];
            if (!patch) return;
            try {
                await persistAdminMatchPatch(matchId, patch);
                delete window.AdminController._pendingScoreSaves[matchId];
            } catch (e) {
                console.warn("⚠️ [updateScore] Error guardando en Firestore, retenido en caché local:", e);
                delete window.AdminController._pendingScoreSaves[matchId];
                if (window.NotificationService) {
                    window.NotificationService.showToast("⚠️ Sin red: marcador guardado localmente", "warning");
                }
            }
        };

        if (window.AdminController._scoreSaveTimers[matchId]) {
            clearTimeout(window.AdminController._scoreSaveTimers[matchId]);
        }

        if (opts.immediate) {
            await flushSave();
        } else {
            window.AdminController._scoreSaveTimers[matchId] = setTimeout(flushSave, 300);
        }
    },

    async adjustScore(matchId, field, delta) {
        const match = window.AdminController.matchesBuffer.find(m => String(m.id) === String(matchId));
        if (!match) return;

        if (match.status === 'finished' || match.status === 'finalizado') {
            const canEdit = await this._ensureMatchEditable(match);
            if (!canEdit) return;
        }

        // Comprobar cascada solo una vez por sesión/ronda para no bloquear pulsaciones rápidas de +
        const evt = window.AdminController.activeEvent;
        const maxRound = Math.max(...window.AdminController.matchesBuffer.map(m => parseInt(m.round, 10) || 1));
        const cascadeKey = `${evt ? evt.id : ''}_${match.round}`;
        if ((parseInt(match.round, 10) || 1) < maxRound && window.AdminController._cascadeCheckedKey !== cascadeKey) {
            window.AdminController._cascadeCheckedKey = cascadeKey;
            await this.checkAndPurge(matchId);
        }

        const currentVal = parseInt(match[field], 10) || 0;
        const newVal = Math.max(0, currentVal + delta);
        await this.updateScore(matchId, field, newVal, { skipFinishedPrompt: true });
    },

    async checkAndPurge(matchId) {
        const match = window.AdminController.matchesBuffer.find(m => String(m.id) === String(matchId));
        if (!match) return;

        const maxRound = Math.max(...window.AdminController.matchesBuffer.map(m => parseInt(m.round, 10) || 1));
        const matchRound = parseInt(match.round, 10) || 1;
        if (matchRound < maxRound) {
            if (confirm(`⚠️ ATENCIÓN: Estás editando la Ronda ${matchRound}, pero ya existen rondas posteriores (hasta R${maxRound}).\n\n¿Deseas BORRAR las rondas posteriores (R${matchRound + 1} a R${maxRound}) para regenerarlas con el nuevo resultado?`)) {
                const evt = window.AdminController.activeEvent;
                await MatchMakingService.purgeSubsequentRounds(evt.id, matchRound, evt.type);

                if (evt.is_simulation) {
                    setTimeout(async () => {
                        for (let r = matchRound + 1; r <= 6; r++) {
                            try {
                                await MatchMakingService.generateRound(evt.id, evt.type, r);
                                await MatchMakingService.simulateRound(evt.id, r, evt.type);
                            } catch (err) {
                                console.error(`Error regenerating R${r}:`, err);
                                break;
                            }
                        }
                        this.switchRound(6);
                        window.loadResultsView(evt.type);
                    }, 500);
                } else {
                    window.loadResultsView(evt.type);
                }
            }
        }
    },

    async finishMatch(matchId, isFinish) {
        const match = window.AdminController.matchesBuffer.find(m => String(m.id) === String(matchId));
        if (!match) return;

        // Si había un guardado con debounce pendiente para este partido, cancelarlo y consolidar en esta escritura atómica
        if (window.AdminController._scoreSaveTimers[matchId]) {
            clearTimeout(window.AdminController._scoreSaveTimers[matchId]);
            delete window.AdminController._scoreSaveTimers[matchId];
        }
        delete window.AdminController._pendingScoreSaves[matchId];

        const evt = window.AdminController.activeEvent;
        const sA = parseInt(match.score_a || 0, 10);
        const sB = parseInt(match.score_b || 0, 10);
        const teamA = formatMatchTeamNames(match.teamA || match.team_a_names);
        const teamB = formatMatchTeamNames(match.teamB || match.team_b_names);

        if (isFinish) {
            let winnerText = "EMPATE";
            let type = 'warning';
            if (sA > sB) { winnerText = `GANADOR: ${teamA}`; type = 'success'; }
            else if (sB > sA) { winnerText = `GANADOR: ${teamB}`; type = 'success'; }

            if (sA === 0 && sB === 0) {
                const confirmZero = await PremiumModal.confirm({
                    title: "⚠️ ¿MARCADOR 0 - 0?",
                    message: `El marcador está 0 - 0. ¿Quieres confirmarlo así o volver a introducir los juegos?`,
                    confirmText: "CONFIRMAR 0-0",
                    cancelText: "VOLVER A EDITAR",
                    type: 'danger'
                });
                if (!confirmZero) return;
            }

            const confirmed = await PremiumModal.confirm({
                title: "✅ CONFIRMAR RESULTADO",
                message: `
                    <div style="background: #f8fafc; padding: 16px; border-radius: 16px; margin: 12px 0; border: 1.5px solid #e2e8f0; text-align: left;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 10px;">
                            <span style="font-weight: 800; color: #0f172a; font-size: 0.92rem;">${escapeHtmlAttr(teamA)}</span>
                            <span style="font-size: 1.45rem; font-weight: 950; color: ${sA >= sB ? '#15803d' : '#475569'};">${sA}</span>
                        </div>
                        <div style="height: 1px; background: #e2e8f0; margin: 8px 0;"></div>
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px;">
                            <span style="font-weight: 800; color: #0f172a; font-size: 0.92rem;">${escapeHtmlAttr(teamB)}</span>
                            <span style="font-size: 1.45rem; font-weight: 950; color: ${sB >= sA ? '#15803d' : '#475569'};">${sB}</span>
                        </div>
                    </div>
                    <div style="font-weight: 900; color: ${type === 'success' ? '#16a34a' : '#d97706'}; letter-spacing: 0.5px; font-size: 0.82rem;">${escapeHtmlAttr(winnerText.toUpperCase())}</div>
                    <p style="margin-top: 10px; font-size: 0.8rem; color: #64748b;">Al confirmar se guardará el acta y se actualizará el ranking ELO.</p>
                `,
                confirmText: "ACEPTAR Y FINALIZAR",
                cancelText: "REVISAR",
                type: type
            });

            if (!confirmed) return;
        } else {
            const confirmedValue = await PremiumModal.confirm({
                title: "🔓 REABRIR PARTIDO",
                message: "¿Quieres reabrir este partido para corregir el resultado?<br><br>Se revertirá automáticamente el ajuste ELO previo de este partido.",
                confirmText: "SÍ, REABRIR",
                cancelText: "CANCELAR",
                type: 'warning'
            });
            if (!confirmedValue) return;

            if (window.LevelAdjustmentService) {
                try { await LevelAdjustmentService.rollbackMatchResults(matchId); }
                catch (e) { console.error("Error en rollback:", e); }
            }

            await this.checkAndPurge(matchId);
        }

        const newStatus = isFinish ? 'finished' : 'live';
        match.status = newStatus;
        match.score_a = sA;
        match.score_b = sB;

        // Actualizar tarjeta inmediatamente en la interfaz
        const cardEl = document.getElementById(`card-${matchId}`);
        if (cardEl) cardEl.outerHTML = renderMatchCard(match);
        syncRoundTabsUI(window.AdminController.currentRound);
        renderStandingsInternal(window.AdminController.matchesBuffer);

        try {
            await persistAdminMatchPatch(matchId, {
                score_a: sA,
                score_b: sB,
                status: newStatus
            });
        } catch (netErr) {
            console.warn("⚠️ [finishMatch] Firestore update falló, persistiendo localmente:", netErr);
            if (window.NotificationService) {
                window.NotificationService.showToast("⚠️ Guardado en caché local (revisa tu conexión)", "warning");
            }
        }

        if (evt) saveAdminMatchesCache(evt.id, window.AdminController.matchesBuffer);

        try {
            if (isFinish) {
                if (window.LevelAdjustmentService) {
                    LevelAdjustmentService.processMatchResults(match).catch(e => {
                        console.error("Error ajustando nivel:", e);
                    });
                }

                if (window.LevelReliabilityService) {
                    const playerIds = [...(match.team_a_ids || []), ...(match.team_b_ids || [])];
                    window.LevelReliabilityService.updateLastMatchDate(playerIds).catch(e => {
                        console.error("Error actualizando fiabilidad:", e);
                    });
                }

                if (window.NotificationService) {
                    window.NotificationService.showToast(`✅ Pista ${match.court || ''}: resultado ${sA}-${sB} confirmado`, 'success');
                }

                // Comprobar si toda la ronda ha finalizado
                setTimeout(async () => {
                    const round = window.AdminController.currentRound;
                    const totalExpectedRounds = Math.max(6, parseInt(evt && evt.rounds_count, 10) || 6);
                    const roundMatches = window.AdminController.matchesBuffer.filter(m => (parseInt(m.round, 10) || 1) === Number(round));
                    const pending = roundMatches.filter(m => m.status !== 'finished' && m.status !== 'finalizado');

                    if (pending.length === 0 && roundMatches.length > 0) {
                        // Refrescar para mostrar el banner de ronda completada
                        renderMatchesGrid(evt.id, evt.type, round);

                        if (round >= totalExpectedRounds) {
                            await PremiumModal.alert({
                                title: "🏁 TODAS LAS RONDAS COMPLETADAS",
                                message: `Se han completado las ${totalExpectedRounds} rondas del evento con éxito.`,
                                type: 'success'
                            });
                            return;
                        }

                        const nextRound = Number(round) + 1;
                        const alreadyExistsNext = window.AdminController.matchesBuffer.some(m => (parseInt(m.round, 10) || 1) === nextRound);
                        if (alreadyExistsNext) return;

                        const autoGenerate = evt && evt.is_simulation;
                        if (autoGenerate || await PremiumModal.confirm({
                            title: `🚀 RONDA ${round} FINALIZADA`,
                            message: `Todos los partidos de la Ronda ${round} han terminado.<br><br>¿Quieres generar los cruces de la <b>Ronda ${nextRound}</b> ahora?`,
                            confirmText: "GENERAR SIGUIENTE RONDA",
                            cancelText: "MÁS TARDE",
                            type: 'success'
                        })) {
                            try {
                                await this.generateRound(nextRound);
                                if (autoGenerate) {
                                    await MatchMakingService.simulateRound(evt.id, nextRound, evt.type);
                                }
                            } catch (e) {
                                PremiumModal.alert({ title: "ERROR AL GENERAR", message: e.message, type: 'danger' });
                            }
                        }
                    }
                }, 500);
            }
        } catch (e) {
            PremiumModal.alert({ title: "ERROR DB", message: e.message, type: 'danger' });
        }
    },

    async updateCourts() {
        const val = document.getElementById('quick-courts').value;
        const evt = window.AdminController.activeEvent;
        await EventService.updateEvent(evt.type, evt.id, { max_courts: parseInt(val, 10) });
        alert("Pistas actualizadas");
    },

    async adjustCourts(delta) {
        const input = document.getElementById('quick-courts');
        if (!input) return;
        let val = (parseInt(input.value, 10) || 1) + delta;
        if (val < 1) val = 1;
        input.value = val;

        const courtLabel = document.getElementById('telemetry-courts-label');
        if (courtLabel) courtLabel.innerText = `${val} pistas`;

        const evt = window.AdminController.activeEvent;
        if (!evt) return;
        evt.max_courts = val;

        try {
            await EventService.updateEvent(evt.type, evt.id, { max_courts: val });
            if (window.NotificationService) {
                window.NotificationService.showToast(`Pistas actualizadas a ${val}`, "success");
            }
        } catch (e) {
            console.error("Error al actualizar pistas:", e);
            alert("Error: " + e.message);
        }
    },

    shareStandings() {
        const evt = window.AdminController.activeEvent;
        const matches = window.AdminController.matchesBuffer || [];
        if (!matches.length) {
            if (window.NotificationService) {
                window.NotificationService.showToast('No hay datos de clasificación todavía', 'warning');
            } else {
                alert('No hay datos de clasificación todavía.');
            }
            return;
        }

        const stats = {};
        const isIndividual = evt && (evt.pair_mode === 'rotating' || evt.pair_mode === 'twister' || evt.pair_mode === 'swiss');
        matches.forEach(m => {
            if (m.status !== 'finished' && m.status !== 'finalizado') return;
            const process = (namesGroup, fallbackStr, score) => {
                let names = [];
                if (Array.isArray(namesGroup) && namesGroup.length) names = isIndividual ? namesGroup : [namesGroup.join(' / ')];
                else if (typeof namesGroup === 'string' && namesGroup) names = isIndividual && namesGroup.includes(' / ') ? namesGroup.split(' / ') : [namesGroup];
                else if (typeof fallbackStr === 'string' && fallbackStr) names = isIndividual && fallbackStr.includes(' / ') ? fallbackStr.split(' / ') : [fallbackStr];

                names.forEach(name => {
                    if (!name || name.includes('VACANTE')) return;
                    if (!stats[name]) stats[name] = { games: 0, played: 0 };
                    stats[name].played++;
                    stats[name].games += parseInt(score || 0, 10);
                });
            };
            process(m.team_a_names, m.teamA, m.score_a);
            process(m.team_b_names, m.teamB, m.score_b);
        });

        const sorted = Object.entries(stats)
            .map(([k, v]) => ({ name: k, ...v }))
            .sort((a, b) => b.games - a.games);

        if (!sorted.length) {
            alert('Aún no hay partidos finalizados para compartir.');
            return;
        }

        const medals = ['🥇', '🥈', '🥉'];
        const eventName = evt ? evt.name : 'Torneo';
        const now = new Date();
        const timeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

        let text = `🏓 *CLASIFICACIÓN EN VIVO — ${eventName.toUpperCase()}*\n`;
        text += `📅 Actualizado: ${timeStr}h\n`;
        text += `${'─'.repeat(28)}\n`;
        sorted.forEach((p, i) => {
            const medal = medals[i] || `${i + 1}.`;
            const shortName = isIndividual ? p.name.split(' ').slice(0, 2).join(' ') : p.name;
            text += `${medal} *${shortName}* — ${p.games} juegos (${p.played} PJ)\n`;
        });
        text += `${'─'.repeat(28)}\n`;
        text += `⚡ _SomosPadel BCN_`;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                if (window.NotificationService) {
                    window.NotificationService.showToast('📋 Clasificación copiada — pégala en WhatsApp', 'success');
                } else {
                    alert('✅ Clasificación copiada al portapapeles.');
                }
            }).catch(() => {
                prompt('Copia este texto:', text);
            });
        } else {
            prompt('Copia este texto para compartir:', text);
        }
    },

    toggleToolsDropdown(event) {
        if (event) event.stopPropagation();
        const menu = document.getElementById('tools-dropdown-menu');
        if (!menu) return;

        if (!event) {
            menu.style.display = 'none';
            return;
        }

        const isCurrentlyOpen = menu.style.display === 'flex';
        menu.style.display = isCurrentlyOpen ? 'none' : 'flex';

        if (!isCurrentlyOpen) {
            const closeDropdown = (e) => {
                const wrapper = document.getElementById('tools-dropdown-wrapper');
                if (wrapper && !wrapper.contains(e.target)) {
                    menu.style.display = 'none';
                    document.removeEventListener('click', closeDropdown);
                }
            };
            setTimeout(() => {
                document.addEventListener('click', closeDropdown);
            }, 50);
        }
    },

    toggleHelpMode() {
        const btn = document.getElementById('btn-toggle-help');
        if (!btn) return;
        const helps = document.querySelectorAll('.action-help-text');
        const isActive = btn.classList.toggle('active');

        helps.forEach(h => {
            h.style.display = isActive ? 'block' : 'none';
        });

        // En móvil o desktop, abrir herramientas para que se vean las explicaciones
        const menu = document.getElementById('tools-dropdown-menu');
        if (isActive && menu && menu.style.display === 'none') {
            menu.style.display = 'flex';
        }
    },

    async resetEvent(randomize = false) {
        const msg = randomize
            ? "⚠️ ¿ESTÁS SEGURO?\n\nSe borrarán TODOS los partidos y se generará la Ronda 1 con PAREJAS TOTALMENTE NUEVAS (Modo Aleatorio).\n\n¿Continuar?"
            : "⚠️ ¿ESTÁS SEGURO?\n\nEsta acción es irreversible:\n1. Borrará TODOS los partidos y resultados.\n2. Reiniciará el evento a estado 'En Juego'.\n3. Generará automáticamente la Ronda 1.\n\n¿Continuar?";

        if (!confirm(msg)) return;

        const evt = window.AdminController.activeEvent;
        if (!evt || !evt.id) {
            alert("❌ Error: No hay evento activo");
            return;
        }

        const loader = document.getElementById('matches-grid');
        if (loader) loader.innerHTML = '<div class="loader"></div>';

        try {
            const collections = ['matches', 'entrenos_matches'];
            for (const collName of collections) {
                try {
                    const snap = await window.db.collection(collName).where('americana_id', '==', evt.id).get();
                    if (!snap.empty) {
                        const batch = window.db.batch();
                        snap.docs.forEach(doc => batch.delete(doc.ref));
                        await batch.commit();
                    }
                } catch (err) {
                    console.warn(`⚠️ Error deleting from ${collName}:`, err);
                }
            }

            try {
                localStorage.removeItem(`sp_emergency_mode_${evt.id}`);
                localStorage.removeItem(`emergency_matches_${evt.id}`);
                localStorage.removeItem(`sp_cached_matches_${evt.id}`);
            } catch (_) {}

            const updatePayload = { status: 'live' };
            if (window.EventService && window.EventService.updateEvent) {
                await EventService.updateEvent(evt.type, evt.id, updatePayload);
            } else {
                const collectionName = evt.type === 'entreno' ? 'entrenos' : 'americanas';
                await window.db.collection(collectionName).doc(evt.id).update(updatePayload);
            }

            if (!window.MatchMakingService) {
                throw new Error("MatchMakingService no está disponible");
            }

            await MatchMakingService.generateRound(evt.id, evt.type, 1, false, randomize);

            if (window.NotificationService) {
                window.NotificationService.showToast(randomize ? "🎲 Reiniciado con Nuevas Parejas" : "✅ Evento Reiniciado", "success");
            }

            window.AdminController.currentRound = 1;
            window.loadResultsView(evt.type);
        } catch (e) {
            console.error("❌ Error al reiniciar evento:", e);
            alert(`❌ Error al reiniciar: ${e.message}`);
            if (loader) {
                loader.innerHTML = '<div style="padding:2rem; text-align:center; color:#dc2626;">Error al reiniciar. Recarga la página.</div>';
            }
        }
    },

    async finishEvent() {
        const evt = window.AdminController.activeEvent;
        if (!evt || !evt.id) {
            alert("❌ Error: No hay evento activo");
            return;
        }

        const allMatches = window.AdminController.matchesBuffer || [];
        const unfinished = allMatches.filter(m => m.status !== 'finished' && m.status !== 'finalizado');

        if (unfinished.length > 0) {
            if (!confirm(`⚠️ ATENCIÓN\n\nAún hay ${unfinished.length} partido(s) sin confirmar.\n\n¿Deseas finalizar el evento de todas formas?`)) {
                return;
            }
        }

        if (!confirm(`🏁 ¿Finalizar el evento "${evt.name}"?`)) {
            return;
        }

        try {
            const updatePayload = {
                status: 'finished',
                finishedAt: new Date().toISOString()
            };

            if (window.EventService && window.EventService.updateEvent) {
                await EventService.updateEvent(evt.type, evt.id, updatePayload);
            } else {
                const collectionName = evt.type === 'entreno' ? 'entrenos' : 'americanas';
                await window.db.collection(collectionName).doc(evt.id).update(updatePayload);
            }

            if (window.AutoBlogEngine && typeof window.AutoBlogEngine.generate === 'function') {
                window.AutoBlogEngine.generate({ silent: true }).catch(err => {
                    console.error('Error en generación de blog automática:', err);
                });
            }

            if (window.NotificationService) {
                window.NotificationService.showToast("🏁 Evento finalizado correctamente", "success");
            } else {
                alert("✅ Evento finalizado correctamente");
            }

            window.loadResultsView(evt.type);
        } catch (e) {
            console.error("❌ Error al finalizar evento:", e);
            alert(`❌ Error: ${e.message}`);
        }
    },

    async deleteMatch(matchId) {
        if (!confirm('🗑️ ¿Eliminar este partido?\n\nSe borrará completamente. Esto no se puede deshacer.')) return;

        try {
            const evt = window.AdminController.activeEvent;
            const collection = (evt && evt.type === 'entreno') ? 'entrenos_matches' : 'matches';

            if (!String(matchId).startsWith('emergency_') && window.db) {
                await window.db.collection(collection).doc(matchId).delete();
            }

            const card = document.getElementById(`card-${matchId}`);
            if (card) {
                card.style.transition = 'all 0.25s';
                card.style.opacity = '0';
                card.style.transform = 'scale(0.95)';
                setTimeout(() => card.remove(), 250);
            }

            if (window.AdminController.matchesBuffer) {
                window.AdminController.matchesBuffer = window.AdminController.matchesBuffer.filter(m => String(m.id) !== String(matchId));
                if (evt) saveAdminMatchesCache(evt.id, window.AdminController.matchesBuffer);
            }
        } catch (e) {
            console.error('Error eliminando partido:', e);
            alert('❌ Error al eliminar: ' + e.message);
        }
    },

    async runRescue1101() {
        if (window.LevelReliabilityService) {
            await window.LevelReliabilityService.runRescue1101();
        } else {
            alert("Error: LevelReliabilityService no disponible.");
        }
    },

    async swapPlayerInMatch(matchId) {
        if (!window.PremiumModal) return alert("PremiumModal no disponible");

        const match = window.AdminController.matchesBuffer.find(m => String(m.id) === String(matchId));
        if (!match) return;

        const evt = window.AdminController.activeEvent;
        const players = evt.players || evt.registeredPlayers || [];

        try {
            const teamAIds = match.team_a_ids || [];
            const teamBIds = match.team_b_ids || [];
            const teamANames = Array.isArray(match.team_a_names)
                ? match.team_a_names
                : (typeof match.teamA === 'string' ? match.teamA.split(' / ') : [match.team_a_names]);
            const teamBNames = Array.isArray(match.team_b_names)
                ? match.team_b_names
                : (typeof match.teamB === 'string' ? match.teamB.split(' / ') : [match.team_b_names]);

            const matchPlayerItems = [
                ...teamANames.map((n, i) => ({ id: teamAIds[i] || n, name: n, sub: 'Pareja A' })),
                ...teamBNames.map((n, i) => ({ id: teamBIds[i] || n, name: n, sub: 'Pareja B' }))
            ].filter(p => p.name);

            const oldPlayer = await PremiumModal.selector({
                title: '¿A quién quieres sustituir?',
                message: 'Selecciona el jugador que quieres cambiar en el cuadro:',
                items: matchPlayerItems,
                type: 'warning'
            });

            if (!oldPlayer) return;

            const replacementItems = players.map(p => ({
                id: p.id || p.uid || p.name,
                name: (p.name || 'JUGADOR').toUpperCase(),
                sub: `Nivel: ${p.level || p.self_rate_level || '3.5'}`
            })).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

            const newPlayer = await PremiumModal.selector({
                title: 'Selecciona al sustituto',
                message: `Elige quién ocupará el lugar de ${oldPlayer.name}:`,
                items: replacementItems,
                placeholder: 'Busca al nuevo jugador...',
                type: 'success'
            });

            if (!newPlayer) return;

            const mmService = window.MatchMakingService || window.MatchmakingService;
            if (!mmService || typeof mmService.substitutePlayerInMatchesRobust !== 'function') {
                throw new Error("Servicio de sustitución no disponible");
            }

            if (confirm(`¿Sustituir a ${oldPlayer.name} por ${newPlayer.name}?\n\nEsto actualizará los partidos pendientes donde aparezca ${oldPlayer.name}.`)) {
                const updatesCount = await mmService.substitutePlayerInMatchesRobust(
                    evt.id, oldPlayer.id, oldPlayer.name, newPlayer.id, newPlayer.name, evt.type
                );

                if (window.NotificationService) {
                    window.NotificationService.showToast(`Sustitución completada (${updatesCount} partidos).`, "success");
                } else {
                    alert(`✓ Éxito: ${updatesCount} partidos actualizados.`);
                }

                window.loadResultsView(evt.type);
            }
        } catch (e) {
            console.error("Error swapping player:", e);
            alert("Error: " + e.message);
        }
    }
};

window.setTab = (tab) => {
    window.AdminController.activeTab = tab;
    const evt = window.AdminController.activeEvent;
    const activeColor = (evt && evt.type === 'entreno') ? '#FF2D55' : '#CCFF00';

    document.querySelectorAll('.tab-btn').forEach(b => {
        const isTarget = b.id === `tab-${tab}`;
        b.classList.toggle('active', isTarget);
        b.style.background = isTarget ? activeColor : 'transparent';
        b.style.color = isTarget ? '#000000' : '#94a3b8';
    });

    const grid = document.getElementById('results-main-layout');
    const roundNav = document.getElementById('round-tabs-container');
    const sidebarCol = document.getElementById('results-sidebar-column');

    if (grid) {
        grid.classList.toggle('is-single-col', tab !== 'matches');
    }
    if (roundNav) {
        roundNav.style.display = tab === 'matches' ? 'flex' : 'none';
    }
    if (sidebarCol) {
        sidebarCol.style.display = tab === 'matches' ? 'flex' : 'none';
    }

    if (evt) {
        renderMatchesGrid(evt.id, evt.type, window.AdminController.currentRound);
    }
};

function renderFullStatsView(container, matches) {
    const statsMap = {};
    (matches || []).forEach(m => {
        if (m.status !== 'finished' && m.status !== 'finalizado') return;
        const sA = parseInt(m.score_a, 10) || 0;
        const sB = parseInt(m.score_b, 10) || 0;

        const process = (ids, names, fallbackStr, score, oppScore) => {
            let cleanNames = [];
            if (Array.isArray(names) && names.length) cleanNames = names;
            else if (typeof names === 'string' && names) cleanNames = names.split(' / ');
            else if (typeof fallbackStr === 'string' && fallbackStr) cleanNames = fallbackStr.split(' / ');

            cleanNames.forEach((n, i) => {
                const name = String(n || '').trim();
                if (!name || name.includes('VACANTE')) return;
                const key = (Array.isArray(ids) && ids[i]) ? ids[i] : name;
                if (!statsMap[key]) statsMap[key] = { name, pj: 0, wins: 0, games: 0, lost: 0 };
                statsMap[key].pj++;
                statsMap[key].games += score;
                statsMap[key].lost += oppScore;
                if (score > oppScore) statsMap[key].wins++;
            });
        };

        process(m.team_a_ids, m.team_a_names, m.teamA, sA, sB);
        process(m.team_b_ids, m.team_b_names, m.teamB, sB, sA);
    });

    const sorted = Object.values(statsMap).sort((a, b) => b.wins - a.wins || b.games - a.games);

    if (sorted.length === 0) {
        container.innerHTML = `
            <div class="glass-card-enterprise text-center" style="padding: 2.5rem 1.25rem;">
                <p style="margin:0; color:#64748b !important; font-weight:700;">Aún no hay partidos confirmados para calcular estadísticas.</p>
            </div>`;
        return;
    }

    container.innerHTML = `
        <div class="glass-card-enterprise results-stats-card animate-fade-in">
            <h2 class="results-section-heading">
                <i class="fas fa-chart-line" style="color:#0284c7;"></i> Estadísticas Detalladas
            </h2>
            <div class="table-responsive results-stats-table-wrap">
                <table class="results-stats-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>JUGADOR</th>
                            <th style="text-align:center;">PJ</th>
                            <th style="text-align:center;">V</th>
                            <th style="text-align:center;">JUEGOS</th>
                            <th style="text-align:center;">% VICT.</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sorted.map((p, i) => {
                            const pct = Math.round((p.wins / Math.max(1, p.pj)) * 100);
                            return `
                            <tr>
                                <td class="stat-col-rank">${i + 1}</td>
                                <td class="stat-col-name">${escapeHtmlAttr(p.name)}</td>
                                <td style="text-align:center;">${p.pj}</td>
                                <td style="text-align:center; color:#15803d !important; font-weight:900;">${p.wins}</td>
                                <td style="text-align:center; font-weight:900;">${p.games}</td>
                                <td style="text-align:center;">
                                    <span class="results-winrate-pill">${pct}%</span>
                                </td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// --- NAVIGATION HANDLER ---
window.locationSelectEvent = function (id) {
    if (!id) return;
    window.selectedEventId = id;
    const currentType = window.AdminController.activeEvent ? window.AdminController.activeEvent.type : null;
    window.loadResultsView(currentType);
};

console.log("🏆 Admin-Results Mobile-First Loaded");

// =============================================================
// RADAR DE PRESENCIA: Admin sees who is physically at the club
// =============================================================
let _presenceInterval = null;

async function startPresenceRadar(activeEvent) {
    if (_presenceInterval) clearInterval(_presenceInterval);

    const fetchPresence = async () => {
        const presenceEl = document.getElementById('presence-list');
        if (!presenceEl) { clearInterval(_presenceInterval); return; }

        try {
            const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
            const snap = await window.db.collection('players')
                .where('last_location.at_hq', '!=', false)
                .get();

            const atClub = [];
            window._presenceCache = {};

            snap.docs.forEach(doc => {
                const data = doc.data();
                const loc = data.last_location;
                if (!loc || !loc.at_hq) return;
                if (loc.at && loc.at > tenMinutesAgo) {
                    atClub.push({ id: doc.id, name: data.name, hq: loc.at_hq });
                    window._presenceCache[doc.id] = true;
                }
            });

            if (atClub.length === 0) {
                presenceEl.innerHTML = `<div style="color:#94a3b8 !important; font-size:0.78rem; text-align:center; padding:8px;">Nadie detectado en el club ahora</div>`;
            } else {
                presenceEl.innerHTML = atClub.map(p => `
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid #f1f5f9;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="width:8px; height:8px; border-radius:50%; background:#10b981; display:inline-block; flex-shrink:0;"></span>
                            <span style="color:#0f172a !important; font-size:0.8rem; font-weight:700;">${escapeHtmlAttr((p.name || '').split(' ')[0])}</span>
                        </div>
                        <span style="font-size:0.62rem; color:#047857 !important; font-weight:800; background:#ecfdf5; padding:2px 6px; border-radius:6px;">${escapeHtmlAttr(p.hq)}</span>
                    </div>
                `).join('');
            }

            const countBadge = document.getElementById('presence-count-badge');
            if (countBadge) countBadge.textContent = atClub.length;
        } catch (e) {
            if (presenceEl) {
                presenceEl.innerHTML = `<div style="color:#94a3b8 !important; font-size:0.75rem; text-align:center; padding:8px;">Radar temporalmente no disponible</div>`;
            }
        }
    };

    fetchPresence();
    _presenceInterval = setInterval(fetchPresence, 30000);
}
