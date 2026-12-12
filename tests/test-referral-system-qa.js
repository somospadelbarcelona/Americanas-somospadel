/**
 * test-referral-system-qa.js
 * Suite de certificación QA para el sistema "Trae a un amigo" (Referidos WhatsApp -> App):
 * - Cableado completo en index.html, AuthController, AuthService, PlayerView, DashboardView, LevelService, RankingController y Cloud Functions.
 * - Tests unitarios de ejecución real de ReferralService (captura ?ref=UID, sanitización, enlace somospadel.eu/?ref=UID, WhatsApp,
 *   anti-autoreferido, recompensa transaccional +25 pts sin duplicados y contador de invitados).
 * - Verificación de que no queda lógica ni UI de cupón -10% en tienda en el flujo "Trae a un amigo".
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');

console.log('========================================================================');
console.log('🎁 QA TEST SUITE: SISTEMA "TRAE A UN AMIGO" (REFERIDOS SOMOSPADEL)');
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
// 1. VERIFICACIONES ESTÁTICAS DE INTEGRACIÓN
// =========================================================================

runTest('ReferralService.js existe y index.html lo carga junto al banner de bienvenida', () => {
    assert(fs.existsSync(path.join(rootDir, 'js/modules/common/ReferralService.js')), 'Falta ReferralService.js');
    const html = read('index.html');
    assert(html.includes('js/modules/common/ReferralService.js'), 'Falta script ReferralService.js en index.html');
    assert(html.includes('id="referral-welcome-banner"'), 'Falta banner referral-welcome-banner en index.html');
});

runTest('AuthController.js captura ?ref, abre registro si procede y guarda referredBy al registrar', () => {
    const code = read('js/modules/auth/AuthController.js');
    assert(code.includes('ReferralService.captureFromUrl'), 'Falta captureFromUrl en AuthController');
    assert(code.includes('ReferralService.getPendingReferral'), 'Falta getPendingReferral en AuthController');
    assert(code.includes('registerPayload.referredBy'), 'Falta asignación de referredBy en payload de registro');
    assert(code.includes('ReferralService.clearPendingReferral'), 'Falta limpieza de pending referral tras registro');
    assert(code.includes("toggleAuthMode('register')"), 'Falta apertura automática de modo registro cuando llega con ?ref');
});

runTest('AuthService.js guarda perfil en players/{uid} e incluye referredBy en ambos flujos', () => {
    const code = read('js/core/AuthService.js');
    assert(code.includes('id: user.uid'), 'Falta id: user.uid en AuthService.register');
    assert(code.includes('referredBy: validRef'), 'Falta referredBy en flujo Firebase Auth');
    assert(code.includes('referredBy: validFallbackRef'), 'Falta referredBy en flujo fallback local');
    assert(code.includes('referralRewardGranted: false'), 'Falta referralRewardGranted: false al registrarse');
});

runTest('PlayerView y Americanas (EventsController_V6) montan Trae a un amigo (sin Inicio, Entrenos ni Ranking); SmartTicker WOW y Journal 1 línea', () => {
    const pv = read('js/modules/players/PlayerView.js');
    const dvHotfix = read('js/modules/dashboard/DashboardView_hotfix.js');
    const dv = read('js/modules/dashboard/DashboardView.js');
    const ec = read('js/modules/americanas/EventsController_V6.js');
    const rv = read('js/modules/ranking/RankingView.js');
    const st = read('js/core/SmartTicker.js');
    const je = read('js/modules/dashboard/JournalExperience.js');

    assert(pv.includes('id="player-referral-card-root"'), 'Falta player-referral-card-root en PlayerView');
    assert(pv.includes('hydrateProfileCard'), 'Falta hydrateProfileCard en PlayerView');
    assert(pv.includes('INVITAR'), 'Falta botón INVITAR en PlayerView');

    assert(!dvHotfix.includes('dashboard-referral-card-root'), 'Trae a un amigo NO debe estar en Inicio (DashboardView_hotfix)');
    assert(!dv.includes('dashboard-referral-card-root'), 'Trae a un amigo NO debe estar en Inicio (DashboardView)');
    assert(!dvHotfix.includes('id="sp-nba-card-root"'), 'sp-nba-card-root NO debe ocupar hueco en Inicio');
    assert(dvHotfix.includes('SmartTicker.setRecommendedEvent'), 'La recomendación debe enviarse a SmartTicker');

    assert(ec.includes('id="section-referral-banner-root"') && ec.includes('!onlyMine && !onlyEntrenos'), 'El banner debe mostrarse solo en Americanas (!onlyMine && !onlyEntrenos)');
    assert(ec.includes("this.state.activeTab === 'events'"), 'hydrateSectionBanner debe ejecutarse solo en activeTab === events');

    assert(!rv.includes('ranking-referral-banner-root'), 'RankingView NO debe mostrar Trae a un amigo');

    assert(st.includes('ticker-item-wow') && st.includes('setRecommendedEvent'), 'Falta modo WOW en SmartTicker.js');
    assert(je.includes('sp-j2-ticker-oneline'), 'Falta clase de 1 línea sp-j2-ticker-oneline en JournalExperience.js');
});

runTest('LevelService.js y functions/index.js disparan recompensas al completarse 1er partido', () => {
    const ls = read('js/modules/common/LevelService.js');
    const fn = read('functions/index.js');

    assert(ls.includes('processFirstMatchReferralRewards'), 'Falta processFirstMatchReferralRewards en LevelService.js');
    const refCallIdx = ls.indexOf('processFirstMatchReferralRewards');
    const tieReturnIdx = ls.indexOf('if (scoreA === scoreB)');
    assert(refCallIdx > 0 && refCallIdx < tieReturnIdx, 'La llamada a referral rewards debe ejecutarse antes del early return por empate');

    assert(fn.includes('processFirstMatchReferralRewardsServer'), 'Falta processFirstMatchReferralRewardsServer en functions/index.js');
    assert(fn.includes('exports.onMatchFinishedUpdateStats'), 'Falta onMatchFinishedUpdateStats');
    assert(fn.includes('exports.onEntrenoMatchFinishedUpdateStats'), 'Falta onEntrenoMatchFinishedUpdateStats');
    assert(fn.includes('referral_bonus_points'), 'Falta incremento de referral_bonus_points en Cloud Functions');
    assert(!fn.includes('AMIGO10-'), 'No debe generar cupón AMIGO10- en Cloud Functions');
});

runTest('RankingController.js suma referral_bonus_points y sin cupones AMIGO10- en Referidos/Tienda', () => {
    const rc = read('js/modules/ranking/RankingController.js');
    const rs = read('js/modules/common/ReferralService.js');
    const ts = read('js/modules/tienda/TiendaService.js');
    const tc = read('js/modules/tienda/TiendaController.js');

    assert(rc.includes('referral_bonus_points'), 'Falta suma de referral_bonus_points en RankingController.js');
    assert(!rs.includes('AMIGO10-') && !rs.includes('-10%'), 'No debe haber cupón -10% en ReferralService.js');
    assert(!ts.includes('AMIGO10-'), 'No debe haber lógica AMIGO10- en TiendaService.js');
    assert(!tc.includes('AMIGO10-'), 'No debe haber lógica AMIGO10- en TiendaController.js');
});

// =========================================================================
// 2. TESTS DE EJECUCIÓN EN SANDBOX (ReferralService & TiendaService)
// =========================================================================

function createMockEnvironment(initialSearch = '', initialHash = '') {
    const localMap = new Map();
    const sessionMap = new Map();
    const openedUrls = [];
    const copiedTexts = [];

    const createStorage = (map) => ({
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: (k) => map.delete(k)
    });

    // In-memory Firestore mock supporting doc(), collection(), where(), runTransaction()
    const playersStore = new Map();
    const notificationsStore = [];

    const makeDocSnap = (id, data) => ({
        id,
        exists: data !== undefined,
        data: () => (data ? JSON.parse(JSON.stringify(data)) : undefined)
    });

    const applyUpdates = (target, updates) => {
        const next = { ...target };
        Object.keys(updates).forEach((k) => {
            const val = updates[k];
            if (val && typeof val === 'object' && val.__op === 'increment') {
                next[k] = (parseInt(next[k] || 0, 10) || 0) + val.by;
            } else if (val && typeof val === 'object' && val.__op === 'arrayUnion') {
                const prev = Array.isArray(next[k]) ? [...next[k]] : [];
                prev.push(val.item);
                next[k] = prev;
            } else if (val && typeof val === 'object' && val.__op === 'serverTimestamp') {
                next[k] = 'SERVER_TS';
            } else {
                next[k] = val;
            }
        });
        return next;
    };

    const makePlayerDocRef = (id) => ({
        id,
        get: async () => makeDocSnap(id, playersStore.get(id)),
        update: async (updates) => {
            if (!playersStore.has(id)) throw new Error('Not found: ' + id);
            playersStore.set(id, applyUpdates(playersStore.get(id), updates));
        },
        collection: (sub) => ({
            add: async (payload) => {
                notificationsStore.push({ playerId: id, sub, payload });
                return { id: 'notif_' + notificationsStore.length };
            }
        })
    });

    const dbMock = {
        collection: (name) => {
            if (name !== 'players') throw new Error('Unexpected collection: ' + name);
            return {
                doc: (id) => makePlayerDocRef(id),
                where: (field, op, val) => ({
                    limit: () => ({
                        get: async () => {
                            const matches = [];
                            for (const [id, data] of playersStore.entries()) {
                                if (op === '==' && data[field] === val) matches.push({ id, ref: makePlayerDocRef(id), data: () => data });
                            }
                            return { empty: matches.length === 0, docs: matches.slice(0, 1) };
                        }
                    }),
                    get: async () => {
                        const matches = [];
                        for (const [id, data] of playersStore.entries()) {
                            if (op === '==' && data[field] === val) matches.push({ id, ref: makePlayerDocRef(id), data: () => data });
                            if (op === 'in' && Array.isArray(val) && val.includes(data[field])) matches.push({ id, ref: makePlayerDocRef(id), data: () => data });
                        }
                        return { empty: matches.length === 0, docs: matches };
                    }
                })
            };
        },
        runTransaction: async (fn) => {
            const pendingUpdates = [];
            const tx = {
                get: async (ref) => ref.get(),
                update: (ref, updates) => pendingUpdates.push({ ref, updates })
            };
            const res = await fn(tx);
            for (const item of pendingUpdates) {
                await item.ref.update(item.updates);
            }
            return res;
        }
    };

    const storeState = { currentUser: null };
    const sandbox = {
        console,
        URLSearchParams,
        encodeURIComponent,
        decodeURIComponent,
        Date,
        Math,
        Array,
        Set,
        Object,
        String,
        Number,
        JSON,
        Promise,
        setTimeout,
        clearTimeout,
        localStorage: createStorage(localMap),
        sessionStorage: createStorage(sessionMap),
        navigator: {
            clipboard: {
                writeText: async (txt) => { copiedTexts.push(txt); }
            }
        },
        document: {
            getElementById: () => null
        },
        firebase: {
            firestore: Object.assign(() => dbMock, {
                FieldValue: {
                    increment: (by) => ({ __op: 'increment', by }),
                    arrayUnion: (item) => ({ __op: 'arrayUnion', item }),
                    serverTimestamp: () => ({ __op: 'serverTimestamp' })
                }
            })
        },
        db: dbMock,
        Store: {
            getState: (k) => storeState[k] || null,
            setState: (k, v) => { storeState[k] = v; }
        },
        NotificationService: {
            showInAppToast: () => {},
            showToast: () => {}
        },
        window: null
    };

    sandbox.window = {
        location: {
            search: initialSearch,
            hash: initialHash,
            href: `https://somospadel.eu/${initialSearch}${initialHash}`
        },
        open: (url, target) => openedUrls.push({ url, target }),
        Store: sandbox.Store,
        db: dbMock,
        firebase: sandbox.firebase,
        NotificationService: sandbox.NotificationService
    };
    sandbox.self = sandbox.window;

    vm.createContext(sandbox);
    vm.runInContext(read('js/modules/common/ReferralService.js'), sandbox);
    sandbox.ReferralService = sandbox.window.ReferralService;

    return {
        sandbox,
        ReferralService: sandbox.window.ReferralService,
        playersStore,
        notificationsStore,
        openedUrls,
        copiedTexts,
        storeState
    };
}

runTest('Captura y sanitización de ?ref=UID desde search y hash', () => {
    const env1 = createMockEnvironment('?ref=user_Padrino_01<script>');
    assert.strictEqual(env1.ReferralService.getPendingReferral(), 'user_Padrino_01script');

    const env2 = createMockEnvironment('', '#register?ref=uid_Hash_99');
    assert.strictEqual(env2.ReferralService.getPendingReferral(), 'uid_Hash_99');

    env2.ReferralService.clearPendingReferral();
    env2.sandbox.window.location.search = '';
    env2.sandbox.window.location.hash = '';
    assert.strictEqual(env2.ReferralService.getPendingReferral(), null);
});

runTest('Generación de enlace somospadel.eu/?ref=UID y apertura de WhatsApp', () => {
    const env = createMockEnvironment();
    const user = { id: 'uidPadrino77', name: 'Carlos Pérez' };
    const url = env.ReferralService.getInviteUrl(user);
    assert.strictEqual(url, 'https://somospadel.eu/?ref=uidPadrino77');

    const waUrl = env.ReferralService.shareViaWhatsApp(user);
    assert(waUrl.startsWith('https://api.whatsapp.com/send?text='), 'URL de WhatsApp inválida');
    assert(decodeURIComponent(waUrl).includes('https://somospadel.eu/?ref=uidPadrino77'), 'El mensaje de WhatsApp debe incluir el enlace personal');
    assert.strictEqual(env.openedUrls.length, 1);
});

runAsyncTest('Recompensa transaccional al 1er partido (+25 pts ranking, notificación e idempotencia)', async () => {
    const env = createMockEnvironment();
    env.playersStore.set('padrino1', {
        id: 'padrino1',
        uid: 'padrino1',
        name: 'Laura Gómez',
        referral_bonus_points: 0,
        ranking_points: 100,
        referrals_rewarded_count: 0,
        referral_rewards: []
    });
    env.playersStore.set('amigo1', {
        id: 'amigo1',
        uid: 'amigo1',
        name: 'Pedro Nuevo',
        referredBy: 'padrino1',
        referralRewardGranted: false,
        status: 'active'
    });
    env.playersStore.set('selfRef', {
        id: 'selfRef',
        uid: 'selfRef',
        name: 'Auto Referido',
        referredBy: 'selfRef',
        referralRewardGranted: false,
        status: 'active'
    });

    const match = {
        id: 'match_1001',
        status: 'finished',
        team_a_ids: ['amigo1', 'selfRef'],
        team_b_ids: ['other1', 'other2'],
        score_a: 6,
        score_b: 6
    };

    const granted1 = await env.ReferralService.processFirstMatchReferralRewards(match, 'matches');
    assert.strictEqual(granted1.length, 1, 'Debe premiar exactamente 1 referido válido (ignorando auto-referido)');
    assert.strictEqual(granted1[0].referrerId, 'padrino1');

    const padrinoAfter = env.playersStore.get('padrino1');
    assert.strictEqual(padrinoAfter.referral_bonus_points, 25);
    assert.strictEqual(padrinoAfter.ranking_points, 125);
    assert.strictEqual(padrinoAfter.referrals_rewarded_count, 1);
    assert.strictEqual(padrinoAfter.referral_rewards.length, 1);
    assert.strictEqual(padrinoAfter.referral_rewards[0].couponCode, undefined, 'No debe generar couponCode');
    assert.strictEqual(env.playersStore.get('amigo1').referralRewardGranted, true);
    assert.strictEqual(env.notificationsStore.length, 1);
    assert(!env.notificationsStore[0].payload.body.includes('cupón'), 'La notificación no debe mencionar cupón');

    // Repetir el mismo partido (simula re-ejecución cliente + server): NO debe duplicar puntos
    const granted2 = await env.ReferralService.processFirstMatchReferralRewards(match, 'matches');
    assert.strictEqual(granted2.length, 0, 'Idempotencia fallida: no debe volver a premiar');
    assert.strictEqual(env.playersStore.get('padrino1').referral_bonus_points, 25);
    assert.strictEqual(env.playersStore.get('padrino1').referral_rewards.length, 1);

    // Comprobar getReferralStats y renderizado de tarjetas
    const stats = await env.ReferralService.getReferralStats(padrinoAfter, { forceRefresh: true });
    assert.strictEqual(stats.totalInvited, 1);
    assert.strictEqual(stats.completedFirstMatch, 1);
    assert.strictEqual(stats.bonusPoints, 25);

    const profileHtml = env.ReferralService.renderProfileCard(padrinoAfter, stats);
    assert(profileHtml.includes('Invitar amigo por WhatsApp'));
    assert(profileHtml.includes('Pedro Nuevo'));
    assert(!profileHtml.includes('CUPÓN -10%') && !profileHtml.includes('Usar en Tienda'), 'No debe renderizar cupón -10% en tienda');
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
    console.log(`📊 RESUMEN QA REFERIDOS: ${passed} PASS / ${failed} FAIL`);
    console.log('========================================================================');
    process.exit(failed > 0 ? 1 : 0);
})();
