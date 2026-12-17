/**
 * test-community-somos20-variety-clearall-qa.js
 * Suite QA para validar:
 * 1. Rotación real sin repeticiones en runFullAutopilot(true) y runAutonomousCycle('').
 * 2. Entregables con cuerpos distintos entre sí dentro de cada campaña (AURA !== LUNA !== SPARK !== CLOSER, blogs e internos).
 * 3. Clasificación semántica correcta de captación WhatsApp (sin caer en ARQUITECTURA ELO).
 * 4. Botón "Borrar todo" en Fábrica de Contenido y clearAllContent() (local + Firestore + anti-resurrección).
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

let passed = 0;
let failed = 0;
const asyncTests = [];

function runTest(name, fn) {
    try {
        fn();
        console.log(`✅ PASS: ${name}`);
        passed++;
    } catch (err) {
        console.error(`❌ FAIL: ${name}`);
        console.error(`   Detalle: ${err.message}`);
        failed++;
    }
}

function runAsyncTest(name, fn) {
    asyncTests.push({ name, fn });
}

function createEngineSandbox({ initialFirestoreDocs = {} } = {}) {
    const localMap = new Map();
    const firestoreDocs = new Map(Object.entries(initialFirestoreDocs));

    const makeDocRef = (col, docId) => {
        const key = `${col}/${docId}`;
        return {
            id: docId,
            get: async () => {
                const data = firestoreDocs.get(key);
                return {
                    exists: data !== undefined,
                    id: docId,
                    data: () => (data ? JSON.parse(JSON.stringify(data)) : undefined)
                };
            },
            set: async (payload, opts = {}) => {
                const prev = firestoreDocs.get(key) || {};
                firestoreDocs.set(key, opts.merge ? { ...prev, ...payload } : { ...payload });
            },
            delete: async () => {
                firestoreDocs.delete(key);
            }
        };
    };

    const getCollectionDocs = (col) => {
        const prefix = `${col}/`;
        const docs = [];
        for (const [k, v] of firestoreDocs.entries()) {
            if (k.startsWith(prefix)) {
                const docId = k.slice(prefix.length);
                docs.push({
                    id: docId,
                    data: () => JSON.parse(JSON.stringify(v))
                });
            }
        }
        return docs;
    };

    const makeQueryObj = (col, lim = null) => ({
        orderBy: () => makeQueryObj(col, lim),
        limit: (n) => makeQueryObj(col, n),
        get: async () => {
            const docs = getCollectionDocs(col);
            return {
                empty: docs.length === 0,
                docs: lim ? docs.slice(0, lim) : docs
            };
        }
    });

    let autoDocSeq = 0;
    const dbMock = {
        collection: (col) => ({
            doc: (docId) => makeDocRef(col, docId || `auto_${++autoDocSeq}`),
            orderBy: () => makeQueryObj(col),
            limit: (n) => makeQueryObj(col, n),
            get: async () => ({ empty: getCollectionDocs(col).length === 0, docs: getCollectionDocs(col) })
        })
    };

    const sandbox = {
        console,
        Date,
        Math,
        Array,
        Set,
        Map,
        Object,
        String,
        Number,
        Boolean,
        JSON,
        Promise,
        AbortController,
        encodeURIComponent,
        setTimeout,
        clearTimeout,
        localStorage: {
            getItem: (k) => (localMap.has(k) ? localMap.get(k) : null),
            setItem: (k, v) => localMap.set(k, String(v)),
            removeItem: (k) => localMap.delete(k)
        },
        document: {
            createElement: () => ({
                width: 0,
                height: 0,
                getContext: () => ({
                    createLinearGradient: () => ({ addColorStop: () => {} }),
                    createRadialGradient: () => ({ addColorStop: () => {} }),
                    fillRect: () => {},
                    strokeRect: () => {},
                    beginPath: () => {},
                    moveTo: () => {},
                    lineTo: () => {},
                    quadraticCurveTo: () => {},
                    closePath: () => {},
                    fill: () => {},
                    stroke: () => {},
                    fillText: () => {},
                    measureText: (t) => ({ width: String(t || '').length * 12 }),
                    fillStyle: '',
                    strokeStyle: '',
                    lineWidth: 1,
                    font: '',
                    textAlign: 'left'
                }),
                toDataURL: () => 'data:image/png;base64,MOCK'
            })
        },
        fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }),
        db: dbMock,
        firebase: {
            auth: () => ({ currentUser: { uid: 'admin_1' } }),
            firestore: { FieldValue: { serverTimestamp: () => 'SERVER_TS' } }
        },
        window: null
    };

    sandbox.window = {
        db: dbMock,
        firebase: sandbox.firebase,
        localStorage: sandbox.localStorage,
        fetch: sandbox.fetch
    };
    sandbox.self = sandbox.window;

    vm.createContext(sandbox);
    vm.runInContext(read('js/core/CommunitySomos20Engine.js'), sandbox);
    return {
        engine: sandbox.window.CommunitySomos20,
        firestoreDocs,
        localMap
    };
}

runTest('UI admin-community-somos20.js incluye botón Borrar todo y handler clearAllContent', () => {
    const ui = read('js/modules/admin-community-somos20.js');
    assert(ui.includes('id="c20-btn-clear-all-content"'), 'Falta id c20-btn-clear-all-content');
    assert(ui.includes('window.Community20UI.clearAllContent()'), 'Falta onclick clearAllContent()');
    assert(ui.includes('async clearAllContent()'), 'Falta método async clearAllContent() en Community20UI');
    assert(ui.includes('Borrar todo (${counts.all})'), 'Falta etiqueta Borrar todo (counts.all)');
});

runTest('admin.js actualiza cache-busting manteniendo C20_V16_GEMINI', () => {
    const adminJs = read('js/admin.js');
    assert(adminJs.includes('C20_V16_GEMINI'), 'Debe conservar prefijo C20_V16_GEMINI');
    assert(adminJs.includes('VARIETY_CLEARALL'), 'Falta nuevo sufijo de cache-busting VARIETY_CLEARALL');
});

runAsyncTest('5 ejecuciones consecutivas de runFullAutopilot(true) generan 5 playId y codename distintos', async () => {
    const initialDocs = {};
    for (let i = 1; i <= 150; i++) {
        initialDocs[`players/p_${i}`] = { name: `Jugador ${i}`, level: '3.5', points: 1000 + i };
    }
    initialDocs['americanas/am_1'] = { name: 'Americana Viernes Sants', club: 'Padel Sants', date: '2026-12-18', time: '19:00', status: 'open', max_players: 16, players: ['p_1', 'p_2', 'p_3', 'p_4'] };
    initialDocs['entrenos/ent_1'] = { name: 'Entreno Bandeja', club: 'Diagonal', date: '2026-12-19', time: '18:00', status: 'open', max_players: 4, players: ['p_1', 'p_2'] };

    const { engine } = createEngineSandbox({ initialFirestoreDocs: initialDocs });

    const playIds = [];
    const codenames = [];

    for (let r = 0; r < 5; r++) {
        const res = await engine.runFullAutopilot(true);
        assert(res && res.decision, `Ejecución ${r + 1} debe devolver decision`);
        playIds.push(res.decision.playId);
        codenames.push(engine.boardroom.campaign.codename);

        // Comprobar que en cada campaña, las piezas generadas NO tienen cuerpos idénticos entre agentes
        const campItems = engine.contentItems.filter(it => it.campaignId === engine.boardroom.campaign.id);
        assert(campItems.length >= 3, `Campaña ${r + 1} debe producir al menos 3 piezas`);
        const normBodies = campItems.map(it => it.body.trim().toLowerCase().replace(/\s+/g, ' '));
        const uniqueBodies = new Set(normBodies);
        assert.strictEqual(uniqueBodies.size, normBodies.length, `Campaña ${r + 1} (${engine.boardroom.campaign.codename}) generó cuerpos repetidos entre agentes`);
    }

    assert.strictEqual(new Set(playIds).size, 5, `Los 5 playIds deben ser distintos: ${playIds.join(', ')}`);
    assert.strictEqual(new Set(codenames).size, 5, `Los 5 codenames deben ser distintos: ${codenames.join(' | ')}`);
});

runAsyncTest('Llamadas consecutivas a runAutonomousCycle("") rotan sin repetir', async () => {
    const { engine } = createEngineSandbox({
        initialFirestoreDocs: {
            'players/p_1': { name: 'Alex', level: '4.0', points: 1500 }
        }
    });

    const campNames = [];
    for (let i = 0; i < 4; i++) {
        await engine.runAutonomousCycle('');
        campNames.push(engine.boardroom.campaign.codename);
    }
    assert.strictEqual(new Set(campNames).size, 4, `Las 4 campañas seguidas deben ser distintas: ${campNames.join(' | ')}`);
});

runAsyncTest('Prompt de captación WhatsApp no cae en ARQUITECTURA ELO', async () => {
    const { engine } = createEngineSandbox();
    const brief = await engine.reviewMissionBrief('Dar a conocer la app a todos los jugadores que tengo en grupos de WhatsApp, necesito subir el número de jugadores registrados y de nivel en la app.');
    assert.strictEqual(brief.targetTopic, 'captacion_whatsapp', `targetTopic inesperado: ${brief.targetTopic}`);
    assert(!/ARQUITECTURA ELO/i.test(brief.codename), `No debe etiquetarse como ARQUITECTURA ELO: ${brief.codename}`);
});

runAsyncTest('Captación WhatsApp produce textos completamente distintos para AURA, LUNA, SPARK y CLOSER', async () => {
    const { engine } = createEngineSandbox();
    const brief = await engine.reviewMissionBrief('Dar a conocer la app a todos los jugadores que tengo en grupos de WhatsApp, necesito subir el número de jugadores registrados en la app.');
    const items = await engine.runAutonomousCycle(brief.rawDirective, null, brief);
    const byAgent = {};
    items.forEach(it => { byAgent[it.agentId] = it.body; });
    const socialBodies = [byAgent.pb_aura, byAgent.ig_luna, byAgent.ig_spark, byAgent.gr_closer].filter(Boolean);
    assert.strictEqual(socialBodies.length, 4, 'Deben existir los 4 entregables sociales');
    assert.strictEqual(new Set(socialBodies).size, 4, 'AURA, LUNA, SPARK y CLOSER deben tener textos completamente distintos');
});

runAsyncTest('clearAllContent() elimina todos los estados, limpia Firestore remoto y evita resurrección tras syncFromFirestore()', async () => {
    const initialDocs = {
        'community_20_content/c_draft': { id: 'c_draft', title: 'Borrador', body: 'B', status: 'draft', createdAt: '2026-12-16T10:00:00Z' },
        'community_20_content/c_pend': { id: 'c_pend', title: 'Pendiente', body: 'P', status: 'pending_approval', createdAt: '2026-12-16T10:01:00Z' },
        'community_20_content/c_appr': { id: 'c_appr', title: 'Aprobado', body: 'A', status: 'approved', createdAt: '2026-12-16T10:02:00Z' },
        'community_20_content/c_pub': { id: 'c_pub', title: 'Publicado', body: 'U', status: 'published', createdAt: '2026-12-16T10:03:00Z' },
        'community_20_content/c_remote_only': { id: 'c_remote_only', title: 'Remoto extra', body: 'R', status: 'draft', createdAt: '2026-12-16T10:04:00Z' }
    };
    const { engine, firestoreDocs } = createEngineSandbox({ initialFirestoreDocs: initialDocs });

    // Cargar primeros 4 en memoria local
    engine.contentItems = [
        initialDocs['community_20_content/c_draft'],
        initialDocs['community_20_content/c_pend'],
        initialDocs['community_20_content/c_appr'],
        initialDocs['community_20_content/c_pub']
    ];

    const removed = await engine.clearAllContent();
    assert.strictEqual(removed, 4, 'Debe devolver el conteo de piezas locales eliminadas');
    assert.strictEqual(engine.contentItems.length, 0, 'contentItems local debe quedar vacío');

    const remainingRemote = Array.from(firestoreDocs.keys()).filter(k => k.startsWith('community_20_content/'));
    assert.strictEqual(remainingRemote.length, 0, `Firestore debe quedar sin docs en community_20_content, quedan: ${remainingRemote.join(', ')}`);

    assert(engine.deletedIds.includes('c_remote_only'), 'Debe marcar también el doc remoto en deletedIds');

    // Simular recarga / reaparición de doc cacheado en syncFromFirestore
    firestoreDocs.set('community_20_content/c_draft', initialDocs['community_20_content/c_draft']);
    await engine.syncFromFirestore();
    assert.strictEqual(engine.contentItems.length, 0, 'Ninguna pieza borrada debe resucitar tras syncFromFirestore()');
});

(async () => {
    for (const t of asyncTests) {
        try {
            await t.fn();
            console.log(`✅ PASS: ${t.name}`);
            passed++;
        } catch (err) {
            console.error(`❌ FAIL: ${t.name}`);
            console.error(`   Detalle: ${err.message}`);
            failed++;
        }
    }
    console.log(`\n📊 RESUMEN QA VARIEDAD & BORRAR TODO: ${passed} PASS / ${failed} FAIL`);
    process.exit(failed > 0 ? 1 : 0);
})();
