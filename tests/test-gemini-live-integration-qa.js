/**
 * test-gemini-live-integration-qa.js
 * Suite de certificación QA para la conexión Gemini API Key en vivo:
 * - Reglas de seguridad en firestore.rules (config/* solo Staff, bloqueo de lectura pública de ai_settings).
 * - Persistencia segura en config/ai_config, cascada de modelos actuales (gemini-2.5-flash -> 2.0 -> 2.5-flash-lite),
 *   detección automática en fetchLiveAppPulse y refresco inmediato de diagnóstico al guardar/desconectar.
 * - Tester en vivo (testGeminiConnection) con manejo de fallback 404, clave inválida 400 y cuota 429.
 * - UI en admin-community-somos20.js y cascada unificada en auto-blog-engine.js.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

console.log('========================================================================');
console.log('🤖 QA TEST SUITE: CONEXIÓN GEMINI API KEY EN VIVO (COMMUNITY SOMOS 2.0)');
console.log('========================================================================\n');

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

const rootDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8');

// =========================================================================
// 1. VERIFICACIONES ESTÁTICAS DE INTEGRACIÓN Y SEGURIDAD
// =========================================================================

runTest('firestore.rules protege config/{configId} y bloquea lectura pública de ai_settings', () => {
    const rules = read('firestore.rules');
    assert(rules.includes('match /config/{configId}'), 'Falta regla explícita match /config/{configId}');
    assert(rules.includes("allow read: if configId != 'ai_settings' || isStaff();"), 'Falta restricción de lectura pública para ai_settings');
});

runTest('CommunitySomos20Engine.js implementa cascada moderna, guardado seguro y testGeminiConnection', () => {
    const code = read('js/core/CommunitySomos20Engine.js');
    assert(code.includes("'gemini-2.5-flash'"), 'Falta gemini-2.5-flash en la cascada');
    assert(!code.includes("'gemini-1.5-flash'"), 'No debe usar el modelo obsoleto gemini-1.5-flash');
    assert(code.includes("collection('config').doc('ai_config')"), 'Debe guardar en config/ai_config');
    assert(code.includes('async testGeminiConnection('), 'Falta método testGeminiConnection');
    assert(code.includes('getGeminiModel()'), 'Falta método getGeminiModel');
});

runTest('admin-community-somos20.js incluye botón AI Studio, selector de modelo, Probar Conexión y acceso desde Diagnóstico', () => {
    const ui = read('js/modules/admin-community-somos20.js');
    assert(ui.includes('https://aistudio.google.com/apikey'), 'Falta enlace directo a Google AI Studio');
    assert(ui.includes('id="c20-gemini-key-input"'), 'Falta input c20-gemini-key-input');
    assert(ui.includes('id="c20-gemini-model-select"'), 'Falta selector c20-gemini-model-select');
    assert(ui.includes('window.Community20UI.testGeminiKey()'), 'Falta botón Probar Conexión');
    assert(ui.includes('window.Community20UI.openGeminiSetup()'), 'Falta botón Conectar Gemini API Key ahora en Diagnóstico');
    assert(ui.includes('window.Community20UI.clearGeminiKey()'), 'Falta botón Desconectar');
});

runTest('auto-blog-engine.js y admin.html actualizados con cascada unificada y cache-bust', () => {
    const blog = read('js/modules/auto-blog-engine.js');
    const adminHtml = read('admin.html');
    assert(blog.includes("'gemini-2.5-flash'") && blog.includes("'gemini-2.0-flash'"), 'Falta cascada de modelos en auto-blog-engine.js');
    assert(adminHtml.includes('C20_V16_GEMINI'), 'Falta cache-bust en admin.html para CommunitySomos20');
    assert(adminHtml.includes('1003_GEMINI_CASCADE'), 'Falta cache-bust en admin.html para auto-blog-engine');
});

// =========================================================================
// 2. TESTS DE EJECUCIÓN EN SANDBOX (CommunitySomos20Engine)
// =========================================================================

function createEngineSandbox({ initialFirestoreDocs = {}, fetchImpl = null } = {}) {
    const localMap = new Map();
    const firestoreDocs = new Map(Object.entries(initialFirestoreDocs));

    const makeDocRef = (col, docId) => {
        const key = `${col}/${docId}`;
        return {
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
            }
        };
    };

    const dbMock = {
        collection: (col) => ({
            doc: (docId) => makeDocRef(col, docId),
            get: async () => ({ docs: [] })
        })
    };

    const sandbox = {
        console,
        Date,
        Math,
        Array,
        Set,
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
        fetch: fetchImpl || (async () => ({ ok: false, status: 500, json: async () => ({}) })),
        db: dbMock,
        firebase: {
            auth: () => ({ currentUser: { uid: 'admin_1' } })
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
        localMap,
        sandbox
    };
}

runAsyncTest('saveGeminiApiKey guarda en config/ai_config, limpia ai_settings y elimina rec_gemini_key al instante', async () => {
    const { engine, firestoreDocs } = createEngineSandbox();

    await engine.fetchLiveAppPulse();
    assert(engine.diagnosis.recommendations.some(r => r.id === 'rec_gemini_key'), 'Sin clave debe mostrar rec_gemini_key');

    // Simular clave legada escrita previamente en system_config/ai_settings
    firestoreDocs.set('system_config/ai_settings', { gemini_api_key: 'OLD_PUBLIC_KEY' });

    await engine.saveGeminiApiKey('AIzaSyTestKey123456', 'gemini-2.5-flash');

    const secDoc = firestoreDocs.get('config/ai_config');
    assert(secDoc && secDoc.gemini_api_key === 'AIzaSyTestKey123456', 'Debe persistir la API key en config/ai_config');
    assert.strictEqual(secDoc.gemini_model, 'gemini-2.5-flash');

    const legacyDoc = firestoreDocs.get('system_config/ai_settings');
    assert.strictEqual(legacyDoc.gemini_api_key, '', 'Debe limpiar la clave legada en system_config/ai_settings');
    assert.strictEqual(engine.livePulse.hasGeminiKey, true);
    assert(!engine.diagnosis.recommendations.some(r => r.id === 'rec_gemini_key'), 'Al guardar clave debe desaparecer rec_gemini_key al instante');
});

runAsyncTest('fetchLiveAppPulse detecta API Key alojada en Firestore config/ai_config aunque localStorage esté vacío', async () => {
    const { engine, localMap } = createEngineSandbox({
        initialFirestoreDocs: {
            'config/ai_config': { gemini_api_key: 'AIzaSyCloudKey999', gemini_model: 'gemini-2.0-flash' }
        }
    });

    assert.strictEqual(localMap.get('somospadel_gemini_api_key'), undefined);
    const pulse = await engine.fetchLiveAppPulse();
    assert.strictEqual(pulse.hasGeminiKey, true, 'fetchLiveAppPulse debe detectar la clave desde Firestore');
    assert.strictEqual(localMap.get('somospadel_gemini_api_key'), 'AIzaSyCloudKey999');
    assert(!engine.diagnosis.recommendations.some(r => r.id === 'rec_gemini_key'), 'No debe recomendar conectar key si ya existe en Firestore');
});

runAsyncTest('testGeminiConnection hace fallback de 404 a 200 y detiene cascada con pista clara en 400 y 429', async () => {
    const calls = [];
    const { engine } = createEngineSandbox({
        fetchImpl: async (url) => {
            calls.push(url);
            if (url.includes('gemini-2.5-flash:')) {
                return { ok: false, status: 404, json: async () => ({ error: { message: 'Model not found' } }) };
            }
            if (url.includes('gemini-2.0-flash:')) {
                return {
                    ok: true,
                    status: 200,
                    json: async () => ({
                        candidates: [{ content: { parts: [{ text: 'OK SOMOSPADEL' }] } }]
                    })
                };
            }
            return { ok: false, status: 500, json: async () => ({}) };
        }
    });

    const okRes = await engine.testGeminiConnection('AIzaSyValidTestKey', 'auto');
    assert.strictEqual(okRes.ok, true);
    assert.strictEqual(okRes.model, 'gemini-2.0-flash');
    assert.strictEqual(okRes.reply, 'OK SOMOSPADEL');
    assert.strictEqual(calls.length, 2, 'Debe hacer fallback del modelo 404 al siguiente modelo');

    // Caso 400 (API Key inválida -> corte inmediato en el primer intento)
    const badCalls = [];
    const { engine: badEngine } = createEngineSandbox({
        fetchImpl: async (url) => {
            badCalls.push(url);
            return {
                ok: false,
                status: 400,
                json: async () => ({ error: { message: 'API key not valid. Please pass a valid API key.' } })
            };
        }
    });
    const badRes = await badEngine.testGeminiConnection('AIzaSyBroken', 'auto');
    assert.strictEqual(badRes.ok, false);
    assert.strictEqual(badRes.status, 400);
    assert.strictEqual(badCalls.length, 1, 'Ante API key inválida (400) debe detener la cascada al instante');
    assert(badRes.hint.includes('Google AI Studio'), 'Debe mostrar pista clara en español');

    // Caso 429 (Cuota)
    const { engine: quotaEngine } = createEngineSandbox({
        fetchImpl: async () => ({
            ok: false,
            status: 429,
            json: async () => ({ error: { message: 'Quota exceeded' } })
        })
    });
    const quotaRes = await quotaEngine.testGeminiConnection('AIzaSyQuota', 'auto');
    assert.strictEqual(quotaRes.ok, false);
    assert.strictEqual(quotaRes.status, 429);
    assert(quotaRes.hint.toLowerCase().includes('cuota'));
});

runAsyncTest('_callGemini devuelve texto generado y registra lastGeminiMeta correctamente', async () => {
    const { engine } = createEngineSandbox({
        initialFirestoreDocs: {
            'config/ai_config': { gemini_api_key: 'AIzaSyLiveGenKey', gemini_model: 'gemini-2.5-flash' }
        },
        fetchImpl: async () => ({
            ok: true,
            status: 200,
            json: async () => ({
                candidates: [{ content: { parts: [{ text: '🎾 ¡Gran americana este sábado en SomosPadel!' }] } }]
            })
        })
    });

    const text = await engine._callGemini('Redacta un post');
    assert.strictEqual(text, '🎾 ¡Gran americana este sábado en SomosPadel!');
    assert.strictEqual(engine.lastGeminiMeta.ok, true);
    assert.strictEqual(engine.lastGeminiMeta.model, 'gemini-2.5-flash');
});

(async () => {
    for (const item of asyncTests) {
        try {
            await item.fn();
            console.log(`✅ PASS: ${item.name}`);
            passed++;
        } catch (err) {
            console.error(`❌ FAIL: ${item.name}`);
            console.error(`   Detalle: ${err.message}`);
            failed++;
        }
    }

    console.log('\n========================================================================');
    console.log(`📊 RESUMEN QA GEMINI LIVE: ${passed} PASS / ${failed} FAIL`);
    console.log('========================================================================');
    process.exit(failed > 0 ? 1 : 0);
})();
