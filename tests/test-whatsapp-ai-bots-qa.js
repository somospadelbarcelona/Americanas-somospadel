/**
 * test-whatsapp-ai-bots-qa.js
 * Suite QA completa para SOMOS PÁDEL | WHATSAPP AI AUTOMATION (integrado en Community Somos 2.0):
 * 1. Presencia del número oficial +34 694 58 48 26 y Modo Pruebas Sandbox (liveSendingEnabled: false, coste 0 €).
 * 2. Los 4 Agentes Oficiales (Atención, Torneos, Captación, Comunidad) + creación de nuevos agentes.
 * 3. Identificación real de jugadores en Firestore, lectura de plazas/partidos reales y cero invención de datos.
 * 4. 3 Modos de funcionamiento (Manual, Supervisado, Automático) e interruptores IA global e individual.
 * 5. Seguridad RGPD (BAJA/STOP inmediato + bloqueo en Campañas IA), anti-duplicados, límites anti-spam y protección de claves Meta en servidor.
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

function createWhatsAppSandbox({ firestoreData = {} } = {}) {
    const localMap = new Map();
    const docsMap = new Map(Object.entries(firestoreData));

    const getColDocs = (col) => {
        const prefix = `${col}/`;
        const out = [];
        for (const [k, v] of docsMap.entries()) {
            if (k.startsWith(prefix)) {
                out.push({
                    id: k.slice(prefix.length),
                    data: () => JSON.parse(JSON.stringify(v))
                });
            }
        }
        return out;
    };

    const makeDoc = (col, id) => {
        const key = `${col}/${id}`;
        return {
            id,
            get: async () => ({
                exists: docsMap.has(key),
                id,
                data: () => (docsMap.has(key) ? JSON.parse(JSON.stringify(docsMap.get(key))) : undefined)
            }),
            set: async (payload, opts = {}) => {
                const prev = docsMap.get(key) || {};
                docsMap.set(key, opts.merge ? { ...prev, ...payload } : { ...payload });
            }
        };
    };

    const dbMock = {
        collection: (col) => ({
            doc: (id) => makeDoc(col, id || `doc_${Date.now()}`),
            limit: () => ({ get: async () => ({ docs: getColDocs(col) }) }),
            get: async () => ({ docs: getColDocs(col) })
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
        decodeURIComponent,
        setTimeout,
        clearTimeout,
        localStorage: {
            getItem: (k) => (localMap.has(k) ? localMap.get(k) : null),
            setItem: (k, v) => localMap.set(k, String(v)),
            removeItem: (k) => localMap.delete(k)
        },
        fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }),
        window: null
    };

    sandbox.window = {
        db: dbMock,
        localStorage: sandbox.localStorage,
        fetch: sandbox.fetch,
        firebase: {
            auth: () => ({ currentUser: { uid: 'super_admin_alex' } })
        }
    };

    vm.createContext(sandbox);
    vm.runInContext(read('js/core/WhatsAppBotsEngine.js'), sandbox);
    return {
        engine: sandbox.window.WhatsAppBots,
        docsMap,
        localMap
    };
}

// =========================================================================
// 1. INTEGRACIÓN ESTÁTICA Y SEGURIDAD ARQUITECTÓNICA
// =========================================================================
runTest('Community Somos 2.0 y admin.js integran WhatsApp IA Bots sin romper rutas existentes', () => {
    const adminJs = read('js/admin.js');
    const c20Ui = read('js/modules/admin-community-somos20.js');
    const waUi = read('js/modules/admin-whatsapp-bots.js');

    assert(adminJs.includes('js/core/WhatsAppBotsEngine.js'), 'admin.js debe cargar WhatsAppBotsEngine.js en community_20');
    assert(adminJs.includes('js/modules/admin-whatsapp-bots.js'), 'admin.js debe cargar admin-whatsapp-bots.js en community_20');
    assert(c20Ui.includes("setTab('whatsapp_bots')"), 'Community Somos 2.0 debe incluir la pestaña whatsapp_bots');
    assert(waUi.includes('spwa-web-grid'), 'admin-whatsapp-bots.js debe renderizar el panel 3 columnas estilo WhatsApp Web');
});

runTest('Seguridad servidor: Cloud Functions y firestore.rules protegen credenciales Meta y colecciones WhatsApp', () => {
    const rules = read('firestore.rules');
    const fnCode = read('functions/index.js');

    assert(rules.includes('match /auth_credentials/{docId}') && rules.includes('allow read, write: if false;'), 'auth_credentials debe ser inaccesible desde cliente');
    assert(rules.includes('match /whatsapp_conversations/{convId}'), 'Falta regla whatsapp_conversations en firestore.rules');
    assert(rules.includes('match /whatsapp_campaigns/{campId}'), 'Falta regla whatsapp_campaigns en firestore.rules');
    assert(rules.includes("configId != 'whatsapp_ai_config'"), 'whatsapp_ai_config debe estar oculto al público');

    assert(fnCode.includes('exports.saveWhatsAppMetaCredentials'), 'Falta saveWhatsAppMetaCredentials en Cloud Functions');
    assert(fnCode.includes('exports.sendWhatsAppCloudMessage'), 'Falta sendWhatsAppCloudMessage en Cloud Functions');
    assert(fnCode.includes('exports.whatsappWebhook'), 'Falta whatsappWebhook oficial en Cloud Functions');
    assert(fnCode.includes('X-Hub-Signature-256'), 'El webhook debe verificar firma HMAC-SHA256');
    assert(fnCode.includes('sysCfg.liveSendingEnabled !== true'), 'El servidor debe bloquear envíos reales mientras liveSendingEnabled sea false');
});

// =========================================================================
// 2. SIMULACIONES FUNCIONALES DEL MOTOR IA CON DATOS REALES DE SOMOS PÁDEL
// =========================================================================
runAsyncTest('Configuración inicial usa el número +34 694 58 48 26, modo Sandbox €0 y los 4 Agentes Oficiales', async () => {
    const { engine } = createWhatsAppSandbox();
    assert.strictEqual(engine.config.businessPhone, '+34 694 58 48 26');
    assert.strictEqual(engine.config.businessPhoneDigits, '34694584826');
    assert.strictEqual(engine.config.liveSendingEnabled, false, 'Envíos reales deben venir desactivados por defecto');
    assert.strictEqual(engine.config.environmentMode, 'sandbox');

    const agents = engine.getAgents();
    assert.strictEqual(agents.length, 4, 'Deben existir los 4 agentes oficiales iniciales');
    const ids = agents.map(a => a.id);
    assert.deepStrictEqual(ids, ['wa_atencion', 'wa_torneos', 'wa_captacion', 'wa_comunidad']);

    // Crear un 5º agente personalizado
    await engine.saveAgent({
        name: 'Agente 5 · Ligas Nocturnas',
        shortName: 'Ligas',
        emoji: '🌙',
        role: 'Consultas de ligas por equipos',
        autoTriggers: 'liga, equipos',
        systemPrompt: 'Asistente virtual de ligas de Somos Pádel.'
    });
    assert.strictEqual(engine.getAgents().length, 5, 'Debe permitir crear nuevos agentes desde IA Bots');
});

runAsyncTest('Conexión Firestore: identifica jugador registrado, consulta plazas reales y estadísticas reales sin inventar', async () => {
    const { engine } = createWhatsAppSandbox({
        firestoreData: {
            'players/p_miguel': {
                name: 'Miguel Torres',
                phone: '688 11 22 33',
                level: '3.75',
                ranking_points: 1420,
                whatsappConsent: true
            },
            'americanas/am_viernes': {
                name: 'Americana Nocturna El Prat',
                status: 'open',
                date: '2026-12-20',
                time: '19:30',
                location: 'Barcelona Pádel El Prat',
                level: '3.5 - 4.25',
                max_courts: 4,
                price_members: 14,
                players: ['p_miguel', 'p_2', 'p_3', 'p_4', 'p_5', 'p_6', 'p_7', 'p_8', 'p_9', 'p_10', 'p_11', 'p_12', 'p_13']
            },
            'matches/m_1': { status: 'finished', players: ['p_miguel', 'p_2', 'p_3', 'p_4'] },
            'matches/m_2': { status: 'finished', players: ['p_miguel', 'p_5', 'p_6', 'p_7'] }
        }
    });

    await engine.syncSomosPadelData(true);
    assert.strictEqual(engine.appData.players.length, 1);
    assert.strictEqual(engine.appData.openAmericanas.length, 1);
    assert.strictEqual(engine.appData.openAmericanas[0].free, 3, '16 plazas (4 pistas) - 13 inscritos = 3 plazas libres reales');

    // En modo automático, Miguel pregunta por americanas y plazas -> Agente Torneos responde con las 3 plazas reales
    await engine.updateConfig({ operationMode: 'automatic' });
    const res1 = await engine.receiveInboundMessage({
        phone: '+34 688 11 22 33',
        text: 'Hola! ¿Qué americanas tenéis abiertas y cuántas plazas libres quedan?',
        isSimulated: true
    });

    assert.strictEqual(res1.action, 'auto_replied');
    assert.strictEqual(res1.conversation.playerId, 'p_miguel', 'Debe identificar automáticamente a Miguel Torres por su teléfono');
    assert.strictEqual(res1.conversation.assignedAgentId, 'wa_torneos', 'Debe enrutar al Agente 2: Torneos');
    const lastReply1 = res1.conversation.messages[res1.conversation.messages.length - 1].text;
    assert(lastReply1.includes('Americana Nocturna El Prat'), 'Debe mencionar el evento real de Firestore');
    assert(lastReply1.includes('3 plazas libres'), 'Debe indicar exactamente las 3 plazas libres reales');

    // Miguel pregunta por sus estadísticas -> Agente Comunidad consulta sus 2 partidos y 1420 puntos reales
    const res2 = await engine.receiveInboundMessage({
        phone: '688112233',
        text: '¿Cuántos partidos y puntos ELO llevo registrados en mi ficha?',
        isSimulated: true
    });
    assert.strictEqual(res2.conversation.assignedAgentId, 'wa_comunidad', 'Debe enrutar al Agente 4: Comunidad');
    const lastReply2 = res2.conversation.messages[res2.conversation.messages.length - 1].text;
    assert(lastReply2.includes('3.75') && lastReply2.includes('1420') && lastReply2.includes('2'), 'Debe responder con nivel 3.75, 2 partidos y 1420 puntos reales');
});

runAsyncTest('Modos Manual y Supervisado + Escalado Humano + Interruptor IA por conversación', async () => {
    const { engine } = createWhatsAppSandbox();

    // 1. Modo Manual: prepara borrador y NO envía automáticamente
    await engine.updateConfig({ operationMode: 'manual' });
    const rManual = await engine.receiveInboundMessage({
        phone: '+34 699 00 11 22',
        contactName: 'Sonia BCN',
        text: 'Hola! Soy nueva, ¿cómo funciona Somos Pádel?',
        isSimulated: true
    });
    assert.strictEqual(rManual.action, 'draft_prepared');
    assert(rManual.conversation.pendingSuggestion && rManual.conversation.awaitingApproval);

    // Admin aprueba el borrador
    const sentMsg = await engine.approveSuggestion(rManual.conversation.id);
    assert(sentMsg && sentMsg.direction === 'outbound');
    assert.strictEqual(rManual.conversation.pendingSuggestion, null);

    // 2. Modo Supervisado: petición de hablar con Alex / problema genera borrador pendiente de aprobación y marca needsHuman
    await engine.updateConfig({ operationMode: 'supervised' });
    const rSup = await engine.receiveInboundMessage({
        phone: '+34 699 00 11 22',
        text: 'Tuve un problema en el pago y quiero hablar con Alex por favor',
        isSimulated: true
    });
    assert.strictEqual(rSup.action, 'draft_prepared');
    assert.strictEqual(rSup.conversation.needsHuman, true, 'Debe detectar necesidad de ayuda humana');

    // 3. Interruptor IA individual DESACTIVADO en esta conversación
    engine.toggleConversationAi(rSup.conversation.id, false);
    const rPaused = await engine.receiveInboundMessage({
        phone: '+34 699 00 11 22',
        text: '¿Hay americanas mañana?',
        isSimulated: true
    });
    assert.strictEqual(rPaused.action, 'ai_paused', 'Con IA desactivada en el chat no debe generar respuesta automática');
});

runAsyncTest('Seguridad: Anti-duplicados, Baja RGPD inmediata y exclusión estricta en Campañas IA', async () => {
    const { engine } = createWhatsAppSandbox({
        firestoreData: {
            'players/p_1': { name: 'Jugador Uno', phone: '611222333', level: '3.5', whatsappConsent: true },
            'players/p_2': { name: 'Jugador Dos', phone: '611222444', level: '3.5', whatsappConsent: true },
            'players/p_sin_permiso': { name: 'Jugador Sin Permiso', phone: '611222555', level: '3.5', whatsappConsent: false }
        }
    });
    await engine.syncSomosPadelData(true);
    await engine.updateConfig({ operationMode: 'automatic' });

    // Anti-duplicados con el mismo messageId
    const first = await engine.receiveInboundMessage({
        phone: '611222333',
        text: 'Hola equipo',
        messageId: 'wamid_test_dup_001',
        isSimulated: true
    });
    assert.strictEqual(first.action, 'auto_replied');
    const second = await engine.receiveInboundMessage({
        phone: '611222333',
        text: 'Hola equipo',
        messageId: 'wamid_test_dup_001',
        isSimulated: true
    });
    assert.strictEqual(second.deduplicated, true, 'Debe bloquear mensajes duplicados');

    // Jugador Dos envía "BAJA" -> Revocación RGPD inmediata
    const optOutRes = await engine.receiveInboundMessage({
        phone: '611222444',
        text: 'BAJA',
        isSimulated: true
    });
    assert.strictEqual(optOutRes.action, 'auto_replied_gdpr');
    assert.strictEqual(engine.consents['34611222444'].status, 'revoked');

    // Campaña IA: solo debe incluir a Jugador Uno (ni a Jugador Dos dado de baja, ni a Jugador Sin Permiso)
    const eligible = engine.getCampaignAudience({ onlyWithConsent: true });
    assert.strictEqual(eligible.length, 1, 'Solo 1 jugador tiene consentimiento RGPD activo');
    assert.strictEqual(eligible[0].name, 'Jugador Uno');

    const camp = await engine.createOrRunCampaign({
        name: 'Campaña Test RGPD',
        templateId: 'tpl_nuevas_actividades_v1',
        executeNowInSandbox: true
    });
    assert.strictEqual(camp.recipientCount, 1);
    assert.strictEqual(camp.actualCostIncurredEur, 0, 'El coste en Sandbox debe ser estrictamente 0 €');
});

runAsyncTest('Buscador Real searchAllAppPlayers busca sobre >200 jugadores sin corte de 60, sin tildes y descarta móviles ficticios 000000002', async () => {
    const fsDocs = {
        'players/p_vicenc': { name: 'Vicenç López Aguilar', phone: '+34 607 16 93 80', level: '3.46', ranking_points: 1310 },
        'players/p_cristina': { name: 'Cristina Ventura', phone: '622 42 78 03', level: '2', ranking_points: 980 },
        'players/p_fake_phone': { name: 'J2-CEM DANIEL', phone: '000000002', level: '3.5', ranking_points: 1000 }
    };
    for (let i = 1; i <= 210; i++) {
        const suffix = String(100000 + i).slice(-6);
        fsDocs[`players/p_extra_${i}`] = {
            name: `Jugador Real ${i}`,
            phone: `655${suffix}`,
            level: '3.5',
            ranking_points: 1000 + i
        };
    }

    const { engine } = createWhatsAppSandbox({ firestoreData: fsDocs });
    await engine.syncSomosPadelData(true);

    assert.strictEqual(engine.appData.players.length, 213, 'Debe cargar los 213 jugadores reales sin truncar a 60');

    // El placeholder 000000002 debe marcarse sin móvil válido (no +000000002)
    const fakePl = engine.appData.playersById.get('p_fake_phone');
    assert.strictEqual(fakePl.hasValidPhone, false, '000000002 no debe tratarse como móvil real de WhatsApp');
    assert.strictEqual(fakePl.phoneDigits, '');

    // Búsqueda sin tildes ni cedilla ("vicenc lopez") debe encontrar a Vicenç López Aguilar aunque esté más allá de los primeros 60
    const resVicenc = engine.searchAllAppPlayers('vicenc lopez', { onlyWithValidPhone: true });
    assert.strictEqual(resVicenc.totalMatches, 1);
    assert.strictEqual(resVicenc.items[0].id, 'p_vicenc');
    assert.strictEqual(resVicenc.items[0].phoneDisplay, '+34 607 16 93 80');

    // Búsqueda por fragmento de teléfono ("622427") debe encontrar a Cristina Ventura
    const resPhone = engine.searchAllAppPlayers('622 42', { onlyWithValidPhone: true });
    assert(resPhone.items.some(p => p.id === 'p_cristina'), 'Debe encontrar a Cristina Ventura buscando por su teléfono');

    // Abrir conversación real con Cristina Ventura y generar enlace directo WhatsApp Real
    const conv = engine.openRealPlayerConversation('p_cristina');
    assert.strictEqual(conv.playerId, 'p_cristina');
    assert.strictEqual(conv.phoneDigits, '34622427803');
    const waUrl = engine.buildDirectWhatsAppUrl(conv.phoneDigits, '¡Hola Cristina!');
    assert(waUrl.startsWith('https://wa.me/34622427803?text='), `URL WhatsApp real inesperada: ${waUrl}`);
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
    console.log(`\n📊 RESUMEN QA WHATSAPP AI AUTOMATION: ${passed} PASS / ${failed} FAIL`);
    process.exit(failed > 0 ? 1 : 0);
})();
