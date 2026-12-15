/**
 * RankingController.js
 * Enhanced calculation logic for Global Ranking
 */
(function () {
    class RankingController {
        constructor() {
            // Defensive check: FirebaseDB might not be loaded yet
            this.db = window.FirebaseDB || null;
            this.rawDb = window.db || null;
            this.rankings = {
                americanas: {}, // { category: [players] }
                entrenos: {}
            };

            // Cache properties for silent calculations to optimize Firestore read overhead
            this._cachedRanking = null;
            this._lastCacheTime = 0;

            // If FirebaseDB is not ready, wait for it
            if (!this.db) {
                console.warn("⚠️ [RankingController] FirebaseDB not ready yet, will retry on init()");
            }
        }

        /**
         * Get Level Range Template
         * Maps numeric level to Star Rating and Category Name
         */
        getLevelBadge(level) {
            const l = parseFloat(level || 3.5);
            if (l >= 4.5) {
                return {
                    stars: 5,
                    label: 'ELITE',
                    color: '#047857',
                    bg: '#ecfdf5',
                    border: '#a7f3d0',
                    starColor: '#059669',
                    shadow: '0 2px 8px rgba(4, 120, 87, 0.15)'
                };
            }
            if (l >= 4.0) {
                return {
                    stars: 4,
                    label: 'PLATINUM',
                    color: '#334155',
                    bg: '#f1f5f9',
                    border: '#cbd5e1',
                    starColor: '#64748b',
                    shadow: '0 2px 8px rgba(51, 65, 85, 0.1)'
                };
            }
            if (l >= 3.5) {
                return {
                    stars: 3,
                    label: 'GOLD',
                    color: '#b45309',
                    bg: '#fef3c7',
                    border: '#fcd34d',
                    starColor: '#f59e0b',
                    shadow: '0 2px 8px rgba(180, 83, 9, 0.12)'
                };
            }
            if (l >= 3.0) {
                return {
                    stars: 2,
                    label: 'SILVER',
                    color: '#4b5563',
                    bg: '#f3f4f6',
                    border: '#d1d5db',
                    starColor: '#94a3b8',
                    shadow: 'none'
                };
            }
            return {
                stars: 1,
                label: 'BRONZE',
                color: '#c2410c',
                bg: '#ffedd5',
                border: '#fed7aa',
                starColor: '#ea580c',
                shadow: 'none'
            };
        }

        /**
         * Standard entry point for the "Ranking" tab.
         * Shows the loader and renders the full list.
         */
        async init() {
            const content = document.getElementById('content-area');
            if (!content) {
                console.error("❌ [RankingController] #content-area not found!");
                return;
            }

            // Pattern: Stale-While-Revalidate with async dependency retry
            const render = async (players) => {
                let attempts = 0;
                while (!window.RankingView && attempts < 40) {
                    await new Promise(r => setTimeout(r, 50));
                    attempts++;
                }

                try {
                    if (window.RankingView && typeof window.RankingView.render === 'function') {
                        window.RankingView.render(players || []);
                    } else {
                        throw new Error("El módulo visual del Ranking (RankingView) no está listo.");
                    }
                } catch (e) {
                    console.error("❌ [RankingController] Render failed:", e);
                    content.innerHTML = `
                        <div style="padding: 40px 20px; text-align: center; max-width: 520px; margin: 50px auto; background: #0f172a; border: 1.5px solid rgba(204, 255, 0, 0.35); border-radius: 24px; color: #f8fafc; font-family: 'Outfit', -apple-system, sans-serif; box-shadow: 0 20px 45px rgba(0,0,0,0.18);">
                            <div style="font-size: 2.8rem; margin-bottom: 12px; line-height: 1;">⚠️</div>
                            <h3 style="font-size: 1.25rem; font-weight: 950; color: #ffffff; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 0.5px;">Error al visualizar Ranking</h3>
                            <p style="font-size: 0.88rem; color: #94a3b8; margin: 0 0 22px 0; line-height: 1.4;">${e.message || 'Se produjo un problema al renderizar los datos del ranking.'}</p>
                            <button onclick="window.RankingController && window.RankingController.init()" style="background: #CCFF00; color: #000; border: none; font-weight: 950; padding: 12px 24px; border-radius: 14px; font-size: 0.8rem; letter-spacing: 1px; cursor: pointer; text-transform: uppercase; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.04)'" onmouseout="this.style.transform='scale(1)'">
                                <i class="fas fa-sync-alt" style="margin-right: 6px;"></i> Reintentar Carga
                            </button>
                        </div>
                    `;
                }
            };

            try {
                // 1. Try to load from cache first for instant UI (v4 official points system)
                if (window.CacheService) {
                    try { window.CacheService.delete('general', 'global_ranking'); } catch (e) {}
                }
                const cachedRanking = await window.CacheService.get('general', 'global_ranking_v5');
                if (cachedRanking && Array.isArray(cachedRanking) && cachedRanking.length > 0) {
                    console.log("⚡ [Ranking] Instant load from IndexedDB (v5 Official Ranking).");
                    await render(cachedRanking);
                } else {
                    content.innerHTML = '<div class="loader-container" style="display:flex; justify-content:center; align-items:center; height:60vh;"><div class="loader"></div></div>';
                }

                // 2. Background Revalidation (Recalculates all historical americanas & entrenos)
                const freshRanking = await this.calculateSilently();

                // 3. Update UI
                // Only skip render if user has explicitly navigated away to another route
                const isStillOnRanking = !window.Router || 
                    window.Router.currentRoute === 'ranking' || 
                    window.location.hash.includes('ranking') || 
                    !window.Router.currentRoute;
                if (!isStillOnRanking) {
                    console.log("⚡ [Ranking] Usuario ya no está en ranking, abortando actualización de UI.");
                    return;
                }

                // Always render fresh data to ensure we are not stuck with old/empty cache
                console.log("🔄 [Ranking] Updating UI with fresh official recalculated data.");
                await render(freshRanking);

                if (freshRanking && freshRanking.length > 0) {
                    await window.CacheService.set('general', 'global_ranking_v5', freshRanking);
                }
            } catch (error) {
                console.error("❌ [RankingController] Critical error in init:", error);
                content.innerHTML = `
                    <div style="padding: 40px 20px; text-align: center; max-width: 520px; margin: 50px auto; background: #0f172a; border: 1.5px solid rgba(204, 255, 0, 0.35); border-radius: 24px; color: #f8fafc; font-family: 'Outfit', -apple-system, sans-serif; box-shadow: 0 20px 45px rgba(0,0,0,0.18);">
                        <i class="fas fa-exclamation-triangle" style="font-size: 2.8rem; color: #CCFF00; margin-bottom: 16px; display: inline-block;"></i>
                        <h2 style="font-weight: 950; font-size: 1.3rem; margin: 0 0 10px 0; color: #ffffff;">ERROR AL CARGAR RANKING</h2>
                        <p style="color: #94a3b8; font-size: 0.88rem; margin: 0 0 22px 0;">${error.message}</p>
                        <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                            <button onclick="window.RankingController && window.RankingController.init()" style="background: #CCFF00; color: #000; border: none; padding: 12px 22px; border-radius: 12px; font-weight: 950; font-size: 0.8rem; cursor: pointer; text-transform: uppercase;">
                                <i class="fas fa-sync-alt" style="margin-right: 5px;"></i> REINTENTAR
                            </button>
                            <button onclick="window.Router && window.Router.navigate('dashboard')" style="background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.2); padding: 12px 22px; border-radius: 12px; font-weight: 950; font-size: 0.8rem; cursor: pointer; text-transform: uppercase;">
                                VOLVER AL INICIO
                            </button>
                        </div>
                    </div>`;
            }
        }

        /**
         * Enuelve una promesa con un tiempo límite de expiración (timeout)
         */
        _withTimeout(promise, ms, defaultValue = []) {
            let timeoutId;
            const timeoutPromise = new Promise((resolve) => {
                timeoutId = setTimeout(() => {
                    console.warn(`⏳ [RankingController] Promesa expirada tras ${ms}ms. Usando valor por defecto.`);
                    resolve(defaultValue);
                }, ms);
            });
            return Promise.race([
                promise.then(val => {
                    clearTimeout(timeoutId);
                    return val;
                }),
                timeoutPromise
            ]);
        }

        /**
         * Data-only entry point for the Dashboard.
         * Calcs rankings without touching the #content-area DOM.
         */
        async calculateSilently() {
            console.log("📊 [RankingController] Silent calculation starting...");

            const now = Date.now();
            if (this._cachedRanking && (now - this._lastCacheTime < 600000)) {
                console.log("⚡ [RankingController] Returning recently cached ranking data (saving Firestore queries)");
                return this._cachedRanking;
            }

            // Fallback: si no tenemos la caché en memoria pero sí en IndexedDB, podemos usarla temporalmente
            if (!this._cachedRanking && window.CacheService) {
                try {
                    const localRanking = await window.CacheService.get('general', 'global_ranking_v5');
                    if (localRanking && Array.isArray(localRanking) && localRanking.length > 0) {
                        console.log("💾 [RankingController] Loaded backup ranking from IndexedDB (v5).");
                        this._cachedRanking = localRanking;
                    }
                } catch (err) {
                    console.warn("Error reading IndexedDB backup ranking:", err);
                }
            }

            // Check if FirebaseDB is available
            if ((!this.db || !this.rawDb) && window.FirebaseDB) {
                console.log("🔄 [RankingController] FirebaseDB now available, updating reference");
                this.db = window.FirebaseDB;
                this.rawDb = window.db;
            }

            if (!this.db || !this.rawDb) {
                console.error("❌ [RankingController] Firebase references not available!");
                return [];
            }

            try {
                // ⚡ OPTIMIZACIÓN ESCALA: Intentar leer leaderboard precalculado en Firestore (1 sola lectura vs N miles)
                try {
                    const boardDoc = await this.rawDb.collection('leaderboards').doc('global_top').get();
                    if (boardDoc.exists) {
                        const boardData = boardDoc.data();
                        if (boardData && Array.isArray(boardData.rankings) && boardData.rankings.length > 0) {
                            console.log(`⚡ [RankingController] Cargado Top Ranking precalculado desde Firestore (${boardData.rankings.length} jugadores en 1 lectura).`);
                            this._cachedRanking = boardData.rankings;
                            this._lastCacheTime = Date.now();
                            return boardData.rankings;
                        }
                    }
                } catch (boardErr) {
                    console.log("ℹ️ [RankingController] Fallback a cálculo dinámico:", boardErr.message);
                }

                // 1. Fetch All Data (Fallback dinámico para torneos en curso)
                console.log("📡 [RankingController] Fetching players, americanas, and entrenos...");
                const [players, allAmericanas, allEntrenos] = await this._withTimeout(
                    Promise.all([
                        this.db.players.getAll() || [],
                        this.db.americanas.getAll() || [],
                        this.db.entrenos.getAll() || []
                    ]),
                    15000,
                    [[], [], []]
                );

                console.log(`✅ [RankingController] Loaded: ${players.length} players, ${allAmericanas.length} americanas, ${allEntrenos.length} entrenos`);

                const allEvents = [
                    ...allAmericanas.map(e => ({ ...e, type: 'americana' })),
                    ...allEntrenos.map(e => ({ ...e, type: 'entreno' }))
                ];

                const validEvents = allEvents.filter(a => {
                    const status = (a.status || "").toLowerCase();
                    // Include 'open' and 'live' so rankings/stats can start showing data even before finishing
                    const isValid = status === 'finished' || status === 'live' || status === 'in_progress' || status === 'open';
                    return isValid;
                });
                console.log(`🎯 [RankingController] Found ${validEvents.length} valid events (from ${allEvents.length} total)`);

                // Initialize stats for each player
                const playerStats = {};
                players.forEach(p => {
                    playerStats[p.id] = {
                        id: p.id,
                        name: p.name,
                        level: parseFloat(p.level || p.self_rate_level || 3.5),
                        gender: p.gender || 'chico',
                        photo_url: p.photo_url || null,
                        side_preference: p.side_preference || null,
                        play_preference: p.play_preference || null,
                        preferred_side: p.preferred_side || null,
                        position: p.position || p.posicion || null,
                        team_somospadel: p.team_somospadel || null,
                        stats: {
                            americanas: { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, categories: {} },
                            entrenos: { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, categories: {} }
                        }
                    };
                });

                // 2. Fetch all matches for all unique events
                const americanaIds = allAmericanas.map(e => e.id);
                const entrenoIds = allEntrenos.map(e => e.id);

                console.log(`📡 [Ranking] Batch-fetching matches for ${americanaIds.length} americanas and ${entrenoIds.length} entrenos...`);

                // HELPER: Batch fetcher to avoid many small requests
                const fetchMatchesInBatches = async (collection, ids) => {
                    const BATCH_SIZE = 10; // Firestore 'in' limit (Reduced from 30 to fix FirebaseError)
                    let allResults = [];
                    if (!ids || ids.length === 0) return [];

                    for (let i = 0; i < ids.length; i += BATCH_SIZE) {
                        const batch = ids.slice(i, i + BATCH_SIZE);
                        console.log(`📡 [Ranking] Fetching ${collection} batch ${i / BATCH_SIZE + 1}...`);
                        const snap = await this.rawDb.collection(collection)
                            .where('americana_id', 'in', batch)
                            .get();
                        allResults = allResults.concat(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
                    }
                    return allResults;
                };

                const [allAmeMatchesRaw, allEntMatchesRaw] = await this._withTimeout(
                    Promise.all([
                        fetchMatchesInBatches('matches', americanaIds),
                        fetchMatchesInBatches('entrenos_matches', entrenoIds)
                    ]),
                    20000,
                    [[], []]
                );

                console.log(`📦 [RankingController] Raw matches: ${allAmeMatchesRaw.length} americana matches, ${allEntMatchesRaw.length} entreno matches`);

                // Filter valid matches: status finished OR matches with a recorded score
                const matchFilter = m => m.status === 'finished' || (parseInt(m.score_a || 0) + parseInt(m.score_b || 0)) > 0;
                const allAmeMatches = allAmeMatchesRaw.filter(matchFilter);
                const allEntMatches = allEntMatchesRaw.filter(matchFilter);

                console.log(`✅ [Ranking] Processed ${allAmeMatches.length + allEntMatches.length} valid matches (${allAmeMatches.length} americana + ${allEntMatches.length} entreno) from batch fetch.`);

                // 3. Process matches into categorized player stats & calculate official event points
                const playerStatsMap = {};
                const eventMap = new Map(validEvents.map(e => [e.id, e]));

                // Helper to get Points by Rank according to the official SomosPadel rules:
                // 1º: 100, 2º: 80, 3º: 65, 4º: 55, 5º: 45, 6º: 38, 7º: 32, 8º: 28, 9º: 24, 10º: 20, 11º: 16, 12º: 12, 13º+: 10
                const getOfficialPointsForRank = (rankNum) => {
                    if (window.PointsPolicyModal && typeof window.PointsPolicyModal.getPointsForRank === 'function') {
                        return window.PointsPolicyModal.getPointsForRank(rankNum);
                    }
                    const num = parseInt(rankNum, 10);
                    if (isNaN(num) || num <= 0) return 10;
                    if (num === 1) return 100;
                    if (num === 2) return 80;
                    if (num === 3) return 65;
                    if (num === 4) return 55;
                    if (num === 5) return 45;
                    if (num === 6) return 38;
                    if (num === 7) return 32;
                    if (num === 8) return 28;
                    if (num === 9) return 24;
                    if (num === 10) return 20;
                    if (num === 11) return 16;
                    if (num === 12) return 12;
                    return 10;
                };

                // Pre-index players by ID and normalized Name for ultra-fast matching
                const playerByIdMap = new Map(players.map(p => [p.id, p]));
                const playerByNameMap = new Map();
                players.forEach(p => {
                    if (p.name) playerByNameMap.set(p.name.trim().toUpperCase(), p.id);
                });

                const ensurePlayerStat = (id) => {
                    if (!playerStatsMap[id]) {
                        playerStatsMap[id] = {
                            id, stats: {
                                americanas: { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, lastMatchCourt: 99, lastMatchRound: 0, categories: {} },
                                entrenos: { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, lastMatchCourt: 99, lastMatchRound: 0, categories: {} }
                            }
                        };
                    }
                    return playerStatsMap[id];
                };

                const processMatchPool = (matches, viewKey) => {
                    // Group matches by event
                    const matchesByEvent = new Map();
                    matches.forEach(m => {
                        const evtId = m.americana_id;
                        if (!evtId) return;
                        if (!matchesByEvent.has(evtId)) matchesByEvent.set(evtId, []);
                        matchesByEvent.get(evtId).push(m);
                    });

                    matchesByEvent.forEach((eventMatches, evtId) => {
                        const evt = eventMap.get(evtId);
                        if (!evt) return;

                        const rawCat = (evt.category || 'male').toLowerCase();
                        let cat = 'male';
                        if (rawCat.includes('fem')) cat = 'female';
                        else if (rawCat.includes('mix')) cat = 'mixed';
                        else if (rawCat === 'male' || rawCat.includes('masc')) cat = 'male';
                        else if (rawCat === 'open' || rawCat === 'todas') cat = 'male';

                        // A. Match-level individual performance tracking
                        eventMatches.forEach(m => {
                            const teamA = m.team_a_ids || [];
                            const teamB = m.team_b_ids || [];
                            const sA = parseInt(m.score_a || 0);
                            const sB = parseInt(m.score_b || 0);
                            const isWonA = sA > sB;
                            const isWonB = sB > sA;
                            const isC1 = parseInt(m.court || 99) === 1;
                            const court = m.court || 99;
                            const round = m.round || 0;

                            const recordMatchStat = (id, scoreSelf, scoreOther, isWon) => {
                                const ps = ensurePlayerStat(id);
                                const s = ps.stats[viewKey];
                                const isNewer = round >= (s.lastMatchRound || 0);

                                s.played++;
                                s.gamesWon += scoreSelf;
                                s.gamesLost += scoreOther;
                                if (isWon) s.won++; else s.lost++;
                                if (isC1) s.court1Count++;
                                if (isNewer) {
                                    s.lastMatchRound = round;
                                    s.lastMatchCourt = parseInt(court || 99);
                                }

                                if (!s.categories[cat]) {
                                    s.categories[cat] = { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, lastMatchCourt: 99, lastMatchRound: 0 };
                                }
                                const cs = s.categories[cat];
                                cs.played++;
                                cs.gamesWon += scoreSelf;
                                cs.gamesLost += scoreOther;
                                if (isWon) cs.won++; else cs.lost++;
                                if (isC1) cs.court1Count++;
                                if (isNewer) {
                                    cs.lastMatchRound = round;
                                    cs.lastMatchCourt = parseInt(court || 99);
                                }
                            };

                            teamA.forEach(id => recordMatchStat(id, sA, sB, isWonA));
                            teamB.forEach(id => recordMatchStat(id, sB, sA, isWonB));
                        });

                        // B. Official Event Standings & Points Allocation
                        // (Puesto final 100, 80, 65... + 2 pts por victoria individual o de pareja)
                        try {
                            if (window.StandingsService && eventMatches.length > 0) {
                                const isEntreno = viewKey === 'entrenos' || !!evt.isEntreno;
                                const isSwiss = !!(evt.pair_mode === 'swiss' || (evt.name || '').toUpperCase().includes('SUIZ'));
                                const isFixedPairs = !isSwiss && !!(evt.is_fija || (evt.pair_mode || '').toLowerCase().includes('fix') || (evt.name || '').toUpperCase().includes('FIJA'));
                                const standingsType = isSwiss ? 'swiss' : (isEntreno ? 'entreno' : 'americana');

                                const rawStandings = window.StandingsService.calculate(
                                    eventMatches,
                                    standingsType,
                                    isFixedPairs,
                                    evt.players || [],
                                    isSwiss
                                ) || [];

                                // Filtrar participantes activos que efectivamente jugaron
                                const activeStandings = rawStandings.filter(entry => (parseInt(entry.played || 0)) > 0);

                                activeStandings.forEach((entry, idx) => {
                                    const rank = idx + 1;
                                    const basePoints = getOfficialPointsForRank(rank);
                                    const victoryBonus = Math.max(0, parseInt(entry.won || 0)) * 2;
                                    const totalPoints = basePoints + victoryBonus;

                                    // Determinar los IDs de los jugadores premiados
                                    let targetIds = [];
                                    if (isFixedPairs) {
                                        if (entry.playerIds && Array.isArray(entry.playerIds) && entry.playerIds.length > 0) {
                                            targetIds = entry.playerIds;
                                        } else if (entry.uid && typeof entry.uid === 'string') {
                                            targetIds = entry.uid.split('|').filter(Boolean);
                                        }
                                    } else {
                                        const directId = entry.uid || entry.id;
                                        if (directId && playerByIdMap.has(directId)) {
                                            targetIds = [directId];
                                        } else if (entry.name) {
                                            const resolvedId = playerByNameMap.get(entry.name.trim().toUpperCase());
                                            if (resolvedId) targetIds = [resolvedId];
                                        }
                                    }

                                    targetIds.forEach(pid => {
                                        const ps = ensurePlayerStat(pid);
                                        ps.stats[viewKey].points += totalPoints;
                                        if (ps.stats[viewKey].played === 0) {
                                            ps.stats[viewKey].played = Math.max(1, parseInt(entry.played || 1));
                                        }
                                        if (!ps.stats[viewKey].categories[cat]) {
                                            ps.stats[viewKey].categories[cat] = { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, lastMatchCourt: 99, lastMatchRound: 0 };
                                        }
                                        ps.stats[viewKey].categories[cat].points += totalPoints;
                                        if (ps.stats[viewKey].categories[cat].played === 0) {
                                            ps.stats[viewKey].categories[cat].played = Math.max(1, parseInt(entry.played || 1));
                                        }
                                    });
                                });
                            }
                        } catch (eventErr) {
                            console.warn(`⚠️ [RankingController] Evento ${evtId} omitido en cálculo de posiciones:`, eventErr);
                        }
                    });
                };

                processMatchPool(allAmeMatches, 'americanas');
                processMatchPool(allEntMatches, 'entrenos');

                // 4. Merge Stats into Player Profile
                this.rankedPlayers = players.map(p => {
                    const ps = playerStatsMap[p.id] || { stats: { americanas: { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, categories: {} }, entrenos: { points: 0, played: 0, won: 0, lost: 0, gamesWon: 0, gamesLost: 0, court1Count: 0, categories: {} } } };
                    const safeName = (p.name && typeof p.name === 'string' && p.name.trim()) 
                        ? p.name.trim() 
                        : (p.displayName || p.nombre || (p.phone ? `Jugador ${p.phone.slice(-4)}` : 'Jugador SomosPadel'));
                    const safeLevel = parseFloat(p.level || p.self_rate_level || 3.5) || 3.5;
                    const referralBonus = Math.max(0, parseInt(p.referral_bonus_points || 0, 10) || 0);
                    const mergedStats = {
                        ...ps.stats,
                        americanas: {
                            ...(ps.stats.americanas || {}),
                            points: ((ps.stats.americanas && ps.stats.americanas.points) || 0) + referralBonus,
                            referralBonus
                        }
                    };

                    return {
                        id: p.id || '',
                        name: safeName,
                        level: safeLevel,
                        gender: p.gender || 'chico',
                        photo_url: p.photo_url || p.photoURL || null,
                        side_preference: p.side_preference || null,
                        play_preference: p.play_preference || null,
                        preferred_side: p.preferred_side || null,
                        position: p.position || p.posicion || null,
                        team_somospadel: p.team_somospadel || null,
                        referral_bonus_points: referralBonus,
                        stats: mergedStats,
                        badge: this.getLevelBadge(safeLevel)
                    };
                })
                    .sort((a, b) => {
                        const ptsA = (a.stats.americanas.points || 0) + (a.stats.entrenos.points || 0);
                        const ptsB = (b.stats.americanas.points || 0) + (b.stats.entrenos.points || 0);
                        if (ptsB !== ptsA) return ptsB - ptsA;

                        const winsA = (a.stats.americanas.won || 0) + (a.stats.entrenos.won || 0);
                        const winsB = (b.stats.americanas.won || 0) + (b.stats.entrenos.won || 0);
                        if (winsB !== winsA) return winsB - winsA;

                        const c1A = (a.stats.americanas.court1Count || 0) + (a.stats.entrenos.court1Count || 0);
                        const c1B = (b.stats.americanas.court1Count || 0) + (b.stats.entrenos.court1Count || 0);
                        if (c1B !== c1A) return c1B - c1A;

                        // Last match position (Final Court) - Lower is better
                        const lastCourtA = a.stats.entrenos.lastMatchCourt || 99;
                        const lastCourtB = b.stats.entrenos.lastMatchCourt || 99;
                        if (lastCourtA !== lastCourtB) return lastCourtA - lastCourtB;

                        const gamesA = (a.stats.americanas.gamesWon || 0) + (a.stats.entrenos.gamesWon || 0);
                        const gamesB = (b.stats.americanas.gamesWon || 0) + (b.stats.entrenos.gamesWon || 0);
                        return gamesB - gamesA;
                    });

                // Filter players with at least 1 match played
                const playersWithMatches = this.rankedPlayers.filter(p => {
                    const totalPlayed = (p.stats.americanas.played || 0) + (p.stats.entrenos.played || 0);
                    return totalPlayed > 0;
                });

                console.log(`✅ [RankingController] Ranking complete: ${playersWithMatches.length} players with matches (from ${this.rankedPlayers.length} total players)`);
                if (playersWithMatches.length > 0) {
                    console.log(`🏆 [RankingController] Top player: ${playersWithMatches[0]?.name} with ${(playersWithMatches[0]?.stats.americanas.points || 0) + (playersWithMatches[0]?.stats.entrenos.points || 0)} points`);
                } else {
                    console.warn(`⚠️ [RankingController] No players with match history found!`);
                }

                // Cache the successfully calculated ranking if not empty
                if (this.rankedPlayers && this.rankedPlayers.length > 0) {
                    this._cachedRanking = this.rankedPlayers;
                    this._lastCacheTime = Date.now();
                }

                return this.rankedPlayers;

            } catch (error) {
                console.error("❌ [RankingController] Error loading ranking:", error);
                return [];
            }
        }

        /**
         * Returns the current MVP (Top 1) from the latest calculated ranking
         */
        getTopPlayer() {
            return this.rankedPlayers && this.rankedPlayers.length > 0 ? this.rankedPlayers[0] : null;
        }

        /**
         * Forzar recálculo completo del ranking oficial para todos los eventos históricos
         * Restringido exclusivamente a superadmin y admin
         */
        async forceRecalculate() {
            const currentUser = window.Store?.getState('currentUser') || 
                (() => {
                    try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch (e) { return {}; }
                })();
            const userRole = (currentUser?.role || '').toLowerCase();
            const isAuthorized = ['super_admin', 'superadmin', 'admin', 'admin_player'].includes(userRole);

            if (!isAuthorized) {
                console.warn("🔒 [RankingController] Acceso denegado a forceRecalculate. Solo superadmin y admin pueden ejecutarlo.");
                if (window.NotificationService && typeof window.NotificationService.showToast === 'function') {
                    window.NotificationService.showToast("Acceso restringido: Solo administradores pueden forzar el recálculo.", "warning");
                }
                return null;
            }

            console.log("🔄 [RankingController] Forzando recálculo total de ranking oficial por administrador autorizado...");
            this._cachedRanking = null;
            this._lastCacheTime = 0;
            if (window.CacheService) {
                try {
                    await window.CacheService.delete('general', 'global_ranking_v5');
                    await window.CacheService.delete('general', 'global_ranking_v4');
                    await window.CacheService.delete('general', 'global_ranking');
                } catch (e) {
                    console.warn("[RankingController] Error limpiando caché:", e);
                }
            }
            if (window.Router && window.Router.currentRoute !== 'ranking' && typeof window.Router.navigate === 'function') {
                window.Router.navigate('ranking');
            }
            const fresh = await this.calculateSilently();
            if (window.RankingView) {
                window.RankingView.render(fresh || []);
            }
            return fresh;
        }
    }

    window.RankingControllerClass = RankingController;
    if (!window.RankingController) {
        window.RankingController = new RankingController();
    }
    window.recalculateGlobalRanking = () => window.RankingController.forceRecalculate();
    console.log("📊 RankingController Module Loaded (Class, Instance & forceRecalculate definition)");
})();
