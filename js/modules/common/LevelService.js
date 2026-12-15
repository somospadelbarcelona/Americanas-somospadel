/**
 * LevelService.js
 * MOTOR UNIFICADO Y CANÓNICO DE NIVELES SOMOSPÁDEL (SomosPadel TrueSkill / ELO Pro)
 * 
 * Unifica LevelService y LevelAdjustmentService en una única implementación sólida.
 * Expone tanto window.LevelService como window.LevelAdjustmentService con retrocompatibilidad 100%.
 */

(function () {
    class CanonicalLevelService {
        constructor() {
            this.MIN_LEVEL = 1.00;
            this.MAX_LEVEL = 7.00;
            this.DEFAULT_LEVEL = 3.50;

            // Configuración canónica oficial SomosPadel 2026
            this.CONFIG = {
                BASE_GAIN: 0.035,       // Variación base por victoria/derrota (3.5 centésimas)
                MAX_ADJUST: 0.060,      // Techo máximo estricto por partido (6 centésimas)
                MIN_ADJUST: 0.015,      // Suelo mínimo garantizado por partido (1.5 centésimas)
                LEVEL_K_FACTOR: 0.030   // Coeficiente ELO para disparidad de nivel
            };

            console.log("📈 [CanonicalLevelService] Motor Unificado ELO Pro / TrueSkill cargado (Norma Oficial 2026).");
        }

        /**
         * Calcula el delta de nivel según la Norma Oficial SomosPadel 2026:
         * 1. Base fija equilibrada: ±0.035 (3.5 centésimas)
         * 2. Factor de tanteo de juegos: Margen entre -0.0125 (0-6) y +0.0125 (6-0)
         * 3. Factor de dificultad ELO simétrico: Hasta ±0.015 según diferencia de nivel de parejas
         * 4. Factor de volatilidad/experiencia: Boost inicial para novatos (x1.30) y estabilidad para veteranos (x0.85)
         * 5. Techo y suelo inviolables: Mínimo ±0.015, Máximo estricto ±0.060 por partido
         *
         * @param {boolean} didWin
         * @param {number} myScore
         * @param {number} rivalScore
         * @param {number} myTeamAvg
         * @param {number} rivalTeamAvg
         * @param {number} matchCount
         * @returns {number} delta redondeado a 3 decimales
         */
        calculateDelta(didWin, myScore, rivalScore, myTeamAvg, rivalTeamAvg, matchCount = 10) {
            const totalGames = myScore + rivalScore;

            // 1. FACTOR BASE Y MARGEN DE JUEGOS (50%)
            // Victoria base: +0.035 | Derrota base: -0.035
            const baseDelta = didWin ? this.CONFIG.BASE_GAIN : -this.CONFIG.BASE_GAIN;
            let scoreMarginDelta = 0;

            if (totalGames > 0) {
                const ratio = myScore / totalGames; // De 0.0 (paliza en contra 0-6) a 1.0 (paliza a favor 6-0)
                // (ratio - 0.5) oscila entre -0.5 y +0.5. Con multiplicador 0.025, rango = [-0.0125, +0.0125]
                scoreMarginDelta = (ratio - 0.5) * 0.025;
            }

            const perfDelta = baseDelta + scoreMarginDelta;

            // 2. FACTOR DE DIFICULTAD ELO PAREJAS (TrueSkill simétrico) (50%)
            // levelDiff > 0: El rival es de mayor nivel (reto más difícil)
            // levelDiff < 0: El rival es de menor nivel (partido asequible)
            const levelDiff = (rivalTeamAvg || this.DEFAULT_LEVEL) - (myTeamAvg || this.DEFAULT_LEVEL);
            
            // diffDelta varía de -0.015 a +0.015 proporcionalmente a la diferencia
            // Si rival es superior (diff > 0): diffDelta es positivo (premia victoria, amortigua derrota)
            // Si rival es inferior (diff < 0): diffDelta es negativo (modera victoria, penaliza derrota)
            const diffDelta = Math.max(-0.015, Math.min(0.015, levelDiff * this.CONFIG.LEVEL_K_FACTOR));

            let rawDelta = perfDelta + diffDelta;

            // 3. FACTOR DE VOLATILIDAD / EXPERIENCIA (K dinámico)
            // Jugadores nuevos (< 5 partidos) calibran con agilidad controlada (x1.30).
            // Jugadores consolidados (> 35 partidos) tienen máxima estabilidad (x0.85).
            let volatility = 1.0;
            if (matchCount < 5) {
                volatility = 1.30;
            } else if (matchCount < 15) {
                volatility = 1.15;
            } else if (matchCount > 35) {
                volatility = 0.85;
            }

            let finalDelta = rawDelta * volatility;

            // 4. TOPES DE SEGURIDAD ESTRICTOS POR NORMA SOMOSPÁDEL 2026:
            // Todo partido suma/resta al menos MIN_ADJUST (0.015) y nunca más de MAX_ADJUST (0.060)
            const sign = finalDelta >= 0 ? 1 : -1;
            const absDelta = Math.min(this.CONFIG.MAX_ADJUST, Math.max(this.CONFIG.MIN_ADJUST, Math.abs(finalDelta)));
            finalDelta = sign * absDelta;

            return Math.round(finalDelta * 1000) / 1000;
        }

        /**
         * Helper interno para extraer IDs limpios de ambos equipos
         */
        _extractTeamIds(match) {
            let teamA = match.team_a_ids || [];
            let teamB = match.team_b_ids || [];

            if (teamA.length === 0 && match.player1) {
                teamA = [match.player1.id || match.player1, match.player2?.id || match.player2];
            }
            if (teamB.length === 0 && match.player3) {
                teamB = [match.player3.id || match.player3, match.player4?.id || match.player4];
            }
            if (Array.isArray(match.players) && match.players.length >= 4) {
                if (teamA.length === 0) teamA = [match.players[0], match.players[1]];
                if (teamB.length === 0) teamB = [match.players[2], match.players[3]];
            }

            const clean = (arr) => arr
                .map(p => (typeof p === 'object' && p ? p.id : p))
                .filter(id => id && typeof id === 'string' && id !== 'vacante_id' && !id.includes('guest'));

            const uniqueA = Array.from(new Set(clean(teamA)));
            const setA = new Set(uniqueA);
            const uniqueB = Array.from(new Set(clean(teamB))).filter(id => !setA.has(id));

            return {
                teamA: uniqueA,
                teamB: uniqueB
            };
        }

        /**
         * Extrae los tanteos numéricos del partido
         */
        _extractScores(match) {
            let scoreA = 0;
            let scoreB = 0;

            if (match.score_a !== undefined && match.score_b !== undefined) {
                scoreA = parseInt(match.score_a, 10) || 0;
                scoreB = parseInt(match.score_b, 10) || 0;
            } else if (match.result && match.result.set1) {
                scoreA = parseInt(match.result.set1.a, 10) || 0;
                scoreB = parseInt(match.result.set1.b, 10) || 0;
            } else if (typeof match.score === 'string' && match.score.includes('-')) {
                const parts = match.score.split('-');
                scoreA = parseInt(parts[0], 10) || 0;
                scoreB = parseInt(parts[1], 10) || 0;
            }

            return { scoreA, scoreB };
        }

        _sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        _isFatalFirestoreError(err) {
            const code = String(err?.code || '').toLowerCase();
            const msg = String(err?.message || err || '').toLowerCase();
            return (
                code.includes('permission-denied') ||
                code.includes('invalid-argument') ||
                code.includes('unauthenticated') ||
                msg.includes('permission-denied') ||
                msg.includes('missing or insufficient permissions') ||
                msg.includes('invalid-argument') ||
                msg.includes('unauthenticated')
            );
        }

        _isReinitError(err) {
            const msg = String(err?.message || err || '').toLowerCase();
            return (
                msg.includes('client has already been terminated') ||
                msg.includes('internal assertion') ||
                msg.includes('unexpected state') ||
                msg.includes('assertion failed')
            );
        }

        async _safeReadCollection(collectionName, timeoutMs = 25000) {
            const readOnce = async () => {
                const currentDb = window.db;
                if (!currentDb || typeof currentDb.collection !== 'function') {
                    throw new Error(`Firestore no inicializado al leer '${collectionName}'.`);
                }
                const colRef = currentDb.collection(collectionName);
                if (!colRef || typeof colRef.get !== 'function') {
                    return { docs: [], forEach: () => {} };
                }
                if (typeof window.safeFirestoreGet === 'function') {
                    return await window.safeFirestoreGet(colRef, undefined, timeoutMs);
                }
                let timerId = null;
                try {
                    const timeoutPromise = new Promise((_, reject) => {
                        timerId = setTimeout(
                            () => reject(new Error(`Timeout leyendo colección '${collectionName}' (${Math.round(timeoutMs / 1000)}s)`)),
                            timeoutMs
                        );
                    });
                    return await Promise.race([colRef.get(), timeoutPromise]);
                } finally {
                    if (timerId) clearTimeout(timerId);
                }
            };

            try {
                return await readOnce();
            } catch (err) {
                if (this._isFatalFirestoreError(err)) throw err;
                console.warn(`⚠️ [CanonicalLevelService] Reintentando lectura de '${collectionName}':`, err?.message || err);
                try {
                    await window.db?.enableNetwork?.().catch(() => {});
                    if (typeof window.reinitializeFirestore === 'function') {
                        await window.reinitializeFirestore();
                    }
                } catch (_) {}
                return await readOnce();
            }
        }

        async _commitBatchWithTimeout(ops, timeoutMs = 25000) {
            const currentDb = window.db;
            if (!currentDb || typeof currentDb.batch !== 'function') {
                throw new Error('Instancia de Firestore no disponible para confirmar lote.');
            }
            const batch = currentDb.batch();
            for (const op of ops) {
                const ref = currentDb.collection(op.collection).doc(op.docId);
                if (op.type === 'set') {
                    batch.set(ref, op.data);
                } else if (op.type === 'update') {
                    batch.update(ref, op.data);
                } else if (op.type === 'delete') {
                    batch.delete(ref);
                } else {
                    throw new Error(`Tipo de operación batch desconocido: ${op.type}`);
                }
            }

            let timerId = null;
            try {
                const timeoutPromise = new Promise((_, reject) => {
                    timerId = setTimeout(
                        () => reject(new Error(`Firestore batch.commit() timed out (${Math.round(timeoutMs / 1000)}s)`)),
                        timeoutMs
                    );
                });
                await Promise.race([batch.commit(), timeoutPromise]);
            } finally {
                if (timerId) clearTimeout(timerId);
            }
        }

        async _commitOperationsResilient(operations, opts = {}) {
            if (!Array.isArray(operations) || operations.length === 0) return;

            const batchSize = opts.batchSize || 150;
            const fallbackBatchSize = opts.fallbackBatchSize || 25;
            const timeoutMs = opts.timeoutMs || 25000;
            const maxRetries = opts.maxRetries || 3;
            const delayBetweenBatchesMs = opts.delayBetweenBatchesMs !== undefined ? opts.delayBetweenBatchesMs : 60;
            const retryDelayBaseMs = opts.retryDelayBaseMs !== undefined ? opts.retryDelayBaseMs : 800;
            const onBatchProgress = typeof opts.onBatchProgress === 'function' ? opts.onBatchProgress : null;
            const cancelToken = opts.cancelToken || null;

            const totalOps = operations.length;
            const chunks = [];
            for (let i = 0; i < totalOps; i += batchSize) {
                chunks.push(operations.slice(i, i + batchSize));
            }
            const totalChunks = chunks.length;
            let committedOps = 0;

            const commitWithFallbackSubChunks = async (chunk, chunkIndex) => {
                const subChunks = [];
                for (let i = 0; i < chunk.length; i += fallbackBatchSize) {
                    subChunks.push(chunk.slice(i, i + fallbackBatchSize));
                }
                for (let s = 0; s < subChunks.length; s++) {
                    if (cancelToken && cancelToken.cancelled) {
                        throw new Error('Recálculo cancelado por el usuario.');
                    }
                    const sub = subChunks[s];
                    try {
                        await this._commitBatchWithTimeout(sub, timeoutMs);
                    } catch (subErr) {
                        if (this._isFatalFirestoreError(subErr)) throw subErr;
                        if (typeof window.reinitializeFirestore === 'function') {
                            await window.reinitializeFirestore().catch(() => {});
                        }
                        await this._sleep(retryDelayBaseMs);
                        await this._commitBatchWithTimeout(sub, timeoutMs);
                    }
                    committedOps += sub.length;
                    if (onBatchProgress) {
                        onBatchProgress(committedOps, totalOps, chunkIndex + 1, totalChunks, `Sub-lote ${s + 1}/${subChunks.length} confirmado`);
                    }
                    if (delayBetweenBatchesMs > 0) await this._sleep(delayBetweenBatchesMs);
                }
            };

            for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
                if (cancelToken && cancelToken.cancelled) {
                    throw new Error('Recálculo cancelado por el usuario.');
                }
                const chunk = chunks[chunkIndex];
                let chunkDone = false;
                let lastErr = null;

                for (let attempt = 1; attempt <= maxRetries; attempt++) {
                    if (cancelToken && cancelToken.cancelled) {
                        throw new Error('Recálculo cancelado por el usuario.');
                    }
                    try {
                        await this._commitBatchWithTimeout(chunk, timeoutMs);
                        committedOps += chunk.length;
                        chunkDone = true;
                        if (onBatchProgress) {
                            onBatchProgress(committedOps, totalOps, chunkIndex + 1, totalChunks, null);
                        }
                        if (delayBetweenBatchesMs > 0 && chunkIndex < totalChunks - 1) {
                            await this._sleep(delayBetweenBatchesMs);
                        }
                        break;
                    } catch (err) {
                        lastErr = err;
                        if (this._isFatalFirestoreError(err)) {
                            throw err;
                        }
                        console.warn(
                            `⚠️ [CanonicalLevelService] Error en lote ${chunkIndex + 1}/${totalChunks} (intento ${attempt}/${maxRetries}):`,
                            err?.message || err
                        );
                        if (onBatchProgress) {
                            onBatchProgress(
                                committedOps,
                                totalOps,
                                chunkIndex + 1,
                                totalChunks,
                                `Reintentando lote ${chunkIndex + 1}/${totalChunks} (intento ${attempt}/${maxRetries})...`
                            );
                        }

                        try {
                            await window.db?.enableNetwork?.().catch(() => {});
                        } catch (_) {}

                        if ((attempt >= 2 || this._isReinitError(err)) && typeof window.reinitializeFirestore === 'function') {
                            try {
                                await window.reinitializeFirestore();
                            } catch (reinitErr) {
                                console.warn('⚠️ [CanonicalLevelService] Fallo en reinitializeFirestore:', reinitErr?.message || reinitErr);
                            }
                        }

                        if (attempt >= 2 && chunk.length > fallbackBatchSize) {
                            await commitWithFallbackSubChunks(chunk, chunkIndex);
                            chunkDone = true;
                            break;
                        }

                        if (attempt < maxRetries) {
                            await this._sleep(retryDelayBaseMs * attempt);
                        }
                    }
                }

                if (!chunkDone) {
                    throw lastErr || new Error(`No se pudo confirmar el lote ${chunkIndex + 1}/${totalChunks}.`);
                }
            }
        }

        /**
         * Procesa el resultado de un partido finalizado.
         * Método canónico compatible con LevelService.processMatchResult y LevelAdjustmentService.processMatchResults.
         */
        async processMatchResult(match, type = 'americana') {
            if (!match) return;
            const matchStatus = match.status;
            if (matchStatus !== 'finished' && (!match.result || (!match.result.set1 && !match.score))) {
                return;
            }

            const matchType = (type === 'entreno' || match._type === 'entreno' || match.americana_id === 'entreno') ? 'entreno' : 'match';
            const collectionName = matchType === 'entreno' ? 'entrenos_matches' : 'matches';

            const { teamA, teamB } = this._extractTeamIds(match);
            const { scoreA, scoreB } = this._extractScores(match);

            if (teamA.length === 0 || teamB.length === 0) {
                console.warn(`⚠️ [CanonicalLevelService] Partido ${match.id} no tiene suficientes jugadores válidos.`);
                return;
            }

            // 🎁 SISTEMA "TRAE A UN AMIGO": Recompensa al padrino al completarse el 1er partido (incluso en empate)
            if (window.ReferralService && typeof window.ReferralService.processFirstMatchReferralRewards === 'function') {
                window.ReferralService.processFirstMatchReferralRewards(match, collectionName).catch(e => {
                    console.warn('ℹ️ [CanonicalLevelService] Referral reward check:', e?.message);
                });
            }

            if (scoreA === scoreB) {
                console.log(`ℹ️ [CanonicalLevelService] Empate ${scoreA}-${scoreB} en partido ${match.id}, sin ajuste de nivel.`);
                return;
            }

            console.log(`⚖️ [CanonicalLevelService] Calculando ELO para partido ${match.id} (${scoreA}-${scoreB})`);

            // Cargar datos actuales de los jugadores involucrados
            const allIds = [...teamA, ...teamB];
            const playersData = {};
            const playerDocs = await Promise.all(
                allIds.map(id => window.db.collection('players').doc(id).get())
            );

            playerDocs.forEach(doc => {
                if (doc.exists) {
                    playersData[doc.id] = { id: doc.id, ...doc.data() };
                }
            });

            const getLvl = (id) => {
                const p = playersData[id];
                if (!p) return this.DEFAULT_LEVEL;
                return parseFloat(p.level || p.self_rate_level || this.DEFAULT_LEVEL);
            };

            const avgLevelA = teamA.reduce((acc, id) => acc + getLvl(id), 0) / (teamA.length || 1);
            const avgLevelB = teamB.reduce((acc, id) => acc + getLvl(id), 0) / (teamB.length || 1);

            const wonA = scoreA > scoreB;
            const now = new Date();
            const dateStr = now.toISOString();

            const batch = window.db.batch();

            // Guardar cálculo de deltas por equipo para tarjetas / feed
            let reprDeltaA = 0;
            let reprDeltaB = 0;

            const applyTeamAdjustments = (uids, didWin, myScore, rivalScore, myTeamAvg, rivalTeamAvg, isTeamA) => {
                uids.forEach(uid => {
                    const p = playersData[uid];
                    if (!p) return;

                    const matchCount = (p.total_matches || p.matches_played || (p.wins || 0) + (p.losses || 0)) || 0;
                    const delta = this.calculateDelta(didWin, myScore, rivalScore, myTeamAvg, rivalTeamAvg, matchCount);

                    if (isTeamA) reprDeltaA = delta;
                    else reprDeltaB = delta;

                    const oldLevel = parseFloat(p.level || p.self_rate_level || this.DEFAULT_LEVEL);
                    let newLevel = Math.max(this.MIN_LEVEL, Math.min(this.MAX_LEVEL, oldLevel + delta));
                    newLevel = Math.round(newLevel * 100) / 100;

                    const wins = (p.wins || 0) + (didWin ? 1 : 0);
                    const losses = (p.losses || 0) + (didWin ? 0 : 1);
                    const totalMatches = wins + losses;
                    let streak = p.streak || 0;
                    if (didWin) {
                        streak = streak >= 0 ? streak + 1 : 1;
                    } else {
                        streak = 0;
                    }

                    // 1. Actualizar perfil de jugador
                    // ⚠️ NO se toca 'self_rate_level': es el nivel BASE (de partida) que usa el
                    // recálculo global. Si se sobrescribiera con el nivel actual, cada recálculo
                    // contaría los partidos dos veces (o resetearía al nivel del equipo).
                    const pRef = window.db.collection('players').doc(uid);
                    const playerUpdate = {
                        level: newLevel,
                        last_level_change: delta,
                        lastLevelUpdate: dateStr,
                        wins: wins,
                        losses: losses,
                        total_matches: totalMatches,
                        streak: streak,
                        last_active: window.firebase ? window.firebase.firestore.FieldValue.serverTimestamp() : dateStr
                    };
                    if ((p.initial_level === undefined || p.initial_level === null) && matchCount === 0) {
                        // Primer partido: congelamos su nivel de partida
                        playerUpdate.initial_level = oldLevel;
                    }
                    batch.update(pRef, playerUpdate);

                    // 2. Registrar en level_history
                    const hRef = window.db.collection('level_history').doc();
                    const histData = {
                        userId: uid,
                        matchId: match.id || null,
                        oldLevel: oldLevel,
                        level: newLevel,
                        delta: delta,
                        date: dateStr,
                        matchType: matchType,
                        round: parseInt(match.round || match.ronda || 0, 10) || null,
                        reason: 'match_result'
                    };
                    if (window.firebase && window.firebase.firestore && window.firebase.firestore.Timestamp) {
                        histData.timestamp = window.firebase.firestore.Timestamp.fromDate(now);
                    } else if (window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue) {
                        histData.timestamp = window.firebase.firestore.FieldValue.serverTimestamp();
                    }
                    batch.set(hRef, histData);

                    // 3. Sincronizar estado en Store local si es el usuario en sesión
                    if (window.Store) {
                        const cur = window.Store.getState('currentUser');
                        if (cur && (cur.uid === uid || cur.id === uid)) {
                            window.Store.setState('currentUser', {
                                ...cur,
                                level: newLevel,
                                wins: wins,
                                losses: losses,
                                total_matches: totalMatches,
                                streak: streak
                            });
                        }
                    }
                });
            };

            applyTeamAdjustments(teamA, wonA, scoreA, scoreB, avgLevelA, avgLevelB, true);
            applyTeamAdjustments(teamB, !wonA, scoreB, scoreA, avgLevelB, avgLevelA, false);

            // Guardar deltas calculados en el documento del partido para vistas y tarjetas
            if (match.id) {
                const matchRef = window.db.collection(collectionName).doc(match.id);
                batch.update(matchRef, {
                    delta_a: reprDeltaA,
                    delta_b: reprDeltaB,
                    processed_at: dateStr
                });
            }

            await batch.commit();
            console.log(`✅ [CanonicalLevelService] Ajustes guardados para partido ${match.id}: ΔA=${reprDeltaA}, ΔB=${reprDeltaB}`);

            // Toast de notificación visual si está disponible
            if (window.NotificationService && window.NotificationService.showInAppToast) {
                const winDelta = wonA ? reprDeltaA : reprDeltaB;
                window.NotificationService.showInAppToast(
                    '🏆 NIVEL ACTUALIZADO',
                    `Ganadores: +${Math.abs(winDelta).toFixed(3)} | Perdedores: -${Math.abs(winDelta).toFixed(3)}`
                );
            }
        }

        /**
         * Alias para retrocompatibilidad con llamadas a processMatchResults (en plural)
         */
        async processMatchResults(match) {
            return this.processMatchResult(match, match._type || 'americana');
        }

        /**
         * Reversión segura (Rollback) de los ajustes producidos por un partido
         * cuando un administrador lo reabre o lo elimina.
         */
        async rollbackMatchResults(matchId) {
            if (!matchId) return;
            console.log(`🧹 [CanonicalLevelService] Iniciando rollback para partido ${matchId}...`);

            try {
                const historySnap = await window.db.collection('level_history')
                    .where('matchId', '==', matchId)
                    .get();

                if (historySnap.empty) {
                    console.log(`ℹ️ [CanonicalLevelService] No hay registros en level_history para el partido ${matchId}.`);
                    return;
                }

                const batch = window.db.batch();
                const nowStr = new Date().toISOString();

                for (const doc of historySnap.docs) {
                    const hData = doc.data();
                    const uid = hData.userId;
                    const delta = parseFloat(hData.delta || 0);
                    const isWin = delta > 0;

                    const playerDoc = await window.db.collection('players').doc(uid).get();
                    if (playerDoc.exists) {
                        const pData = playerDoc.data();
                        const currentLvl = parseFloat(pData.level || this.DEFAULT_LEVEL);
                        let rolledLvl = currentLvl - delta;
                        rolledLvl = Math.max(this.MIN_LEVEL, Math.min(this.MAX_LEVEL, Math.round(rolledLvl * 100) / 100));

                        const wins = Math.max(0, (pData.wins || 0) - (isWin ? 1 : 0));
                        const losses = Math.max(0, (pData.losses || 0) - (isWin ? 0 : 1));
                        const total = wins + losses;

                        batch.update(window.db.collection('players').doc(uid), {
                            level: rolledLvl,
                            wins: wins,
                            losses: losses,
                            total_matches: total,
                            lastLevelUpdate: nowStr
                        });
                    }

                    // Eliminar la entrada del historial
                    batch.delete(doc.ref);
                }

                await batch.commit();
                console.log(`✅ [CanonicalLevelService] Rollback completado con éxito para ${historySnap.size} jugadores.`);

                if (window.NotificationService && window.NotificationService.showInAppToast) {
                    window.NotificationService.showInAppToast('🧹 AJUSTE REVERTIDO', 'Niveles y estadísticas devueltos a su estado anterior.');
                }
            } catch (err) {
                console.error("❌ [CanonicalLevelService] Error en rollbackMatchResults:", err);
                throw err;
            }
        }

        /**
         * Proceso Maestro de Recálculo Global (recalculateAllLevels):
         * 1. Carga todos los jugadores, partidos finalizados ('matches' y 'entrenos_matches') e historial previo.
         * 2. Reconstruye niveles base y calcula el 100% de la evolución cronológica en memoria.
         * 3. Guarda perfiles actualizados en 'players' primero (evitando ventanas sin datos).
         * 4. Sincroniza 'level_history' con IDs deterministas idempotentes y lotes resilientes con timeout y reintentos.
         * 5. Elimina entradas obsoletas de 'level_history' e invalida la caché local.
         *
         * @param {Object|boolean} options
         * @param {boolean} options.silent - Si es true, no muestra diálogos modales automáticos.
         * @param {Function} options.onProgress - Callback con { step, current, total, message }.
         * @param {Object} options.cancelToken - Objeto { cancelled: boolean } para cancelación segura.
         * @param {number} options.commitTimeoutMs - Timeout por lote (default 25000 ms).
         * @param {number} options.batchDelayMs - Pausa entre lotes (default 60 ms).
         * @param {number} options.retryDelayBaseMs - Base backoff de reintento (default 800 ms).
         */
        async recalculateAllLevels(options = {}) {
            const isSilent = typeof options === 'boolean' ? options : (options.silent || false);
            const optsObj = typeof options === 'object' && options ? options : {};
            const onProgress = optsObj.onProgress || null;
            const cancelToken = optsObj.cancelToken || null;
            const commitTimeoutMs = optsObj.commitTimeoutMs || 25000;
            const batchDelayMs = optsObj.batchDelayMs !== undefined ? optsObj.batchDelayMs : 60;
            const retryDelayBaseMs = optsObj.retryDelayBaseMs !== undefined ? optsObj.retryDelayBaseMs : 800;

            this._lastRecalcError = null;

            if (!isSilent) {
                const confirmed = await window.PremiumModal.confirm({
                    title: "⚡ RECÁLCULO MAESTRO DE NIVELES",
                    message: "Este proceso reanalizará el <b>100% del historial de partidos</b> cronológicamente con el algoritmo oficial SomosPadel Pro.<br><br>" +
                             "• Reconstruirá el gráfico de evolución en <code>level_history</code>.<br>" +
                             "• Sincronizará victorias, derrotas, rachas y nivel actual de cada jugador.<br><br>" +
                             "¿Deseas continuar?",
                    confirmText: "INICIAR RECÁLCULO",
                    confirmColor: "#ccff00",
                    type: 'warning'
                });
                if (!confirmed) return false;
            }

            console.log("🚀 [CanonicalLevelService] Iniciando Recálculo Maestro Completo...");

            const report = (step, current, total, message) => {
                console.log(`[Recalc ${step}] ${current}/${total} - ${message}`);
                if (onProgress) {
                    try { onProgress({ step, current, total, message }); } catch (e) {}
                }
            };

            const checkCancelled = () => {
                if (cancelToken && cancelToken.cancelled) {
                    throw new Error('Recálculo cancelado por el usuario.');
                }
            };

            try {
                // FASE 1: LECTURA RESILIENTE (0% -> 15%)
                checkCancelled();
                report('Cargando datos', 2, 100, 'Recuperando perfiles de jugadores...');
                const playersSnap = await this._safeReadCollection('players', commitTimeoutMs);
                const playersMap = {};

                playersSnap.forEach(doc => {
                    const data = doc.data();
                    // Prioridad del nivel BASE (de partida):
                    //   1) initial_level (congelado, fiable)
                    //   2) primer oldLevel en level_history (se resuelve más abajo)
                    //   3) self_rate_level / level (legacy)
                    const hasInitial = data.initial_level !== undefined && data.initial_level !== null && !isNaN(parseFloat(data.initial_level));
                    let baseLvl = parseFloat(hasInitial ? data.initial_level : (data.self_rate_level || data.level || this.DEFAULT_LEVEL));
                    if (isNaN(baseLvl) || baseLvl < this.MIN_LEVEL) baseLvl = this.DEFAULT_LEVEL;
                    if (baseLvl > this.MAX_LEVEL) baseLvl = this.MAX_LEVEL;
                    baseLvl = Math.round(baseLvl * 100) / 100;

                    playersMap[doc.id] = {
                        id: doc.id,
                        name: data.name || 'Jugador',
                        hasInitial: hasInitial,
                        baseLevel: baseLvl,
                        currentLevel: baseLvl,
                        wins: 0,
                        losses: 0,
                        streak: 0,
                        totalMatches: 0,
                        gamesWon: 0,
                        lastUpdate: null
                    };
                });

                checkCancelled();
                report('Cargando partidos', 6, 100, 'Leyendo partidos de americanas y entrenos...');
                const [matchesSnap, entrenosSnap] = await Promise.all([
                    this._safeReadCollection('matches', commitTimeoutMs),
                    window.db?.collection('entrenos_matches')
                        ? this._safeReadCollection('entrenos_matches', commitTimeoutMs)
                        : Promise.resolve({ docs: [], forEach: () => {} })
                ]);

                checkCancelled();
                report('Cargando historial', 12, 100, 'Leyendo historial previo para preservar niveles base...');
                const historySnap = await this._safeReadCollection('level_history', commitTimeoutMs);
                const historyDocs = Array.isArray(historySnap?.docs) ? historySnap.docs : [];

                // Reconstrucción del nivel base desde el historial previo (antes de modificar nada)
                const histTime = (h) => {
                    const v = h.timestamp || h.date;
                    if (!v) return Number.MAX_SAFE_INTEGER;
                    if (v.toDate) return v.toDate().getTime();
                    const t = new Date(v).getTime();
                    return isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
                };
                const earliestByUser = {};
                historyDocs.forEach(d => {
                    const h = d.data();
                    if (!h || !h.userId) return;
                    const old = parseFloat(h.oldLevel);
                    if (isNaN(old)) return;
                    const t = histTime(h);
                    const prev = earliestByUser[h.userId];
                    if (!prev || t < prev.t) earliestByUser[h.userId] = { t, old };
                });
                Object.values(playersMap).forEach(p => {
                    if (p.hasInitial) return;
                    const e = earliestByUser[p.id];
                    if (e) {
                        const b = Math.max(this.MIN_LEVEL, Math.min(this.MAX_LEVEL, e.old));
                        p.baseLevel = Math.round(b * 100) / 100;
                        p.currentLevel = p.baseLevel;
                    }
                });

                // FASE 2: ORDENACIÓN Y CÁLCULO ELO 100% EN MEMORIA (15% -> 25%)
                const parseTime = (m) => {
                    const val = m.date || m.createdAt || m.created_at || m.timestamp;
                    if (!val) return 0;
                    if (val.toDate) return val.toDate().getTime();
                    const d = new Date(val);
                    return isNaN(d.getTime()) ? 0 : d.getTime();
                };

                const allMatches = [];
                const extractValidMatch = (doc, mType) => {
                    const data = doc.data();
                    const { scoreA, scoreB } = this._extractScores(data);
                    const isFin = data.status === 'finished' || data.finished === true || (scoreA + scoreB > 0) || (data.result && (data.result.set1 || data.score));
                    if (!isFin) return;
                    allMatches.push({
                        ...data,
                        id: doc.id,
                        _type: mType,
                        _sortTime: parseTime(data)
                    });
                };

                matchesSnap.forEach(d => extractValidMatch(d, 'match'));
                entrenosSnap.forEach(d => extractValidMatch(d, 'entreno'));

                const getMatchSortKey = (m) => {
                    const time = m._sortTime || 0;
                    const round = parseInt(m.round || m.ronda || 0, 10) || 0;
                    const matchNum = parseInt(m.match_number || m.order || 0, 10) || 0;
                    return { time, round, matchNum, id: String(m.id || '') };
                };

                allMatches.sort((a, b) => {
                    const ka = getMatchSortKey(a);
                    const kb = getMatchSortKey(b);
                    if (ka.time !== kb.time) return ka.time - kb.time;
                    if (ka.round !== kb.round) return ka.round - kb.round;
                    if (ka.matchNum !== kb.matchNum) return ka.matchNum - kb.matchNum;
                    return ka.id.localeCompare(kb.id);
                });
                console.log(`📊 [CanonicalLevelService] ${allMatches.length} partidos ordenados listos para reproducir.`);

                report('Procesando ELO', 15, 100, `Calculando evolución de ${allMatches.length} partidos en memoria...`);

                const historyOps = [];
                const newHistoryIds = new Set();
                let matchIndex = 0;

                for (const match of allMatches) {
                    matchIndex++;
                    if (matchIndex % 50 === 0 || matchIndex === allMatches.length) {
                        const pct = 15 + Math.round((matchIndex / Math.max(1, allMatches.length)) * 10);
                        report('Procesando ELO', pct, 100, `Procesados ${matchIndex} de ${allMatches.length} partidos...`);
                    }
                    if (matchIndex % 100 === 0) {
                        await this._sleep(0);
                        checkCancelled();
                    }

                    const { teamA, teamB } = this._extractTeamIds(match);
                    const { scoreA, scoreB } = this._extractScores(match);

                    if (teamA.length === 0 || teamB.length === 0 || scoreA === scoreB) {
                        continue;
                    }

                    const wonA = scoreA > scoreB;

                    const getPLevel = (uid) => {
                        return playersMap[uid] ? playersMap[uid].currentLevel : this.DEFAULT_LEVEL;
                    };

                    const avgLevelA = teamA.reduce((sum, id) => sum + getPLevel(id), 0) / (teamA.length || 1);
                    const avgLevelB = teamB.reduce((sum, id) => sum + getPLevel(id), 0) / (teamB.length || 1);

                    const baseTime = (match._sortTime && Number.isFinite(match._sortTime)) ? match._sortTime : Date.now();
                    const matchRound = parseInt(match.round || match.ronda || 0, 10) || 0;
                    let effectiveTime = baseTime + (matchRound * 1000) + matchIndex;
                    if (!Number.isFinite(effectiveTime) || isNaN(effectiveTime)) {
                        effectiveTime = Date.now() + matchIndex;
                    }
                    const effectiveDate = new Date(effectiveTime);
                    const dateIso = isNaN(effectiveDate.getTime()) ? new Date().toISOString() : effectiveDate.toISOString();

                    const safeMatchId = String(match.id || `m_${matchIndex}`).replace(/[^a-zA-Z0-9_-]/g, '_');

                    const processTeamReplay = (uids, didWin, myScore, rivalScore, myAvg, rivalAvg) => {
                        uids.forEach(uid => {
                            const p = playersMap[uid];
                            if (!p) return;

                            const delta = this.calculateDelta(didWin, myScore, rivalScore, myAvg, rivalAvg, p.totalMatches);
                            const oldLvl = p.currentLevel;
                            let newLvl = Math.max(this.MIN_LEVEL, Math.min(this.MAX_LEVEL, oldLvl + delta));
                            newLvl = Math.round(newLvl * 100) / 100;

                            p.currentLevel = newLvl;
                            p.totalMatches++;
                            p.gamesWon += myScore;
                            p.lastUpdate = dateIso;

                            if (didWin) {
                                p.wins++;
                                p.streak = p.streak >= 0 ? p.streak + 1 : 1;
                            } else {
                                p.losses++;
                                p.streak = 0;
                            }

                            const safeUid = String(uid).replace(/[^a-zA-Z0-9_-]/g, '_');
                            const histDocId = `recalc_${safeMatchId}_${safeUid}`;
                            newHistoryIds.add(histDocId);

                            const histEntry = {
                                userId: uid,
                                matchId: match.id,
                                oldLevel: oldLvl,
                                level: newLvl,
                                delta: delta,
                                date: dateIso,
                                matchType: match._type,
                                round: matchRound || null,
                                reason: 'recalculation'
                            };
                            if (window.firebase && window.firebase.firestore && window.firebase.firestore.Timestamp) {
                                histEntry.timestamp = window.firebase.firestore.Timestamp.fromDate(effectiveDate);
                            }

                            historyOps.push({
                                type: 'set',
                                collection: 'level_history',
                                docId: histDocId,
                                data: histEntry
                            });
                        });
                    };

                    processTeamReplay(teamA, wonA, scoreA, scoreB, avgLevelA, avgLevelB);
                    processTeamReplay(teamB, !wonA, scoreB, scoreA, avgLevelB, avgLevelA);
                }

                // FASE 3: GUARDAR PERFILES EN 'PLAYERS' PRIMERO (25% -> 45%)
                checkCancelled();
                const nowIso = new Date().toISOString();
                const playerIds = Object.keys(playersMap);
                const totalPlayers = playerIds.length;
                const playerOps = playerIds.map(pid => {
                    const p = playersMap[pid];
                    const winRate = p.totalMatches > 0 ? Math.round((p.wins / p.totalMatches) * 100) : 0;
                    return {
                        type: 'update',
                        collection: 'players',
                        docId: pid,
                        data: {
                            level: p.currentLevel,
                            initial_level: p.baseLevel,
                            wins: p.wins,
                            losses: p.losses,
                            streak: p.streak,
                            total_matches: p.totalMatches,
                            matches_played: p.totalMatches,
                            games_won: p.gamesWon,
                            win_rate: winRate,
                            lastLevelUpdate: p.lastUpdate || nowIso,
                            last_recalc: nowIso
                        }
                    };
                });

                report('Guardando perfiles', 25, 100, `Actualizando ${totalPlayers} perfiles de jugadores...`);
                await this._commitOperationsResilient(playerOps, {
                    batchSize: 150,
                    fallbackBatchSize: 25,
                    timeoutMs: commitTimeoutMs,
                    delayBetweenBatchesMs: batchDelayMs,
                    retryDelayBaseMs: retryDelayBaseMs,
                    cancelToken,
                    onBatchProgress: (done, tot, chunkIdx, totalChunks, retryMsg) => {
                        const pct = 25 + Math.round((done / Math.max(1, tot)) * 20);
                        report(
                            'Guardando perfiles',
                            pct,
                            100,
                            retryMsg || `Guardando perfiles (${done}/${tot} jugadores · lote ${chunkIdx}/${totalChunks})...`
                        );
                    }
                });

                // FASE 4a: GUARDAR HISTORIAL ELO IDEMPOTENTE (45% -> 80%)
                checkCancelled();
                if (historyOps.length > 0) {
                    report('Guardando historial ELO', 45, 100, `Escribiendo ${historyOps.length} registros de evolución...`);
                    await this._commitOperationsResilient(historyOps, {
                        batchSize: 150,
                        fallbackBatchSize: 25,
                        timeoutMs: commitTimeoutMs,
                        delayBetweenBatchesMs: batchDelayMs,
                        retryDelayBaseMs: retryDelayBaseMs,
                        cancelToken,
                        onBatchProgress: (done, tot, chunkIdx, totalChunks, retryMsg) => {
                            const pct = 45 + Math.round((done / Math.max(1, tot)) * 35);
                            report(
                                'Guardando historial ELO',
                                pct,
                                100,
                                retryMsg || `Guardando historial ELO (${done}/${tot} registros · lote ${chunkIdx}/${totalChunks})...`
                            );
                        }
                    });
                } else {
                    report('Guardando historial ELO', 80, 100, 'Sin registros de historial nuevos que guardar.');
                }

                // FASE 4b: ELIMINAR SOLO REGISTROS OBSOLETOS DE 'level_history' (80% -> 98%)
                checkCancelled();
                const obsoleteDeleteOps = [];
                historyDocs.forEach(doc => {
                    if (!newHistoryIds.has(doc.id)) {
                        obsoleteDeleteOps.push({
                            type: 'delete',
                            collection: 'level_history',
                            docId: doc.id
                        });
                    }
                });

                if (obsoleteDeleteOps.length > 0) {
                    report('Limpiando historial obsoleto', 80, 100, `Limpiando ${obsoleteDeleteOps.length} registros antiguos...`);
                    await this._commitOperationsResilient(obsoleteDeleteOps, {
                        batchSize: 150,
                        fallbackBatchSize: 25,
                        timeoutMs: commitTimeoutMs,
                        delayBetweenBatchesMs: batchDelayMs,
                        retryDelayBaseMs: retryDelayBaseMs,
                        cancelToken,
                        onBatchProgress: (done, tot, chunkIdx, totalChunks, retryMsg) => {
                            const pct = 80 + Math.round((done / Math.max(1, tot)) * 18);
                            report(
                                'Limpiando historial obsoleto',
                                pct,
                                100,
                                retryMsg || `Limpiando historial obsoleto (${done}/${tot} registros · lote ${chunkIdx}/${totalChunks})...`
                            );
                        }
                    });
                }

                // FASE 5: INVALIDAR CACHÉ LOCAL Y SYNC TOKEN (98% -> 100%)
                try {
                    if (window.CacheService && typeof window.CacheService.remove === 'function') {
                        await window.CacheService.remove('players', 'all');
                    }
                } catch (_) {}

                try {
                    if (window.db && window.firebase?.firestore?.FieldValue?.serverTimestamp) {
                        await window.db.collection('metadata').doc('players').set({
                            last_updated: window.firebase.firestore.FieldValue.serverTimestamp()
                        }, { merge: true });
                    }
                } catch (_) {}

                report('Completado', 100, 100, '¡Recálculo maestro finalizado!');
                console.log(`✅ [CanonicalLevelService] Recálculo maestro completado: ${allMatches.length} partidos, ${totalPlayers} jugadores.`);

                if (!isSilent && window.PremiumModal) {
                    await window.PremiumModal.alert({
                        title: "✅ RECÁLCULO COMPLETADO",
                        message: `Se ha reconstruido el historial cronológico con éxito.<br><br>` +
                                 `• <b>Partidos procesados:</b> ${allMatches.length}<br>` +
                                 `• <b>Jugadores actualizados:</b> ${totalPlayers}`,
                        type: 'success'
                    });
                    window.location.reload();
                }

                return true;
            } catch (err) {
                this._lastRecalcError = err;
                console.error("❌ [CanonicalLevelService] Error crítico en recálculo maestro:", err);
                if (!isSilent && window.PremiumModal) {
                    window.PremiumModal.alert({
                        title: "❌ ERROR EN RECÁLCULO",
                        message: "Ocurrió un error durante el recálculo: " + (err?.message || err),
                        type: 'error'
                    });
                }
                return false;
            }
        }
    }

    // Instancia única compartida
    const instance = new CanonicalLevelService();

    // Exportación canónica global y retrocompatibilidad total
    window.LevelService = instance;
    window.LevelAdjustmentService = instance;

    console.log("🌟 [LevelService] Engine canónico registrado globalmente en window.LevelService y window.LevelAdjustmentService");
})();
