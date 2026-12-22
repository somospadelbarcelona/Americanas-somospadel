/**
 * FinishedArchiveView.js
 * Centro de Datos, Registros e Historial Completo para Entrenos y Americanas Finalizadas.
 * Permite consultar actas, clasificaciones, partidos ronda a ronda, top histórico y exportar CSV.
 * SomosPadel BCN
 */
(function () {
    'use strict';

    class FinishedArchiveView {
        constructor() {
            this.filters = {
                entreno: this._createDefaultFilterState(),
                americana: this._createDefaultFilterState()
            };

            this.leaderboardSort = 'won'; // 'won' | 'sessions' | 'winRate' | 'points'

            this.matchStore = {
                entreno: this._createEmptyStore(),
                americana: this._createEmptyStore()
            };

            this.lastFilteredSummaries = {
                entreno: [],
                americana: []
            };

            this.modalState = {
                open: false,
                eventId: null,
                type: 'entreno',
                tab: 'standings', // 'standings' | 'matches' | 'info'
                standingsViewMode: 'compact', // 'compact' | 'full'
                roundFilter: 'all',
                playerSearch: '',
                loadingMatches: false,
                navIds: []
            };

            this._controllerRef = null;
            this._escBound = false;
            this._lastType = 'entreno';
        }

        _createDefaultFilterState() {
            return {
                subView: 'sessions', // 'sessions' | 'table' | 'leaderboard'
                month: 'all',
                category: 'all',
                format: 'all',
                sede: 'all',
                onlyMine: false,
                onlyWithResults: false,
                sortBy: 'date_desc', // 'date_desc' | 'date_asc' | 'matches_desc' | 'players_desc'
                searchQuery: '',
                visibleCount: 24
            };
        }

        _createEmptyStore() {
            return {
                loaded: false,
                loading: false,
                lastFetch: 0,
                matchesByEvent: new Map(),
                allMatches: [],
                error: null
            };
        }

        // =========================================================================
        // ESCAPE & FORMATTING HELPERS
        // =========================================================================

        escHtml(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        escAttr(str) {
            return this.escHtml(str);
        }

        escJs(str) {
            return String(str ?? '')
                .replace(/\\/g, '\\\\')
                .replace(/'/g, "\\'")
                .replace(/"/g, '\\"')
                .replace(/\n/g, '\\n')
                .replace(/\r/g, '\\r')
                .replace(/</g, '\\x3C')
                .replace(/>/g, '\\x3E');
        }

        _normStr(str) {
            return String(str || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .trim();
        }

        _normalizeSede(raw) {
            if (typeof window !== 'undefined' && typeof window.normalizeSedeName === 'function') {
                return window.normalizeSedeName(raw);
            }
            const cleaned = String(raw || '')
                .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ')
                .replace(/[\uFE00-\uFE0F\u200D\u2600-\u27BF]/g, ' ')
                .replace(/\s+/g, ' ')
                .replace(/^[\s\-·•,|]+|[\s\-·•,|]+$/g, '')
                .trim();
            if (!cleaned) return 'SomosPadel BCN';
            const norm = this._normStr(cleaned).replace(/[^a-z0-9]+/g, ' ').trim();
            if (!norm) return 'SomosPadel BCN';
            if (norm.includes('new play') || norm.includes('play padel pro') || norm.includes('newpadel') || norm.includes('new padel')) return 'New Play Pádel Pro';
            if (norm.includes('delfos')) return 'Delfos Cornellà';
            if ((norm.includes('cem') && norm.includes('hospitalet')) || (norm.includes('cem') && norm.includes('tennis') && !norm.includes('estruch'))) return 'CEM Tennis Hospitalet';
            if (norm.includes('estruch')) return 'CEM Estruch El Prat';
            if ((norm.includes('club tennis') || norm.startsWith('ct ') || norm.includes(' ct ')) && norm.includes('prat')) return 'CT Pádel El Prat';
            if (norm.includes('prat') || norm === 'bcn padel' || norm === 'bcn padel prat') return 'Barcelona Pádel el Prat';
            if (norm.includes('aurial')) return 'Aurial Cornellà';
            if (norm.includes('pell') || norm.includes('parc esportiu llobregat')) return 'PELL Cornellà Pádel';
            if (norm.includes('mercader')) return 'Can Mercader Cornellà';
            if (norm.includes('indoor') && norm.includes('hospitalet')) return 'Pádel Indoor Hospitalet';
            if (norm.includes('bellvitge') || norm.includes('sergio manzano')) return 'Complex Bellvitge';
            if (norm.includes('padelarium')) return 'Padelarium Gavà';
            if (norm.includes('bela')) return 'Bela Pádel';
            if (norm.includes('xaloc')) return 'Xaloc';
            if (norm.includes('go go padel') || norm.includes('gogopadel')) return 'Go go Padel';
            return cleaned;
        }

        _getSedeKey(raw) {
            const canonical = this._normalizeSede(raw);
            return this._normStr(canonical).replace(/[^a-z0-9]+/g, ' ').trim();
        }

        _pickBestSedeLabel(currentLabel, candidateLabel) {
            if (!currentLabel) return candidateLabel;
            if (!candidateLabel) return currentLabel;
            const score = (lbl) => {
                let s = 0;
                if (/[áéíóúüñàèìòùÁÉÍÓÚÜÑ]/.test(lbl)) s += 3;
                if (lbl !== lbl.toUpperCase() && lbl !== lbl.toLowerCase()) s += 4;
                s += Math.min(lbl.length, 40) * 0.01;
                return s;
            };
            return score(candidateLabel) > score(currentLabel) ? candidateLabel : currentLabel;
        }

        _normalizeDate(d) {
            if (!d) return '9999-99-99';
            if (window.EventService && typeof window.EventService.normalizeDate === 'function') {
                return window.EventService.normalizeDate(d);
            }
            const s = String(d).trim();
            if (s.includes('/')) {
                const parts = s.split('/').map(p => p.trim());
                if (parts.length >= 2) {
                    const day = parts[0].padStart(2, '0');
                    const month = parts[1].padStart(2, '0');
                    const year = parts[2] ? (parts[2].length === 2 ? '20' + parts[2] : parts[2]) : String(new Date().getFullYear());
                    return `${year}-${month}-${day}`;
                }
            }
            return s;
        }

        _getEventType(evt) {
            if (!evt) return 'americana';
            const t = (evt.type || '').toLowerCase().trim();
            if (t === 'entreno') return 'entreno';
            const name = (evt.name || evt.title || evt.eventName || '').toLowerCase();
            const fmt = (evt.pair_mode || evt.format || evt.mode || '').toLowerCase();
            if (name.includes('entreno') || name.includes('entrenamiento') || name.includes('pozo') || name.includes('clase') || fmt.includes('entreno') || fmt.includes('pozo')) {
                return 'entreno';
            }
            return 'americana';
        }

        _getController() {
            return this._controllerRef || window.EventsController || null;
        }

        _getCurrentUser() {
            const ctrl = this._getController();
            return (ctrl && ctrl.state && ctrl.state.currentUser) ||
                (window.Store && typeof window.Store.getState === 'function' ? window.Store.getState('currentUser') : null) ||
                window.currentUser ||
                null;
        }

        _getTheme(type) {
            if (type === 'americana') {
                return {
                    type: 'americana',
                    isAmericana: true,
                    accent: '#84cc16',
                    accentBright: '#CCFF00',
                    accentDark: '#4d7c0f',
                    accentSoft: '#f7fee7',
                    accentBorder: '#bef264',
                    accentTextOnBright: '#0f172a',
                    gradient: 'linear-gradient(135deg, #0f172a 0%, #14332a 58%, #1e293b 100%)',
                    btnGradient: 'linear-gradient(135deg, #CCFF00 0%, #84cc16 100%)',
                    btnText: '#0f172a',
                    titlePrefix: 'AMERICANAS',
                    titleAccent: 'FINALIZADAS',
                    subtitle: 'Base de Datos Oficial · Torneos & Actas',
                    mineLabel: 'MIS AMERICANAS'
                };
            }
            return {
                type: 'entreno',
                isAmericana: false,
                accent: '#ff007f',
                accentBright: '#ff007f',
                accentDark: '#be123c',
                accentSoft: '#fff1f2',
                accentBorder: '#fecdd3',
                accentTextOnBright: '#ffffff',
                gradient: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 58%, #4c0519 100%)',
                btnGradient: 'linear-gradient(135deg, #ff007f 0%, #e11d48 100%)',
                btnText: '#ffffff',
                titlePrefix: 'ENTRENOS',
                titleAccent: 'HISTORIAL BD',
                subtitle: 'Base de Datos de Sesiones · Resultados y Actas',
                mineLabel: 'MIS ENTRENOS'
            };
        }

        // =========================================================================
        // FIRESTORE MATCH LOADING & INDEXING
        // =========================================================================

        _deduplicateMatches(rawMatches) {
            const seen = new Set();
            const deduped = [];
            (rawMatches || []).forEach(m => {
                if (!m) return;
                const teamA = Array.isArray(m.team_a_names)
                    ? [...m.team_a_names].map(x => String(x || '').trim()).sort().join('|')
                    : String(m.team_a_names || '').split('/').map(s => s.trim()).sort().join('|');
                const teamB = Array.isArray(m.team_b_names)
                    ? [...m.team_b_names].map(x => String(x || '').trim()).sort().join('|')
                    : String(m.team_b_names || '').split('/').map(s => s.trim()).sort().join('|');
                const pairSig = [teamA, teamB].sort().join('VS');
                const signature = `${m.round ?? ''}-${m.court ?? ''}-${pairSig}`;
                if (!seen.has(signature)) {
                    seen.add(signature);
                    deduped.push(m);
                }
            });
            return deduped;
        }

        async ensureMatchesLoaded(type = 'entreno', force = false) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const store = this.matchStore[t];
            if (!store) return;

            if (store.loading) return;
            if (store.loaded && !force) return;

            if (!window.db || typeof window.db.collection !== 'function') {
                store.loaded = true;
                store.loading = false;
                store.error = null;
                return;
            }

            store.loading = true;
            store.error = null;
            const coll = t === 'entreno' ? 'entrenos_matches' : 'matches';

            try {
                const snap = await window.db.collection(coll).get();
                const grouped = new Map();
                const rawAll = [];

                snap.docs.forEach(doc => {
                    const m = { id: doc.id, ...doc.data() };
                    rawAll.push(m);
                    const eid = String(m.americana_id || m.eventId || m.americanaId || '').trim();
                    if (!eid) return;
                    if (!grouped.has(eid)) grouped.set(eid, []);
                    grouped.get(eid).push(m);
                });

                const cleanMap = new Map();
                const cleanAll = [];
                grouped.forEach((arr, eid) => {
                    const deduped = this._deduplicateMatches(arr);
                    cleanMap.set(eid, deduped);
                    cleanAll.push(...deduped);
                });

                store.matchesByEvent = cleanMap;
                store.allMatches = cleanAll;
                store.loaded = true;
                store.lastFetch = Date.now();
            } catch (err) {
                console.warn(`⚠️ [FinishedArchiveView] Error cargando colección ${coll}:`, err);
                store.error = err && err.message ? err.message : 'Error de lectura';
                store.loaded = true;
            } finally {
                store.loading = false;
                this._triggerArchiveRerender(t);
                if (this.modalState.open && this.modalState.type === t) {
                    this.modalState.loadingMatches = false;
                    this.renderModalContent();
                }
            }
        }

        async loadSingleEventMatches(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const eid = String(eventId || '').trim();
            if (!eid || !window.db || typeof window.db.collection !== 'function') {
                return this.matchStore[t].matchesByEvent.get(eid) || [];
            }

            const coll = t === 'entreno' ? 'entrenos_matches' : 'matches';
            try {
                let raw = [];
                const snapMain = await window.db.collection(coll).where('americana_id', '==', eid).get();
                if (snapMain && !snapMain.empty) {
                    raw = snapMain.docs.map(d => ({ id: d.id, ...d.data() }));
                } else {
                    const [snapEv, snapCam] = await Promise.all([
                        window.db.collection(coll).where('eventId', '==', eid).get().catch(() => null),
                        window.db.collection(coll).where('americanaId', '==', eid).get().catch(() => null)
                    ]);
                    if (snapEv && !snapEv.empty) raw = snapEv.docs.map(d => ({ id: d.id, ...d.data() }));
                    else if (snapCam && !snapCam.empty) raw = snapCam.docs.map(d => ({ id: d.id, ...d.data() }));
                }
                const deduped = this._deduplicateMatches(raw);
                this.matchStore[t].matchesByEvent.set(eid, deduped);
                return deduped;
            } catch (err) {
                console.warn(`⚠️ [FinishedArchiveView] Error cargando partidos de ${eid}:`, err);
                return this.matchStore[t].matchesByEvent.get(eid) || [];
            }
        }

        async syncDatabase(type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const ctrl = this._getController();

            try { window.PlayerView?.haptic?.(15); } catch (_) {}

            if (window.db && typeof window.db.collection === 'function' && ctrl && ctrl.state) {
                const evColl = t === 'entreno' ? 'entrenos' : 'americanas';
                try {
                    const snap = await window.db.collection(evColl).get();
                    const docs = snap.docs.map(d => ({ id: d.id, ...d.data(), ...(t === 'entreno' ? { type: 'entreno' } : {}) }));
                    if (t === 'entreno') ctrl.state.entrenos = docs;
                    else ctrl.state.americanas = docs;
                } catch (err) {
                    console.warn(`⚠️ [FinishedArchiveView] Error refrescando ${evColl}:`, err);
                }
            }

            await this.ensureMatchesLoaded(t, true);

            try {
                window.NotificationService?.showToast?.('Base de datos actualizada', 'success');
            } catch (_) {}

            this._triggerArchiveRerender(t);
        }

        _triggerArchiveRerender(type) {
            const ctrl = this._getController();
            if (!ctrl || !ctrl.state) return;
            const activeTab = ctrl.state.activeTab;
            const isMatchingTab = (type === 'americana' && activeTab === 'finished_americanas') ||
                (type === 'entreno' && activeTab === 'finished');

            if (isMatchingTab && typeof ctrl.render === 'function') {
                ctrl._forceFullRender = true;
                ctrl.render();
            }
        }

        // =========================================================================
        // FILTER & UI ACTION HANDLERS
        // =========================================================================

        setFilter(type, key, value) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const f = this.filters[t];
            if (!f) return;

            try { window.PlayerView?.haptic?.(12); } catch (_) {}

            if (key === 'onlyMine' || key === 'onlyWithResults') {
                f[key] = !f[key];
                f.visibleCount = 24;
            } else if (key === 'month' || key === 'category' || key === 'format') {
                f[key] = (f[key] === value && value !== 'all') ? 'all' : value;
                f.visibleCount = 24;
            } else if (key === 'searchQuery') {
                f.searchQuery = String(value ?? '');
                f.visibleCount = 24;
            } else {
                f[key] = value;
                if (key !== 'visibleCount' && key !== 'subView') f.visibleCount = 24;
            }

            this._triggerArchiveRerender(t);
        }

        setSubView(type, subView) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            if (!['sessions', 'table', 'leaderboard'].includes(subView)) return;
            try { window.PlayerView?.haptic?.(12); } catch (_) {}
            this.filters[t].subView = subView;
            this._triggerArchiveRerender(t);
        }

        setLeaderboardSort(type, sortKey) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            this.leaderboardSort = sortKey || 'won';
            this._triggerArchiveRerender(t);
        }

        showMore(type, all = false) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const total = (this.lastFilteredSummaries[t] || []).length;
            if (all) {
                this.filters[t].visibleCount = Math.max(total, 500);
            } else {
                this.filters[t].visibleCount = (this.filters[t].visibleCount || 24) + 24;
            }
            this._triggerArchiveRerender(t);
        }

        resetFilters(type) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const keepSubView = this.filters[t]?.subView || 'sessions';
            this.filters[t] = {
                ...this._createDefaultFilterState(),
                subView: keepSubView
            };
            this._triggerArchiveRerender(t);
        }

        hasActiveFilters(f) {
            if (!f) return false;
            return (f.month && f.month !== 'all') ||
                (f.category && f.category !== 'all') ||
                (f.format && f.format !== 'all') ||
                (f.sede && f.sede !== 'all') ||
                Boolean(f.onlyMine) ||
                Boolean(f.onlyWithResults) ||
                Boolean(f.searchQuery && f.searchQuery.trim() !== '');
        }

        // =========================================================================
        // SESSION SUMMARY & STANDINGS COMPUTATION
        // =========================================================================

        _isScoredMatch(m) {
            if (!m) return false;
            const st = (m.status || '').toLowerCase().trim();
            const s1 = parseInt(m.score_a || 0);
            const s2 = parseInt(m.score_b || 0);
            return st === 'finished' || st === 'finalizado' || (s1 + s2) > 0;
        }

        _extractPlayersFromEventAndMatches(evt, matches) {
            const map = new Map();
            const addPlayer = (uid, name, level, photo) => {
                const cleanName = String(name || '').trim();
                const cleanUid = uid ? String(uid).trim() : '';
                const norm = this._normStr(cleanName);
                const key = cleanUid || norm;
                if (!key) return;
                if (!map.has(key)) {
                    map.set(key, {
                        uid: cleanUid || null,
                        id: cleanUid || null,
                        name: cleanName || 'Jugador',
                        level: level || null,
                        photoURL: photo || null
                    });
                } else {
                    const existing = map.get(key);
                    if (!existing.level && level) existing.level = level;
                    if (!existing.photoURL && photo) existing.photoURL = photo;
                    if ((!existing.name || existing.name === 'Jugador') && cleanName) existing.name = cleanName;
                }
            };

            const rawPlayers = (evt.players && evt.players.length > 0) ? evt.players : (evt.registeredPlayers || []);
            rawPlayers.forEach(p => {
                if (typeof p === 'string') {
                    addPlayer(p, p, null, null);
                } else if (p && typeof p === 'object') {
                    addPlayer(p.uid || p.id, p.name || p.displayName, p.level || p.self_rate_level, p.photoURL || p.photo_url || p.photo);
                }
            });

            (matches || []).forEach(m => {
                const aIds = Array.isArray(m.team_a_ids) ? m.team_a_ids : [];
                const aNames = Array.isArray(m.team_a_names)
                    ? m.team_a_names
                    : (typeof m.team_a_names === 'string' ? m.team_a_names.split('/').map(s => s.trim()) : []);
                aIds.forEach((id, i) => addPlayer(id, aNames[i] || id, null, null));
                if (aIds.length === 0) aNames.forEach(n => addPlayer(null, n, null, null));

                const bIds = Array.isArray(m.team_b_ids) ? m.team_b_ids : [];
                const bNames = Array.isArray(m.team_b_names)
                    ? m.team_b_names
                    : (typeof m.team_b_names === 'string' ? m.team_b_names.split('/').map(s => s.trim()) : []);
                bIds.forEach((id, i) => addPlayer(id, bNames[i] || id, null, null));
                if (bIds.length === 0) bNames.forEach(n => addPlayer(null, n, null, null));
            });

            return Array.from(map.values());
        }

        _fallbackCalculateRanking(matches, isEntreno, isFixed, isSwiss) {
            const stats = {};
            const ensure = (uid, name) => {
                const norm = this._normStr(name);
                const key = uid || norm || `p_${Math.random()}`;
                if (!stats[key]) {
                    stats[key] = {
                        uid: uid || null,
                        name: name || 'Jugador',
                        played: 0,
                        won: 0,
                        lost: 0,
                        draw: 0,
                        points: 0,
                        gamesLost: 0,
                        diff: 0,
                        lastMatchCourt: 99,
                        lastMatchRound: 0,
                        lastMatchWon: false,
                        court1Count: 0
                    };
                }
                return key;
            };

            const update = (p, selfScore, otherScore, court, roundNum) => {
                p.played++;
                p.points += selfScore;
                p.gamesLost += otherScore;
                p.diff = p.points - p.gamesLost;
                const isWin = selfScore > otherScore;
                const isDraw = selfScore === otherScore && selfScore > 0;
                if (isWin) p.won++;
                else if (isDraw) p.draw++;
                else p.lost++;
                if (court === 1) p.court1Count++;
                if (roundNum >= p.lastMatchRound) {
                    p.lastMatchRound = roundNum;
                    p.lastMatchCourt = court;
                    p.lastMatchWon = isWin;
                }
            };

            (matches || []).forEach(m => {
                if (!this._isScoredMatch(m)) return;
                const sA = parseInt(m.score_a || 0);
                const sB = parseInt(m.score_b || 0);
                const court = parseInt(m.court || 99);
                const round = parseInt(m.round || 0);

                const processSide = (idsRaw, namesRaw, sSelf, sOther) => {
                    const ids = Array.isArray(idsRaw) ? idsRaw : [];
                    const names = Array.isArray(namesRaw)
                        ? namesRaw
                        : (typeof namesRaw === 'string' ? namesRaw.split('/').map(s => s.trim()) : []);
                    if (isFixed) {
                        const key = [...ids].sort().join('|') || names.join('|');
                        if (!key) return;
                        const label = names.map(n => (n || '').split(' ')[0]).join(' & ') || key;
                        const k = ensure(key, label);
                        stats[k].playerIds = ids;
                        update(stats[k], sSelf, sOther, court, round);
                        return;
                    }
                    const count = Math.max(ids.length, names.length);
                    for (let i = 0; i < count; i++) {
                        const k = ensure(ids[i], names[i] || `Jugador ${i + 1}`);
                        update(stats[k], sSelf, sOther, court, round);
                    }
                };

                processSide(m.team_a_ids, m.team_a_names, sA, sB);
                processSide(m.team_b_ids, m.team_b_names, sB, sA);
            });

            return Object.values(stats).sort((a, b) => {
                if (isSwiss) {
                    if (b.points !== a.points) return b.points - a.points;
                    if (b.diff !== a.diff) return b.diff - a.diff;
                    return b.won - a.won;
                }
                if (isEntreno) {
                    if (b.won !== a.won) return b.won - a.won;
                    const aWinLastC1 = (a.lastMatchCourt === 1 && a.lastMatchWon) ? 1 : 0;
                    const bWinLastC1 = (b.lastMatchCourt === 1 && b.lastMatchWon) ? 1 : 0;
                    if (bWinLastC1 !== aWinLastC1) return bWinLastC1 - aWinLastC1;
                    if (a.lastMatchCourt !== b.lastMatchCourt) return a.lastMatchCourt - b.lastMatchCourt;
                    const aLastWon = a.lastMatchWon ? 1 : 0;
                    const bLastWon = b.lastMatchWon ? 1 : 0;
                    if (bLastWon !== aLastWon) return bLastWon - aLastWon;
                    if (b.court1Count !== a.court1Count) return b.court1Count - a.court1Count;
                    if (b.diff !== a.diff) return b.diff - a.diff;
                    return b.points - a.points;
                }
                if (b.points !== a.points) return b.points - a.points;
                if (b.won !== a.won) return b.won - a.won;
                return b.diff - a.diff;
            });
        }

        computeEventSummary(evt, matches, currentUser = null) {
            const ctrl = this._getController();
            const isEntreno = this._getEventType(evt) === 'entreno';
            const mode = (evt.pair_mode || evt.format || '').toLowerCase();
            const nameUpper = (evt.name || evt.title || '').toUpperCase();
            const isSwiss = mode === 'swiss' || !!evt.isSwiss || nameUpper.includes('SUIZ');
            const isFixed = !isSwiss && (mode === 'fixed' || mode.includes('fix') || !!evt.is_fija || nameUpper.includes('FIJA'));
            const formatKey = isSwiss ? 'swiss' : (isFixed ? 'fixed' : 'twister');
            const formatLabel = isSwiss ? 'SUIZO' : (isFixed ? 'PAREJA FIJA' : 'TWISTER');

            const catType = ctrl && typeof ctrl.getNormalizedCategory === 'function'
                ? ctrl.getNormalizedCategory(evt)
                : ((evt.category || 'male').toLowerCase());

            const displayName = ctrl && typeof ctrl.formatEventName === 'function'
                ? ctrl.formatEventName(evt.name || evt.title, evt)
                : (evt.name || evt.title || 'Sesión');

            const timeLabel = ctrl && typeof ctrl.formatEventTime === 'function'
                ? ctrl.formatEventTime(evt)
                : (evt.time || '--:--');

            const normDate = evt.normDate || this._normalizeDate(evt.date);
            const rawSede = (evt.sede || evt.location || evt.club || 'SomosPadel BCN').trim();
            const sede = this._normalizeSede(rawSede);
            const sedeKey = this._getSedeKey(sede);

            const playersList = this._extractPlayersFromEventAndMatches(evt, matches);
            const occDeclared = parseInt(evt.occupied_players || 0);
            const playerCount = Math.max(playersList.length, occDeclared);
            const maxCourts = parseInt(evt.courts || evt.max_courts || (evt.max_players ? Math.ceil(parseInt(evt.max_players) / 4) : 4)) || 4;
            const maxPlayers = parseInt(evt.max_players || evt.maxPlayers || (maxCourts * 4)) || 16;
            const occupancyPct = maxPlayers > 0 ? Math.min(100, Math.round((playerCount / maxPlayers) * 100)) : 0;

            const numericLevels = playersList
                .map(p => parseFloat(p.level))
                .filter(v => !isNaN(v) && v > 0 && v <= 8);
            const avgLevel = numericLevels.length > 0
                ? (numericLevels.reduce((a, b) => a + b, 0) / numericLevels.length).toFixed(2)
                : (evt.level ? String(evt.level) : null);

            const allMatches = Array.isArray(matches) ? matches : [];
            const scoredMatches = allMatches.filter(m => this._isScoredMatch(m));
            const pendingMatches = allMatches.filter(m => {
                const st = (m?.status || '').toLowerCase().trim();
                return st !== 'finished' && st !== 'finalizado';
            });
            const roundSet = new Set(allMatches.map(m => parseInt(m.round || 1)).filter(n => !isNaN(n)));
            const roundsCount = roundSet.size;
            const totalGames = scoredMatches.reduce((acc, m) => acc + parseInt(m.score_a || 0) + parseInt(m.score_b || 0), 0);

            let ranking = [];
            if (scoredMatches.length > 0) {
                if (window.StandingsService && typeof window.StandingsService.calculate === 'function') {
                    try {
                        ranking = window.StandingsService.calculate(
                            scoredMatches,
                            isSwiss ? 'swiss' : (isEntreno ? 'entreno' : 'americana'),
                            isFixed,
                            playersList,
                            isSwiss
                        ) || [];
                    } catch (err) {
                        ranking = this._fallbackCalculateRanking(scoredMatches, isEntreno, isFixed, isSwiss);
                    }
                } else {
                    ranking = this._fallbackCalculateRanking(scoredMatches, isEntreno, isFixed, isSwiss);
                }
                // Filter out 0-played seeded players when showing podium/classification if any played
                const activeRanking = ranking.filter(r => (r.played || 0) > 0);
                if (activeRanking.length > 0) ranking = activeRanking;
            }

            const podium = ranking.slice(0, 3).map(p => ({
                uid: p.uid || null,
                name: p.name || 'Jugador',
                won: p.won || 0,
                played: p.played || 0,
                points: p.points || 0,
                diff: p.diff || 0
            }));

            // Check currentUser participation & result
            let myResult = { participated: false, rank: null, won: 0, played: 0, points: 0, diff: 0 };
            if (currentUser) {
                const myUid = currentUser.uid || currentUser.id || '';
                const myNameNorm = this._normStr(currentUser.name || currentUser.displayName || '');

                const rankIdx = ranking.findIndex(r => {
                    if (myUid && (r.uid === myUid || (Array.isArray(r.playerIds) && r.playerIds.includes(myUid)))) return true;
                    if (myNameNorm && this._normStr(r.name).includes(myNameNorm)) return true;
                    return false;
                });

                if (rankIdx !== -1) {
                    const r = ranking[rankIdx];
                    myResult = {
                        participated: true,
                        rank: rankIdx + 1,
                        won: r.won || 0,
                        played: r.played || 0,
                        points: r.points || 0,
                        diff: r.diff || 0
                    };
                } else {
                    const inRoster = playersList.some(p =>
                        (myUid && (p.uid === myUid || p.id === myUid)) ||
                        (myNameNorm && this._normStr(p.name) === myNameNorm)
                    );
                    if (inRoster) {
                        myResult.participated = true;
                    }
                }
            }

            const searchBlob = this._normStr([
                displayName,
                evt.name,
                sede,
                rawSede,
                evt.date,
                normDate,
                formatLabel,
                catType,
                ...playersList.map(p => p.name)
            ].join(' '));

            return {
                evt,
                id: evt.id,
                type: isEntreno ? 'entreno' : 'americana',
                isEntreno,
                isCancelled: (evt.status || '').toLowerCase() === 'cancelled',
                displayName,
                normDate,
                timeLabel,
                sede,
                sedeKey,
                catType,
                formatKey,
                formatLabel,
                isSwiss,
                isFixed,
                playersList,
                playerCount,
                maxPlayers,
                maxCourts,
                occupancyPct,
                avgLevel,
                matches: allMatches,
                scoredMatches,
                pendingMatches,
                matchesCount: allMatches.length,
                scoredMatchesCount: scoredMatches.length,
                pendingMatchesCount: pendingMatches.length,
                roundsCount,
                totalGames,
                ranking,
                podium,
                myResult,
                searchBlob
            };
        }

        // =========================================================================
        // MAIN ARCHIVE RENDER
        // =========================================================================

        render(typeFilter = 'entreno', controller = null) {
            if (controller) this._controllerRef = controller;
            const ctrl = this._getController();
            const type = typeFilter === 'americana' ? 'americana' : 'entreno';
            this._lastType = type;

            const theme = this._getTheme(type);
            const f = this.filters[type];
            const store = this.matchStore[type];
            const currentUser = this._getCurrentUser();

            // Kick off background load of historical matches if not yet loaded
            if (!store.loaded && !store.loading) {
                this.ensureMatchesLoaded(type, false);
            }

            // Collect all finished events strictly for this type
            const allSorted = (ctrl && typeof ctrl.getAllSortedEvents === 'function')
                ? ctrl.getAllSortedEvents()
                : [...(ctrl?.state?.entrenos || []), ...(ctrl?.state?.americanas || [])];

            const isFinishedFn = (e) => (ctrl && typeof ctrl.isEventFinished === 'function')
                ? ctrl.isEventFinished(e)
                : (['finished', 'finalizado', 'completed', 'cancelled'].includes((e.status || '').toLowerCase()));

            const allFinishedEvents = allSorted.filter(e => {
                if (!e) return false;
                const evType = this._getEventType(e);
                if (evType !== type) return false;
                return isFinishedFn(e);
            });

            // Compute summaries once per finished event
            const allSummaries = allFinishedEvents.map(evt => {
                const evMatches = store.matchesByEvent.get(String(evt.id)) || [];
                return this.computeEventSummary(evt, evMatches, currentUser);
            });

            // Month, sede (deduplicada por sedeKey) & category counts (strictly for this type!)
            const monthCounts = new Map();
            const sedeGroups = new Map();
            const catCounts = { all: allSummaries.length, male: 0, female: 0, mixed: 0 };
            let myTotalCount = 0;
            let withResultsTotalCount = 0;

            allSummaries.forEach(s => {
                if (s.normDate && s.normDate !== '9999-99-99') {
                    const ym = s.normDate.slice(0, 7);
                    if (/^\d{4}-\d{2}$/.test(ym)) {
                        monthCounts.set(ym, (monthCounts.get(ym) || 0) + 1);
                    }
                }
                if (s.sedeKey) {
                    const existing = sedeGroups.get(s.sedeKey) || { key: s.sedeKey, label: s.sede, count: 0 };
                    existing.label = this._pickBestSedeLabel(existing.label, s.sede);
                    existing.count++;
                    sedeGroups.set(s.sedeKey, existing);
                }
                const cat = (s.catType || '').toLowerCase();
                if (cat === 'male' || cat === 'masculina') catCounts.male++;
                else if (cat === 'female' || cat === 'femenina') catCounts.female++;
                else if (cat === 'mixed' || cat === 'mixta' || cat === 'mixto') catCounts.mixed++;
                if (s.myResult.participated) myTotalCount++;
                if (s.scoredMatchesCount > 0) withResultsTotalCount++;
            });

            // Unificar la etiqueta canónica de sede en todos los resúmenes
            allSummaries.forEach(s => {
                if (s.sedeKey && sedeGroups.has(s.sedeKey)) {
                    s.sede = sedeGroups.get(s.sedeKey).label;
                }
            });

            const sedeCounts = new Map();
            const availableSedeItems = Array.from(sedeGroups.values())
                .sort((a, b) => (b.count - a.count) || a.label.localeCompare(b.label, 'es'));
            availableSedeItems.forEach(item => sedeCounts.set(item.label, item.count));

            const availableMonths = Array.from(monthCounts.keys()).sort((a, b) => b.localeCompare(a));
            const availableSedes = availableSedeItems.map(item => item.label);

            // Reset invalid month/sede filter if dataset changed (resolviendo alias si venía de versión previa)
            if (f.month !== 'all' && !monthCounts.has(f.month)) f.month = 'all';
            if (f.sede !== 'all') {
                const selectedKey = this._getSedeKey(f.sede);
                if (sedeGroups.has(selectedKey)) {
                    f.sede = sedeGroups.get(selectedKey).label;
                } else if (!sedeCounts.has(f.sede)) {
                    f.sede = 'all';
                }
            }

            // Apply all filters
            const activeSedeKey = f.sede !== 'all' ? this._getSedeKey(f.sede) : null;
            let filtered = allSummaries.filter(s => {
                if (f.month !== 'all' && (!s.normDate || !s.normDate.startsWith(f.month))) return false;
                if (f.category !== 'all') {
                    const cat = (s.catType || '').toLowerCase();
                    if (f.category === 'male' && cat !== 'male' && cat !== 'masculina') return false;
                    if (f.category === 'female' && cat !== 'female' && cat !== 'femenina') return false;
                    if (f.category === 'mixed' && cat !== 'mixed' && cat !== 'mixta' && cat !== 'mixto') return false;
                }
                if (f.format !== 'all' && s.formatKey !== f.format) return false;
                if (activeSedeKey && s.sedeKey !== activeSedeKey && s.sede !== f.sede) return false;
                if (f.onlyMine && !s.myResult.participated) return false;
                if (f.onlyWithResults && s.scoredMatchesCount === 0) return false;
                if (f.searchQuery && f.searchQuery.trim() !== '') {
                    const q = this._normStr(f.searchQuery);
                    if (!s.searchBlob.includes(q)) return false;
                }
                return true;
            });

            // Sorting
            filtered.sort((a, b) => {
                if (f.sortBy === 'date_asc') {
                    const d = (a.normDate || '').localeCompare(b.normDate || '');
                    return d !== 0 ? d : (a.timeLabel || '').localeCompare(b.timeLabel || '');
                }
                if (f.sortBy === 'matches_desc') {
                    if (b.scoredMatchesCount !== a.scoredMatchesCount) return b.scoredMatchesCount - a.scoredMatchesCount;
                    return (b.normDate || '').localeCompare(a.normDate || '');
                }
                if (f.sortBy === 'players_desc') {
                    if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
                    return (b.normDate || '').localeCompare(a.normDate || '');
                }
                // Default: date_desc (newest first)
                const d = (b.normDate || '').localeCompare(a.normDate || '');
                return d !== 0 ? d : (b.timeLabel || '').localeCompare(a.timeLabel || '');
            });

            this.lastFilteredSummaries[type] = filtered;

            // Global KPI metrics across filtered set
            const totalFiltered = filtered.length;
            const withResultsFiltered = filtered.filter(s => s.scoredMatchesCount > 0).length;
            const totalMatches = filtered.reduce((acc, s) => acc + s.scoredMatchesCount, 0);
            const totalGames = filtered.reduce((acc, s) => acc + s.totalGames, 0);
            const totalAttendances = filtered.reduce((acc, s) => acc + s.playerCount, 0);
            const uniquePlayersSet = new Set();
            const levelsPool = [];
            let occSum = 0;

            filtered.forEach(s => {
                occSum += s.occupancyPct;
                if (s.avgLevel && !isNaN(parseFloat(s.avgLevel))) levelsPool.push(parseFloat(s.avgLevel));
                s.playersList.forEach(p => {
                    const k = p.uid || p.id || this._normStr(p.name);
                    if (k) uniquePlayersSet.add(k);
                });
            });

            const avgOccupancy = totalFiltered > 0 ? Math.round(occSum / totalFiltered) : 0;
            const avgLevelGlobal = levelsPool.length > 0
                ? (levelsPool.reduce((a, b) => a + b, 0) / levelsPool.length).toFixed(2)
                : null;

            const dbStatusHtml = store.loading
                ? `<span style="display:inline-flex; align-items:center; gap:5px; background:rgba(251,191,36,0.18); border:1px solid rgba(251,191,36,0.45); color:#fde047; padding:3px 9px; border-radius:999px; font-size:0.62rem; font-weight:900; white-space:nowrap; flex-shrink:0;"><i class="fas fa-circle-notch fa-spin"></i> SINCRONIZANDO ACTAS...</span>`
                : `<span style="display:inline-flex; align-items:center; gap:5px; background:rgba(34,197,94,0.18); border:1px solid rgba(74,222,128,0.45); color:#86efac; padding:3px 9px; border-radius:999px; font-size:0.62rem; font-weight:900; white-space:nowrap; flex-shrink:0;"><i class="fas fa-database"></i> BD ACTIVA · ${store.allMatches.length} PARTIDOS</span>`;

            const monthLabels = { '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR', '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO', '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC' };
            const isFiltered = this.hasActiveFilters(f);
            const filterDesc = (window.ArchiveExportService && typeof window.ArchiveExportService.describeActiveFilters === 'function')
                ? window.ArchiveExportService.describeActiveFilters(f, type)
                : { summaryText: isFiltered ? 'Filtros personalizados activos' : 'Historial Completo (sin filtros)' };

            // Render active sub-view body
            let bodyHtml = '';
            if (f.subView === 'table') {
                bodyHtml = this._renderDatabaseTable(filtered, theme, store.loading);
            } else if (f.subView === 'leaderboard') {
                bodyHtml = this._renderHistoricalLeaderboard(filtered, theme, currentUser, store.loading);
            } else {
                bodyHtml = this._renderSessionsList(filtered, theme, f.visibleCount, store.loading, isFiltered, f.sortBy);
            }

            return `
                <div class="sp-archive-root" style="background:#f8fafc; min-height:100vh; padding:14px 12px 132px; font-family:'Outfit', sans-serif; color:#0f172a; box-sizing:border-box; font-variant-numeric:tabular-nums;">
                    <style>
                        .sp-archive-shell { max-width: 980px; margin: 0 auto; }
                        .sp-archive-root *, .sp-archive-root *::before, .sp-archive-root *::after { box-sizing: border-box; }
                        .sp-archive-root button:focus-visible,
                        .sp-archive-root input:focus-visible,
                        .sp-archive-root select:focus-visible { outline: 2.5px solid #0284c7; outline-offset: 2px; }
                        .sp-archive-pill-scroll { scrollbar-width: none; -ms-overflow-style: none; }
                        .sp-archive-pill-scroll::-webkit-scrollbar { display: none; }
                        .sp-archive-scroll::-webkit-scrollbar { height: 5px; }
                        .sp-archive-scroll::-webkit-scrollbar-track { background: #e2e8f0; border-radius: 10px; }
                        .sp-archive-scroll::-webkit-scrollbar-thumb { background: ${theme.accent}; border-radius: 10px; }
                        .sp-archive-kpi-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-bottom: 14px; }
                        @media (min-width: 640px) {
                            .sp-archive-kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
                        }
                        .sp-archive-cards-grid { display: grid; grid-template-columns: 1fr; gap: 12px; }
                        @media (min-width: 760px) {
                            .sp-archive-cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                        }
                        .sp-archive-row-hover:hover { background: ${theme.accentSoft} !important; }
                        .sp-archive-header-layout { display: flex; flex-direction: column; gap: 14px; position: relative; z-index: 2; }
                        .sp-archive-header-info { min-width: 0; width: 100%; }
                        .sp-archive-header-topmeta { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
                        .sp-archive-header-title { margin: 0; font-size: 1.48rem; font-weight: 950; line-height: 1.08; letter-spacing: -0.4px; color: #ffffff; }
                        .sp-archive-header-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; width: 100%; }
                        .sp-archive-header-actions.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
                        .sp-archive-header-btn { min-height: 38px; padding: 8px 10px; border-radius: 11px; font-size: 0.7rem; font-weight: 950; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; width: 100%; }
                        @media (min-width: 440px) {
                            .sp-archive-header-actions.cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
                        }
                        @media (min-width: 780px) {
                            .sp-archive-header-layout { flex-direction: row; align-items: center; justify-content: space-between; gap: 18px; }
                            .sp-archive-header-info { flex: 1 1 320px; min-width: 280px; width: auto; }
                            .sp-archive-header-title { font-size: 1.65rem; }
                            .sp-archive-header-actions,
                            .sp-archive-header-actions.cols-3,
                            .sp-archive-header-actions.cols-4 { display: flex; align-items: center; gap: 8px; width: auto; flex-shrink: 0; }
                            .sp-archive-header-btn { width: auto; padding: 8px 12px; }
                        }
                    </style>

                    <div class="sp-archive-shell">
                    <!-- HEADER BASE DE DATOS -->
                    <div style="background:${theme.gradient}; border:1.5px solid ${theme.accent}66; border-radius:22px; padding:18px 16px; margin-bottom:14px; color:#ffffff; position:relative; overflow:hidden; box-shadow:0 14px 28px -10px rgba(15,23,42,0.55);">
                        <div style="position:absolute; top:-40px; right:-30px; width:160px; height:160px; background:radial-gradient(circle, ${theme.accent}44 0%, transparent 70%); pointer-events:none;"></div>

                        <div class="sp-archive-header-layout">
                            <div class="sp-archive-header-info">
                                <div class="sp-archive-header-topmeta">
                                    <span style="font-size:0.66rem; font-weight:900; letter-spacing:1.1px; text-transform:uppercase; color:#e2e8f0;">
                                        <i class="fas fa-server" aria-hidden="true" style="color:${theme.accentBright}; margin-right:4px;"></i> ${theme.subtitle}
                                    </span>
                                    ${dbStatusHtml}
                                </div>
                                <h2 class="sp-archive-header-title">
                                    ${theme.titlePrefix} <span style="color:${theme.accentBright};">${theme.titleAccent}</span>
                                </h2>
                                <div style="margin-top:9px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <span style="background:rgba(255,255,255,0.12); border:1px solid rgba(255,255,255,0.22); padding:4px 10px; border-radius:9px; font-size:0.72rem; font-weight:900; color:#ffffff; white-space:nowrap;">
                                        ${totalFiltered} / ${allSummaries.length} REGISTROS
                                    </span>
                                    ${isFiltered ? `<span style="background:${theme.accentBright}; color:${theme.accentTextOnBright}; padding:4px 9px; border-radius:9px; font-size:0.66rem; font-weight:950; white-space:nowrap;">FILTRO ACTIVO</span>` : ''}
                                </div>
                            </div>

                            <div class="sp-archive-header-actions ${type === 'entreno' ? 'cols-4' : 'cols-3'}">
                                ${type === 'entreno' ? `
                                    <button type="button"
                                            class="sp-archive-header-btn"
                                            onclick="window.showEntrenoRulesModal && window.showEntrenoRulesModal('pozo')"
                                            title="Ver Normativa Visual de Entrenos"
                                            aria-label="Ver Normativa Visual de Entrenos"
                                            style="background:rgba(255,0,127,0.22); border:1px solid rgba(255,0,127,0.65); color:#ffffff;">
                                        <i class="fas fa-balance-scale" aria-hidden="true" style="color:#fde047;"></i>
                                        <span>NORMATIVA</span>
                                    </button>
                                ` : ''}
                                <button type="button"
                                        class="sp-archive-header-btn"
                                        onclick="window.FinishedArchiveView.syncDatabase('${type}')"
                                        title="Sincronizar registros desde Firestore"
                                        aria-label="Sincronizar registros desde Firestore"
                                        style="background:rgba(255,255,255,0.14); border:1px solid rgba(255,255,255,0.28); color:#ffffff;">
                                    <i class="fas fa-sync-alt ${store.loading ? 'fa-spin' : ''}" aria-hidden="true" style="color:${theme.accentBright};"></i>
                                    <span>SYNC</span>
                                </button>
                                <button type="button"
                                        class="sp-archive-header-btn"
                                        onclick="window.FinishedArchiveView.exportFilteredExcel('${type}')"
                                        title="Descargar Excel (.xlsx multi-hoja) según los filtros activos"
                                        aria-label="Descargar Excel según filtros activos"
                                        style="background:linear-gradient(135deg, #16a34a 0%, #15803d 100%); border:none; color:#ffffff; box-shadow:0 4px 12px rgba(22,163,74,0.35);">
                                    <i class="fas fa-file-excel" aria-hidden="true"></i>
                                    <span>EXCEL</span>
                                </button>
                                <button type="button"
                                        class="sp-archive-header-btn"
                                        onclick="window.FinishedArchiveView.exportFilteredPDF('${type}')"
                                        title="Descargar PDF editorial A4 según los filtros activos"
                                        aria-label="Descargar PDF según filtros activos"
                                        style="background:${theme.btnGradient}; border:none; color:${theme.btnText}; box-shadow:0 4px 12px ${theme.accent}44;">
                                    <i class="fas fa-file-pdf" aria-hidden="true"></i>
                                    <span>PDF</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- 4 KPI CARDS -->
                    <div class="sp-archive-kpi-grid">
                        <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:15px; padding:11px 13px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                            <div style="font-size:0.65rem; font-weight:900; color:#475569; text-transform:uppercase; letter-spacing:0.4px;">SESIONES</div>
                            <div style="font-size:1.45rem; font-weight:950; color:#0f172a; line-height:1.15; margin-top:2px;">${totalFiltered}</div>
                            <div style="font-size:0.7rem; font-weight:800; color:${theme.accentDark}; margin-top:2px;">${withResultsFiltered} con acta/resultados</div>
                        </div>
                        <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:15px; padding:11px 13px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                            <div style="font-size:0.65rem; font-weight:900; color:#475569; text-transform:uppercase; letter-spacing:0.4px;">PARTIDOS</div>
                            <div style="font-size:1.45rem; font-weight:950; color:#0f172a; line-height:1.15; margin-top:2px;">${totalMatches}</div>
                            <div style="font-size:0.7rem; font-weight:700; color:#334155; margin-top:2px;">${totalGames} juegos totales</div>
                        </div>
                        <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:15px; padding:11px 13px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                            <div style="font-size:0.65rem; font-weight:900; color:#475569; text-transform:uppercase; letter-spacing:0.4px;">JUGADORES</div>
                            <div style="font-size:1.45rem; font-weight:950; color:#0f172a; line-height:1.15; margin-top:2px;">${uniquePlayersSet.size}</div>
                            <div style="font-size:0.7rem; font-weight:700; color:#334155; margin-top:2px;">${totalAttendances} asistencias</div>
                        </div>
                        <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:15px; padding:11px 13px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                            <div style="font-size:0.65rem; font-weight:900; color:#475569; text-transform:uppercase; letter-spacing:0.4px;">OCUPACIÓN</div>
                            <div style="font-size:1.45rem; font-weight:950; color:#0f172a; line-height:1.15; margin-top:2px;">${avgOccupancy}%</div>
                            <div style="font-size:0.7rem; font-weight:700; color:#334155; margin-top:2px;">${avgLevelGlobal ? `Ø Nivel ${avgLevelGlobal}` : 'Nivel medio s/d'}</div>
                        </div>
                    </div>

                    <!-- BUSCADOR, SUB-VISTAS Y FILTROS -->
                    <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:18px; padding:13px; margin-bottom:16px; box-shadow:0 4px 14px rgba(15,23,42,0.05);">
                        <!-- Buscador + Sub-vistas -->
                        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:11px;">
                            <div style="position:relative; width:100%;">
                                <i class="fas fa-search" aria-hidden="true" style="position:absolute; left:13px; top:50%; transform:translateY(-50%); color:#475569; font-size:0.86rem; pointer-events:none;"></i>
                                <input id="archive-live-search-input"
                                       type="text"
                                       aria-label="Buscar en el archivo histórico"
                                       value="${this.escAttr(f.searchQuery)}"
                                       placeholder="Buscar por jugador, sesión, sede o fecha..."
                                       oninput="window.FinishedArchiveView.setFilter('${type}', 'searchQuery', this.value)"
                                       style="width:100%; min-height:44px; box-sizing:border-box; padding:10px 40px 10px 38px; border-radius:12px; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-family:'Outfit',sans-serif; font-size:0.85rem; font-weight:700;" />
                                ${f.searchQuery ? `
                                    <button type="button"
                                            onclick="window.FinishedArchiveView.setFilter('${type}', 'searchQuery', '')"
                                            aria-label="Limpiar búsqueda"
                                            style="position:absolute; right:8px; top:50%; transform:translateY(-50%); width:28px; height:28px; border-radius:50%; border:none; background:#cbd5e1; color:#0f172a; font-size:0.78rem; font-weight:900; cursor:pointer; display:flex; align-items:center; justify-content:center;">✕</button>
                                ` : ''}
                            </div>

                            <!-- Selector de 3 Sub-Vistas -->
                            <div role="group" aria-label="Sub-vistas del archivo" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; background:#f1f5f9; border:1px solid #cbd5e1; padding:4px; border-radius:12px;">
                                ${[
                                    { id: 'sessions', label: 'SESIONES', icon: 'fa-layer-group' },
                                    { id: 'table', label: 'TABLA BD', icon: 'fa-table' },
                                    { id: 'leaderboard', label: 'TOP HISTÓRICO', icon: 'fa-trophy' }
                                ].map(v => {
                                    const active = f.subView === v.id;
                                    return `
                                        <button type="button"
                                                aria-pressed="${active ? 'true' : 'false'}"
                                                onclick="window.FinishedArchiveView.setSubView('${type}', '${v.id}')"
                                                style="min-height:40px; border:none; border-radius:9px; padding:8px 6px; font-family:'Outfit',sans-serif; font-size:0.73rem; font-weight:950; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:5px; transition:all 0.15s; ${active ? `background:${theme.btnGradient}; color:${theme.btnText}; box-shadow:0 3px 10px ${theme.accent}33;` : 'background:transparent; color:#1e293b;'}">
                                            <i class="fas ${v.icon}" aria-hidden="true" style="font-size:0.72rem;"></i>
                                            <span>${v.label}</span>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <!-- Meses (exclusivos de este tipo) -->
                        <div class="sp-archive-pill-scroll" role="group" aria-label="Filtrar por mes" style="display:flex; gap:7px; overflow-x:auto; padding:2px 0 6px; margin-bottom:6px; -webkit-overflow-scrolling:touch;">
                            <button type="button"
                                    aria-pressed="${f.month === 'all' ? 'true' : 'false'}"
                                    onclick="window.FinishedArchiveView.setFilter('${type}', 'month', 'all')"
                                    style="min-height:36px; flex-shrink:0; white-space:nowrap; padding:7px 12px; border-radius:10px; font-size:0.72rem; font-weight:950; cursor:pointer; border:1.5px solid ${f.month === 'all' ? theme.accent : '#cbd5e1'}; ${f.month === 'all' ? `background:${theme.btnGradient}; color:${theme.btnText};` : 'background:#ffffff; color:#1e293b;'}">
                                HISTORIAL (${allSummaries.length})
                            </button>
                            ${availableMonths.map(m => {
                                const [year, mo] = m.split('-');
                                const label = `${monthLabels[mo] || mo} '${year.slice(2)}`;
                                const active = f.month === m;
                                const count = monthCounts.get(m) || 0;
                                return `
                                    <button type="button"
                                            aria-pressed="${active ? 'true' : 'false'}"
                                            onclick="window.FinishedArchiveView.setFilter('${type}', 'month', '${m}')"
                                            style="min-height:36px; flex-shrink:0; white-space:nowrap; padding:7px 12px; border-radius:10px; font-size:0.72rem; font-weight:950; cursor:pointer; border:1.5px solid ${active ? theme.accent : '#cbd5e1'}; ${active ? `background:${theme.btnGradient}; color:${theme.btnText};` : 'background:#ffffff; color:#1e293b;'}">
                                        ${label} (${count})
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <!-- Filtros Categoría + Formato -->
                        <div class="sp-archive-pill-scroll" role="group" aria-label="Filtrar por categoría y formato" style="display:flex; gap:6px; overflow-x:auto; padding:2px 0 6px; margin-bottom:8px; -webkit-overflow-scrolling:touch;">
                            ${[
                                { id: 'all', label: `TODAS (${catCounts.all})`, color: '#0f172a', bg: theme.accentBright, txt: theme.accentTextOnBright },
                                { id: 'male', label: `MASCULINO (${catCounts.male})`, color: '#0369a1', bg: '#0369a1', txt: '#ffffff' },
                                { id: 'female', label: `FEMENINO (${catCounts.female})`, color: '#be185d', bg: '#be185d', txt: '#ffffff' },
                                { id: 'mixed', label: `MIXTA (${catCounts.mixed})`, color: '#b45309', bg: '#b45309', txt: '#ffffff' }
                            ].map(c => {
                                const active = f.category === c.id;
                                return `
                                    <button type="button"
                                            aria-pressed="${active ? 'true' : 'false'}"
                                            onclick="window.FinishedArchiveView.setFilter('${type}', 'category', '${c.id}')"
                                            style="min-height:36px; flex-shrink:0; white-space:nowrap; padding:7px 12px; border-radius:9px; font-size:0.71rem; font-weight:900; cursor:pointer; border:1.5px solid ${active ? c.color : '#cbd5e1'}; ${active ? `background:${c.bg}; color:${c.txt};` : 'background:#ffffff; color:#1e293b;'}">
                                        ${c.label}
                                    </button>
                                `;
                            }).join('')}
                            <span aria-hidden="true" style="width:1.5px; background:#cbd5e1; margin:3px 2px; flex-shrink:0;"></span>
                            ${[
                                { id: 'all', label: 'MODO: TODOS' },
                                { id: 'twister', label: '🌪️ TWISTER' },
                                { id: 'swiss', label: '🇨🇭 SUIZO' },
                                { id: 'fixed', label: '🔒 P. FIJA' }
                            ].map(fmt => {
                                const active = f.format === fmt.id;
                                return `
                                    <button type="button"
                                            aria-pressed="${active ? 'true' : 'false'}"
                                            onclick="window.FinishedArchiveView.setFilter('${type}', 'format', '${fmt.id}')"
                                            style="min-height:36px; flex-shrink:0; white-space:nowrap; padding:7px 11px; border-radius:9px; font-size:0.71rem; font-weight:900; cursor:pointer; border:1.5px solid ${active ? '#0f172a' : '#cbd5e1'}; ${active ? 'background:#0f172a; color:#ffffff;' : 'background:#ffffff; color:#1e293b;'}">
                                        ${fmt.label}
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <!-- Fila Toggles: Mis Entrenos / Con Acta / Sede / Orden / Limpiar -->
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <button type="button"
                                        aria-pressed="${f.onlyMine ? 'true' : 'false'}"
                                        onclick="window.FinishedArchiveView.setFilter('${type}', 'onlyMine')"
                                        style="min-height:36px; padding:7px 11px; border-radius:9px; font-size:0.71rem; font-weight:900; cursor:pointer; border:1.5px solid ${f.onlyMine ? '#d97706' : '#cbd5e1'}; ${f.onlyMine ? 'background:#fef3c7; color:#78350f;' : 'background:#ffffff; color:#1e293b;'}">
                                    ⭐ ${theme.mineLabel} (${myTotalCount})
                                </button>
                                <button type="button"
                                        aria-pressed="${f.onlyWithResults ? 'true' : 'false'}"
                                        onclick="window.FinishedArchiveView.setFilter('${type}', 'onlyWithResults')"
                                        style="min-height:36px; padding:7px 11px; border-radius:9px; font-size:0.71rem; font-weight:900; cursor:pointer; border:1.5px solid ${f.onlyWithResults ? '#059669' : '#cbd5e1'}; ${f.onlyWithResults ? 'background:#dcfce7; color:#065f46;' : 'background:#ffffff; color:#1e293b;'}">
                                    📊 CON ACTA (${withResultsTotalCount})
                                </button>
                                ${availableSedes.length > 1 ? `
                                    <select onchange="window.FinishedArchiveView.setFilter('${type}', 'sede', this.value)"
                                            aria-label="Filtrar por sede"
                                            style="min-height:38px; padding:7px 10px; border-radius:9px; border:1.5px solid ${f.sede !== 'all' ? theme.accent : '#cbd5e1'}; background:#f8fafc; color:#0f172a; font-family:'Outfit',sans-serif; font-size:0.75rem; font-weight:800; max-width:190px;">
                                        <option value="all">📍 Todas las sedes</option>
                                        ${availableSedes.map(sd => `<option value="${this.escAttr(sd)}" ${f.sede === sd ? 'selected' : ''}>${this.escHtml(sd)} (${sedeCounts.get(sd)})</option>`).join('')}
                                    </select>
                                ` : ''}
                            </div>

                            <div style="display:flex; align-items:center; gap:7px;">
                                <select onchange="window.FinishedArchiveView.setFilter('${type}', 'sortBy', this.value)"
                                        aria-label="Ordenar sesiones"
                                        style="min-height:38px; padding:7px 10px; border-radius:9px; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-family:'Outfit',sans-serif; font-size:0.75rem; font-weight:800;">
                                    <option value="date_desc" ${f.sortBy === 'date_desc' ? 'selected' : ''}>🕒 Más recientes</option>
                                    <option value="date_asc" ${f.sortBy === 'date_asc' ? 'selected' : ''}>🕰️ Más antiguos</option>
                                    <option value="matches_desc" ${f.sortBy === 'matches_desc' ? 'selected' : ''}>🎾 Más partidos</option>
                                    <option value="players_desc" ${f.sortBy === 'players_desc' ? 'selected' : ''}>👥 Más jugadores</option>
                                </select>
                                ${isFiltered ? `
                                    <button type="button"
                                            onclick="window.FinishedArchiveView.resetFilters('${type}')"
                                            style="min-height:38px; padding:7px 11px; border-radius:9px; border:1.5px solid #dc2626; background:#fef2f2; color:#b91c1c; font-size:0.71rem; font-weight:950; cursor:pointer;">
                                        ✕ Limpiar
                                    </button>
                                ` : ''}
                            </div>
                        </div>

                        <!-- Franja contextual de descarga según filtros activos -->
                        <div style="margin-top:10px; padding-top:10px; border-top:1px dashed #cbd5e1; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <div style="font-size:0.7rem; font-weight:800; color:#334155; display:flex; align-items:center; gap:6px; min-width:0;">
                                <i class="fas fa-download" aria-hidden="true" style="color:${theme.accentDark};"></i>
                                <span style="overflow:hidden; text-overflow:ellipsis;">Exportar vista actual (<strong>${totalFiltered}</strong> · ${this.escHtml(filterDesc.summaryText)})</span>
                            </div>
                            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                                <button type="button"
                                        onclick="window.FinishedArchiveView.exportFilteredPDF('${type}')"
                                        style="padding:5px 10px; border-radius:8px; border:1px solid ${theme.accent}; background:${theme.accentSoft}; color:${theme.accentDark}; font-size:0.66rem; font-weight:950; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
                                    <i class="fas fa-file-pdf" aria-hidden="true"></i> PDF
                                </button>
                                <button type="button"
                                        onclick="window.FinishedArchiveView.exportFilteredExcel('${type}')"
                                        style="padding:5px 10px; border-radius:8px; border:1px solid #16a34a; background:#dcfce7; color:#15803d; font-size:0.66rem; font-weight:950; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
                                    <i class="fas fa-file-excel" aria-hidden="true"></i> Excel (.xlsx)
                                </button>
                                <button type="button"
                                        onclick="window.FinishedArchiveView.exportFilteredCSV('${type}')"
                                        style="padding:5px 9px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-size:0.66rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
                                    <i class="fas fa-file-csv" aria-hidden="true"></i> CSV
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- CONTENIDO DE LA SUB-VISTA ACTIVA -->
                    ${bodyHtml}
                    </div>
                </div>
            `;
        }

        // =========================================================================
        // SUB-VISTA 1: TARJETAS DE SESIONES ORIENTADAS A RESULTADOS
        // =========================================================================

        _renderSessionsList(summaries, theme, visibleCount, isSyncing, isFiltered, sortBy = 'date_desc') {
            if (!summaries || summaries.length === 0) {
                return this._renderEmptyState(theme, isFiltered);
            }

            const slice = summaries.slice(0, visibleCount || 24);
            const hasMore = summaries.length > slice.length;
            const effectiveSort = sortBy || (this.filters[theme.type]?.sortBy || 'date_desc');
            const isChronological = effectiveSort === 'date_desc' || effectiveSort === 'date_asc';

            let bodyMarkup = '';
            if (isChronological) {
                const monthFullLabels = {
                    '01': 'ENERO', '02': 'FEBRERO', '03': 'MARZO', '04': 'ABRIL',
                    '05': 'MAYO', '06': 'JUNIO', '07': 'JULIO', '08': 'AGOSTO',
                    '09': 'SEPTIEMBRE', '10': 'OCTUBRE', '11': 'NOVIEMBRE', '12': 'DICIEMBRE'
                };
                const groups = [];
                const groupMap = new Map();
                slice.forEach(s => {
                    const key = (s.normDate && /^\d{4}-\d{2}/.test(s.normDate)) ? s.normDate.slice(0, 7) : 'sin-fecha';
                    if (!groupMap.has(key)) {
                        groupMap.set(key, groups.length);
                        groups.push({ key, items: [] });
                    }
                    groups[groupMap.get(key)].items.push(s);
                });

                bodyMarkup = groups.map(g => {
                    let groupLabel = 'SIN FECHA REGISTRADA';
                    if (g.key !== 'sin-fecha') {
                        const [yr, mo] = g.key.split('-');
                        groupLabel = `${monthFullLabels[mo] || mo} ${yr}`;
                    }
                    return `
                        <section aria-label="${this.escAttr(groupLabel)}" style="margin-bottom:20px;">
                            <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px; padding:2px 2px;">
                                <span style="font-size:0.78rem; font-weight:950; color:#0f172a; letter-spacing:0.8px; text-transform:uppercase; display:inline-flex; align-items:center; gap:6px; white-space:nowrap;">
                                    <i class="far fa-calendar-check" aria-hidden="true" style="color:${theme.accentDark};"></i>
                                    ${groupLabel}
                                </span>
                                <span style="font-size:0.66rem; font-weight:900; color:#334155; background:#e2e8f0; padding:3px 9px; border-radius:999px; white-space:nowrap;">
                                    ${g.items.length} ${g.items.length === 1 ? 'sesión' : 'sesiones'}
                                </span>
                                <span aria-hidden="true" style="height:1.5px; flex:1; background:#cbd5e1; border-radius:2px;"></span>
                            </div>
                            <div class="sp-archive-cards-grid">
                                ${g.items.map(s => this._renderSessionCard(s, theme, isSyncing)).join('')}
                            </div>
                        </section>
                    `;
                }).join('');
            } else {
                bodyMarkup = `
                    <div class="sp-archive-cards-grid">
                        ${slice.map(s => this._renderSessionCard(s, theme, isSyncing)).join('')}
                    </div>
                `;
            }

            const paginationHtml = hasMore ? `
                <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-top:14px;">
                    <button type="button"
                            onclick="window.FinishedArchiveView.showMore('${theme.type}', false)"
                            style="min-height:42px; background:#ffffff; border:1.5px solid #cbd5e1; color:#0f172a; padding:10px 18px; border-radius:12px; font-weight:900; font-size:0.76rem; cursor:pointer;">
                        MOSTRAR 24 MÁS (Quedan ${summaries.length - slice.length})
                    </button>
                    <button type="button"
                            onclick="window.FinishedArchiveView.showMore('${theme.type}', true)"
                            style="min-height:42px; background:${theme.btnGradient}; border:none; color:${theme.btnText}; padding:10px 18px; border-radius:12px; font-weight:950; font-size:0.76rem; cursor:pointer;">
                        VER TODOS (${summaries.length})
                    </button>
                </div>
            ` : '';

            return `
                ${bodyMarkup}
                ${paginationHtml}
            `;
        }

        _renderSessionCard(s, theme, isSyncing) {
            const evt = s.evt;
            const monthLabels = { '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR', '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO', '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC' };

            let dayNum = '--', dayName = '---', monthTag = '';
            if (s.normDate && /^\d{4}-\d{2}-\d{2}$/.test(s.normDate)) {
                const [y, m, d] = s.normDate.split('-');
                const dt = new Date(Number(y), Number(m) - 1, Number(d));
                dayNum = d;
                dayName = dt.toLocaleDateString('es-ES', { weekday: 'short' }).toUpperCase().replace('.', '');
                monthTag = `${monthLabels[m] || m} '${y.slice(2)}`;
            }

            const catMeta = {
                male: { label: 'MASCULINO', color: '#0369a1', bg: '#e0f2fe' },
                masculina: { label: 'MASCULINO', color: '#0369a1', bg: '#e0f2fe' },
                female: { label: 'FEMENINO', color: '#be185d', bg: '#fce7f3' },
                femenina: { label: 'FEMENINO', color: '#be185d', bg: '#fce7f3' },
                mixed: { label: 'MIXTA', color: '#b45309', bg: '#fef3c7' },
                mixta: { label: 'MIXTA', color: '#b45309', bg: '#fef3c7' },
                mixto: { label: 'MIXTA', color: '#b45309', bg: '#fef3c7' }
            }[(s.catType || '').toLowerCase()] || { label: 'OPEN', color: '#334155', bg: '#f1f5f9' };

            const podiumBlock = (() => {
                if (s.isCancelled) {
                    return `
                        <div style="background:#fef2f2; border:1px dashed #fca5a5; border-radius:12px; padding:9px 12px; font-size:0.75rem; font-weight:800; color:#b91c1c; display:flex; align-items:center; gap:7px;">
                            <i class="fas fa-ban" aria-hidden="true"></i> Sesión anulada · ${s.playerCount} inscritos registrados
                        </div>
                    `;
                }
                if (s.scoredMatchesCount > 0 && s.podium.length > 0) {
                    const medals = ['🥇', '🥈', '🥉'];
                    return `
                        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:13px; padding:9px 11px;">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:7px; flex-wrap:wrap;">
                                <span style="font-size:0.62rem; font-weight:950; color:#334155; text-transform:uppercase; letter-spacing:0.4px;">
                                    <i class="fas fa-trophy" aria-hidden="true" style="color:#d97706; margin-right:3px;"></i> PODIO & ACTA
                                </span>
                                <span style="font-size:0.68rem; font-weight:800; color:#475569;">
                                    ${s.scoredMatchesCount} partidos · ${s.roundsCount} rondas · ${s.totalGames} juegos
                                </span>
                            </div>
                            <div style="display:flex; flex-direction:column; gap:5px;">
                                ${s.podium.map((p, idx) => `
                                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; background:${idx === 0 ? '#fefce8' : '#ffffff'}; border:1px solid ${idx === 0 ? '#fde047' : '#e2e8f0'}; border-radius:9px; padding:5px 9px;">
                                        <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                                            <span style="font-size:0.85rem; flex-shrink:0;">${medals[idx] || (idx + 1)}</span>
                                            <span style="font-size:0.78rem; font-weight:900; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escHtml(p.name)}</span>
                                        </div>
                                        <span style="font-size:0.7rem; font-weight:900; color:#334155; white-space:nowrap; flex-shrink:0;">
                                            ${p.won}V · ${p.points} pts (${p.diff >= 0 ? '+' : ''}${p.diff})
                                        </span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `;
                }
                if (isSyncing) {
                    return `
                        <div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:12px; padding:9px 12px; font-size:0.74rem; font-weight:700; color:#475569; display:flex; align-items:center; gap:7px;">
                            <i class="fas fa-circle-notch fa-spin" aria-hidden="true" style="color:${theme.accent};"></i> Buscando actas y marcadores en base de datos...
                        </div>
                    `;
                }
                return `
                    <div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:12px; padding:9px 12px; font-size:0.74rem; font-weight:700; color:#475569; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <span><i class="fas fa-clipboard" aria-hidden="true" style="margin-right:5px; color:#64748b;"></i> Sin marcador digital registrado</span>
                        <span style="font-weight:900; color:#1e293b;">${s.playerCount}/${s.maxPlayers} inscritos</span>
                    </div>
                `;
            })();

            const myBadgeHtml = s.myResult.participated ? `
                <span style="background:#fef3c7; color:#78350f; border:1px solid #f59e0b; padding:2px 7px; border-radius:7px; font-size:0.6rem; font-weight:950;">
                    ⭐ JUGASTE${s.myResult.rank ? ` · #${s.myResult.rank} (${s.myResult.won}V)` : ''}
                </span>
            ` : '';

            return `
                <article id="event-card-${this.escAttr(s.id)}"
                     aria-label="${this.escAttr(s.displayName)}"
                     onclick="window.FinishedArchiveView.openActaModal('${this.escJs(s.id)}', '${theme.type}')"
                     style="background:#ffffff; border:1.5px solid ${s.myResult.participated ? '#f59e0b' : '#cbd5e1'}; border-left:5px solid ${s.isCancelled ? '#dc2626' : theme.accent}; border-radius:18px; padding:13px 14px; box-shadow:0 6px 18px -6px rgba(15,23,42,0.10); cursor:pointer; transition:transform 0.15s ease; display:flex; flex-direction:column;">
                    <!-- Fila Superior: Fecha + Metadatos + Estado -->
                    <div style="display:flex; align-items:flex-start; gap:11px; margin-bottom:10px;">
                        <div style="background:#0f172a; min-width:56px; padding:6px 4px; border-radius:12px; display:flex; flex-direction:column; align-items:center; justify-content:center; border:1.5px solid ${theme.accent}66; flex-shrink:0;">
                            <span style="font-size:0.58rem; font-weight:900; color:${theme.isAmericana ? '#CCFF00' : '#fda4af'}; text-transform:uppercase;">${this.escHtml(dayName)}</span>
                            <span style="font-size:1.38rem; font-weight:950; color:#ffffff; line-height:1;">${this.escHtml(dayNum)}</span>
                            <span style="font-size:0.54rem; font-weight:800; color:#e2e8f0; margin-top:2px;">${this.escHtml(monthTag)}</span>
                        </div>

                        <div style="flex:1; min-width:0;">
                            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap; margin-bottom:4px;">
                                <span style="background:${catMeta.bg}; color:${catMeta.color}; padding:2px 7px; border-radius:7px; font-size:0.6rem; font-weight:950;">${catMeta.label}</span>
                                <span style="background:#f1f5f9; color:#1e293b; padding:2px 7px; border-radius:7px; font-size:0.6rem; font-weight:900;">${s.formatLabel}</span>
                                ${s.avgLevel ? `<span style="background:#eef2ff; color:#3730a3; padding:2px 7px; border-radius:7px; font-size:0.6rem; font-weight:900;">Ø NV ${this.escHtml(s.avgLevel)}</span>` : ''}
                                ${myBadgeHtml}
                                ${(!s.isCancelled && s.pendingMatchesCount > 0) ? `
                                    <span style="background:#fef3c7; color:#92400e; border:1px solid #f59e0b; padding:2px 7px; border-radius:7px; font-size:0.58rem; font-weight:950;">
                                        ⏳ ${s.pendingMatchesCount} PENDIENTE${s.pendingMatchesCount > 1 ? 'S' : ''}
                                    </span>
                                ` : ''}
                                <span style="margin-left:auto; background:${s.isCancelled ? '#fee2e2' : '#e2e8f0'}; color:${s.isCancelled ? '#b91c1c' : '#1e293b'}; padding:2px 7px; border-radius:7px; font-size:0.58rem; font-weight:950;">
                                    ${s.isCancelled ? 'ANULADO' : (theme.isAmericana ? 'FINALIZADA' : 'FINALIZADO')}
                                </span>
                            </div>

                            <h3 style="margin:0 0 4px 0; font-size:1.02rem; font-weight:950; color:#0f172a; line-height:1.22; text-transform:uppercase; word-break:break-word;">
                                ${this.escHtml(s.displayName)}
                            </h3>

                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:0.74rem; color:#334155; font-weight:700;">
                                <span><i class="far fa-clock" aria-hidden="true" style="color:${theme.accentDark}; margin-right:3px;"></i>${this.escHtml(s.timeLabel)}</span>
                                <span aria-hidden="true" style="color:#94a3b8;">•</span>
                                <span><i class="fas fa-location-dot" aria-hidden="true" style="color:#0284c7; margin-right:3px;"></i>${this.escHtml(s.sede)}</span>
                                <span aria-hidden="true" style="color:#94a3b8;">•</span>
                                <span><i class="fas fa-users" aria-hidden="true" style="color:#475569; margin-right:3px;"></i>${s.playerCount}/${s.maxPlayers} plz (${s.maxCourts}P)</span>
                            </div>
                        </div>
                    </div>

                    <!-- Podio / Resultado Inline -->
                    ${podiumBlock}

                    <!-- Botonera de Acciones -->
                    <div style="display:flex; align-items:center; gap:7px; margin-top:auto; padding-top:10px; flex-wrap:wrap;">
                        ${(!s.isCancelled && s.pendingMatchesCount > 0) ? `
                            <button type="button"
                                    onclick="event.stopPropagation(); window.openResultsView && window.openResultsView('${this.escJs(s.id)}', '${s.type}', 'results')"
                                    style="flex:1 1 100%; height:42px; border:1.5px solid #f59e0b; border-radius:11px; background:linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); color:#78350f; font-family:'Outfit',sans-serif; font-size:0.74rem; font-weight:950; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 4px 12px rgba(245,158,11,0.22);">
                                <i class="fas fa-edit" aria-hidden="true"></i>
                                <span>APUNTAR RESULTADO PENDIENTE (${s.pendingMatchesCount})</span>
                            </button>
                        ` : ''}
                        <button type="button"
                                onclick="event.stopPropagation(); window.FinishedArchiveView.openActaModal('${this.escJs(s.id)}', '${theme.type}')"
                                style="flex:1 1 155px; height:42px; border:none; border-radius:11px; background:${theme.btnGradient}; color:${theme.btnText}; font-family:'Outfit',sans-serif; font-size:0.74rem; font-weight:950; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:6px; box-shadow:0 4px 12px ${theme.accent}33;">
                            <i class="fas fa-chart-bar" aria-hidden="true"></i>
                            <span>VER ACTA Y RESULTADOS</span>
                        </button>
                        <button type="button"
                                onclick="event.stopPropagation(); window.openResultsView && window.openResultsView('${this.escJs(s.id)}', '${s.type}', '${s.pendingMatchesCount > 0 ? 'results' : 'resumen'}')"
                                style="flex:0 1 auto; height:42px; padding:0 12px; border:1.5px solid #cbd5e1; border-radius:11px; background:#ffffff; color:#0f172a; font-family:'Outfit',sans-serif; font-size:0.72rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:5px;">
                            <i class="fas fa-trophy" aria-hidden="true" style="color:#d97706;"></i>
                            <span>TORRE / PODIO</span>
                        </button>
                        <button type="button"
                                onclick="event.stopPropagation(); window.FinishedArchiveView.exportSessionPDF('${this.escJs(s.id)}', '${theme.type}')"
                                title="Descargar Acta en PDF"
                                aria-label="Descargar Acta en PDF de ${this.escAttr(s.displayName)}"
                                style="width:42px; height:42px; border:1.5px solid #fecdd3; border-radius:11px; background:#fff1f2; color:#be123c; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">
                            <i class="fas fa-file-pdf" aria-hidden="true"></i>
                        </button>
                        <button type="button"
                                onclick="event.stopPropagation(); window.FinishedArchiveView.exportSessionExcel('${this.escJs(s.id)}', '${theme.type}')"
                                title="Descargar Acta en Excel (.xlsx)"
                                aria-label="Descargar Acta en Excel de ${this.escAttr(s.displayName)}"
                                style="width:42px; height:42px; border:1.5px solid #bbf7d0; border-radius:11px; background:#f0fdf4; color:#15803d; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">
                            <i class="fas fa-file-excel" aria-hidden="true"></i>
                        </button>
                        <button type="button"
                                onclick="event.stopPropagation(); window.EventsController && window.EventsController.showInscritosModal('${this.escJs(s.id)}', '${s.type}')"
                                title="Ver asistentes"
                                aria-label="Ver asistentes de ${this.escAttr(s.displayName)}"
                                style="width:42px; height:42px; border:1.5px solid #cbd5e1; border-radius:11px; background:#f8fafc; color:#1e293b; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">
                            <i class="fas fa-users" aria-hidden="true"></i>
                        </button>
                        ${evt.image_url ? `
                            <button type="button"
                                    onclick="event.stopPropagation(); window.EventsController && window.EventsController.openPosterModal('${this.escJs(evt.image_url)}', '${this.escJs(s.displayName)}', '${this.escJs(s.sede)}')"
                                    title="Ver cartel oficial"
                                    aria-label="Ver cartel oficial de ${this.escAttr(s.displayName)}"
                                    style="width:42px; height:42px; border:1.5px solid #cbd5e1; border-radius:11px; background:#f8fafc; color:#1e293b; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;">
                                <i class="fas fa-image" aria-hidden="true"></i>
                            </button>
                        ` : ''}
                    </div>
                </article>
            `;
        }

        // =========================================================================
        // SUB-VISTA 2: TABLA BASE DE DATOS COMPACTA
        // =========================================================================

        _renderDatabaseTable(summaries, theme, isSyncing) {
            if (!summaries || summaries.length === 0) {
                return this._renderEmptyState(theme, true);
            }

            return `
                <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:18px; overflow:hidden; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
                    <div style="padding:11px 14px; background:#0f172a; color:#ffffff; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                        <span style="font-size:0.74rem; font-weight:950; letter-spacing:0.4px;">
                            <i class="fas fa-table" style="color:${theme.accentBright}; margin-right:6px;"></i>
                            REGISTRO TABULAR (${summaries.length} SESIONES)
                        </span>
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="font-size:0.65rem; color:#cbd5e1; font-weight:700; margin-right:4px;">Toca cualquier fila para abrir el acta</span>
                            <button type="button"
                                    onclick="window.FinishedArchiveView.exportFilteredPDF('${theme.type}')"
                                    style="background:${theme.btnGradient}; color:${theme.btnText}; border:none; border-radius:8px; padding:5px 9px; font-size:0.62rem; font-weight:950; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
                                <i class="fas fa-file-pdf" aria-hidden="true"></i> PDF
                            </button>
                            <button type="button"
                                    onclick="window.FinishedArchiveView.exportFilteredExcel('${theme.type}')"
                                    style="background:#16a34a; color:#ffffff; border:none; border-radius:8px; padding:5px 9px; font-size:0.62rem; font-weight:950; cursor:pointer; display:inline-flex; align-items:center; gap:4px;">
                                <i class="fas fa-file-excel" aria-hidden="true"></i> EXCEL
                            </button>
                        </div>
                    </div>
                    <div class="sp-archive-scroll" style="overflow-x:auto; -webkit-overflow-scrolling:touch;">
                        <table style="width:100%; border-collapse:collapse; min-width:680px; text-align:left; font-size:0.74rem;">
                            <thead>
                                <tr style="background:#f8fafc; border-bottom:1.5px solid #e2e8f0; color:#475569; font-size:0.62rem; font-weight:950; text-transform:uppercase;">
                                    <th style="padding:10px 12px;">Fecha</th>
                                    <th style="padding:10px 12px;">Sesión & Sede</th>
                                    <th style="padding:10px 10px;">Modo</th>
                                    <th style="padding:10px 10px;">Cat.</th>
                                    <th style="padding:10px 10px; text-align:center;">Plazas</th>
                                    <th style="padding:10px 10px; text-align:center;">Partidos</th>
                                    <th style="padding:10px 12px;">Campeón / Podio</th>
                                    <th style="padding:10px 12px; text-align:right;">Acta</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${summaries.map(s => {
                                    const champ = s.podium[0];
                                    const champHtml = champ
                                        ? `<span style="font-weight:900; color:#0f172a;">🥇 ${this.escHtml(champ.name)}</span> <span style="color:#64748b; font-size:0.66rem;">(${champ.won}V)</span>`
                                        : (isSyncing ? '<span style="color:#94a3b8;">Cargando...</span>' : '<span style="color:#94a3b8;">—</span>');
                                    return `
                                        <tr class="sp-archive-row-hover"
                                            onclick="window.FinishedArchiveView.openActaModal('${this.escJs(s.id)}', '${theme.type}')"
                                            style="border-bottom:1px solid #f1f5f9; cursor:pointer; ${s.myResult.participated ? 'border-left:4px solid #f59e0b; background:#fffbeb;' : ''}">
                                            <td style="padding:10px 12px; white-space:nowrap;">
                                                <div style="font-weight:900; color:#0f172a;">${this.escHtml(s.normDate)}</div>
                                                <div style="font-size:0.64rem; color:#64748b;">${this.escHtml(s.timeLabel)}</div>
                                            </td>
                                            <td style="padding:10px 12px;">
                                                <div style="font-weight:900; color:#0f172a;">${this.escHtml(s.displayName)} ${s.myResult.participated ? '⭐' : ''}</div>
                                                <div style="font-size:0.66rem; color:#64748b;">${this.escHtml(s.sede)}</div>
                                            </td>
                                            <td style="padding:10px 10px; white-space:nowrap; font-weight:800; color:#334155;">${s.formatLabel}</td>
                                            <td style="padding:10px 10px; white-space:nowrap; font-weight:800; color:#475569; text-transform:uppercase;">${this.escHtml(s.catType)}</td>
                                            <td style="padding:10px 10px; text-align:center; font-weight:900; color:#0f172a;">${s.playerCount}/${s.maxPlayers}</td>
                                            <td style="padding:10px 10px; text-align:center; font-weight:900; color:${s.scoredMatchesCount > 0 ? theme.accentDark : '#94a3b8'};">${s.scoredMatchesCount}</td>
                                            <td style="padding:10px 12px;">${champHtml}</td>
                                            <td style="padding:10px 12px; text-align:right;">
                                                <button type="button"
                                                        onclick="event.stopPropagation(); window.FinishedArchiveView.openActaModal('${this.escJs(s.id)}', '${theme.type}')"
                                                        style="background:${theme.btnGradient}; color:${theme.btnText}; border:none; border-radius:8px; padding:5px 10px; font-size:0.64rem; font-weight:950; cursor:pointer;">
                                                    ACTA
                                                </button>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        // =========================================================================
        // SUB-VISTA 3: TOP HISTÓRICO Y DESGLOSE POR FORMATO / SEDE
        // =========================================================================

        _renderHistoricalLeaderboard(summaries, theme, currentUser, isSyncing) {
            if (!summaries || summaries.length === 0) {
                return this._renderEmptyState(theme, true);
            }

            const playersAgg = new Map();
            const formatAgg = new Map();
            const sedeAgg = new Map();

            const getAggPlayer = (uid, name) => {
                const norm = this._normStr(name);
                const key = uid || norm;
                if (!key) return null;
                if (!playersAgg.has(key)) {
                    playersAgg.set(key, {
                        uid: uid || null,
                        name: name || 'Jugador',
                        sessions: 0,
                        played: 0,
                        won: 0,
                        points: 0,
                        gamesLost: 0,
                        diff: 0,
                        gold: 0,
                        silver: 0,
                        bronze: 0
                    });
                }
                const entry = playersAgg.get(key);
                if (!entry.uid && uid) entry.uid = uid;
                if ((!entry.name || entry.name === 'Jugador') && name) entry.name = name;
                return entry;
            };

            summaries.forEach(s => {
                // Format aggregation
                const fItem = formatAgg.get(s.formatLabel) || { label: s.formatLabel, sessions: 0, matches: 0, players: 0 };
                fItem.sessions++;
                fItem.matches += s.scoredMatchesCount;
                fItem.players += s.playerCount;
                formatAgg.set(s.formatLabel, fItem);

                // Sede aggregation (deduplicada por sedeKey)
                const sedeKey = s.sedeKey || this._getSedeKey(s.sede);
                const sItem = sedeAgg.get(sedeKey) || { label: s.sede, sessions: 0, matches: 0, players: 0 };
                sItem.label = this._pickBestSedeLabel(sItem.label, s.sede);
                sItem.sessions++;
                sItem.matches += s.scoredMatchesCount;
                sItem.players += s.playerCount;
                sedeAgg.set(sedeKey, sItem);

                const seenInSession = new Set();

                // From ranking (if matches exist)
                s.ranking.forEach((r, idx) => {
                    const p = getAggPlayer(r.uid, r.name);
                    if (!p) return;
                    const pKey = p.uid || this._normStr(p.name);
                    if (!seenInSession.has(pKey)) {
                        p.sessions++;
                        seenInSession.add(pKey);
                    }
                    p.played += (r.played || 0);
                    p.won += (r.won || 0);
                    p.points += (r.points || 0);
                    p.gamesLost += (r.gamesLost || 0);
                    p.diff = p.points - p.gamesLost;
                    if (idx === 0) p.gold++;
                    else if (idx === 1) p.silver++;
                    else if (idx === 2) p.bronze++;
                });

                // Also count attendance for roster players without match records
                s.playersList.forEach(rp => {
                    const p = getAggPlayer(rp.uid || rp.id, rp.name);
                    if (!p) return;
                    const pKey = p.uid || this._normStr(p.name);
                    if (!seenInSession.has(pKey)) {
                        p.sessions++;
                        seenInSession.add(pKey);
                    }
                });
            });

            const list = Array.from(playersAgg.values()).map(p => ({
                ...p,
                winRate: p.played > 0 ? Math.round((p.won / p.played) * 100) : 0
            }));

            const sortKey = this.leaderboardSort || 'won';
            list.sort((a, b) => {
                if (sortKey === 'sessions') return (b.sessions - a.sessions) || (b.won - a.won);
                if (sortKey === 'winRate') return (b.winRate - a.winRate) || (b.won - a.won);
                if (sortKey === 'points') return (b.points - a.points) || (b.diff - a.diff);
                return (b.won - a.won) || (b.sessions - a.sessions) || (b.points - a.points);
            });

            const top25 = list.slice(0, 25);
            const myUid = currentUser ? (currentUser.uid || currentUser.id || '') : '';
            const myNameNorm = currentUser ? this._normStr(currentUser.name || currentUser.displayName || '') : '';

            const renderBreakdownCard = (title, icon, itemsMap) => {
                const rows = Array.from(itemsMap.values()).sort((a, b) => b.sessions - a.sessions);
                const maxSess = Math.max(1, ...rows.map(r => r.sessions));
                return `
                    <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:16px; padding:14px;">
                        <div style="font-size:0.78rem; font-weight:950; color:#0f172a; margin-bottom:10px; display:flex; align-items:center; gap:6px;">
                            <i class="fas ${icon}" style="color:${theme.accent};"></i>
                            <span>${title}</span>
                        </div>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            ${rows.map(r => {
                                const pct = Math.round((r.sessions / maxSess) * 100);
                                return `
                                    <div>
                                        <div style="display:flex; justify-content:space-between; font-size:0.72rem; font-weight:800; color:#0f172a; margin-bottom:3px;">
                                            <span>${this.escHtml(r.label)}</span>
                                            <span style="color:#64748b;">${r.sessions} ses. · ${r.matches} part.</span>
                                        </div>
                                        <div style="height:6px; background:#f1f5f9; border-radius:6px; overflow:hidden;">
                                            <div style="width:${pct}%; height:100%; background:${theme.btnGradient};"></div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            };

            return `
                <div style="display:flex; flex-direction:column; gap:14px;">
                    <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:18px; overflow:hidden; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
                        <div style="padding:12px 14px; background:#0f172a; color:#ffffff; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <div>
                                <div style="font-size:0.78rem; font-weight:950;">
                                    <i class="fas fa-trophy" style="color:#fbbf24; margin-right:6px;"></i> TOP HISTÓRICO (FILTRO ACTUAL)
                                </div>
                                <div style="font-size:0.65rem; color:#cbd5e1;">${list.length} jugadores contabilizados ${isSyncing ? '· Sincronizando actas...' : ''}</div>
                            </div>
                            <div style="display:flex; gap:5px; flex-wrap:wrap;">
                                ${[
                                    { id: 'won', label: 'Victorias' },
                                    { id: 'sessions', label: 'Sesiones' },
                                    { id: 'winRate', label: '% Win' },
                                    { id: 'points', label: 'Juegos' }
                                ].map(opt => `
                                    <button type="button"
                                            onclick="window.FinishedArchiveView.setLeaderboardSort('${theme.type}', '${opt.id}')"
                                            style="padding:5px 9px; border-radius:8px; border:1px solid ${sortKey === opt.id ? theme.accentBright : 'rgba(255,255,255,0.2)'}; background:${sortKey === opt.id ? theme.accentBright : 'rgba(255,255,255,0.08)'}; color:${sortKey === opt.id ? theme.accentTextOnBright : '#ffffff'}; font-size:0.62rem; font-weight:900; cursor:pointer;">
                                        ${opt.label}
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <div class="sp-archive-scroll" style="overflow-x:auto; -webkit-overflow-scrolling:touch;">
                            <table style="width:100%; border-collapse:collapse; min-width:560px; font-size:0.74rem; text-align:left;">
                                <thead>
                                    <tr style="background:#f8fafc; border-bottom:1.5px solid #e2e8f0; color:#475569; font-size:0.62rem; font-weight:950; text-transform:uppercase;">
                                        <th style="padding:9px 10px; text-align:center;">#</th>
                                        <th style="padding:9px 10px;">Jugador</th>
                                        <th style="padding:9px 8px; text-align:center;">Ses.</th>
                                        <th style="padding:9px 8px; text-align:center;">PJ</th>
                                        <th style="padding:9px 8px; text-align:center;">V</th>
                                        <th style="padding:9px 8px; text-align:center;">%W</th>
                                        <th style="padding:9px 8px; text-align:center;">JF</th>
                                        <th style="padding:9px 8px; text-align:center;">Diff</th>
                                        <th style="padding:9px 10px; text-align:center;">Podios</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${top25.map((p, idx) => {
                                        const isMe = (myUid && p.uid === myUid) || (myNameNorm && this._normStr(p.name) === myNameNorm);
                                        return `
                                            <tr class="sp-archive-row-hover"
                                                onclick="${p.uid ? `window.cotillearJugador && window.cotillearJugador('${this.escJs(p.uid)}', event)` : ''}"
                                                style="border-bottom:1px solid #f1f5f9; ${p.uid ? 'cursor:pointer;' : ''} ${isMe ? 'background:#fefce8; font-weight:900;' : ''}">
                                                <td style="padding:9px 10px; text-align:center; font-weight:950; color:#0f172a;">${idx < 3 ? ['🥇', '🥈', '🥉'][idx] : idx + 1}</td>
                                                <td style="padding:9px 10px; font-weight:900; color:#0f172a;">
                                                    ${this.escHtml(p.name)} ${isMe ? '<span style="background:#fbbf24; color:#0f172a; font-size:0.54rem; padding:1px 5px; border-radius:5px; margin-left:4px;">TÚ</span>' : ''}
                                                </td>
                                                <td style="padding:9px 8px; text-align:center; font-weight:800; color:#475569;">${p.sessions}</td>
                                                <td style="padding:9px 8px; text-align:center; font-weight:800; color:#475569;">${p.played}</td>
                                                <td style="padding:9px 8px; text-align:center; font-weight:950; color:${theme.accentDark};">${p.won}</td>
                                                <td style="padding:9px 8px; text-align:center; font-weight:800; color:#0f172a;">${p.winRate}%</td>
                                                <td style="padding:9px 8px; text-align:center; font-weight:800; color:#334155;">${p.points}</td>
                                                <td style="padding:9px 8px; text-align:center; font-weight:800; color:${p.diff >= 0 ? '#16a34a' : '#dc2626'};">${p.diff >= 0 ? '+' : ''}${p.diff}</td>
                                                <td style="padding:9px 10px; text-align:center; white-space:nowrap; font-size:0.7rem;">
                                                    ${p.gold ? `🥇${p.gold} ` : ''}${p.silver ? `🥈${p.silver} ` : ''}${p.bronze ? `🥉${p.bronze}` : (!p.gold && !p.silver ? '—' : '')}
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:12px;">
                        ${renderBreakdownCard('DESGLOSE POR FORMATO', 'fa-layer-group', formatAgg)}
                        ${renderBreakdownCard('DESGLOSE POR SEDE', 'fa-map-marker-alt', sedeAgg)}
                    </div>
                </div>
            `;
        }

        _renderEmptyState(theme, isFiltered) {
            return `
                <div style="background:#ffffff; border:2px dashed #cbd5e1; border-radius:22px; padding:48px 20px; text-align:center;">
                    <div style="width:64px; height:64px; border-radius:50%; background:${theme.accentSoft}; color:${theme.accent}; display:flex; align-items:center; justify-content:center; margin:0 auto 14px; font-size:1.6rem;">
                        <i class="fas fa-database"></i>
                    </div>
                    <h3 style="margin:0; font-size:1.08rem; font-weight:950; color:#0f172a;">SIN REGISTROS QUE MOSTRAR</h3>
                    <p style="margin:8px auto 18px; max-width:340px; font-size:0.82rem; color:#64748b; line-height:1.45;">
                        ${isFiltered
                            ? 'Ninguna sesión coincide con los filtros o búsqueda actuales.'
                            : 'Aún no hay sesiones finalizadas registradas en la base de datos.'}
                    </p>
                    <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
                        ${isFiltered ? `
                            <button type="button"
                                    onclick="window.FinishedArchiveView.resetFilters('${theme.type}')"
                                    style="background:#0f172a; color:#ffffff; border:none; padding:10px 18px; border-radius:11px; font-weight:900; font-size:0.75rem; cursor:pointer;">
                                REINICIAR FILTROS
                            </button>
                        ` : ''}
                        <button type="button"
                                onclick="window.EventsController && window.EventsController.setTab('${theme.isAmericana ? 'events' : 'entrenos'}')"
                                style="background:${theme.btnGradient}; color:${theme.btnText}; border:none; padding:10px 18px; border-radius:11px; font-weight:950; font-size:0.75rem; cursor:pointer;">
                            VER ${theme.isAmericana ? 'AMERICANAS' : 'ENTRENOS'} ACTIVOS
                        </button>
                    </div>
                </div>
            `;
        }

        // =========================================================================
        // MODAL DE ACTA COMPLETA DE SESIÓN
        // =========================================================================

        async openActaModal(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const eid = String(eventId || '').trim();
            if (!eid) return;

            try { window.PlayerView?.haptic?.(15); } catch (_) {}

            const navIds = (this.lastFilteredSummaries[t] || []).map(s => String(s.id));
            const prevStandingsMode = this.modalState?.standingsViewMode === 'full' ? 'full' : 'compact';
            this.modalState = {
                open: true,
                eventId: eid,
                type: t,
                tab: 'standings',
                standingsViewMode: prevStandingsMode,
                roundFilter: 'all',
                playerSearch: '',
                loadingMatches: false,
                navIds: navIds.length > 0 ? navIds : [eid]
            };

            if (!this._escBound && typeof document !== 'undefined' && document.addEventListener) {
                this._escBound = true;
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && this.modalState.open) {
                        this.closeActaModal();
                    }
                });
            }

            this.renderModalContent();

            const existing = this.matchStore[t].matchesByEvent.get(eid);
            if (!existing || existing.length === 0) {
                this.modalState.loadingMatches = true;
                this.renderModalContent();
                await this.loadSingleEventMatches(eid, t);
                this.modalState.loadingMatches = false;
                if (this.modalState.open && this.modalState.eventId === eid) {
                    this.renderModalContent();
                }
            }
        }

        closeActaModal() {
            this.modalState.open = false;
            const modal = document.getElementById('sp-archive-acta-modal');
            if (modal) modal.remove();
        }

        navigateActaModal(direction) {
            const ids = this.modalState.navIds || [];
            const idx = ids.indexOf(String(this.modalState.eventId));
            if (idx === -1) return;
            const nextIdx = idx + direction;
            if (nextIdx < 0 || nextIdx >= ids.length) return;
            this.openActaModal(ids[nextIdx], this.modalState.type);
        }

        setModalTab(tab) {
            this.modalState.tab = tab;
            this.renderModalContent();
        }

        setModalStandingsMode(mode) {
            this.modalState.standingsViewMode = (mode === 'full') ? 'full' : 'compact';
            this.renderModalContent();
        }

        setModalRound(round) {
            this.modalState.roundFilter = round;
            this.renderModalContent();
        }

        setModalSearch(q) {
            this.modalState.playerSearch = String(q || '');
            this.renderModalContent(true);
        }

        _findSummaryForModal() {
            const t = this.modalState.type;
            const eid = String(this.modalState.eventId || '');
            const ctrl = this._getController();
            const allEvts = [
                ...(ctrl?.state?.entrenos || []),
                ...(ctrl?.state?.americanas || [])
            ];
            const evt = allEvts.find(e => String(e.id) === eid) ||
                (this.lastFilteredSummaries[t] || []).find(s => String(s.id) === eid)?.evt ||
                { id: eid, name: 'Sesión', type: t };
            const matches = this.matchStore[t].matchesByEvent.get(eid) || [];
            return this.computeEventSummary(evt, matches, this._getCurrentUser());
        }

        renderModalContent(preserveSearchFocus = false) {
            if (!this.modalState.open || typeof document === 'undefined') return;

            let modal = document.getElementById('sp-archive-acta-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'sp-archive-acta-modal';
                modal.className = 'sp-acta-overlay';
                modal.onclick = (e) => {
                    if (e.target === modal) this.closeActaModal();
                };
                document.body.appendChild(modal);
            } else if (!modal.classList.contains('sp-acta-overlay')) {
                modal.classList.add('sp-acta-overlay');
            }

            const prevInput = document.getElementById('sp-acta-player-search');
            const cursorPos = (preserveSearchFocus && prevInput) ? prevInput.selectionStart : null;

            const s = this._findSummaryForModal();
            const theme = this._getTheme(this.modalState.type);
            const currentUser = this._getCurrentUser();
            const myUid = currentUser ? (currentUser.uid || currentUser.id || '') : '';
            const myNameNorm = currentUser ? this._normStr(currentUser.name || currentUser.displayName || '') : '';

            const navIds = this.modalState.navIds || [];
            const navIdx = navIds.indexOf(String(s.id));
            const hasPrev = navIdx > 0;
            const hasNext = navIdx !== -1 && navIdx < navIds.length - 1;

            let tabBodyHtml = '';
            if (this.modalState.loadingMatches) {
                tabBodyHtml = `
                    <div style="padding:50px 20px; text-align:center; color:#64748b;">
                        <i class="fas fa-circle-notch fa-spin" style="font-size:1.6rem; color:${theme.accent}; margin-bottom:10px;"></i>
                        <div style="font-size:0.82rem; font-weight:800;">Cargando partidos y clasificación de Firestore...</div>
                    </div>
                `;
            } else if (this.modalState.tab === 'matches') {
                const roundNums = Array.from(new Set(s.matches.map(m => parseInt(m.round || 1)))).sort((a, b) => a - b);
                const rFilter = this.modalState.roundFilter;
                const visibleMatches = s.matches
                    .filter(m => rFilter === 'all' || String(m.round || 1) === String(rFilter))
                    .sort((a, b) => (parseInt(a.round || 1) - parseInt(b.round || 1)) || (parseInt(a.court || 1) - parseInt(b.court || 1)));

                tabBodyHtml = s.matches.length === 0
                    ? `<div style="padding:36px 16px; text-align:center; color:#64748b; font-size:0.82rem; font-weight:700;">No hay partidos registrados en base de datos para esta sesión.</div>`
                    : `
                        <div class="sp-archive-scroll" style="display:flex; gap:6px; overflow-x:auto; padding-bottom:8px; margin-bottom:10px;">
                            <button type="button" onclick="window.FinishedArchiveView.setModalRound('all')"
                                    style="flex-shrink:0; padding:5px 11px; border-radius:8px; font-size:0.66rem; font-weight:900; cursor:pointer; border:1px solid ${rFilter === 'all' ? theme.accent : '#e2e8f0'}; background:${rFilter === 'all' ? theme.btnGradient : '#f8fafc'}; color:${rFilter === 'all' ? theme.btnText : '#475569'};">
                                Todas (${s.matches.length})
                            </button>
                            ${roundNums.map(rn => `
                                <button type="button" onclick="window.FinishedArchiveView.setModalRound('${rn}')"
                                        style="flex-shrink:0; padding:5px 11px; border-radius:8px; font-size:0.66rem; font-weight:900; cursor:pointer; border:1px solid ${String(rFilter) === String(rn) ? theme.accent : '#e2e8f0'}; background:${String(rFilter) === String(rn) ? theme.btnGradient : '#f8fafc'}; color:${String(rFilter) === String(rn) ? theme.btnText : '#475569'};">
                                    Ronda ${rn}
                                </button>
                            `).join('')}
                        </div>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            ${visibleMatches.map(m => {
                                const sA = parseInt(m.score_a || 0);
                                const sB = parseInt(m.score_b || 0);
                                const aNames = Array.isArray(m.team_a_names) ? m.team_a_names.join(' / ') : (m.team_a_names || 'Pareja A');
                                const bNames = Array.isArray(m.team_b_names) ? m.team_b_names.join(' / ') : (m.team_b_names || 'Pareja B');
                                const aWon = sA > sB;
                                const bWon = sB > sA;
                                const isMyMatch = (myUid && ((m.team_a_ids || []).includes(myUid) || (m.team_b_ids || []).includes(myUid))) ||
                                    (myNameNorm && (this._normStr(aNames).includes(myNameNorm) || this._normStr(bNames).includes(myNameNorm)));

                                return `
                                    <div style="background:${isMyMatch ? '#fffbeb' : '#f8fafc'}; border:1.5px solid ${isMyMatch ? '#fbbf24' : '#e2e8f0'}; border-radius:12px; padding:10px 12px;">
                                        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.62rem; font-weight:900; color:#64748b; margin-bottom:6px;">
                                            <span>RONDA ${m.round || 1} · PISTA ${m.court || 1} ${isMyMatch ? '· ⭐ TU PARTIDO' : ''}</span>
                                            <span style="color:${this._isScoredMatch(m) ? '#16a34a' : '#94a3b8'};">${this._isScoredMatch(m) ? 'FINALIZADO' : 'PENDIENTE'}</span>
                                        </div>
                                        <div style="display:grid; grid-template-columns:minmax(0, 1fr) auto minmax(0, 1fr); align-items:center; gap:8px;">
                                            <div style="min-width:0; word-break:break-word; font-size:0.76rem; font-weight:${aWon ? '950' : '700'}; color:${aWon ? '#0f172a' : '#475569'};">
                                                ${aWon ? '🏆 ' : ''}${this.escHtml(aNames)}
                                            </div>
                                            <div style="background:#0f172a; color:#ffffff; padding:5px 10px; border-radius:8px; font-size:0.86rem; font-weight:950; white-space:nowrap;">
                                                ${sA} - ${sB}
                                            </div>
                                            <div style="min-width:0; word-break:break-word; font-size:0.76rem; font-weight:${bWon ? '950' : '700'}; color:${bWon ? '#0f172a' : '#475569'}; text-align:right;">
                                                ${this.escHtml(bNames)}${bWon ? ' 🏆' : ''}
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
            } else if (this.modalState.tab === 'info') {
                tabBodyHtml = `
                    <div style="display:flex; flex-direction:column; gap:12px;">
                        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px; font-size:0.74rem; display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px;">
                            <div><span style="color:#64748b; font-weight:700; display:block; font-size:0.62rem;">ID FIRESTORE</span><strong style="color:#0f172a; word-break:break-all;">${this.escHtml(s.id)}</strong></div>
                            <div><span style="color:#64748b; font-weight:700; display:block; font-size:0.62rem;">FECHA Y HORA</span><strong style="color:#0f172a;">${this.escHtml(s.normDate)} · ${this.escHtml(s.timeLabel)}</strong></div>
                            <div><span style="color:#64748b; font-weight:700; display:block; font-size:0.62rem;">SEDE</span><strong style="color:#0f172a;">${this.escHtml(s.sede)}</strong></div>
                            <div><span style="color:#64748b; font-weight:700; display:block; font-size:0.62rem;">FORMATO / CATEGORÍA</span><strong style="color:#0f172a;">${s.formatLabel} · ${this.escHtml(s.catType).toUpperCase()}</strong></div>
                            <div><span style="color:#64748b; font-weight:700; display:block; font-size:0.62rem;">OCUPACIÓN</span><strong style="color:#0f172a;">${s.playerCount}/${s.maxPlayers} (${s.occupancyPct}%)</strong></div>
                            <div><span style="color:#64748b; font-weight:700; display:block; font-size:0.62rem;">NIVEL MEDIO</span><strong style="color:#0f172a;">${s.avgLevel || 'Sin datos'}</strong></div>
                        </div>

                        ${s.evt.description ? `
                            <div style="background:#fff1f2; border:1px solid #fecdd3; border-radius:12px; padding:10px 12px; font-size:0.76rem; color:#334155; line-height:1.45;">
                                <strong style="display:block; color:#be123c; font-size:0.66rem; margin-bottom:4px;">NOTAS DE LA SESIÓN</strong>
                                ${this.escHtml(s.evt.description)}
                            </div>
                        ` : ''}

                        <div>
                            <div style="font-size:0.72rem; font-weight:950; color:#0f172a; margin-bottom:8px;">ASISTENTES REGISTRADOS (${s.playersList.length})</div>
                            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(135px, 1fr)); gap:6px;">
                                ${s.playersList.map(p => `
                                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; padding:7px 9px; display:flex; align-items:center; justify-content:space-between; gap:6px; min-width:0;">
                                        <span style="font-size:0.74rem; font-weight:800; color:#0f172a; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${this.escHtml(p.name)}</span>
                                        ${p.level ? `<span style="font-size:0.62rem; font-weight:900; background:#f1f5f9; color:#334155; padding:2px 6px; border-radius:6px; flex-shrink:0;">${this.escHtml(p.level)}</span>` : ''}
                                    </div>
                                `).join('') || '<div style="color:#64748b; font-size:0.76rem;">Sin asistentes registrados.</div>'}
                            </div>
                        </div>
                    </div>
                `;
            } else {
                // Tab: standings
                const qNorm = this._normStr(this.modalState.playerSearch);
                const rows = s.ranking
                    .map((r, idx) => ({ ...r, rank: idx + 1 }))
                    .filter(r => !qNorm || this._normStr(r.name).includes(qNorm));
                const viewMode = this.modalState.standingsViewMode === 'full' ? 'full' : 'compact';
                const isPozoEntreno = s.isEntreno && !s.isSwiss;
                const scoreColLabel = isPozoEntreno ? 'JF' : 'Pts';
                const scoreColTitle = isPozoEntreno ? 'Juegos a Favor' : 'Puntos Totales (Juegos a Favor)';
                const tiebreakNote = isPozoEntreno
                    ? '⚖️ <strong>Desempate Pozo:</strong> V → Ganador P1 final → Pista final (P1&gt;P2&gt;P3...) → Ganador última pista → Veces P1 → Diff → JF'
                    : (s.isSwiss
                        ? '⚖️ <strong>Desempate Suizo:</strong> Pts (JF) → Diff → V → Menos JC'
                        : '⚖️ <strong>Desempate Americana:</strong> Pts (JF) → V → Diff');

                tabBodyHtml = s.ranking.length === 0
                    ? `<div style="padding:36px 16px; text-align:center; color:#64748b; font-size:0.82rem; font-weight:700;">No hay clasificación calculable todavía (0 partidos con marcador).</div>`
                    : `
                        <div class="sp-acta-standings-bar">
                            <input id="sp-acta-player-search"
                                   type="text"
                                   value="${this.escAttr(this.modalState.playerSearch)}"
                                   placeholder="Filtrar jugador..."
                                   oninput="window.FinishedArchiveView.setModalSearch(this.value)"
                                   class="sp-acta-search-input" />
                            <div class="sp-acta-mode-switch" role="group" aria-label="Vista de tabla">
                                <button type="button"
                                        class="sp-acta-mode-btn ${viewMode === 'compact' ? 'active' : ''}"
                                        onclick="window.FinishedArchiveView.setModalStandingsMode('compact')">
                                    MÓVIL
                                </button>
                                <button type="button"
                                        class="sp-acta-mode-btn ${viewMode === 'full' ? 'active' : ''}"
                                        onclick="window.FinishedArchiveView.setModalStandingsMode('full')">
                                    COMPLETA
                                </button>
                            </div>
                        </div>
                        <div class="sp-acta-tiebreak-note" style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <span style="min-width:0; flex:1;">${tiebreakNote}</span>
                            ${(isPozoEntreno || s.isSwiss) ? `
                                <button type="button"
                                        onclick="window.showEntrenoRulesModal && window.showEntrenoRulesModal('${s.isSwiss ? 'suizo' : 'pozo'}')"
                                        style="background:#0f172a; color:#fde047; border:1px solid rgba(255,0,127,0.45); border-radius:7px; padding:3px 8px; font-size:0.6rem; font-weight:950; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                                    Ver normativa →
                                </button>
                            ` : ''}
                        </div>
                        ${viewMode === 'full' ? `<div class="sp-acta-scroll-hint">↔ Desliza horizontalmente para ver todas las columnas</div>` : ''}
                        <div class="sp-archive-scroll sp-acta-table-wrap">
                            <table class="sp-acta-table ${viewMode === 'full' ? 'sp-acta-full' : ''}">
                                <thead>
                                    <tr>
                                        <th class="col-pos">#</th>
                                        <th class="col-player">Jugador</th>
                                        <th class="col-pj" title="Partidos Jugados">PJ</th>
                                        <th class="col-v" title="Partidos Ganados">V</th>
                                        <th class="col-sec col-d" title="Partidos Perdidos">D</th>
                                        <th class="col-jf" title="${scoreColTitle}">${scoreColLabel}</th>
                                        <th class="col-sec col-jc" title="Juegos en Contra">JC</th>
                                        <th class="col-diff" title="Diferencia de Juegos">Diff</th>
                                        <th class="col-pct" title="Porcentaje de Victorias">%W</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${rows.map(r => {
                                        const isMe = (myUid && r.uid === myUid) || (myNameNorm && this._normStr(r.name) === myNameNorm);
                                        const wr = r.played > 0 ? Math.round(((r.won || 0) / r.played) * 100) : 0;
                                        const hasCourt = isPozoEntreno && r.lastMatchCourt && r.lastMatchCourt < 90;
                                        const courtMetaHtml = hasCourt
                                            ? `<div class="sp-acta-player-meta">
                                                   <span class="sp-acta-court-pill ${r.lastMatchCourt === 1 ? 'is-p1' : ''}">
                                                       ${r.lastMatchCourt === 1 ? '👑 P1' : `P${r.lastMatchCourt}`} · ${r.lastMatchWon ? '✓' : '✗'}
                                                   </span>
                                                   ${(r.court1Count > 0 && r.lastMatchCourt !== 1) ? `<span class="sp-acta-p1count">${r.court1Count}×P1</span>` : ''}
                                               </div>`
                                            : '';
                                        return `
                                            <tr class="${isMe ? 'is-me' : ''}">
                                                <td class="col-pos">${r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</td>
                                                <td class="col-player">
                                                    <div class="sp-acta-player-name">${this.escHtml(r.name)}${isMe ? ' ⭐' : ''}</div>
                                                    ${courtMetaHtml}
                                                </td>
                                                <td class="col-pj">${r.played || 0}</td>
                                                <td class="col-v">${r.won || 0}</td>
                                                <td class="col-sec col-d">${r.lost || 0}</td>
                                                <td class="col-jf">${r.points || 0}</td>
                                                <td class="col-sec col-jc">${r.gamesLost || 0}</td>
                                                <td class="col-diff ${(r.diff || 0) >= 0 ? 'is-pos' : 'is-neg'}">${(r.diff || 0) >= 0 ? '+' : ''}${r.diff || 0}</td>
                                                <td class="col-pct">${wr}%</td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    `;
            }

            modal.innerHTML = `
                <style>
                    #sp-archive-acta-modal.sp-acta-overlay {
                        position: fixed;
                        inset: 0;
                        background: rgba(15, 23, 42, 0.82);
                        backdrop-filter: blur(8px);
                        -webkit-backdrop-filter: blur(8px);
                        z-index: 14000;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 12px;
                        box-sizing: border-box;
                    }
                    #sp-archive-acta-modal *, #sp-archive-acta-modal *::before, #sp-archive-acta-modal *::after {
                        box-sizing: border-box;
                    }
                    #sp-archive-acta-modal .sp-acta-card {
                        background: #ffffff;
                        border-radius: 22px;
                        max-width: 760px;
                        width: 100%;
                        max-height: 90vh;
                        max-height: 90dvh;
                        display: flex;
                        flex-direction: column;
                        overflow: hidden;
                        box-shadow: 0 25px 50px rgba(0, 0, 0, 0.55);
                        font-family: 'Outfit', sans-serif;
                    }
                    #sp-archive-acta-modal .sp-acta-header {
                        background: ${theme.gradient};
                        padding: 16px 18px;
                        color: #ffffff;
                        border-bottom: 2px solid ${theme.accent};
                        flex-shrink: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-header-top {
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        margin-bottom: 8px;
                    }
                    #sp-archive-acta-modal .sp-acta-nav-group {
                        display: flex;
                        align-items: center;
                        gap: 6px;
                    }
                    #sp-archive-acta-modal .sp-acta-nav-btn {
                        background: rgba(255, 255, 255, 0.14);
                        border: 1px solid rgba(255, 255, 255, 0.25);
                        color: #ffffff;
                        padding: 5px 10px;
                        border-radius: 8px;
                        font-size: 0.68rem;
                        font-weight: 900;
                        cursor: pointer;
                    }
                    #sp-archive-acta-modal .sp-acta-nav-btn:disabled {
                        cursor: not-allowed;
                        opacity: 0.35;
                    }
                    #sp-archive-acta-modal .sp-acta-close-btn {
                        width: 30px;
                        height: 30px;
                        border-radius: 50%;
                        border: none;
                        background: rgba(255, 255, 255, 0.18);
                        color: #ffffff;
                        font-size: 0.9rem;
                        font-weight: 900;
                        cursor: pointer;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        flex-shrink: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-title {
                        margin: 0;
                        font-size: 1.15rem;
                        font-weight: 950;
                        color: #ffffff;
                        text-transform: uppercase;
                        line-height: 1.18;
                        word-break: break-word;
                    }
                    #sp-archive-acta-modal .sp-acta-meta {
                        font-size: 0.72rem;
                        color: #cbd5e1;
                        font-weight: 700;
                        margin-top: 4px;
                        display: flex;
                        gap: 10px;
                        flex-wrap: wrap;
                    }
                    #sp-archive-acta-modal .sp-acta-tabs {
                        display: grid;
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                        gap: 6px;
                        padding: 10px 14px;
                        background: #f1f5f9;
                        border-bottom: 1px solid #e2e8f0;
                        flex-shrink: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-tab-btn {
                        border: none;
                        border-radius: 9px;
                        padding: 8px 6px;
                        font-family: 'Outfit', sans-serif;
                        font-size: 0.68rem;
                        font-weight: 950;
                        cursor: pointer;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        text-align: center;
                        line-height: 1.15;
                        min-width: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-body {
                        padding: 14px 16px;
                        overflow-y: auto;
                        overflow-x: hidden;
                        -webkit-overflow-scrolling: touch;
                        flex: 1;
                        background: #ffffff;
                    }
                    #sp-archive-acta-modal .sp-acta-standings-bar {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        margin-bottom: 8px;
                    }
                    #sp-archive-acta-modal .sp-acta-search-input {
                        flex: 1;
                        min-width: 0;
                        width: 100%;
                        padding: 8px 12px;
                        border-radius: 10px;
                        border: 1.5px solid #e2e8f0;
                        background: #f8fafc;
                        color: #0f172a;
                        font-family: 'Outfit', sans-serif;
                        font-size: 0.76rem;
                        font-weight: 700;
                    }
                    #sp-archive-acta-modal .sp-acta-mode-switch {
                        display: none;
                        background: #f1f5f9;
                        border: 1px solid #cbd5e1;
                        border-radius: 9px;
                        padding: 2px;
                        gap: 2px;
                        flex-shrink: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-mode-btn {
                        border: none;
                        background: transparent;
                        color: #475569;
                        font-family: 'Outfit', sans-serif;
                        font-size: 0.6rem;
                        font-weight: 900;
                        padding: 5px 7px;
                        border-radius: 7px;
                        cursor: pointer;
                    }
                    #sp-archive-acta-modal .sp-acta-mode-btn.active {
                        background: #0f172a;
                        color: #ffffff;
                    }
                    #sp-archive-acta-modal .sp-acta-tiebreak-note {
                        background: #f8fafc;
                        border: 1px solid #e2e8f0;
                        border-left: 3px solid ${theme.accent};
                        border-radius: 8px;
                        padding: 6px 9px;
                        font-size: 0.66rem;
                        font-weight: 700;
                        color: #334155;
                        line-height: 1.3;
                        margin-bottom: 8px;
                    }
                    #sp-archive-acta-modal .sp-acta-scroll-hint {
                        display: none;
                        font-size: 0.64rem;
                        font-weight: 800;
                        color: #0284c7;
                        margin-bottom: 5px;
                    }
                    #sp-archive-acta-modal .sp-acta-table-wrap {
                        width: 100%;
                        overflow-x: auto;
                        -webkit-overflow-scrolling: touch;
                        border: 1px solid #e2e8f0;
                        border-radius: 12px;
                        background: #ffffff;
                    }
                    #sp-archive-acta-modal .sp-acta-table {
                        width: 100%;
                        border-collapse: collapse;
                        border-spacing: 0;
                        font-size: 0.74rem;
                        text-align: left;
                        margin: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-table thead th {
                        position: sticky;
                        top: 0;
                        z-index: 3;
                        background: #f8fafc;
                        border-bottom: 1.5px solid #e2e8f0;
                        color: #475569;
                        font-size: 0.61rem;
                        font-weight: 950;
                        text-transform: uppercase;
                        letter-spacing: 0.2px;
                        padding: 8px 6px;
                        white-space: nowrap;
                    }
                    #sp-archive-acta-modal .sp-acta-table tbody td {
                        padding: 8px 6px;
                        border-bottom: 1px solid #f1f5f9;
                        color: #0f172a;
                        font-size: 0.74rem;
                        vertical-align: middle;
                    }
                    #sp-archive-acta-modal .sp-acta-table tbody tr:last-child td {
                        border-bottom: none;
                    }
                    #sp-archive-acta-modal .sp-acta-table tbody tr.is-me td {
                        background: #fefce8;
                    }
                    #sp-archive-acta-modal .sp-acta-table .col-pos {
                        text-align: center;
                        font-weight: 950;
                        width: 36px;
                    }
                    #sp-archive-acta-modal .sp-acta-table .col-player {
                        text-align: left;
                        min-width: 150px;
                    }
                    #sp-archive-acta-modal .sp-acta-table .col-pj,
                    #sp-archive-acta-modal .sp-acta-table .col-v,
                    #sp-archive-acta-modal .sp-acta-table .col-d,
                    #sp-archive-acta-modal .sp-acta-table .col-jf,
                    #sp-archive-acta-modal .sp-acta-table .col-jc,
                    #sp-archive-acta-modal .sp-acta-table .col-diff,
                    #sp-archive-acta-modal .sp-acta-table .col-pct {
                        text-align: center;
                        font-weight: 800;
                        white-space: nowrap;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-v {
                        font-weight: 950;
                        color: #16a34a;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-d {
                        color: #dc2626;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-jf {
                        font-weight: 900;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-jc {
                        color: #64748b;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-diff {
                        font-weight: 900;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-diff.is-pos {
                        color: #16a34a;
                    }
                    #sp-archive-acta-modal .sp-acta-table td.col-diff.is-neg {
                        color: #dc2626;
                    }
                    #sp-archive-acta-modal .sp-acta-player-name {
                        font-weight: 900;
                        color: #0f172a;
                        line-height: 1.2;
                    }
                    #sp-archive-acta-modal .sp-acta-player-meta {
                        display: flex;
                        align-items: center;
                        gap: 4px;
                        flex-wrap: wrap;
                        margin-top: 2px;
                    }
                    #sp-archive-acta-modal .sp-acta-court-pill {
                        display: inline-flex;
                        align-items: center;
                        padding: 1px 5px;
                        border-radius: 5px;
                        font-size: 0.56rem;
                        font-weight: 900;
                        background: #f1f5f9;
                        color: #475569;
                        border: 1px solid #e2e8f0;
                        white-space: nowrap;
                    }
                    #sp-archive-acta-modal .sp-acta-court-pill.is-p1 {
                        background: #fef08a;
                        color: #854d0e;
                        border-color: #facc15;
                    }
                    #sp-archive-acta-modal .sp-acta-p1count {
                        font-size: 0.55rem;
                        font-weight: 800;
                        color: #64748b;
                        white-space: nowrap;
                    }
                    #sp-archive-acta-modal .sp-acta-footer {
                        padding: 11px 14px;
                        background: #f8fafc;
                        border-top: 1px solid #e2e8f0;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        gap: 8px;
                        flex-wrap: wrap;
                        flex-shrink: 0;
                    }
                    #sp-archive-acta-modal .sp-acta-export-group {
                        display: flex;
                        gap: 7px;
                        flex-wrap: wrap;
                    }
                    #sp-archive-acta-modal .sp-acta-export-btn {
                        padding: 8px 11px;
                        border-radius: 10px;
                        font-size: 0.68rem;
                        font-weight: 900;
                        cursor: pointer;
                        font-family: 'Outfit', sans-serif;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 4px;
                        white-space: nowrap;
                    }
                    #sp-archive-acta-modal .sp-acta-tower-btn {
                        background: ${theme.btnGradient};
                        color: ${theme.btnText};
                        border: none;
                        padding: 9px 14px;
                        border-radius: 10px;
                        font-size: 0.7rem;
                        font-weight: 950;
                        cursor: pointer;
                        font-family: 'Outfit', sans-serif;
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        gap: 5px;
                    }

                    @media (max-width: 640px) {
                        #sp-archive-acta-modal.sp-acta-overlay {
                            padding: 6px;
                        }
                        #sp-archive-acta-modal .sp-acta-card {
                            max-height: 92vh;
                            max-height: 92dvh;
                            border-radius: 18px;
                        }
                        #sp-archive-acta-modal .sp-acta-header {
                            padding: 11px 13px;
                        }
                        #sp-archive-acta-modal .sp-acta-header-top {
                            margin-bottom: 6px;
                        }
                        #sp-archive-acta-modal .sp-acta-title {
                            font-size: 0.96rem;
                        }
                        #sp-archive-acta-modal .sp-acta-meta {
                            font-size: 0.67rem;
                            gap: 6px 10px;
                        }
                        #sp-archive-acta-modal .sp-acta-tabs {
                            padding: 8px 10px;
                            gap: 5px;
                        }
                        #sp-archive-acta-modal .sp-acta-tab-btn {
                            font-size: 0.62rem;
                            padding: 7px 4px;
                        }
                        #sp-archive-acta-modal .sp-acta-body {
                            padding: 10px 10px;
                        }
                        #sp-archive-acta-modal .sp-acta-mode-switch {
                            display: inline-flex;
                        }
                        #sp-archive-acta-modal .sp-acta-scroll-hint {
                            display: block;
                        }
                        #sp-archive-acta-modal .sp-acta-tiebreak-note {
                            font-size: 0.61rem;
                            padding: 5px 8px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) {
                            table-layout: fixed;
                            width: 100%;
                            min-width: 0;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-sec {
                            display: none;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) thead th,
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) tbody td {
                            padding: 7px 2px;
                            font-size: 0.69rem;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) thead th {
                            font-size: 0.57rem;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-pos {
                            width: 26px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-player {
                            width: auto;
                            min-width: 0;
                            padding: 7px 4px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .sp-acta-player-name {
                            font-size: 0.69rem;
                            white-space: normal;
                            word-break: break-word;
                            line-height: 1.18;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-pj {
                            width: 24px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-v {
                            width: 24px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-jf {
                            width: 28px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-diff {
                            width: 34px;
                        }
                        #sp-archive-acta-modal .sp-acta-table:not(.sp-acta-full) .col-pct {
                            width: 36px;
                        }
                        #sp-archive-acta-modal .sp-acta-table.sp-acta-full {
                            table-layout: auto;
                            min-width: 470px;
                        }
                        #sp-archive-acta-modal .sp-acta-table.sp-acta-full thead th,
                        #sp-archive-acta-modal .sp-acta-table.sp-acta-full tbody td {
                            padding: 7px 5px;
                            font-size: 0.7rem;
                        }
                        #sp-archive-acta-modal .sp-acta-table.sp-acta-full .col-player {
                            min-width: 135px;
                        }
                        #sp-archive-acta-modal .sp-acta-footer {
                            padding: 9px 10px;
                            flex-direction: column;
                            align-items: stretch;
                            gap: 7px;
                        }
                        #sp-archive-acta-modal .sp-acta-export-group {
                            display: grid;
                            grid-template-columns: repeat(4, minmax(0, 1fr));
                            gap: 5px;
                            width: 100%;
                        }
                        #sp-archive-acta-modal .sp-acta-export-btn {
                            padding: 7px 3px;
                            font-size: 0.62rem;
                            border-radius: 9px;
                        }
                        #sp-archive-acta-modal .sp-acta-tower-btn {
                            width: 100%;
                            padding: 9px 12px;
                            font-size: 0.7rem;
                        }
                    }
                </style>
                <div class="sp-acta-card">
                    <!-- Modal Header -->
                    <div class="sp-acta-header">
                        <div class="sp-acta-header-top">
                            <div class="sp-acta-nav-group">
                                <button type="button" ${hasPrev ? '' : 'disabled'}
                                        class="sp-acta-nav-btn"
                                        onclick="window.FinishedArchiveView.navigateActaModal(-1)">
                                    ← Anterior
                                </button>
                                <button type="button" ${hasNext ? '' : 'disabled'}
                                        class="sp-acta-nav-btn"
                                        onclick="window.FinishedArchiveView.navigateActaModal(1)">
                                    Siguiente →
                                </button>
                            </div>
                            <button type="button"
                                    class="sp-acta-close-btn"
                                    onclick="window.FinishedArchiveView.closeActaModal()"
                                    aria-label="Cerrar acta">✕</button>
                        </div>

                        <h3 class="sp-acta-title">${this.escHtml(s.displayName)}</h3>
                        <div class="sp-acta-meta">
                            <span>📅 ${this.escHtml(s.normDate)} · ${this.escHtml(s.timeLabel)}</span>
                            <span>📍 ${this.escHtml(s.sede)}</span>
                            <span>🎾 ${s.scoredMatchesCount} partidos · ${s.playerCount} jugadores</span>
                        </div>
                    </div>

                    <!-- Modal Tabs -->
                    <div class="sp-acta-tabs">
                        ${[
                            { id: 'standings', label: '🏆 CLASIFICACIÓN' },
                            { id: 'matches', label: `🎾 PARTIDOS (${s.matchesCount})` },
                            { id: 'info', label: `👥 ASISTENTES (${s.playersList.length})` }
                        ].map(tb => {
                            const active = this.modalState.tab === tb.id;
                            return `
                                <button type="button"
                                        class="sp-acta-tab-btn"
                                        onclick="window.FinishedArchiveView.setModalTab('${tb.id}')"
                                        style="${active ? `background:${theme.btnGradient}; color:${theme.btnText};` : 'background:#ffffff; color:#475569;'}">
                                    ${tb.label}
                                </button>
                            `;
                        }).join('')}
                    </div>

                    <!-- Modal Scroll Body -->
                    <div class="sp-acta-body">
                        ${tabBodyHtml}
                    </div>

                    <!-- Modal Footer -->
                    <div class="sp-acta-footer">
                        <div class="sp-acta-export-group">
                            <button type="button"
                                    class="sp-acta-export-btn"
                                    onclick="window.FinishedArchiveView.copySessionSummary('${this.escJs(s.id)}', '${theme.type}')"
                                    style="background:#ffffff; border:1.5px solid #cbd5e1; color:#0f172a;">
                                📋 Copiar
                            </button>
                            <button type="button"
                                    class="sp-acta-export-btn"
                                    onclick="window.FinishedArchiveView.exportSessionPDF('${this.escJs(s.id)}', '${theme.type}')"
                                    style="background:#fff1f2; border:1.5px solid #fb7185; color:#be123c;">
                                📄 PDF
                            </button>
                            <button type="button"
                                    class="sp-acta-export-btn"
                                    onclick="window.FinishedArchiveView.exportSessionExcel('${this.escJs(s.id)}', '${theme.type}')"
                                    style="background:#dcfce7; border:1.5px solid #4ade80; color:#15803d;">
                                📊 Excel
                            </button>
                            <button type="button"
                                    class="sp-acta-export-btn"
                                    onclick="window.FinishedArchiveView.exportSessionCSV('${this.escJs(s.id)}', '${theme.type}')"
                                    style="background:#ffffff; border:1.5px solid #cbd5e1; color:#475569;">
                                CSV
                            </button>
                        </div>
                        <button type="button"
                                class="sp-acta-tower-btn"
                                onclick="window.FinishedArchiveView.closeActaModal(); window.openResultsView && window.openResultsView('${this.escJs(s.id)}', '${s.type}', '${s.pendingMatchesCount > 0 ? 'results' : 'resumen'}')">
                            ${s.pendingMatchesCount > 0 ? `✏️ EDITAR PARTIDOS PENDIENTES (${s.pendingMatchesCount})` : '🏟️ ABRIR TORRE COMPLETA'}
                        </button>
                    </div>
                </div>
            `;

            if (preserveSearchFocus) {
                const newInput = document.getElementById('sp-acta-player-search');
                if (newInput) {
                    newInput.focus();
                    if (cursorPos !== null) {
                        try { newInput.setSelectionRange(cursorPos, cursorPos); } catch (_) {}
                    }
                }
            }
        }

        // =========================================================================
        // CLIPBOARD & CSV EXPORT
        // =========================================================================

        buildSessionWhatsAppText(s) {
            const lines = [
                `🎾 *${s.displayName.toUpperCase()}*`,
                `📅 ${s.normDate} · 🕒 ${s.timeLabel}`,
                `📍 ${s.sede} | ${s.formatLabel}`,
                `👥 ${s.playerCount} jugadores · ${s.scoredMatchesCount} partidos (${s.totalGames} juegos)`
            ];
            if (s.podium.length > 0) {
                lines.push('');
                lines.push('🏆 *PODIO OFICIAL:*');
                const medals = ['🥇', '🥈', '🥉'];
                s.podium.forEach((p, idx) => {
                    lines.push(`${medals[idx] || (idx + 1)} ${p.name} — ${p.won}V · ${p.points} pts (${p.diff >= 0 ? '+' : ''}${p.diff})`);
                });
            }
            return lines.join('\n');
        }

        async copySessionSummary(eventId, type = 'entreno') {
            this.modalState.type = type === 'americana' ? 'americana' : 'entreno';
            this.modalState.eventId = String(eventId);
            const s = this._findSummaryForModal();
            const text = this.buildSessionWhatsAppText(s);

            try {
                if (navigator?.clipboard?.writeText) {
                    await navigator.clipboard.writeText(text);
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                }
                window.NotificationService?.showToast?.('Resumen copiado para WhatsApp', 'success');
            } catch (err) {
                console.warn('No se pudo copiar resumen:', err);
            }
            return text;
        }

        _csvCell(val) {
            const s = String(val ?? '').replace(/\r?\n/g, ' ');
            if (/[",;\n]/.test(s)) {
                return `"${s.replace(/"/g, '""')}"`;
            }
            return s;
        }

        buildFilteredCSVContent(type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const rows = this.lastFilteredSummaries[t] || [];
            const header = [
                'ID', 'Fecha', 'Hora', 'Nombre', 'Sede', 'Formato', 'Categoria',
                'Inscritos', 'MaxPlazas', 'Partidos', 'Juegos', 'NivelMedio',
                'Campeon_1', 'Subcampeon_2', 'Tercero_3'
            ].map(h => this._csvCell(h)).join(',');

            const body = rows.map(s => [
                s.id,
                s.normDate,
                s.timeLabel,
                s.displayName,
                s.sede,
                s.formatLabel,
                s.catType,
                s.playerCount,
                s.maxPlayers,
                s.scoredMatchesCount,
                s.totalGames,
                s.avgLevel || '',
                s.podium[0] ? `${s.podium[0].name} (${s.podium[0].won}V)` : '',
                s.podium[1] ? `${s.podium[1].name} (${s.podium[1].won}V)` : '',
                s.podium[2] ? `${s.podium[2].name} (${s.podium[2].won}V)` : ''
            ].map(v => this._csvCell(v)).join(','));

            return '\uFEFF' + [header, ...body].join('\r\n');
        }

        buildSessionCSVContent(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const prevType = this.modalState.type;
            const prevId = this.modalState.eventId;
            this.modalState.type = t;
            this.modalState.eventId = String(eventId);
            const s = this._findSummaryForModal();
            this.modalState.type = prevType;
            this.modalState.eventId = prevId;

            const rankHeader = ['Posicion', 'Jugador', 'PJ', 'Victorias', 'Derrotas', 'JuegosFavor', 'JuegosContra', 'Diff', 'Puntos']
                .map(h => this._csvCell(h)).join(',');
            const rankRows = s.ranking.map((r, idx) => [
                idx + 1,
                r.name,
                r.played || 0,
                r.won || 0,
                r.lost || 0,
                r.points || 0,
                r.gamesLost || 0,
                r.diff || 0,
                r.points || 0
            ].map(v => this._csvCell(v)).join(','));

            const matchHeader = ['Ronda', 'Pista', 'Pareja_A', 'Marcador_A', 'Marcador_B', 'Pareja_B', 'Estado']
                .map(h => this._csvCell(h)).join(',');
            const matchRows = s.matches.map(m => [
                m.round || 1,
                m.court || 1,
                Array.isArray(m.team_a_names) ? m.team_a_names.join(' / ') : (m.team_a_names || ''),
                m.score_a ?? 0,
                m.score_b ?? 0,
                Array.isArray(m.team_b_names) ? m.team_b_names.join(' / ') : (m.team_b_names || ''),
                m.status || ''
            ].map(v => this._csvCell(v)).join(','));

            return '\uFEFF' + [
                this._csvCell(`ACTA: ${s.displayName} (${s.normDate} ${s.timeLabel} - ${s.sede})`),
                rankHeader,
                ...rankRows,
                '',
                matchHeader,
                ...matchRows
            ].join('\r\n');
        }

        _downloadCSV(filename, content) {
            if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
            const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        exportFilteredCSV(type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const csv = this.buildFilteredCSVContent(t);
            const dateTag = new Date().toISOString().slice(0, 10);
            this._downloadCSV(`somospadel_${t}s_historial_${dateTag}.csv`, csv);
        }

        exportSessionCSV(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const csv = this.buildSessionCSVContent(eventId, t);
            this._downloadCSV(`somospadel_acta_${String(eventId).replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`, csv);
        }

        async _ensureExportContextReady(type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            if (!this.matchStore[t].loaded) {
                await this.ensureMatchesLoaded(t, false);
            }
            this.render(t, this._getController());
            return this.lastFilteredSummaries[t] || [];
        }

        async _getSingleSessionSummaryReady(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const eid = String(eventId || '').trim();
            const existing = this.matchStore[t].matchesByEvent.get(eid);
            if (!existing || existing.length === 0) {
                await this.loadSingleEventMatches(eid, t);
            }
            const prevType = this.modalState.type;
            const prevId = this.modalState.eventId;
            this.modalState.type = t;
            this.modalState.eventId = eid;
            const summary = this._findSummaryForModal();
            this.modalState.type = prevType;
            this.modalState.eventId = prevId;
            return summary;
        }

        async exportFilteredPDF(type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const summaries = await this._ensureExportContextReady(t);
            if (window.ArchiveExportService && typeof window.ArchiveExportService.exportFilteredPDF === 'function') {
                return await window.ArchiveExportService.exportFilteredPDF(summaries, this.filters[t], t, this._getCurrentUser());
            }
            window.NotificationService?.showToast?.('El servicio de exportación PDF aún se está cargando.', 'warning');
            return null;
        }

        async exportFilteredExcel(type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const summaries = await this._ensureExportContextReady(t);
            if (window.ArchiveExportService && typeof window.ArchiveExportService.exportFilteredExcel === 'function') {
                return await window.ArchiveExportService.exportFilteredExcel(summaries, this.filters[t], t, this._getCurrentUser());
            }
            return this.exportFilteredCSV(t);
        }

        async exportSessionPDF(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const summary = await this._getSingleSessionSummaryReady(eventId, t);
            if (window.ArchiveExportService && typeof window.ArchiveExportService.exportSessionPDF === 'function') {
                return await window.ArchiveExportService.exportSessionPDF(summary, t, this._getCurrentUser());
            }
            window.NotificationService?.showToast?.('El servicio de exportación PDF aún se está cargando.', 'warning');
            return null;
        }

        async exportSessionExcel(eventId, type = 'entreno') {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const summary = await this._getSingleSessionSummaryReady(eventId, t);
            if (window.ArchiveExportService && typeof window.ArchiveExportService.exportSessionExcel === 'function') {
                return await window.ArchiveExportService.exportSessionExcel(summary, t, this._getCurrentUser());
            }
            return this.exportSessionCSV(eventId, t);
        }
    }

    window.FinishedArchiveView = new FinishedArchiveView();
})();
