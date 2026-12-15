const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function createMockFirestore(initialData, behavior = {}) {
    const store = {
        players: new Map(Object.entries(initialData.players || {})),
        matches: new Map(Object.entries(initialData.matches || {})),
        entrenos_matches: new Map(Object.entries(initialData.entrenos_matches || {})),
        level_history: new Map(Object.entries(initialData.level_history || {})),
        metadata: new Map(Object.entries(initialData.metadata || {}))
    };

    const stats = {
        commits: 0,
        commitSizes: [],
        reinitCalls: 0,
        playersUpdatedBeforeAnyHistoryDelete: true,
        historyDeletesSeen: 0,
        playersUpdatedSeen: 0
    };

    let autoIdSeq = 0;

    function clone(val) {
        if (val === null || val === undefined) return val;
        if (val instanceof Date) return new Date(val.getTime());
        if (typeof val === 'object' && val._isTimestamp) return { ...val };
        if (typeof val === 'object' && val._isServerTimestamp) return { ...val };
        if (Array.isArray(val)) return val.map(clone);
        if (typeof val === 'object') {
            const out = {};
            for (const k of Object.keys(val)) out[k] = clone(val[k]);
            return out;
        }
        return val;
    }

    function makeDocSnap(id, data) {
        return {
            id,
            exists: data !== undefined,
            ref: { _col: null, id },
            data: () => clone(data)
        };
    }

    function buildDbInstance(instanceId) {
        const dbInstance = {
            _instanceId: instanceId,
            enableNetwork: async () => {},
            terminate: async () => {},
            collection(name) {
                if (!store[name]) store[name] = new Map();
                return {
                    id: name,
                    doc(docId) {
                        const finalId = docId || `auto_${++autoIdSeq}`;
                        return {
                            id: finalId,
                            path: `${name}/${finalId}`,
                            _col: name,
                            async get() {
                                return makeDocSnap(finalId, store[name].get(finalId));
                            },
                            async set(data, opts) {
                                const prev = (opts && opts.merge && store[name].get(finalId)) || {};
                                store[name].set(finalId, { ...prev, ...clone(data) });
                            }
                        };
                    },
                    async get() {
                        const docs = [];
                        for (const [id, data] of store[name].entries()) {
                            const snap = makeDocSnap(id, data);
                            snap.ref = { _col: name, id };
                            docs.push(snap);
                        }
                        return {
                            docs,
                            size: docs.length,
                            empty: docs.length === 0,
                            forEach(cb) { docs.forEach(cb); }
                        };
                    }
                };
            },
            batch() {
                const ops = [];
                return {
                    set(ref, data) { ops.push({ type: 'set', col: ref._col, id: ref.id, data: clone(data) }); },
                    update(ref, data) { ops.push({ type: 'update', col: ref._col, id: ref.id, data: clone(data) }); },
                    delete(ref) { ops.push({ type: 'delete', col: ref._col, id: ref.id }); },
                    async commit() {
                        const callNum = ++stats.commits;
                        stats.commitSizes.push(ops.length);

                        if (typeof behavior.onCommit === 'function') {
                            await behavior.onCommit({ callNum, ops, instanceId, store, stats });
                        }

                        for (const op of ops) {
                            if (!store[op.col]) store[op.col] = new Map();
                            if (op.type === 'set') {
                                store[op.col].set(op.id, clone(op.data));
                            } else if (op.type === 'update') {
                                const cur = store[op.col].get(op.id) || {};
                                store[op.col].set(op.id, { ...cur, ...clone(op.data) });
                                if (op.col === 'players') {
                                    stats.playersUpdatedSeen++;
                                }
                            } else if (op.type === 'delete') {
                                if (op.col === 'level_history') {
                                    stats.historyDeletesSeen++;
                                    if (stats.playersUpdatedSeen === 0) {
                                        stats.playersUpdatedBeforeAnyHistoryDelete = false;
                                    }
                                }
                                store[op.col].delete(op.id);
                            }
                        }
                    }
                };
            }
        };
        return dbInstance;
    }

    return { store, stats, buildDbInstance };
}

function loadLevelService(mock) {
    const code = fs.readFileSync(
        path.join(__dirname, '..', 'js', 'modules', 'common', 'LevelService.js'),
        'utf8'
    );

    const sandbox = {
        console: {
            log: () => {},
            warn: () => {},
            error: () => {}
        },
        setTimeout,
        clearTimeout,
        Promise,
        Date,
        Math,
        Number,
        String,
        Array,
        Object,
        Set,
        Map,
        Error,
        parseInt,
        parseFloat,
        isNaN,
        window: null
    };

    let instanceSeq = 1;
    const windowObj = {
        db: mock.buildDbInstance(instanceSeq),
        firebase: {
            firestore: {
                Timestamp: {
                    fromDate(d) {
                        return {
                            _isTimestamp: true,
                            _date: d,
                            toDate: () => d
                        };
                    }
                },
                FieldValue: {
                    serverTimestamp() {
                        return { _isServerTimestamp: true };
                    }
                }
            }
        },
        CacheService: {
            removed: [],
            async remove(col, key) { this.removed.push(`${col}:${key}`); }
        },
        reinitializeFirestore: async () => {
            mock.stats.reinitCalls++;
            instanceSeq++;
            windowObj.db = mock.buildDbInstance(instanceSeq);
            return windowObj.db;
        },
        PremiumModal: {
            confirm: async () => true,
            alert: async () => {}
        }
    };
    sandbox.window = windowObj;

    vm.createContext(sandbox);
    vm.runInContext(code, sandbox);
    return { service: sandbox.window.LevelService, windowObj };
}

function buildScenario495() {
    const players = {};
    for (let i = 1; i <= 40; i++) {
        players[`p${i}`] = {
            name: `Jugador ${i}`,
            level: 3.5,
            self_rate_level: 3.5
        };
    }

    const matches = {};
    const baseTs = new Date('2026-01-10T10:00:00Z').getTime();
    for (let m = 1; m <= 495; m++) {
        const idx = ((m - 1) * 4) % 40;
        const p1 = `p${((idx + 0) % 40) + 1}`;
        const p2 = `p${((idx + 1) % 40) + 1}`;
        const p3 = `p${((idx + 2) % 40) + 1}`;
        const p4 = `p${((idx + 3) % 40) + 1}`;

        // Incluir datos sucios controlados: empates, sin jugadores, round: 'Final', score_a: 'N/A', duplicados
        if (m === 10) {
            matches[`m_${m}`] = {
                status: 'finished',
                date: new Date(baseTs + m * 60000).toISOString(),
                round: 'Final',
                team_a_ids: [p1, p1], // duplicado
                team_b_ids: [p1, p3], // p1 duplicado en B
                score_a: '6',
                score_b: '3'
            };
        } else if (m === 20) {
            matches[`m_${m}`] = {
                status: 'finished',
                date: new Date(baseTs + m * 60000).toISOString(),
                round: 'Semifinal',
                team_a_ids: [p1, p2],
                team_b_ids: [p3, p4],
                score_a: 'N/A',
                score_b: '4'
            };
        } else if (m === 30) {
            matches[`m_${m}`] = {
                status: 'finished',
                date: new Date(baseTs + m * 60000).toISOString(),
                team_a_ids: [p1, p2],
                team_b_ids: [p3, p4],
                score_a: 4,
                score_b: 4 // empate
            };
        } else if (m === 40) {
            matches[`m_${m}`] = {
                status: 'finished',
                date: new Date(baseTs + m * 60000).toISOString(),
                team_a_ids: [],
                team_b_ids: [p3, p4],
                score_a: 6,
                score_b: 2
            };
        } else {
            matches[`m_${m}`] = {
                status: 'finished',
                date: new Date(baseTs + m * 60000).toISOString(),
                round: ((m - 1) % 5) + 1,
                team_a_ids: [p1, p2],
                team_b_ids: [p3, p4],
                score_a: m % 2 === 0 ? 6 : 2,
                score_b: m % 2 === 0 ? 3 : 6
            };
        }
    }

    // Historial antiguo heterogéneo para verificar limpieza selectiva + preservación de initial_level
    const level_history = {
        legacy_old_1: {
            userId: 'p1',
            oldLevel: 3.25,
            level: 3.30,
            delta: 0.05,
            date: '2026-01-01T10:00:00Z'
        },
        legacy_obsolete_2: {
            userId: 'p2',
            oldLevel: 3.50,
            level: 3.55,
            delta: 0.05,
            date: '2026-01-02T10:00:00Z'
        }
    };

    return { players, matches, entrenos_matches: {}, level_history };
}

async function testCase1Real495AndDirtyData() {
    const mock = createMockFirestore(buildScenario495());
    const { service, windowObj } = loadLevelService(mock);

    const progressEvents = [];
    const ok = await service.recalculateAllLevels({
        silent: true,
        batchDelayMs: 0,
        retryDelayBaseMs: 5,
        onProgress: (ev) => progressEvents.push(ev)
    });

    assert.strictEqual(ok, true, 'Caso 1 debe completar con true');
    assert.strictEqual(mock.stats.playersUpdatedBeforeAnyHistoryDelete, true, 'players debe guardarse ANTES de borrar level_history');
    assert.strictEqual(mock.store.level_history.has('legacy_old_1'), false, 'Entrada obsoleta debe eliminarse');
    assert.strictEqual(mock.store.level_history.has('legacy_obsolete_2'), false, 'Entrada obsoleta debe eliminarse');

    for (const [pid, p] of mock.store.players.entries()) {
        assert.ok(Number.isFinite(p.level) && !Number.isNaN(p.level), `Jugador ${pid} tiene nivel válido`);
        assert.ok(Number.isFinite(p.initial_level) && !Number.isNaN(p.initial_level), `Jugador ${pid} tiene initial_level`);
        assert.ok(typeof p.lastLevelUpdate === 'string' && !p.lastLevelUpdate.includes('Invalid'), `Fecha válida en ${pid}`);
    }

    // p1 tenía legacy_old_1 con oldLevel 3.25 y sin initial_level previo
    assert.strictEqual(mock.store.players.get('p1').initial_level, 3.25, 'p1 preserva baseLevel desde su primer historial');
    assert.ok(windowObj.CacheService.removed.includes('players:all'), 'Debe invalidar CacheService players:all');
    assert.strictEqual(progressEvents[progressEvents.length - 1].current, 100, 'Progreso final debe alcanzar 100%');
    console.log('✅ Caso 1 OK: 495 partidos con datos sucios completados al 100%');
}

async function testCase2CommitHangRecovery() {
    let hungCount = 0;
    const mock = createMockFirestore(buildScenario495(), {
        onCommit: async ({ callNum, instanceId }) => {
            if (callNum >= 4 && instanceId === 1) {
                hungCount++;
                // Simula el hang infinito de Firestore hasta que se reinicialice (instanceId > 1)
                await new Promise(() => {});
            }
        }
    });
    const { service } = loadLevelService(mock);

    const ok = await service.recalculateAllLevels({
        silent: true,
        commitTimeoutMs: 60,
        batchDelayMs: 0,
        retryDelayBaseMs: 5
    });

    assert.strictEqual(ok, true, 'Caso 2 debe recuperarse del hang en el 4º commit');
    assert.ok(hungCount >= 1, 'Debe haber pasado por el commit colgado en instanceId 1');
    assert.ok(mock.stats.reinitCalls >= 1, 'Debe haber llamado a reinitializeFirestore');
    assert.ok(mock.store.level_history.size > 1500, 'Debe haberse guardado todo el historial tras recuperar');
    console.log('✅ Caso 2 OK: recuperación automática ante batch.commit() colgado');
}

async function testCase3FallbackSubBatches() {
    const mock = createMockFirestore(buildScenario495(), {
        onCommit: async ({ ops }) => {
            // Todo lote grande (> 25) falla por error transitorio; sub-lotes de <= 25 pasan
            if (ops.length > 25) {
                throw new Error('unavailable: batch too heavy for indexeddb');
            }
        }
    });
    const { service } = loadLevelService(mock);

    const ok = await service.recalculateAllLevels({
        silent: true,
        commitTimeoutMs: 200,
        batchDelayMs: 0,
        retryDelayBaseMs: 5
    });

    assert.strictEqual(ok, true, 'Caso 3 debe completar usando sub-lotes de 25 ops');
    assert.ok(mock.stats.commitSizes.some(s => s <= 25), 'Debe haber confirmado sub-lotes <= 25');
    console.log('✅ Caso 3 OK: fallback automático a sub-lotes de 25 operaciones');
}

async function testCase4Idempotency() {
    const mock = createMockFirestore(buildScenario495());
    const { service } = loadLevelService(mock);

    const ok1 = await service.recalculateAllLevels({ silent: true, batchDelayMs: 0, retryDelayBaseMs: 5 });
    assert.strictEqual(ok1, true);
    const snapshotLevels1 = {};
    for (const [id, p] of mock.store.players.entries()) snapshotLevels1[id] = p.level;
    const historyCount1 = mock.store.level_history.size;

    const ok2 = await service.recalculateAllLevels({ silent: true, batchDelayMs: 0, retryDelayBaseMs: 5 });
    assert.strictEqual(ok2, true);
    const snapshotLevels2 = {};
    for (const [id, p] of mock.store.players.entries()) snapshotLevels2[id] = p.level;
    const historyCount2 = mock.store.level_history.size;

    assert.deepStrictEqual(snapshotLevels2, snapshotLevels1, 'Niveles deben ser idénticos en ejecución repetida');
    assert.strictEqual(historyCount2, historyCount1, 'No debe haber duplicados en level_history');
    console.log('✅ Caso 4 OK: idempotencia exacta en ejecuciones consecutivas');
}

async function testCase5CancelAndPermissionDenied() {
    // 5a: Cancelación
    const cancelToken = { cancelled: false };
    const mockCancel = createMockFirestore(buildScenario495(), {
        onCommit: async ({ callNum }) => {
            if (callNum === 2) cancelToken.cancelled = true;
        }
    });
    const { service: svcCancel } = loadLevelService(mockCancel);
    const okCancel = await svcCancel.recalculateAllLevels({
        silent: true,
        cancelToken,
        batchDelayMs: 0,
        retryDelayBaseMs: 5
    });
    assert.strictEqual(okCancel, false, 'Cancelación debe retornar false');
    assert.ok(
        svcCancel._lastRecalcError && svcCancel._lastRecalcError.message.toLowerCase().includes('cancelado'),
        'Debe exponer error de cancelación'
    );

    // 5b: permission-denied falla rápido sin reintentos ni reinit
    let commitAttempts = 0;
    const mockPerm = createMockFirestore(buildScenario495(), {
        onCommit: async () => {
            commitAttempts++;
            const err = new Error('Missing or insufficient permissions.');
            err.code = 'permission-denied';
            throw err;
        }
    });
    const { service: svcPerm } = loadLevelService(mockPerm);
    const okPerm = await svcPerm.recalculateAllLevels({
        silent: true,
        batchDelayMs: 0,
        retryDelayBaseMs: 5
    });
    assert.strictEqual(okPerm, false, 'permission-denied debe retornar false');
    assert.strictEqual(commitAttempts, 1, 'permission-denied no debe reintentarse');
    assert.strictEqual(mockPerm.stats.reinitCalls, 0, 'permission-denied no debe reinicializar Firestore');
    console.log('✅ Caso 5 OK: cancelación limpia y fallo inmediato ante permission-denied');
}

(async () => {
    await testCase1Real495AndDirtyData();
    await testCase2CommitHangRecovery();
    await testCase3FallbackSubBatches();
    await testCase4Idempotency();
    await testCase5CancelAndPermissionDenied();
    console.log('🎉 TODOS LOS TESTS DE RESILIENCIA PASARON CORRECTAMENTE');
})().catch(err => {
    console.error('❌ FALLO EN TESTS:', err);
    process.exit(1);
});
