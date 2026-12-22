/**
 * Firebase Cloud Functions - SomosPadel PRO Secure Logic
 * Purpose: Secure Level Recalculation & Matchmaking in the Cloud.
 * To Deploy: Run 'firebase deploy --only functions'
 */

const functions = require('firebase-functions');
const admin = require('firebase-admin');
const crypto = require('crypto');
admin.initializeApp();

const db = admin.firestore();
const { JOURNAL_CATALOG, JOURNAL_DAILY_ARTICLES } = require('./journalCatalog');

// Roles oficiales con facultades de gestión y administración (Staff)
const STAFF_ROLES = [
    'admin',
    'super_admin',
    'superadmin',
    'admin_player',
    'organizador',
    'organizer',
    'organizador_bcn',
    'organizer_bcn',
    'marketing_tienda',
    'staff_arbitro'
];

const ADMIN_PANEL_ROLES = [
    'super_admin',
    'superadmin',
    'admin',
    'admin_player',
    'captain',
    'capitan',
    'capitanes',
    'organizador_bcn',
    'organizer_bcn',
    'organizer',
    'organizador',
    'organizadores',
    'organizers',
    'marketing_tienda',
    'marketing',
    'tienda',
    'staff_arbitro',
    'staff',
    'arbitro'
];

const PRIVILEGED_ROLES = [
    'super_admin',
    'superadmin',
    'admin',
    'admin_player',
    'organizador',
    'organizer',
    'organizador_bcn',
    'organizer_bcn',
    'marketing_tienda',
    'staff_arbitro'
];

const SUPER_ADMIN_ROLES = ['super_admin', 'superadmin'];

const TRUSTED_PUSH_ORIGINS = [
    'https://somospadel.eu',
    'https://www.somospadel.eu',
    'https://americanas-somospadel.firebaseapp.com',
    'https://americanas-somospadel.web.app'
];

function isAnonymousAuth(context) {
    return Boolean(context && context.auth && context.auth.token && context.auth.token.firebase && context.auth.token.firebase.sign_in_provider === 'anonymous');
}

function hashPasswordScrypt(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
    return `scrypt$${salt}$${derived}`;
}

function timingSafeStringEqual(a, b) {
    const bufA = Buffer.from(String(a || ''), 'utf8');
    const bufB = Buffer.from(String(b || ''), 'utf8');
    const len = Math.max(bufA.length, bufB.length, 1);
    const paddedA = Buffer.alloc(len);
    const paddedB = Buffer.alloc(len);
    bufA.copy(paddedA);
    bufB.copy(paddedB);
    return bufA.length === bufB.length && crypto.timingSafeEqual(paddedA, paddedB);
}

function verifyScryptHash(password, stored) {
    if (!stored || typeof stored !== 'string' || !stored.startsWith('scrypt$')) return false;
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) return false;
    const derivedHex = crypto.scryptSync(String(password), salt, 64).toString('hex');
    return timingSafeStringEqual(derivedHex, expectedHex);
}

function sha256Hex(str) {
    return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest('hex');
}

function hasStaffOrDelegatedAccess(pData) {
    if (!pData || typeof pData !== 'object') return false;
    const role = String(pData.role || '').toLowerCase().trim();
    if (ADMIN_PANEL_ROLES.includes(role)) return true;
    const ap = pData.admin_permissions;
    if (ap && ap.mode === 'custom' && Array.isArray(ap.allowed) && ap.allowed.length > 0) return true;
    if (ap && Array.isArray(ap.grant) && ap.grant.length > 0) return true;
    return false;
}

function sanitizePlayerForClient(docId, data) {
    const copy = { ...(data || {}), id: docId, uid: (data && data.uid) || docId };
    delete copy.password;
    delete copy.password_hash;
    delete copy.fcm_token;
    return copy;
}

function isTrustedPushUrl(urlStr) {
    const raw = String(urlStr || '').trim();
    if (!raw) return 'https://somospadel.eu/';
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
        const lower = raw.toLowerCase();
        const allowed = TRUSTED_PUSH_ORIGINS.some(origin => lower === origin || lower.startsWith(origin + '/'));
        return allowed ? raw : 'https://somospadel.eu/';
    }
    if (raw.startsWith('/')) {
        return `https://somospadel.eu${raw}`;
    }
    return `https://somospadel.eu/#${raw}`;
}

/**
 * Helper para verificar si un caller tiene privilegios de Staff vía Claims o Documento
 */
async function checkCallerIsStaff(context) {
    if (!context || !context.auth || isAnonymousAuth(context)) return false;
    const tokenRole = context.auth.token ? context.auth.token.role : null;
    if (tokenRole && STAFF_ROLES.includes(tokenRole)) return true;

    // Fallback a Firestore
    const callerDoc = await db.collection('players').doc(context.auth.uid).get();
    if (!callerDoc.exists) return false;
    const role = callerDoc.data()?.role;
    return Boolean(role && STAFF_ROLES.includes(role));
}

/**
 * Helper para verificar si un caller es SuperAdmin (único autorizado a aprobar/enviar Push masivas)
 */
async function checkCallerIsSuperAdmin(context) {
    if (!context || !context.auth || isAnonymousAuth(context)) return false;
    const tokenRole = context.auth.token ? String(context.auth.token.role || '').toLowerCase().trim() : '';
    if (tokenRole && SUPER_ADMIN_ROLES.includes(tokenRole)) return true;

    const callerDoc = await db.collection('players').doc(context.auth.uid).get();
    if (!callerDoc.exists) return false;
    const role = String(callerDoc.data()?.role || '').toLowerCase().trim();
    return Boolean(role && SUPER_ADMIN_ROLES.includes(role));
}

/**
 * Lee la configuración maestra de control Push (fail-closed: approvalRequired=true por defecto)
 */
async function getPushGateConfig() {
    const defaults = {
        approvalRequired: true,
        globalPaused: false,
        maxBroadcastsPerDay: 2
    };
    try {
        const snap = await db.collection('system_config').doc('push_gate_config').get();
        if (!snap.exists) return defaults;
        const data = snap.data() || {};
        return {
            approvalRequired: data.approvalRequired !== false,
            globalPaused: data.globalPaused === true,
            maxBroadcastsPerDay: Number(data.maxBroadcastsPerDay) > 0 ? Number(data.maxBroadcastsPerDay) : 2
        };
    } catch (err) {
        console.warn('⚠️ [PushGate] Error leyendo push_gate_config, aplicando modo seguro fail-closed:', err.message);
        return defaults;
    }
}

/**
 * Limpia etiquetas internas de IA o formatos sucios antes de guardar o enviar una notificación a jugadores
 */
function sanitizePushText(rawTitle, rawBody) {
    let title = String(rawTitle || 'SomosPadel BCN 🎾')
        .replace(/^(?:T[ÍI]TULO\s*PUSH|TITLE\s*PUSH|ASUNTO)\s*:\s*/i, '')
        .replace(/\*\*/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    let body = String(rawBody || '')
        .replace(/^(?:🎯\s*(?:MISI[ÓO]N|TEMA|FOCO|OBJETIVO)\s*:.*\n*)/gim, '')
        .replace(/^(?:📊\s*DIAGN[ÓO]STICO.*:\n[\s\S]*?\n\n)/gim, '')
        .replace(/^(?:T[ÍI]TULO\s*PUSH|CUERPO\s*PUSH|MENSAJE\s*PUSH)\s*:\s*/gim, '')
        .replace(/\*\*/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    if (!title) title = 'SomosPadel BCN 🎾';
    if (!body) body = 'Nueva actualización disponible en SomosPadel Barcelona.';

    return { title, body };
}

/**
 * Encola un aviso en 'pending_push_queue' para validación manual final del SuperAdmin (Opción A)
 */
async function enqueuePendingPush(entry = {}) {
    const clean = sanitizePushText(entry.title, entry.body);
    const dedupeKey = entry.dedupeKey ? String(entry.dedupeKey).trim() : '';

    if (dedupeKey) {
        const existingSnap = await db.collection('pending_push_queue')
            .where('dedupeKey', '==', dedupeKey)
            .limit(10)
            .get();
        const existingPending = existingSnap.docs.find(d => d.data()?.status === 'pending');
        if (existingPending) {
            return { id: existingPending.id, deduplicated: true };
        }
    }

    const docRef = db.collection('pending_push_queue').doc();
    await docRef.set({
        id: docRef.id,
        title: clean.title,
        body: clean.body,
        url: String(entry.url || 'dashboard').trim(),
        topic: String(entry.topic || 'all_players').trim(),
        icon: String(entry.icon || 'bullhorn').trim(),
        source: String(entry.source || 'system').trim(),
        sourceLabel: String(entry.sourceLabel || '⚙️ Sistema').trim(),
        sourceId: entry.sourceId ? String(entry.sourceId) : null,
        dedupeKey: dedupeKey || null,
        status: 'pending',
        createdAt: new Date().toISOString(),
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        createdBy: entry.createdBy ? String(entry.createdBy) : 'system',
        createdByName: entry.createdByName ? String(entry.createdByName) : 'Sistema Automático',
        extraData: entry.extraData && typeof entry.extraData === 'object' ? entry.extraData : {}
    });

    console.log(`🛡️ [PushGate] Aviso encolado en pending_push_queue (${docRef.id}) [${entry.source || 'system'}]: "${clean.title}"`);
    return { id: docRef.id, deduplicated: false };
}

// ==========================================
// 1. CORE MATCHMAKING & ROUND GENERATION (BÚNKER ANTI-COPIA)
// ==========================================

/**
 * Genera de forma segura los partidos de una ronda en el servidor.
 * Protege la propiedad intelectual de los algoritmos de pozo y rotaciones.
 */
exports.secureGenerateRound = functions.https.onCall(async (data, context) => {
    // 1. Verificar autenticación
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Acceso denegado: solo usuarios autenticados.');
    }

    const { eventId, eventType, roundNum, force, randomize } = data;
    if (!eventId) {
        throw new functions.https.HttpsError('invalid-argument', 'Se requiere el ID del evento.');
    }

    const eventCollection = eventType === 'americana' ? 'americanas' : 'entrenos';
    const matchCollection = eventType === 'americana' ? 'matches' : 'entrenos_matches';

    // Verificar permisos de admin u organizador
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'No tienes permisos de administrador u organizador.');
    }

    // Obtener evento
    const eventRef = db.collection(eventCollection).doc(eventId);
    const eventDoc = await eventRef.get();
    if (!eventDoc.exists) {
        throw new functions.https.HttpsError('not-found', 'Evento no encontrado.');
    }
    const event = eventDoc.data();

    // Obtener partidos existentes
    const matchesSnap = await db.collection(matchCollection)
        .where('americana_id', '==', eventId)
        .get();
    const existingMatches = matchesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const rNum = parseInt(roundNum) || 1;

    // Si la ronda ya existe y no se fuerza, devolver los existentes
    const existingRoundMatches = existingMatches.filter(m => parseInt(m.round) === rNum);
    if (existingRoundMatches.length > 0 && !force) {
        return { success: true, alreadyExists: true, count: existingRoundMatches.length, matches: existingRoundMatches };
    }

    // Calcular partidos de la nueva ronda en el servidor
    const generated = calculateServerRound(event, existingMatches, rNum, randomize);
    if (!generated || generated.length === 0) {
        throw new functions.https.HttpsError('failed-precondition', 'No hay suficientes jugadores para generar la ronda.');
    }

    // Escritura atómica en lote (Batch Write)
    const batch = db.batch();
    const createdMatches = [];

    // Si forzamos y ya existían, borrar los anteriores de esta ronda
    if (force && existingRoundMatches.length > 0) {
        existingRoundMatches.forEach(oldMatch => {
            batch.delete(db.collection(matchCollection).doc(oldMatch.id));
        });
    }

    generated.forEach(m => {
        const matchRef = db.collection(matchCollection).doc();
        const payload = {
            ...m,
            id: matchRef.id,
            americana_id: eventId,
            round: rNum,
            status: 'pending',
            created_at: admin.firestore.FieldValue.serverTimestamp(),
            created_by: context.auth.uid
        };
        batch.set(matchRef, payload);
        createdMatches.push(payload);
    });

    await batch.commit();
    return { success: true, count: createdMatches.length, roundNum: rNum, matches: createdMatches };
});

/**
 * Motor de Emparejamiento Seguro (Server-side Engine)
 */
function calculateServerRound(event, existingMatches, roundNum, randomize) {
    const isFixed = event.pair_mode === 'fixed' || (event.fixed_pairs && event.fixed_pairs.length > 0);
    const maxCourts = parseInt(event.max_courts) || 4;
    const category = event.category || 'open';

    if (isFixed) {
        return calculateFixedPairsRound(event, existingMatches, roundNum, maxCourts);
    } else {
        return calculateRotatingPozoRound(event, existingMatches, roundNum, maxCourts, category, randomize);
    }
}

function calculateFixedPairsRound(event, existingMatches, roundNum, maxCourts) {
    let pairs = event.fixed_pairs || [];
    if (pairs.length < 2) return [];

    const matches = [];
    if (roundNum === 1) {
        for (let i = 0; i < pairs.length; i += 2) {
            if (i + 1 < pairs.length) {
                const court = Math.floor(i / 2) + 1;
                matches.push({
                    court: court,
                    team_a: pairs[i].pair_name || `${pairs[i].player1_name} / ${pairs[i].player2_name || ''}`,
                    team_b: pairs[i + 1].pair_name || `${pairs[i + 1].player1_name} / ${pairs[i + 1].player2_name || ''}`,
                    team_a_ids: [pairs[i].player1_id, pairs[i].player2_id],
                    team_b_ids: [pairs[i + 1].player1_id, pairs[i + 1].player2_id],
                    players: [pairs[i].player1_id, pairs[i].player2_id, pairs[i + 1].player1_id, pairs[i + 1].player2_id]
                });
            }
        }
    } else {
        // Pozo de parejas: Ganadores suben de pista (Court N -> N-1), perdedores bajan (Court N -> N+1)
        const prevMatches = existingMatches.filter(m => parseInt(m.round) === roundNum - 1);
        const courtMap = {};
        for (let c = 1; c <= maxCourts; c++) courtMap[c] = [];

        prevMatches.forEach(m => {
            const sA = parseInt(m.score_a || 0);
            const sB = parseInt(m.score_b || 0);
            const curCourt = parseInt(m.court || 1);
            let teamAWon = null;
            const w = String(m.winner || '').toLowerCase().trim();
            if (w === 'team_a' || w === 'a' || w === 'teama' || w === '1') {
                teamAWon = true;
            } else if (w === 'team_b' || w === 'b' || w === 'teamb' || w === '2') {
                teamAWon = false;
            } else if (sA > sB) {
                teamAWon = true;
            } else if (sB > sA) {
                teamAWon = false;
            }

            if (teamAWon === null) {
                throw new functions.https.HttpsError(
                    'failed-precondition',
                    `La Pista ${curCourt} de la Ronda ${roundNum - 1} no tiene un ganador válido (marcador ${sA}-${sB}). Corrige el resultado antes de generar la siguiente ronda.`
                );
            }

            const winnerIds = teamAWon ? m.team_a_ids : m.team_b_ids;
            const loserIds = teamAWon ? m.team_b_ids : m.team_a_ids;
            const winnerName = teamAWon ? m.team_a : m.team_b;
            const loserName = teamAWon ? m.team_b : m.team_a;

            const nextWinnerCourt = Math.max(1, curCourt - 1);
            const nextLoserCourt = Math.min(maxCourts, curCourt + 1);

            if (courtMap[nextWinnerCourt]) courtMap[nextWinnerCourt].push({ ids: winnerIds, name: winnerName });
            if (courtMap[nextLoserCourt]) courtMap[nextLoserCourt].push({ ids: loserIds, name: loserName });
        });

        for (let c = 1; c <= maxCourts; c++) {
            const courtPairs = courtMap[c] || [];
            if (courtPairs.length >= 2) {
                matches.push({
                    court: c,
                    team_a: courtPairs[0].name,
                    team_b: courtPairs[1].name,
                    team_a_ids: courtPairs[0].ids,
                    team_b_ids: courtPairs[1].ids,
                    players: [...courtPairs[0].ids, ...courtPairs[1].ids]
                });
            }
        }
    }
    return matches;
}

function calculateRotatingPozoRound(event, existingMatches, roundNum, maxCourts, category, randomize) {
    const players = event.players || [];
    if (players.length < 4) return [];

    const matches = [];
    const totalCourts = Math.min(maxCourts, Math.floor(players.length / 4));

    if (roundNum === 1) {
        let pool = [...players];
        if (randomize) pool.sort(() => 0.5 - Math.random());
        else pool.sort((a, b) => parseFloat(b.level || 3.5) - parseFloat(a.level || 3.5));

        for (let c = 1; c <= totalCourts; c++) {
            const idx = (c - 1) * 4;
            const p = pool.slice(idx, idx + 4);
            if (p.length === 4) {
                matches.push({
                    court: c,
                    team_a: `${p[0].name} / ${p[3].name}`,
                    team_b: `${p[1].name} / ${p[2].name}`,
                    team_a_ids: [p[0].id || p[0].uid, p[3].id || p[3].uid],
                    team_b_ids: [p[1].id || p[1].uid, p[2].id || p[2].uid],
                    players: p.map(x => x.id || x.uid)
                });
            }
        }
    } else {
        // Pozo con rotación de pareja: Los 2 ganadores de la pista K suben a K-1 pero se separan;
        // Los 2 perdedores de K bajan a K+1 y se separan.
        const prevMatches = existingMatches.filter(m => parseInt(m.round) === roundNum - 1);
        const courtWinners = {};
        const courtLosers = {};

        prevMatches.forEach(m => {
            const curCourt = parseInt(m.court || 1);
            const sA = parseInt(m.score_a || 0);
            const sB = parseInt(m.score_b || 0);
            let teamAWon = null;
            const w = String(m.winner || '').toLowerCase().trim();
            if (w === 'team_a' || w === 'a' || w === 'teama' || w === '1') {
                teamAWon = true;
            } else if (w === 'team_b' || w === 'b' || w === 'teamb' || w === '2') {
                teamAWon = false;
            } else if (sA > sB) {
                teamAWon = true;
            } else if (sB > sA) {
                teamAWon = false;
            }

            if (teamAWon === null) {
                throw new functions.https.HttpsError(
                    'failed-precondition',
                    `La Pista ${curCourt} de la Ronda ${roundNum - 1} no tiene un ganador válido (marcador ${sA}-${sB}). Corrige el resultado antes de generar la siguiente ronda.`
                );
            }
            
            const winIds = teamAWon ? m.team_a_ids : m.team_b_ids;
            const loseIds = teamAWon ? m.team_b_ids : m.team_a_ids;

            // Extraer nombres de jugadores
            courtWinners[curCourt] = winIds || [];
            courtLosers[curCourt] = loseIds || [];
        });

        // Generar partidos combinando ascendidos y descendidos
        for (let c = 1; c <= totalCourts; c++) {
            let courtPlayers = [];
            if (c === 1) {
                // En pista 1: los ganadores de pista 1 se quedan + los ganadores de pista 2 suben
                courtPlayers = [...(courtWinners[1] || []), ...(courtWinners[2] || [])];
            } else if (c === totalCourts) {
                // En última pista: los perdedores de la penúltima bajan + los perdedores de la última se quedan
                courtPlayers = [...(courtLosers[c - 1] || []), ...(courtLosers[c] || [])];
            } else {
                // En pistas intermedias: ganadores de la inferior suben + perdedores de la superior bajan
                courtPlayers = [...(courtLosers[c - 1] || []), ...(courtWinners[c + 1] || [])];
            }

            if (courtPlayers.length === 4) {
                // Encontrar los datos de los 4 jugadores
                const pDocs = courtPlayers.map(id => players.find(p => String(p.id || p.uid) === String(id)) || { name: 'Jugador', id: id });
                // Cruzar parejas para evitar que repitan juntos
                matches.push({
                    court: c,
                    team_a: `${pDocs[0].name} / ${pDocs[3].name}`,
                    team_b: `${pDocs[1].name} / ${pDocs[2].name}`,
                    team_a_ids: [pDocs[0].id || pDocs[0].uid, pDocs[3].id || pDocs[3].uid],
                    team_b_ids: [pDocs[1].id || pDocs[1].uid, pDocs[2].id || pDocs[2].uid],
                    players: pDocs.map(x => x.id || x.uid)
                });
            }
        }
    }
    return matches;
}

// ==========================================
// 2. RECALCULO DE NIVEL ELO SEGURO EN SERVIDOR
// ==========================================

exports.secureRecalcLevel = functions.https.onCall(async (data, context) => {
    if (!context.auth || isAnonymousAuth(context)) {
        throw new functions.https.HttpsError('unauthenticated', 'Solo usuarios registrados.');
    }

    const isStaff = await checkCallerIsStaff(context);
    if (!isStaff) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede recalcular niveles.');
    }

    const { matchId, collection } = data || {};
    if (!matchId) {
        throw new functions.https.HttpsError('invalid-argument', 'matchId es obligatorio.');
    }
    const targetCol = collection === 'entrenos_matches' ? 'entrenos_matches' : 'matches';
    const matchRef = db.collection(targetCol).doc(String(matchId));

    return await db.runTransaction(async (transaction) => {
        const matchDoc = await transaction.get(matchRef);
        if (!matchDoc.exists || matchDoc.data().status !== 'finished') return { success: false, msg: 'Partido no listo' };

        const match = matchDoc.data();
        if (match.elo_recalculated === true) {
            return { success: false, msg: 'Nivel ya recalculado para este partido' };
        }

        const scoreA = parseInt(match.score_a);
        const scoreB = parseInt(match.score_b);
        if (isNaN(scoreA) || isNaN(scoreB) || (scoreA + scoreB) <= 0) {
            return { success: false, msg: 'Marcador no válido para recalcular nivel' };
        }

        const teamA = match.team_a_ids || [];
        const teamB = match.team_b_ids || [];

        const players = await Promise.all([...teamA, ...teamB].map(id => transaction.get(db.collection('players').doc(id))));
        const levelMap = {};
        players.forEach(p => {
            if (p.exists) levelMap[p.id] = p.data().level || 3.5;
        });

        const getAvg = (ids) => ids.map(id => levelMap[id] || 3.5).reduce((a, b) => a + b, 0) / (ids.length || 1);
        const avgA = getAvg(teamA);
        const avgB = getAvg(teamB);

        const calcDelta = (score, rivalScore, myAvg, rivalAvg) => {
            const win = score > rivalScore;
            const total = score + rivalScore;
            let pDelta = (win ? 0.012 : -0.012) + (((score / total) - 0.5) * 0.01);
            let dDelta = win ? (rivalAvg > myAvg ? (rivalAvg - myAvg) * 0.02 : 0.004)
                : (rivalAvg < myAvg ? (rivalAvg - myAvg) * 0.02 : -0.004);
            return pDelta + dDelta;
        };

        const deltaA = calcDelta(scoreA, scoreB, avgA, avgB);
        const deltaB = calcDelta(scoreB, scoreA, avgB, avgA);

        teamA.forEach(id => {
            if (levelMap[id] === undefined) return;
            const oldLevel = levelMap[id];
            const newLevel = Math.max(0, Math.min(7.5, Math.round((oldLevel + deltaA) * 100) / 100));
            transaction.update(db.collection('players').doc(id), { level: newLevel, last_update: admin.firestore.FieldValue.serverTimestamp() });
        });

        teamB.forEach(id => {
            if (levelMap[id] === undefined) return;
            const oldLevel = levelMap[id];
            const newLevel = Math.max(0, Math.min(7.5, Math.round((oldLevel + deltaB) * 100) / 100));
            transaction.update(db.collection('players').doc(id), { level: newLevel, last_update: admin.firestore.FieldValue.serverTimestamp() });
        });

        transaction.update(matchRef, {
            elo_recalculated: true,
            elo_recalculated_at: admin.firestore.FieldValue.serverTimestamp(),
            elo_recalculated_by: context.auth.uid
        });

        return { success: true, deltaA, deltaB };
    });
});

// ==========================================
// 3. NOTIFICACIONES PUSH SERVER-SIDE (MULTI-DISPOSITIVO)
// ==========================================

const sendPushNotificationHandler = async (snapshot, context) => {
    const { userId } = context.params;
    const notification = snapshot.data();

    if (!notification) {
        return null;
    }

    // Omitir si la notificación fue generada internamente por un evento de Topic ya notificado
    if (notification.skipPush) {
        console.log(`✉️ [Push] Notificación interna con skipPush=true para ${userId}, omitiendo push.`);
        return null;
    }

    // Blindaje PushGate: si no es prueba privada del SuperAdmin, respetar pausa global y bloquear fan-out masivo duplicado
    if (notification.isSuperAdminTest !== true) {
        const gate = await getPushGateConfig();
        if (gate.globalPaused) {
            console.log(`⏸️ [Push] Pausa global activa: omitiendo push individual para ${userId}.`);
            return null;
        }
        const notifType = String(notification.type || notification.data?.type || '').toLowerCase();
        const isMassNotification =
            notifType === 'broadcast' ||
            notifType === 'daily_news' ||
            Boolean(notification.data && notification.data.broadcastId);

        if (isMassNotification) {
            console.log(`🛡️ [Push] Notificación masiva (${notifType || 'broadcast'}) omitida en trigger individual para ${userId} (solo canal Topic oficial).`);
            return null;
        }
    }

    // 1. Obtener todos los dispositivos registrados en la subcolección 'devices'
    const devicesSnap = await db.collection('players').doc(userId).collection('devices').get();
    
    // 2. Obtener documento del usuario para posible fallback legacy
    const userDoc = await db.collection('players').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : null;

    const devices = [];
    devicesSnap.forEach(doc => {
        const d = doc.data();
        if (d && d.token && typeof d.token === 'string') {
            const tokenStr = d.token.trim();
            // Filtrar estrictamente: descartar endpoints W3C (URLs) y tokens corruptos
            if (tokenStr.length > 10 && !tokenStr.startsWith('http://') && !tokenStr.startsWith('https://')) {
                devices.push({ id: doc.id, token: tokenStr, isLegacy: false, platform: d.platform || 'web' });
            }
        }
    });

    // Fallback: Si no tiene subcolección pero sí fcm_token raíz legacy válido
    if (devices.length === 0 && userData && userData.fcm_token && typeof userData.fcm_token === 'string') {
        const legacyToken = userData.fcm_token.trim();
        if (legacyToken.length > 10 && !legacyToken.startsWith('http://') && !legacyToken.startsWith('https://')) {
            devices.push({ id: 'legacy_device', token: legacyToken, isLegacy: true, platform: userData.last_platform || 'web' });
        }
    }

    // Deduplicar tokens
    const uniqueDevices = [];
    const seenTokens = new Set();
    for (const dev of devices) {
        if (!seenTokens.has(dev.token)) {
            seenTokens.add(dev.token);
            uniqueDevices.push(dev);
        }
    }

    if (uniqueDevices.length === 0) {
        console.log(`✉️ [Push] No hay tokens FCM válidos para usuario ${userId}, omitiendo push.`);
        return null;
    }

    const title = notification.title || 'SomosPadel BCN 🎾';
    const body = notification.body || 'Tienes una nueva notificación en SomosPadel';
    const notifData = notification.data || {};
    const targetUrl = notifData.url || notifData.link || 'dashboard';

    // Generar enlace webpush completo validado contra orígenes de confianza
    const fullLink = isTrustedPushUrl(targetUrl);

    // Normalizar datos: en FCM data payload, todos los valores deben ser Strings
    const dataPayload = {
        url: String(targetUrl),
        notificationId: String(snapshot.id || ''),
        title: String(title),
        body: String(body)
    };

    for (const [key, val] of Object.entries(notifData)) {
        if (val !== undefined && val !== null) {
            dataPayload[key] = typeof val === 'object' ? JSON.stringify(val) : String(val);
        }
    }

    // Payload de producción con máxima prioridad para Android Doze, iOS APNs y WebPush RFC 8030
    const multicastMessage = {
        tokens: uniqueDevices.map(d => d.token),
        notification: {
            title: title,
            body: body
        },
        data: dataPayload,
        android: {
            priority: 'high',
            notification: {
                sound: 'default',
                channelId: 'somospadel_high_priority',
                tag: notification.tag || snapshot.id,
                clickAction: 'FLUTTER_NOTIFICATION_CLICK'
            }
        },
        apns: {
            headers: {
                'apns-priority': '10',
                'apns-push-type': 'alert'
            },
            payload: {
                aps: {
                    alert: {
                        title: title,
                        body: body
                    },
                    sound: 'default',
                    badge: 1
                }
            }
        },
        webpush: {
            headers: {
                Urgency: 'high',
                TTL: '86400'
            },
            notification: {
                title: title,
                body: body,
                icon: '/img/logo_somospadel.png',
                badge: '/img/badge_somospadel.png',
                color: '#CCFF00',
                tag: notification.tag || snapshot.id,
                renotify: true
            },
            fcmOptions: {
                link: fullLink
            }
        }
    };

    try {
        const response = await admin.messaging().sendEachForMulticast(multicastMessage);
        console.log(`🚀 [Push] Enviado a ${userId}: ${response.successCount} éxitos, ${response.failureCount} fallos de ${uniqueDevices.length} dispositivo(s).`);

        // Registrar auditoría y telemetría de entrega
        try {
            await db.collection('push_delivery_logs').add({
                userId: String(userId),
                notificationId: String(snapshot.id || ''),
                title: String(title),
                body: String(body),
                targetUrl: String(targetUrl),
                devicesCount: uniqueDevices.length,
                successCount: response.successCount,
                failureCount: response.failureCount,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
                details: response.responses.map((res, idx) => ({
                    deviceId: uniqueDevices[idx].id,
                    success: res.success,
                    messageId: res.messageId || null,
                    error: res.error ? { code: res.error.code, message: res.error.message } : null
                }))
            });
        } catch (logErr) {
            console.warn(`⚠️ [Push Log] Telemetría no guardada:`, logErr.message);
        }

        // Identificar tokens genuinamente inválidos o no registrados para eliminarlos
        const tokensToDelete = [];
        response.responses.forEach((res, index) => {
            if (!res.success && res.error) {
                const errorCode = res.error.code;
                console.warn(`⚠️ [Push] Error en dispositivo ${uniqueDevices[index].id} (${errorCode}):`, res.error.message);
                if (
                    errorCode === 'messaging/invalid-registration-token' ||
                    errorCode === 'messaging/registration-token-not-registered'
                ) {
                    tokensToDelete.push(uniqueDevices[index]);
                }
            }
        });

        // Limpiar tokens obsoletos en Firestore
        if (tokensToDelete.length > 0) {
            console.log(`🧹 [Push] Eliminando ${tokensToDelete.length} token(s) expirados para usuario ${userId}...`);
            const batch = db.batch();
            tokensToDelete.forEach(dev => {
                if (!dev.isLegacy) {
                    const devRef = db.collection('players').doc(userId).collection('devices').doc(dev.id);
                    batch.delete(devRef);
                }
                if (userData && userData.fcm_token === dev.token) {
                    const userRef = db.collection('players').doc(userId);
                    batch.update(userRef, { fcm_token: admin.firestore.FieldValue.delete() });
                }
            });
            await batch.commit();
            console.log(`✅ [Push] Limpieza de dispositivos obsoletos completada.`);
        }

        return {
            successCount: response.successCount,
            failureCount: response.failureCount
        };
    } catch (error) {
        console.error(`❌ [Push] Error general al enviar multicast a ${userId}:`, error);
        return null;
    }
};

exports.sendPushNotification = functions.firestore
    .document('players/{userId}/notifications/{notificationId}')
    .onCreate(sendPushNotificationHandler);

exports.dispatchPushNotification = exports.sendPushNotification;

// ==========================================
// 4. HELPERS PARA NOTIFICACIONES MULTICAST Y TOPICS
// ==========================================

/**
 * Genera el enlace webpush completo compatible con PWA y navegador
 */
function buildFullLink(targetUrl) {
    return isTrustedPushUrl(targetUrl);
}

/**
 * Envía una notificación push vía FCM Topic
 */
async function sendTopicNotification(topic, title, body, targetUrl, customData = {}, tag = '') {
    const fullLink = buildFullLink(targetUrl);
    const dataPayload = {
        url: String(targetUrl || 'dashboard'),
        title: String(title),
        body: String(body),
        topic: String(topic)
    };

    for (const [key, val] of Object.entries(customData)) {
        if (val !== undefined && val !== null) {
            dataPayload[key] = typeof val === 'object' ? JSON.stringify(val) : String(val);
        }
    }

    const message = {
        topic: topic,
        notification: {
            title: title,
            body: body
        },
        data: dataPayload,
        android: {
            priority: 'high',
            notification: {
                sound: 'default',
                channelId: 'somospadel_high_priority',
                tag: tag || `topic_${topic}_${Date.now()}`
            }
        },
        apns: {
            headers: {
                'apns-priority': '10',
                'apns-push-type': 'alert'
            },
            payload: {
                aps: {
                    alert: {
                        title: title,
                        body: body
                    },
                    sound: 'default',
                    badge: 1
                }
            }
        },
        webpush: {
            headers: {
                Urgency: 'high',
                TTL: '86400'
            },
            notification: {
                title: title,
                body: body,
                icon: '/img/logo_somospadel.png',
                badge: '/img/badge_somospadel.png',
                color: '#CCFF00',
                tag: tag || `topic_${topic}_${Date.now()}`,
                renotify: true
            },
            fcmOptions: {
                link: fullLink
            }
        }
    };

    try {
        const response = await admin.messaging().send(message);
        console.log(`🚀 [FCM Topic] Push enviada con éxito a topic '${topic}':`, response);
        return { success: true, messageId: response };
    } catch (err) {
        console.error(`❌ [FCM Topic] Error enviando mensaje a topic '${topic}':`, err);
        return { success: false, error: err.message };
    }
}

/**
 * Guarda una notificación interna en el cajón ('notifications') de todos los jugadores activos.
 * Utiliza batches atómicos respetando el límite de 500 operaciones de Firestore.
 */
async function saveInAppNotificationForActivePlayers(notifPayload) {
    try {
        const playersSnap = await db.collection('players').get();
        const activePlayers = playersSnap.docs.filter(doc => {
            const data = doc.data();
            return data && data.status !== 'inactive' && data.status !== 'blocked';
        });

        if (activePlayers.length === 0) {
            console.log('ℹ️ [InAppNotif] No se encontraron jugadores activos para notificar.');
            return 0;
        }

        const BATCH_SIZE = 400;
        let count = 0;
        for (let i = 0; i < activePlayers.length; i += BATCH_SIZE) {
            const chunk = activePlayers.slice(i, i + BATCH_SIZE);
            const batch = db.batch();
            for (const playerDoc of chunk) {
                const notifRef = db.collection('players').doc(playerDoc.id).collection('notifications').doc();
                batch.set(notifRef, {
                    ...notifPayload,
                    read: false,
                    skipPush: true, // Se omite el push individual porque ya fue emitido por FCM Topic
                    timestamp: admin.firestore.FieldValue.serverTimestamp()
                });
                count++;
            }
            await batch.commit();
        }
        console.log(`✅ [InAppNotif] Notificación guardada en el cajón de ${count} jugadores activos.`);
        return count;
    } catch (err) {
        console.error('❌ [InAppNotif] Error guardando notificaciones masivas en Firestore:', err);
        return 0;
    }
}

// ==========================================
// 5. GESTIÓN AUTOMÁTICA DE TOPICS FCM POR DISPOSITIVO
// ==========================================

/**
 * Trigger: onDeviceRegistered
 * Cada vez que se registra o actualiza un token en un dispositivo (players/{userId}/devices/{deviceId}),
 * suscribe automáticamente dicho token a los Topics oficiales: 'all_players', 'americanas', 'entrenos', 'news'.
 */
exports.onDeviceRegistered = functions.firestore
    .document('players/{userId}/devices/{deviceId}')
    .onWrite(async (change, context) => {
        const { userId, deviceId } = context.params;
        const topics = ['all_players', 'americanas', 'entrenos', 'news'];

        // Si el dispositivo fue eliminado
        if (!change.after.exists) {
            const beforeData = change.before.data();
            const oldToken = beforeData && beforeData.token ? String(beforeData.token).trim() : null;
            if (oldToken) {
                console.log(`🔌 [FCM Device] Desuscribiendo token de topics al borrar dispositivo (${userId}/${deviceId})`);
                await Promise.allSettled(topics.map(t => admin.messaging().unsubscribeFromTopic([oldToken], t)));
            }
            return null;
        }

        const data = change.after.data();
        const rawToken = data && data.token ? String(data.token).trim() : null;

        if (!rawToken || rawToken.length < 10 || rawToken.startsWith('http://') || rawToken.startsWith('https://')) {
            console.log(`ℹ️ [FCM Device] Dispositivo ${userId}/${deviceId} sin token FCM válido para topics (endpoint o vacío).`);
            return null;
        }
        const token = rawToken;

        // Si cambió el token respecto al anterior, desuscribir el token previo
        if (change.before.exists) {
            const beforeToken = change.before.data()?.token ? String(change.before.data().token).trim() : null;
            if (beforeToken && beforeToken !== token) {
                console.log(`🔄 [FCM Device] Token actualizado. Desuscribiendo token previo (${userId}/${deviceId})...`);
                await Promise.allSettled(topics.map(t => admin.messaging().unsubscribeFromTopic([beforeToken], t)));
            }
        }

        console.log(`📡 [FCM Device] Suscribiendo dispositivo ${userId}/${deviceId} a topics [${topics.join(', ')}]...`);
        const subResults = await Promise.allSettled(topics.map(t => admin.messaging().subscribeToTopic([token], t)));
        subResults.forEach((res, idx) => {
            if (res.status === 'fulfilled') {
                console.log(`✅ [FCM Device] Suscrito a topic '${topics[idx]}' (${userId}/${deviceId})`);
            } else {
                console.warn(`⚠️ [FCM Device] Error al suscribir a topic '${topics[idx]}':`, res.reason);
            }
        });

        return { success: true };
    });

// ==========================================
// 6. TRIGGERS AUTOMÁTICOS DE EVENTOS DEL CLUB
// ==========================================

/**
 * Trigger: onNewAmericanaPublished
 * Al crearse una americana, enviar automáticamente notificación push a todos los jugadores
 * por Topic 'americanas' y registrarla en el cajón de notificaciones de jugadores activos.
 */
exports.onNewAmericanaPublished = functions.firestore
    .document('americanas/{id}')
    .onCreate(async (snapshot, context) => {
        const { id } = context.params;
        const data = snapshot.data() || {};

        const title = '🎾 ¡NUEVA AMERICANA PUBLICADA!';
        const body = `${data.name || 'Torneo de Pádel'}: Inscripciones abiertas. ¡Reserva tu plaza!`;
        const targetUrl = 'americanas';

        const gate = await getPushGateConfig();
        if (gate.approvalRequired || gate.globalPaused) {
            const queued = await enqueuePendingPush({
                title,
                body,
                url: targetUrl,
                topic: 'americanas',
                icon: 'trophy',
                source: 'event_new_americana',
                sourceLabel: '🎾 Nueva Americana',
                sourceId: id,
                dedupeKey: `new_americana_${id}`,
                extraData: { id: String(id), americanaId: String(id), type: 'new_americana' }
            });
            return { success: true, queued: true, queueId: queued.id, id };
        }

        console.log(`🎾 [onNewAmericanaPublished] Notificando nueva americana ${id} - "${data.name || ''}"`);

        // 1. Enviar push masiva por topic 'americanas'
        await sendTopicNotification('americanas', title, body, targetUrl, {
            id: String(id),
            americanaId: String(id),
            type: 'new_americana'
        }, `americana_${id}`);

        // 2. Guardar en subcolección 'notifications' de cada jugador activo (in-app drawer con badge)
        await saveInAppNotificationForActivePlayers({
            title: title,
            body: body,
            icon: 'trophy',
            data: {
                url: targetUrl,
                id: id,
                americanaId: id,
                type: 'new_americana'
            }
        });

        return { success: true, id };
    });

/**
 * Trigger: onNewEntrenoPublished
 * Al crearse un entreno, enviar push a todos los jugadores por Topic 'entrenos'
 * y registrarla en el cajón de notificaciones de jugadores activos.
 */
exports.onNewEntrenoPublished = functions.firestore
    .document('entrenos/{id}')
    .onCreate(async (snapshot, context) => {
        const { id } = context.params;
        const data = snapshot.data() || {};

        const title = '💪 ¡NUEVO ENTRENO TÁCTICO!';
        const body = `${data.name || 'Sesión de Entrenamiento'}: Plazas abiertas. ¡Mejora tu juego!`;
        const targetUrl = 'entrenos';

        const gate = await getPushGateConfig();
        if (gate.approvalRequired || gate.globalPaused) {
            const queued = await enqueuePendingPush({
                title,
                body,
                url: targetUrl,
                topic: 'entrenos',
                icon: 'dumbbell',
                source: 'event_new_entreno',
                sourceLabel: '💪 Nuevo Entreno',
                sourceId: id,
                dedupeKey: `new_entreno_${id}`,
                extraData: { id: String(id), entrenoId: String(id), type: 'new_entreno' }
            });
            return { success: true, queued: true, queueId: queued.id, id };
        }

        console.log(`💪 [onNewEntrenoPublished] Notificando nuevo entreno ${id} - "${data.name || ''}"`);

        // 1. Enviar push masiva por topic 'entrenos'
        await sendTopicNotification('entrenos', title, body, targetUrl, {
            id: String(id),
            entrenoId: String(id),
            type: 'new_entreno'
        }, `entreno_${id}`);

        // 2. Guardar en subcolección 'notifications' de cada jugador activo
        await saveInAppNotificationForActivePlayers({
            title: title,
            body: body,
            icon: 'dumbbell',
            data: {
                url: targetUrl,
                id: id,
                entrenoId: id,
                type: 'new_entreno'
            }
        });

        return { success: true, id };
    });

/**
 * Trigger: onBroadcastNoticeCreated
 * Al crear el administrador un comunicado urgente o noticia ('broadcasts/{id}'),
 * verifica el cerrojo de aprobación del SuperAdmin y pausa global antes de enviar Push.
 */
exports.onBroadcastNoticeCreated = functions.firestore
    .document('broadcasts/{id}')
    .onCreate(async (snapshot, context) => {
        const { id } = context.params;
        const data = snapshot.data() || {};

        const clean = sanitizePushText(
            data.title || 'COMUNICADO SOMOSPADEL',
            data.body || data.message || 'Nuevo aviso importante en la app.'
        );
        const title = clean.title.startsWith('📢') || clean.title.startsWith('📰') || clean.title.startsWith('🎾') || clean.title.startsWith('💪') || clean.title.startsWith('⛔')
            ? clean.title
            : `📢 ${clean.title}`;
        const body = clean.body;
        const targetUrl = `${data.url || 'dashboard'}`;
        const topic = data.topic || 'all_players';

        const gate = await getPushGateConfig();

        if (gate.globalPaused) {
            console.warn(`⏸️ [onBroadcastNoticeCreated] Pausa global activa. Bloqueando envío de broadcast ${id}.`);
            await snapshot.ref.set({
                status: 'blocked_paused',
                pushBlockedReason: 'global_paused'
            }, { merge: true });
            return { blocked: true, reason: 'global_paused', id };
        }

        if (gate.approvalRequired && data.approvedBySuperAdmin !== true) {
            console.warn(`🛡️ [onBroadcastNoticeCreated] Broadcast ${id} sin aprobación SuperAdmin. Moviendo a pending_push_queue.`);
            const queued = await enqueuePendingPush({
                title,
                body,
                url: targetUrl,
                topic,
                icon: data.icon || 'bullhorn',
                source: data.source || 'admin_broadcast',
                sourceLabel: '📢 Comunicado pendiente de aprobación',
                sourceId: id,
                dedupeKey: `broadcast_${id}`,
                createdBy: data.createdBy || data.author_uid || 'admin',
                createdByName: data.authorName || data.author_name || 'Administración',
                extraData: { originalBroadcastId: id, type: data.type || 'broadcast' }
            });
            await snapshot.ref.set({
                status: 'pending_approval',
                pushBlockedReason: 'awaiting_superadmin_approval',
                queuedPushId: queued.id
            }, { merge: true });
            return { queued: true, queueId: queued.id, id };
        }

        console.log(`📢 [onBroadcastNoticeCreated] Publicando aviso oficial aprobado ${id}: "${title}"`);

        // 1. Enviar UNA sola push por Topic (deduplicada por tag broadcast_{id})
        await sendTopicNotification(topic, title, body, targetUrl, {
            id: String(id),
            broadcastId: String(id),
            type: data.type || 'broadcast'
        }, `broadcast_${id}`);

        // 2. Guardar en subcolección 'notifications' de los jugadores activos (con skipPush=true para no duplicar)
        await saveInAppNotificationForActivePlayers({
            title: title,
            body: body,
            icon: data.icon || 'bullhorn',
            data: {
                url: targetUrl,
                id: id,
                broadcastId: id,
                type: data.type || 'broadcast'
            }
        });

        return { success: true, id };
    });

// ==========================================
// 7. HTTPS CALLABLE: EMISIÓN GLOBAL DE COMUNICADOS DEL CLUB (ADMIN)
// ==========================================

/**
 * Callable HTTPS: sendClubBroadcast
 * Si el cerrojo Opción A está activo o el caller no es SuperAdmin, encola en pending_push_queue.
 */
exports.sendClubBroadcast = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Acceso denegado: solo usuarios autenticados.');
    }

    const isStaff = await checkCallerIsStaff(context);
    if (!isStaff) {
        throw new functions.https.HttpsError('permission-denied', 'No tienes permisos de administrador para emitir comunicados del club.');
    }

    const callerDoc = await db.collection('players').doc(context.auth.uid).get();
    const callerData = callerDoc.exists ? callerDoc.data() : null;
    const isSuperAdmin = await checkCallerIsSuperAdmin(context);
    const gate = await getPushGateConfig();

    const { title, body, message, url, topic, icon, approvedBySuperAdmin, queueOnly } = data || {};
    const clean = sanitizePushText(
        title ? String(title).trim() : 'COMUNICADO SOMOSPADEL',
        (body || message) ? String(body || message).trim() : 'Nuevo aviso importante en la app.'
    );
    const notifTitle = clean.title;
    const notifBody = clean.body;
    const targetUrl = url ? String(url).trim() : 'dashboard';
    const targetTopic = topic ? String(topic).trim() : 'all_players';
    const notifIcon = icon ? String(icon).trim() : 'bullhorn';
    const authorName = callerData ? (callerData.name || callerData.nickname || 'Administración') : 'Administración';

    if (!isSuperAdmin || gate.globalPaused || queueOnly === true || (gate.approvalRequired && approvedBySuperAdmin !== true)) {
        const queued = await enqueuePendingPush({
            title: notifTitle,
            body: notifBody,
            url: targetUrl,
            topic: targetTopic,
            icon: notifIcon,
            source: 'sendClubBroadcast',
            sourceLabel: '📢 Comunicado Admin',
            createdBy: context.auth.uid,
            createdByName: authorName
        });

        return {
            success: true,
            queued: true,
            queueId: queued.id,
            title: notifTitle,
            body: notifBody,
            url: targetUrl,
            topic: targetTopic
        };
    }

    const broadcastRef = await db.collection('broadcasts').add({
        title: notifTitle,
        body: notifBody,
        url: targetUrl,
        topic: targetTopic,
        icon: notifIcon,
        author_uid: context.auth.uid,
        author_name: authorName,
        approvedBySuperAdmin: true,
        approvedByUid: context.auth.uid,
        status: 'published',
        type: 'broadcast',
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`📢 [sendClubBroadcast] Comunicado aprobado creado con ID ${broadcastRef.id} por SuperAdmin ${context.auth.uid}`);

    return {
        success: true,
        queued: false,
        broadcastId: broadcastRef.id,
        title: notifTitle,
        body: notifBody,
        url: targetUrl,
        topic: targetTopic
    };
});

// ==========================================
// 8. TRIGGERS: EVENTOS CANCELADOS, SUSPENDIDOS O ELIMINADOS (NOTIFICACIÓN CON APP APAGADA)
// ==========================================

/**
 * Trigger: onAmericanaCancelledOrUpdated
 * Detecta si una americana ha sido cancelada o suspendida y encola o emite push según PushGate.
 */
exports.onAmericanaCancelledOrUpdated = functions.firestore
    .document('americanas/{id}')
    .onUpdate(async (change, context) => {
        const { id } = context.params;
        const beforeData = change.before.data() || {};
        const afterData = change.after.data() || {};

        const wasCancelled = ['cancelled', 'cancelada', 'suspendida', 'suspendido', 'anulado'].includes(beforeData.status);
        const isCancelled = ['cancelled', 'cancelada', 'suspendida', 'suspendido', 'anulado'].includes(afterData.status);

        if (!wasCancelled && isCancelled) {
            const title = '⛔ AMERICANA CANCELADA O SUSPENDIDA';
            const body = `La americana "${afterData.name || beforeData.name || 'Convocatoria'}" prevista para el ${afterData.date || ''} ha sido cancelada.`;
            const targetUrl = 'americanas';

            const gate = await getPushGateConfig();
            if (gate.approvalRequired || gate.globalPaused) {
                const queued = await enqueuePendingPush({
                    title,
                    body,
                    url: targetUrl,
                    topic: 'americanas',
                    icon: 'calendar-xmark',
                    source: 'event_cancelled_americana',
                    sourceLabel: '⛔ Americana Cancelada',
                    sourceId: id,
                    dedupeKey: `cancelled_americana_${id}`,
                    extraData: { id: `evt_cancelled_americana_${id}`, americanaId: String(id), isCancelled: true, type: 'cancelled_americana' }
                });
                return { queued: true, queueId: queued.id, id };
            }

            console.log(`⛔ [onAmericanaCancelledOrUpdated] Notificando cancelación de americana ${id}`);

            await sendTopicNotification('americanas', title, body, targetUrl, {
                id: `evt_cancelled_americana_${id}`,
                americanaId: String(id),
                isCancelled: true,
                type: 'cancelled_americana'
            }, `cancelled_americana_${id}`);

            await saveInAppNotificationForActivePlayers({
                title: title,
                body: body,
                icon: 'calendar-xmark',
                data: {
                    url: targetUrl,
                    id: `evt_cancelled_americana_${id}`,
                    isCancelled: true,
                    type: 'cancelled_americana'
                }
            });
        }
        return null;
    });

/**
 * Trigger: onAmericanaDeleted
 * Detecta si una americana se elimina de Firestore y encola o avisa según PushGate.
 */
exports.onAmericanaDeleted = functions.firestore
    .document('americanas/{id}')
    .onDelete(async (snapshot, context) => {
        const { id } = context.params;
        const data = snapshot.data() || {};

        const title = '⛔ AMERICANA ELIMINADA';
        const body = `La americana "${data.name || 'Convocatoria'}" ha sido eliminada por la organización.`;
        const targetUrl = 'americanas';

        const gate = await getPushGateConfig();
        if (gate.approvalRequired || gate.globalPaused) {
            const queued = await enqueuePendingPush({
                title,
                body,
                url: targetUrl,
                topic: 'americanas',
                icon: 'calendar-xmark',
                source: 'event_deleted_americana',
                sourceLabel: '🗑️ Americana Eliminada',
                sourceId: id,
                dedupeKey: `deleted_americana_${id}`,
                extraData: { id: `evt_cancelled_americana_${id}`, americanaId: String(id), isCancelled: true, type: 'deleted_americana' }
            });
            return { queued: true, queueId: queued.id, id };
        }

        console.log(`⛔ [onAmericanaDeleted] Notificando eliminación de americana ${id}`);

        await sendTopicNotification('americanas', title, body, targetUrl, {
            id: `evt_cancelled_americana_${id}`,
            americanaId: String(id),
            isCancelled: true,
            type: 'deleted_americana'
        }, `deleted_americana_${id}`);

        return null;
    });

/**
 * Trigger: onEntrenoCancelledOrUpdated
 * Detecta si un entreno ha sido cancelado o suspendido y encola o emite push según PushGate.
 */
exports.onEntrenoCancelledOrUpdated = functions.firestore
    .document('entrenos/{id}')
    .onUpdate(async (change, context) => {
        const { id } = context.params;
        const beforeData = change.before.data() || {};
        const afterData = change.after.data() || {};

        const wasCancelled = ['cancelled', 'cancelada', 'suspendida', 'suspendido', 'anulado'].includes(beforeData.status);
        const isCancelled = ['cancelled', 'cancelada', 'suspendida', 'suspendido', 'anulado'].includes(afterData.status);

        if (!wasCancelled && isCancelled) {
            const title = '⛔ ENTRENO CANCELADO O SUSPENDIDO';
            const body = `El entreno "${afterData.name || beforeData.name || 'Entrenamiento'}" previsto para el ${afterData.date || ''} ha sido cancelado.`;
            const targetUrl = 'entrenos';

            const gate = await getPushGateConfig();
            if (gate.approvalRequired || gate.globalPaused) {
                const queued = await enqueuePendingPush({
                    title,
                    body,
                    url: targetUrl,
                    topic: 'entrenos',
                    icon: 'calendar-xmark',
                    source: 'event_cancelled_entreno',
                    sourceLabel: '⛔ Entreno Cancelado',
                    sourceId: id,
                    dedupeKey: `cancelled_entreno_${id}`,
                    extraData: { id: `evt_cancelled_entreno_${id}`, entrenoId: String(id), isCancelled: true, type: 'cancelled_entreno' }
                });
                return { queued: true, queueId: queued.id, id };
            }

            console.log(`⛔ [onEntrenoCancelledOrUpdated] Notificando cancelación de entreno ${id}`);

            await sendTopicNotification('entrenos', title, body, targetUrl, {
                id: `evt_cancelled_entreno_${id}`,
                entrenoId: String(id),
                isCancelled: true,
                type: 'cancelled_entreno'
            }, `cancelled_entreno_${id}`);

            await saveInAppNotificationForActivePlayers({
                title: title,
                body: body,
                icon: 'calendar-xmark',
                data: {
                    url: targetUrl,
                    id: `evt_cancelled_entreno_${id}`,
                    isCancelled: true,
                    type: 'cancelled_entreno'
                }
            });
        }
        return null;
    });

/**
 * Trigger: onEntrenoDeleted
 * Detecta si un entreno se elimina de Firestore y encola o avisa según PushGate.
 */
exports.onEntrenoDeleted = functions.firestore
    .document('entrenos/{id}')
    .onDelete(async (snapshot, context) => {
        const { id } = context.params;
        const data = snapshot.data() || {};

        const title = '⛔ ENTRENO ELIMINADO';
        const body = `El entreno "${data.name || 'Entrenamiento'}" ha sido eliminado por la organización.`;
        const targetUrl = 'entrenos';

        const gate = await getPushGateConfig();
        if (gate.approvalRequired || gate.globalPaused) {
            const queued = await enqueuePendingPush({
                title,
                body,
                url: targetUrl,
                topic: 'entrenos',
                icon: 'calendar-xmark',
                source: 'event_deleted_entreno',
                sourceLabel: '🗑️ Entreno Eliminado',
                sourceId: id,
                dedupeKey: `deleted_entreno_${id}`,
                extraData: { id: `evt_cancelled_entreno_${id}`, entrenoId: String(id), isCancelled: true, type: 'deleted_entreno' }
            });
            return { queued: true, queueId: queued.id, id };
        }

        console.log(`⛔ [onEntrenoDeleted] Notificando eliminación de entreno ${id}`);

        await sendTopicNotification('entrenos', title, body, targetUrl, {
            id: `evt_cancelled_entreno_${id}`,
            entrenoId: String(id),
            isCancelled: true,
            type: 'deleted_entreno'
        }, `deleted_entreno_${id}`);

        return null;
    });

// ==========================================
// 8. SOMOSPADEL JOURNAL - NOTICIA DEL DÍA AUTOMÁTICA (PUSH Y CRON)
// ==========================================

/**
 * Selecciona de forma rotativa y coherente el artículo del día.
 * Utiliza el día del año en la zona de Madrid (1-366) y previene repetición inmediata del día anterior.
 */
function selectDailyNewsArticle(date = new Date(), previousArticleId = null) {
    if (!JOURNAL_DAILY_ARTICLES || JOURNAL_DAILY_ARTICLES.length === 0) {
        return null;
    }
    const dayOfYear = getMadridDayOfYear(date);
    let selectedIndex = dayOfYear % JOURNAL_DAILY_ARTICLES.length;
    let article = JOURNAL_DAILY_ARTICLES[selectedIndex];

    if (previousArticleId && article.id === previousArticleId && JOURNAL_DAILY_ARTICLES.length > 1) {
        selectedIndex = (selectedIndex + 1) % JOURNAL_DAILY_ARTICLES.length;
        article = JOURNAL_DAILY_ARTICLES[selectedIndex];
    }
    return article;
}

exports.JOURNAL_DAILY_ARTICLES = JOURNAL_DAILY_ARTICLES;
exports.JOURNAL_CATALOG = JOURNAL_DAILY_ARTICLES;
exports.selectDailyNewsArticle = selectDailyNewsArticle;
exports.getDailyNewsArticle = selectDailyNewsArticle;

/**
 * Obtiene la fecha en formato YYYY-MM-DD en la zona horaria de Madrid.
 */
function getMadridDateStr(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(date);
}

/**
 * Obtiene el día del año (1-366) en la zona horaria de Madrid para rotación determinista diaria.
 */
function getMadridDayOfYear(date = new Date()) {
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Madrid',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric'
    });
    const parts = formatter.formatToParts(date);
    const y = parseInt(parts.find(p => p.type === 'year').value, 10);
    const m = parseInt(parts.find(p => p.type === 'month').value, 10) - 1;
    const d = parseInt(parts.find(p => p.type === 'day').value, 10);

    const madridDay = new Date(Date.UTC(y, m, d));
    const startOfYear = new Date(Date.UTC(y, 0, 1));
    const diff = madridDay - startOfYear;
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay) + 1;
}

/**
 * Lógica central para seleccionar y emitir la Noticia del Día de SomosPadel Journal.
 * Invocada automáticamente cada día a las 11:00 AM (Europe/Madrid) o manualmente por un Administrador.
 */
async function executeDailyNewsPush(options = {}) {
    const { articleId, force = false, triggeredBy = 'cron', approvedBySuperAdmin = false } = options;
    const now = new Date();
    const todayStr = getMadridDateStr(now);

    // 1. Obtener estado previo guardado en Firestore
    const stateRef = db.collection('system_config').doc('daily_news_state');
    const stateDoc = await stateRef.get();
    const stateData = stateDoc.exists ? stateDoc.data() : {};

    // 2. Si es cron automático y ya se envió hoy (o ya se encoló hoy), evitar envíos repetidos
    if (!force && (stateData.lastSentDate === todayStr || stateData.lastQueuedDate === todayStr)) {
        console.log(`ℹ️ [DailyNewsPush] Noticia del día ya procesada hoy (${todayStr}): "${stateData.title}". Omitiendo.`);
        return {
            skipped: true,
            reason: 'already_sent_today',
            date: todayStr,
            article: { id: stateData.articleId, title: stateData.title }
        };
    }

    // 3. Selección del artículo del catálogo curado
    let article = null;
    if (articleId) {
        article = JOURNAL_DAILY_ARTICLES.find(a => a.id === articleId);
    }

    if (!article) {
        article = selectDailyNewsArticle(now, stateData.articleId);
    }

    if (!article) {
        throw new Error('No fue posible seleccionar un artículo del catálogo de SomosPadel Journal.');
    }

    const title = `📰 NOTICIA DEL DÍA: ${article.title}`;
    const body = article.summary || article.body || 'Descubre la táctica y novedades de hoy en SomosPadel Barcelona.';
    const targetUrl = `dashboard?article=${article.id}`;
    const notifId = `news_${todayStr}_${article.id}`;
    const tag = `daily_news_${todayStr}`;

    const gate = await getPushGateConfig();
    if ((gate.approvalRequired || gate.globalPaused) && approvedBySuperAdmin !== true) {
        const queued = await enqueuePendingPush({
            title,
            body,
            url: targetUrl,
            topic: 'all_players',
            icon: article.icon || 'newspaper',
            source: triggeredBy === 'cron' ? 'daily_news_cron' : 'daily_news_manual',
            sourceLabel: '📰 Noticia del Día (11:00)',
            sourceId: article.id,
            dedupeKey: `daily_news_${todayStr}_${article.id}`,
            extraData: {
                id: notifId,
                articleId: article.id,
                type: 'daily_news',
                category: article.category || 'SOMOSPADEL JOURNAL'
            }
        });

        await stateRef.set({
            lastQueuedDate: todayStr,
            articleId: article.id,
            title: article.title,
            summary: body,
            queuedAt: admin.firestore.FieldValue.serverTimestamp(),
            queuedVia: triggeredBy,
            queueId: queued.id
        }, { merge: true });

        return {
            success: true,
            queued: true,
            queueId: queued.id,
            date: todayStr,
            article: {
                id: article.id,
                title: article.title,
                category: article.category,
                summary: body
            },
            timestamp: new Date().toISOString()
        };
    }

    console.log(`🚀 [DailyNewsPush] Emitiendo Noticia del Día (${todayStr}): "${title}" [Origen: ${triggeredBy}]`);

    // 4. Emisión FCM Push única al Topic principal 'all_players' (eliminado envío redundante al topic 'news')
    const pushResult = await sendTopicNotification('all_players', title, body, targetUrl, {
        id: notifId,
        articleId: article.id,
        type: 'daily_news',
        url: targetUrl,
        icon: article.icon || 'newspaper',
        category: article.category || 'SOMOSPADEL JOURNAL'
    }, tag);

    // 5. Guardar en el cajón de notificaciones de los jugadores activos
    const inAppCount = await saveInAppNotificationForActivePlayers({
        title: title,
        body: body,
        icon: article.icon || 'newspaper',
        data: {
            url: targetUrl,
            id: notifId,
            articleId: article.id,
            type: 'daily_news',
            icon: article.icon || 'newspaper',
            category: article.category || 'SOMOSPADEL JOURNAL'
        }
    });

    // 6. Persistir registro en Firestore en system_config/daily_news_state
    const updatePayload = {
        lastSentDate: todayStr,
        articleId: article.id,
        title: article.title,
        summary: body,
        category: article.category || 'SOMOSPADEL JOURNAL',
        sentAt: admin.firestore.FieldValue.serverTimestamp(),
        sentVia: triggeredBy,
        targetUrl: targetUrl,
        inAppPlayersCount: inAppCount,
        lastPushResult: pushResult
    };

    await stateRef.set(updatePayload, { merge: true });

    return {
        success: true,
        queued: false,
        date: todayStr,
        article: {
            id: article.id,
            title: article.title,
            category: article.category,
            summary: body
        },
        pushResult,
        inAppPlayersCount: inAppCount,
        timestamp: new Date().toISOString()
    };
}

/**
 * Cron Diario: Emisión automática de la Noticia del Día a las 11:00 AM (Europe/Madrid).
 * Notificación push a todos los jugadores aunque tengan el teléfono o app totalmente cerrados.
 */
exports.scheduledDailyNewsPush = functions.pubsub
    .schedule('0 11 * * *')
    .timeZone('Europe/Madrid')
    .onRun(async (context) => {
        console.log('⏰ [scheduledDailyNewsPush] Iniciando cron diario de Noticia del Día (11:00 AM Europe/Madrid)...');
        try {
            const result = await executeDailyNewsPush({ force: false, triggeredBy: 'cron' });
            console.log('✅ [scheduledDailyNewsPush] Tarea diaria completada con éxito:', result);
            return result;
        } catch (error) {
            console.error('❌ [scheduledDailyNewsPush] Error en la ejecución diaria:', error);
            return { success: false, error: error.message };
        }
    });

/**
 * Cron Diario Multi-Noticia (08:00 y 16:00 Europe/Madrid):
 * Publica automáticamente 2 noticias nuevas por ciclo (4 noticias nuevas cada día)
 * en Firestore (`blog_posts`) con imágenes siempre nuevas y únicas por día/artículo.
 */
exports.scheduledDailyJournalPublisher = functions.pubsub
    .schedule('0 8,16 * * *')
    .timeZone('Europe/Madrid')
    .onRun(async () => {
        const now = new Date();
        const todayStr = now.toISOString().slice(0, 10);
        const slotBatch = now.getUTCHours() < 12 ? 0 : 1; // 0 = edición mañana, 1 = edición tarde
        const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        const localFallbacks = [
            'img/blog/padel_volley_net.jpg',
            'img/blog/padel_sunset_smash.jpg',
            'img/blog/padel_carbon_macro.jpg',
            'img/blog/padel_doubles_team.jpg',
            'img/blog/padel_training_clinic.jpg',
            'img/blog/padel_warmup_health.jpg',
            'img/blog/padel_hydration_bench.jpg',
            'img/blog/padel_night_tournament.jpg'
        ];

        const promptByCategory = (cat = '') => {
            const c = cat.toLowerCase();
            if (c.includes('material')) return 'macro studio sports photo of carbon fiber padel racket and yellow balls on blue padel turf, crisp lighting, no text';
            if (c.includes('salud')) return 'athletic padel player warming up with resistance band beside blue glass padel court, morning sunlight, no text';
            if (c.includes('nutrici')) return 'sports isotonic hydration bottle and fresh fruit on padel court bench with blue glass court behind, no text';
            if (c.includes('mental') || c.includes('comunidad')) return 'two padel doubles teammates celebrating and fist bumping on modern indoor blue padel court, no text';
            if (c.includes('torneo') || c.includes('ranking')) return 'illuminated outdoor blue glass padel courts at night tournament with players rallying under LED floodlights, no text';
            return 'dynamic sports photography of padel player hitting sharp volley at the net in blue glass court Barcelona, dramatic lighting, no text';
        };

        try {
            const publishedIds = [];
            for (let i = 0; i < 2; i++) {
                const idx = (dayOfYear * 4 + slotBatch * 2 + i) % JOURNAL_DAILY_ARTICLES.length;
                const base = JOURNAL_DAILY_ARTICLES[idx];
                if (!base) continue;

                const docId = `daily_${todayStr}_b${slotBatch}_${i}_${base.id}`;
                const seed = (now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) * 97 + slotBatch * 31 + i * 17;
                const freshImageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(promptByCategory(base.category))}?width=960&height=540&nologo=true&seed=${seed}`;
                const fallbackImageUrl = localFallbacks[(dayOfYear + slotBatch * 2 + i) % localFallbacks.length];

                await db.collection('blog_posts').doc(docId).set({
                    id: docId,
                    title: base.title,
                    category: base.category || '💡 CONSEJOS',
                    snippet: base.summary,
                    content: base.body,
                    imageUrl: freshImageUrl,
                    freshImageUrl,
                    fallbackImageUrl,
                    date: 'Hoy',
                    readTime: '3 min',
                    isFreshDaily: true,
                    timestamp: Date.now() - i * 1000,
                    publishedDate: todayStr,
                    source: 'scheduledDailyJournalPublisher'
                }, { merge: true });

                publishedIds.push(docId);
            }

            // Limpiar publicaciones automáticas antiguas (>10 días) para mantener la colección ligera
            const tenDaysAgo = Date.now() - (10 * 24 * 60 * 60 * 1000);
            const oldSnap = await db.collection('blog_posts')
                .where('source', '==', 'scheduledDailyJournalPublisher')
                .where('timestamp', '<', tenDaysAgo)
                .limit(20)
                .get();

            if (!oldSnap.empty) {
                const batch = db.batch();
                oldSnap.docs.forEach(d => batch.delete(d.ref));
                await batch.commit();
            }

            console.log(`✅ [scheduledDailyJournalPublisher] Publicadas ${publishedIds.length} noticias frescas hoy (${todayStr}):`, publishedIds);
            return { success: true, published: publishedIds.length, publishedIds };
        } catch (err) {
            console.error('❌ [scheduledDailyJournalPublisher] Error publicando noticias diarias:', err);
            return { success: false, error: err.message };
        }
    });

/**
 * Callable Function para SuperAdmin / Pruebas Técnicas:
 * Permite emitir inmediatamente la Noticia del Día bajo demanda con permisos de administrador.
 */
exports.sendDailyNewsPushNow = functions.https.onCall(async (data, context) => {
    // 1. Verificar autenticación
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Acceso denegado: solo usuarios autenticados.');
    }

    // 2. Exigir permisos de SuperAdmin
    const isSuperAdmin = await checkCallerIsSuperAdmin(context);
    if (!isSuperAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'Solo SuperAdmin puede preparar o emitir la Noticia del Día.');
    }

    const { articleId, force = true, approvedBySuperAdmin = false, queueOnly = false } = data || {};

    try {
        const result = await executeDailyNewsPush({
            articleId,
            force: force !== false,
            triggeredBy: `manual_${context.auth.uid}`,
            approvedBySuperAdmin: Boolean(approvedBySuperAdmin === true && !queueOnly)
        });

        return {
            success: true,
            queued: Boolean(result.queued),
            queueId: result.queueId || null,
            article: result.article,
            timestamp: result.timestamp || new Date().toISOString(),
            date: result.date,
            inAppPlayersCount: result.inAppPlayersCount || 0,
            skipped: result.skipped || false
        };
    } catch (err) {
        console.error('❌ [sendDailyNewsPushNow] Error en emisión manual:', err);
        throw new functions.https.HttpsError('internal', err.message || 'Error al emitir la noticia del día.');
    }
});

/**
 * Callable: sendTestPushToSelf
 * Envía una notificación push de prueba EXCLUSIVAMENTE a los dispositivos del SuperAdmin solicitante.
 * No crea documento en broadcasts ni notifica a ningún jugador.
 */
exports.sendTestPushToSelf = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Acceso denegado: solo usuarios autenticados.');
    }
    const isSuperAdmin = await checkCallerIsSuperAdmin(context);
    if (!isSuperAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'Solo SuperAdmin puede enviar pruebas push.');
    }

    const targetUid = (data && data.targetUserId) ? String(data.targetUserId).trim() : context.auth.uid;
    const clean = sanitizePushText(data?.title || 'Prueba Push SomosPadel', data?.body || 'Vista previa en tu dispositivo.');
    const testTitle = `[PRUEBA] ${clean.title}`;
    const testBody = clean.body;
    const targetUrl = String(data?.url || 'dashboard').trim();

    const devicesSnap = await db.collection('players').doc(targetUid).collection('devices').get();
    const userDoc = await db.collection('players').doc(targetUid).get();
    const userData = userDoc.exists ? userDoc.data() : null;

    const tokensSet = new Set();
    devicesSnap.forEach(doc => {
        const t = doc.data()?.token ? String(doc.data().token).trim() : '';
        if (t.length > 10 && !t.startsWith('http://') && !t.startsWith('https://')) {
            tokensSet.add(t);
        }
    });
    if (tokensSet.size === 0 && userData && typeof userData.fcm_token === 'string') {
        const legacy = userData.fcm_token.trim();
        if (legacy.length > 10 && !legacy.startsWith('http://') && !legacy.startsWith('https://')) {
            tokensSet.add(legacy);
        }
    }

    const tokens = Array.from(tokensSet);
    if (tokens.length === 0) {
        return { success: false, devicesCount: 0, message: 'No tienes tokens FCM registrados en tu perfil de SuperAdmin.' };
    }

    const fullLink = buildFullLink(targetUrl);
    const multicast = {
        tokens,
        notification: { title: testTitle, body: testBody },
        data: {
            url: targetUrl,
            title: testTitle,
            body: testBody,
            type: 'superadmin_test',
            isSuperAdminTest: 'true'
        },
        android: {
            priority: 'high',
            notification: {
                sound: 'default',
                channelId: 'somospadel_high_priority',
                tag: `test_self_${Date.now()}`
            }
        },
        apns: {
            headers: { 'apns-priority': '10', 'apns-push-type': 'alert' },
            payload: { aps: { alert: { title: testTitle, body: testBody }, sound: 'default', badge: 1 } }
        },
        webpush: {
            headers: { Urgency: 'high', TTL: '3600' },
            notification: {
                title: testTitle,
                body: testBody,
                icon: '/img/logo_somospadel.png',
                badge: '/img/badge_somospadel.png',
                color: '#CCFF00',
                tag: `test_self_${Date.now()}`,
                renotify: true
            },
            fcmOptions: { link: fullLink }
        }
    };

    const response = await admin.messaging().sendEachForMulticast(multicast);
    console.log(`🧪 [sendTestPushToSelf] Prueba enviada solo a ${targetUid}: ${response.successCount}/${tokens.length} dispositivos.`);
    return {
        success: response.successCount > 0,
        devicesCount: tokens.length,
        successCount: response.successCount,
        failureCount: response.failureCount
    };
});

/**
 * Callable: approveAndSendPendingPush
 * Valida y publica UNA sola vez un elemento de pending_push_queue hacia broadcasts.
 */
exports.approveAndSendPendingPush = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Acceso denegado: solo usuarios autenticados.');
    }
    const isSuperAdmin = await checkCallerIsSuperAdmin(context);
    if (!isSuperAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'Solo SuperAdmin puede aprobar y emitir Push masivas.');
    }

    const gate = await getPushGateConfig();
    if (gate.globalPaused) {
        throw new functions.https.HttpsError('failed-precondition', 'La Pausa Global de Push está activada. Reanuda los envíos antes de aprobar.');
    }

    const { queueId, title, body, url, topic } = data || {};
    if (!queueId) {
        throw new functions.https.HttpsError('invalid-argument', 'queueId es obligatorio.');
    }

    const queueRef = db.collection('pending_push_queue').doc(String(queueId));
    const queueDoc = await queueRef.get();
    if (!queueDoc.exists) {
        throw new functions.https.HttpsError('not-found', 'Elemento no encontrado en la bandeja de validación.');
    }

    const qData = queueDoc.data() || {};
    if (qData.status !== 'pending') {
        throw new functions.https.HttpsError('failed-precondition', `Este aviso ya fue procesado (estado: ${qData.status}).`);
    }

    const clean = sanitizePushText(title || qData.title, body || qData.body);
    const targetUrl = String(url || qData.url || 'dashboard').trim();
    const targetTopic = String(topic || qData.topic || 'all_players').trim();

    const callerDoc = await db.collection('players').doc(context.auth.uid).get();
    const reviewerName = callerDoc.exists ? (callerDoc.data().name || 'SuperAdmin') : 'SuperAdmin';

    const broadcastRef = await db.collection('broadcasts').add({
        title: clean.title,
        body: clean.body,
        message: clean.body,
        url: targetUrl,
        topic: targetTopic,
        icon: qData.icon || 'bullhorn',
        authorName: reviewerName,
        author_name: reviewerName,
        createdBy: context.auth.uid,
        approvedBySuperAdmin: true,
        approvedByUid: context.auth.uid,
        fromQueueId: queueRef.id,
        source: qData.source || 'pending_queue',
        type: (qData.extraData && qData.extraData.type) || 'broadcast',
        status: 'published',
        createdAt: new Date().toISOString(),
        timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    await queueRef.set({
        status: 'approved_sent',
        title: clean.title,
        body: clean.body,
        url: targetUrl,
        topic: targetTopic,
        sentBroadcastId: broadcastRef.id,
        reviewedBy: context.auth.uid,
        reviewedByName: reviewerName,
        reviewedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    console.log(`✅ [approveAndSendPendingPush] Queue ${queueRef.id} aprobado por ${context.auth.uid} -> broadcast ${broadcastRef.id}`);
    return {
        success: true,
        queueId: queueRef.id,
        broadcastId: broadcastRef.id,
        title: clean.title,
        body: clean.body
    };
});

// ==========================================
// 12. TELEMETRÍA Y CONTROL DE SESIONES PARA NOTIFICACIONES
// ==========================================

/**
 * Helper: resuelve un documento de jugador por ID, teléfono o email en servidor
 */
async function resolvePlayerDocServer(identifier) {
    const raw = String(identifier || '').trim();
    if (!raw) return null;

    const cleanDigits = raw.replace(/\D/g, '');
    const variants = [];
    const seen = new Set();
    const pushVariant = (v) => {
        const s = String(v || '').trim();
        if (s && !seen.has(s)) {
            seen.add(s);
            variants.push(s);
        }
    };

    if (cleanDigits) {
        if (cleanDigits.length === 11 && cleanDigits.startsWith('34')) {
            pushVariant(cleanDigits.substring(2));
        } else if (cleanDigits.length > 11 && cleanDigits.startsWith('0034')) {
            pushVariant(cleanDigits.substring(4));
        }
        pushVariant(cleanDigits);
        if (cleanDigits.length === 9) {
            pushVariant('34' + cleanDigits);
            pushVariant('+34' + cleanDigits);
        }
    }
    pushVariant(raw);

    // 1. Búsqueda directa por ID de documento (exacto o u_<variante>)
    for (const v of variants) {
        const directSnap = await db.collection('players').doc(v).get();
        if (directSnap.exists) return directSnap;
        if (/^\+?\d+$/.test(v)) {
            const prefixedSnap = await db.collection('players').doc('u_' + v.replace(/^\+/, '')).get();
            if (prefixedSnap.exists) return prefixedSnap;
        }
    }

    // 2. Búsqueda por campo phone
    for (const v of variants) {
        const phoneSnap = await db.collection('players').where('phone', '==', v).limit(1).get();
        if (!phoneSnap.empty) return phoneSnap.docs[0];
        if (/^\d+$/.test(v)) {
            const numSnap = await db.collection('players').where('phone', '==', Number(v)).limit(1).get();
            if (!numSnap.empty) return numSnap.docs[0];
        }
    }

    // 3. Búsqueda por email
    if (raw.includes('@')) {
        const emailLower = raw.toLowerCase();
        const emailSnap = await db.collection('players').where('email', '==', emailLower).limit(1).get();
        if (!emailSnap.empty) return emailSnap.docs[0];
        if (emailLower.endsWith('@somospadel.com')) {
            const localPart = emailLower.split('@')[0];
            if (localPart && localPart !== raw) {
                return await resolvePlayerDocServer(localPart);
            }
        }
    }

    return null;
}

/**
 * Helper: verifica contraseña contra auth_credentials o campo legado en players
 */
async function verifyAndUpgradePlayerPassword(playerId, pData, plainPassword) {
    const cleanPass = String(plainPassword || '').trim();
    if (!cleanPass) return { valid: false, reason: 'empty_password' };

    const credRef = db.collection('auth_credentials').doc(playerId);
    const credSnap = await credRef.get();
    const credData = credSnap.exists ? (credSnap.data() || {}) : null;

    let valid = false;
    let shouldUpgradeToScrypt = false;

    if (credData && credData.passwordHash) {
        if (verifyScryptHash(cleanPass, credData.passwordHash)) {
            valid = true;
        } else if (credData.legacySha256) {
            const hExact = sha256Hex(cleanPass);
            const hUpper = sha256Hex(cleanPass.toUpperCase());
            const hLower = sha256Hex(cleanPass.toLowerCase());
            if (
                timingSafeStringEqual(credData.legacySha256, hExact) ||
                timingSafeStringEqual(credData.legacySha256, hUpper) ||
                timingSafeStringEqual(credData.legacySha256, hLower)
            ) {
                valid = true;
                shouldUpgradeToScrypt = true;
            }
        }
    } else if (pData && pData.password) {
        const stored = String(pData.password).trim();
        if (stored.startsWith('scrypt$')) {
            valid = verifyScryptHash(cleanPass, stored);
            shouldUpgradeToScrypt = true;
        } else {
            const hExact = sha256Hex(cleanPass);
            const hUpper = sha256Hex(cleanPass.toUpperCase());
            const hLower = sha256Hex(cleanPass.toLowerCase());
            if (
                timingSafeStringEqual(stored, hExact) ||
                timingSafeStringEqual(stored, hUpper) ||
                timingSafeStringEqual(stored, hLower) ||
                timingSafeStringEqual(stored, cleanPass) ||
                timingSafeStringEqual(stored, cleanPass.toUpperCase()) ||
                timingSafeStringEqual(stored, cleanPass.toLowerCase())
            ) {
                valid = true;
                shouldUpgradeToScrypt = true;
            }
        }
    } else {
        return { valid: false, reason: 'no_password_configured' };
    }

    if (valid && (shouldUpgradeToScrypt || (pData && pData.password))) {
        const newScrypt = hashPasswordScrypt(cleanPass);
        await credRef.set({
            passwordHash: newScrypt,
            algorithm: 'scrypt',
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            legacySha256: admin.firestore.FieldValue.delete()
        }, { merge: true });

        if (pData && pData.password !== undefined) {
            await db.collection('players').doc(playerId).update({
                password: admin.firestore.FieldValue.delete()
            }).catch(() => {});
        }
    }

    return { valid, reason: valid ? 'ok' : 'mismatch' };
}

/**
 * Callable: authenticatePlayer (y alias seguro createAuthTokenForPlayer)
 * Verifica credenciales en servidor (con scrypt + protección anti-fuerza bruta)
 * y emite un Custom Token oficial de Firebase Auth.
 */
exports.authenticatePlayer = functions.https.onCall(async (data, context) => {
    const rawIdentifier = (data && (data.identifier || data.playerId || data.phone || data.email)) || '';
    const rawPassword = (data && data.password) || '';
    const requireStaff = Boolean(data && data.requireStaff === true);

    const identifier = String(rawIdentifier).trim();
    const password = String(rawPassword).trim();

    if (!identifier || !password) {
        throw new functions.https.HttpsError('invalid-argument', 'Se requiere identificador y contraseña.');
    }

    const playerDoc = await resolvePlayerDocServer(identifier);
    if (!playerDoc || !playerDoc.exists) {
        throw new functions.https.HttpsError('unauthenticated', 'Credenciales incorrectas.');
    }

    const playerId = playerDoc.id;
    const pData = playerDoc.data() || {};

    // Protección anti-fuerza bruta en colección solo-servidor
    const secRef = db.collection('auth_security').doc(playerId);
    const secSnap = await secRef.get();
    const secData = secSnap.exists ? (secSnap.data() || {}) : {};
    const now = Date.now();
    if (secData.lockedUntil && Number(secData.lockedUntil) > now) {
        throw new functions.https.HttpsError('resource-exhausted', 'Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo.');
    }

    if (pData.status === 'blocked') {
        throw new functions.https.HttpsError('permission-denied', 'Tu cuenta ha sido bloqueada.');
    }
    if (pData.status === 'pending') {
        throw new functions.https.HttpsError('failed-precondition', 'Tu cuenta está pendiente de validación por un administrador.');
    }

    if (requireStaff && !hasStaffOrDelegatedAccess(pData)) {
        throw new functions.https.HttpsError('permission-denied', 'Este usuario no tiene permisos de administración o staff.');
    }

    const verifyResult = await verifyAndUpgradePlayerPassword(playerId, pData, password);
    if (!verifyResult.valid) {
        if (verifyResult.reason === 'no_password_configured') {
            throw new functions.https.HttpsError('failed-precondition', 'Tu cuenta aún no tiene contraseña configurada. Solicita activación al administrador.');
        }
        const attempts = (Number(secData.failedAttempts) || 0) + 1;
        const lockPatch = {
            failedAttempts: attempts,
            lastFailedAt: admin.firestore.FieldValue.serverTimestamp()
        };
        if (attempts >= 5) {
            lockPatch.lockedUntil = now + (15 * 60 * 1000);
        }
        await secRef.set(lockPatch, { merge: true });
        throw new functions.https.HttpsError('unauthenticated', 'Credenciales incorrectas.');
    }

    // Resetear contador de fallos tras login válido
    if (secSnap.exists) {
        await secRef.delete().catch(() => {});
    }

    // Sincronización best-effort con Firebase Auth
    try {
        await admin.auth().updateUser(playerId, { password }).catch(async (err) => {
            if (err && err.code === 'auth/user-not-found') {
                const digits = String(pData.phone || '').replace(/\D/g, '');
                const emailForAuth = (pData.email && String(pData.email).includes('@'))
                    ? String(pData.email).trim().toLowerCase()
                    : (digits ? `${digits}@somospadel.com` : undefined);
                await admin.auth().createUser({
                    uid: playerId,
                    email: emailForAuth,
                    password,
                    displayName: pData.name || 'Jugador SomosPadel'
                }).catch(() => {});
            }
        });
    } catch (_) {}

    try {
        const claims = { role: pData.role || 'player' };
        if (pData.orgId) claims.orgId = pData.orgId;
        const customToken = await admin.auth().createCustomToken(playerId, claims);
        return {
            success: true,
            customToken,
            playerId,
            user: sanitizePlayerForClient(playerId, pData)
        };
    } catch (e) {
        console.error('❌ [authenticatePlayer] Error generando custom token:', e);
        throw new functions.https.HttpsError('internal', 'No se pudo iniciar sesión en este momento.');
    }
});

// Alias seguro de compatibilidad: obliga verificación de contraseña
exports.createAuthTokenForPlayer = exports.authenticatePlayer;

/**
 * Callable: authenticateAdminPin
 * Valida PIN administrativo en servidor con protección anti-fuerza bruta y emite
 * un Custom Token oficial (no anónimo) con el claim 'role' para Firestore Rules.
 */
exports.authenticateAdminPin = functions.https.onCall(async (data) => {
    const cleanPin = String((data && data.pin) || '').trim();
    if (!cleanPin) {
        throw new functions.https.HttpsError('invalid-argument', 'Se requiere la clave de acceso.');
    }

    const secRef = db.collection('auth_security').doc('admin_pin_gate');
    const secSnap = await secRef.get();
    const secData = secSnap.exists ? (secSnap.data() || {}) : {};
    const now = Date.now();
    if (secData.lockedUntil && Number(secData.lockedUntil) > now) {
        throw new functions.https.HttpsError('resource-exhausted', 'Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo.');
    }

    const ADMIN_PIN_MAP = [
        { pin: 'NOA21', uid: 'admin_pin_super_admin', role: 'super_admin', name: 'Super Admin' },
        { pin: 'noa21', uid: 'admin_pin_super_admin', role: 'super_admin', name: 'Super Admin' },
        { pin: '501501', uid: 'admin_pin_admin', role: 'admin', name: 'Admin' },
        { pin: '210021', uid: 'admin_pin_organizador_bcn', role: 'organizador_bcn', name: 'Organizador SomosPadel BCN' },
        { pin: '808808', uid: 'admin_pin_organizer', role: 'organizer', name: 'Organizador Club' },
        { pin: '202020', uid: 'admin_pin_captain', role: 'captain', name: 'Capitán' }
    ];

    let matched = null;
    for (const entry of ADMIN_PIN_MAP) {
        if (timingSafeStringEqual(cleanPin, entry.pin)) {
            matched = entry;
            break;
        }
    }

    if (!matched) {
        const attempts = (Number(secData.failedAttempts) || 0) + 1;
        const lockPatch = {
            failedAttempts: attempts,
            lastFailedAt: admin.firestore.FieldValue.serverTimestamp()
        };
        if (attempts >= 8) {
            lockPatch.lockedUntil = now + (15 * 60 * 1000);
        }
        await secRef.set(lockPatch, { merge: true }).catch(() => {});
        throw new functions.https.HttpsError('permission-denied', 'CLAVE DE ACCESO INCORRECTA');
    }

    if (secSnap.exists) {
        await secRef.delete().catch(() => {});
    }

    const claims = { role: matched.role };
    const customToken = await admin.auth().createCustomToken(matched.uid, claims);
    return {
        success: true,
        customToken,
        user: {
            id: matched.uid,
            uid: matched.uid,
            name: matched.name,
            role: matched.role,
            status: 'active'
        }
    };
});

/**
 * Callable: setPlayerPassword
 * Permite a Staff (o al propio usuario verificando su clave actual) establecer una nueva contraseña segura (scrypt).
 */
exports.setPlayerPassword = functions.https.onCall(async (data, context) => {
    if (!context.auth || isAnonymousAuth(context)) {
        throw new functions.https.HttpsError('unauthenticated', 'Debes iniciar sesión.');
    }

    const { targetUid, newPassword, currentPassword } = data || {};
    const uid = String(targetUid || context.auth.uid).trim();
    const cleanNew = String(newPassword || '').trim();

    if (!uid || cleanNew.length < 5) {
        throw new functions.https.HttpsError('invalid-argument', 'La contraseña debe tener al menos 5 caracteres.');
    }

    const isSelf = uid === context.auth.uid;
    const isStaffCaller = await checkCallerIsStaff(context);
    const isSuperAdminCaller = await checkCallerIsSuperAdmin(context);

    if (!isSelf && !isStaffCaller) {
        throw new functions.https.HttpsError('permission-denied', 'No tienes permisos para cambiar esta contraseña.');
    }

    const targetSnap = await db.collection('players').doc(uid).get();
    if (!targetSnap.exists) {
        throw new functions.https.HttpsError('not-found', 'Jugador no encontrado.');
    }
    const targetData = targetSnap.data() || {};
    const targetRole = String(targetData.role || '').toLowerCase().trim();

    if (!isSelf && SUPER_ADMIN_ROLES.includes(targetRole) && !isSuperAdminCaller) {
        throw new functions.https.HttpsError('permission-denied', 'Solo un SuperAdmin puede cambiar la contraseña de otro SuperAdmin.');
    }

    if (isSelf && !isStaffCaller) {
        if (!currentPassword) {
            throw new functions.https.HttpsError('invalid-argument', 'Debes indicar tu contraseña actual.');
        }
        const check = await verifyAndUpgradePlayerPassword(uid, targetData, currentPassword);
        if (!check.valid) {
            throw new functions.https.HttpsError('unauthenticated', 'La contraseña actual no es correcta.');
        }
    }

    await db.collection('auth_credentials').doc(uid).set({
        passwordHash: hashPasswordScrypt(cleanNew),
        algorithm: 'scrypt',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: context.auth.uid,
        legacySha256: admin.firestore.FieldValue.delete()
    }, { merge: true });

        await db.collection('players_private').doc(uid).set({
            plain_password: cleanNew,
            phone: targetData.phone || '',
            name: targetData.name || '',
            updated_at: admin.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(() => {});

        await db.collection('players').doc(uid).update({
            password: sha256Hex(cleanNew)
        }).catch(() => {});

    await admin.auth().updateUser(uid, { password: cleanNew }).catch(() => {});
    return { success: true, targetUid: uid };
});

/**
 * Callable: migratePlayerPrivacyAndCredentials
 * Migra contraseñas heredadas fuera de 'players' a 'auth_credentials' (solo-servidor)
 * y replica datos personales (phone, email) a 'players_private'. Solo SuperAdmin.
 */
exports.migratePlayerPrivacyAndCredentials = functions.https.onCall(async (data, context) => {
    const isSuperAdmin = await checkCallerIsSuperAdmin(context);
    if (!isSuperAdmin) {
        throw new functions.https.HttpsError('permission-denied', 'Solo SuperAdmin puede ejecutar la migración de seguridad.');
    }

    const snap = await db.collection('players').get();
    let migratedPasswords = 0;
    let syncedPrivateProfiles = 0;

    for (const doc of snap.docs) {
        const p = doc.data() || {};
        if (p.password !== undefined && p.password !== null && String(p.password).trim() !== '') {
            const rawStored = String(p.password).trim();
            const credRef = db.collection('auth_credentials').doc(doc.id);
            if (rawStored.startsWith('scrypt$')) {
                await credRef.set({ passwordHash: rawStored, algorithm: 'scrypt', migratedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
            } else if (/^[a-f0-9]{64}$/i.test(rawStored)) {
                await credRef.set({ legacySha256: rawStored.toLowerCase(), algorithm: 'legacy_sha256', migratedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
            } else {
                await credRef.set({ passwordHash: hashPasswordScrypt(rawStored), algorithm: 'scrypt', migratedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
            }
            await doc.ref.update({ password: admin.firestore.FieldValue.delete() });
            migratedPasswords++;
        }

        const privatePatch = {};
        if (p.phone !== undefined) privatePatch.phone = p.phone;
        if (p.email !== undefined) privatePatch.email = p.email;
        if (Object.keys(privatePatch).length > 0) {
            privatePatch.updated_at = admin.firestore.FieldValue.serverTimestamp();
            await db.collection('players_private').doc(doc.id).set(privatePatch, { merge: true });
            syncedPrivateProfiles++;
        }
    }

    console.log(`🛡️ [migratePlayerPrivacyAndCredentials] Total=${snap.size}, passwords=${migratedPasswords}, private=${syncedPrivateProfiles}`);
    return { success: true, total: snap.size, migratedPasswords, syncedPrivateProfiles };
});

/**
 * Callable: diagnosePushSystem
 * Permite auditar el estado del sistema de notificaciones de un jugador (propio usuario o Staff).
 */
exports.diagnosePushSystem = functions.https.onCall(async (data, context) => {
    if (!context.auth || isAnonymousAuth(context)) {
        throw new functions.https.HttpsError('unauthenticated', 'Debes iniciar sesión para consultar el diagnóstico.');
    }

    const requestedUserId = (data && data.userId) ? String(data.userId).trim() : context.auth.uid;
    if (requestedUserId !== context.auth.uid) {
        const isStaff = await checkCallerIsStaff(context);
        if (!isStaff) {
            throw new functions.https.HttpsError('permission-denied', 'No tienes permisos para diagnosticar otros usuarios.');
        }
    }
    const targetUserId = requestedUserId;

    try {
        const devicesSnap = await db.collection('players').doc(targetUserId).collection('devices').get();
        const userDoc = await db.collection('players').doc(targetUserId).get();

        const devices = [];
        devicesSnap.forEach(d => devices.push({ id: d.id, ...d.data() }));

        const recentLogsSnap = await db.collection('push_delivery_logs')
            .where('userId', '==', targetUserId)
            .orderBy('timestamp', 'desc')
            .limit(5)
            .get();

        const recentLogs = recentLogsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

        return {
            success: true,
            userId: targetUserId,
            userExists: userDoc.exists,
            userData: userDoc.exists ? {
                name: userDoc.data().name,
                role: userDoc.data().role,
                status: userDoc.data().status,
                push_enabled: userDoc.data().push_notifications_enabled,
                hasLegacyToken: Boolean(userDoc.data().fcm_token)
            } : null,
            devicesCount: devices.length,
            devices: devices.map(d => ({
                deviceId: d.deviceId || d.id,
                platform: d.platform || 'unknown',
                hasValidFcmToken: Boolean(d.token && !d.token.startsWith('http') && d.token.length > 15),
                isEndpointUrl: Boolean(d.token && d.token.startsWith('http')),
                push_enabled: d.push_enabled,
                last_active: d.last_active || null
            })),
            recentLogs
        };
    } catch (diagErr) {
        console.error('❌ [diagnosePushSystem] Error ejecutando diagnóstico:', diagErr);
        throw new functions.https.HttpsError('internal', diagErr.message);
    }
});

// ==========================================
// 13. CUSTOM CLAIMS MANAGEMENT (ZERO-COST RULES)
// ==========================================

/**
 * Callable: setUserRole
 * Permite a un administrador asignar un rol oficial a un usuario tanto en Firestore como en Custom Claims de Firebase Auth.
 */
exports.setUserRole = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede modificar roles de usuario.');
    }

    const { targetUid, role } = data || {};
    if (!targetUid || !role) {
        throw new functions.https.HttpsError('invalid-argument', 'targetUid y role son obligatorios.');
    }

    const validRoles = [
        ...STAFF_ROLES,
        'captain',
        'player',
        'player_somospadel',
        'player_americanas',
        'collaborator'
    ];

    if (!validRoles.includes(role)) {
        throw new functions.https.HttpsError('invalid-argument', `Rol inválido: ${role}`);
    }

    const targetDoc = await db.collection('players').doc(String(targetUid)).get();
    const currentRole = targetDoc.exists ? String(targetDoc.data()?.role || '').toLowerCase().trim() : '';

    if (PRIVILEGED_ROLES.includes(String(role).toLowerCase().trim()) || PRIVILEGED_ROLES.includes(currentRole)) {
        const isSuperAdmin = await checkCallerIsSuperAdmin(context);
        if (!isSuperAdmin) {
            throw new functions.https.HttpsError('permission-denied', 'Solo un SuperAdmin puede asignar o modificar roles de staff o dirección.');
        }
    }

    // 1. Asignar custom claim en Firebase Auth preservando orgId y otros claims existentes
    let existingClaims = {};
    try {
        existingClaims = (await admin.auth().getUser(targetUid)).customClaims || {};
    } catch (_) {}
    await admin.auth().setCustomUserClaims(targetUid, { ...existingClaims, role });

    // 2. Persistir en Firestore
    await db.collection('players').doc(targetUid).set({
        role: role,
        role_updated_at: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    console.log(`🛡️ [setUserRole] Rol '${role}' asignado a ${targetUid} por ${context.auth.uid}`);
    return { success: true, targetUid, role };
});

/**
 * Trigger Firestore: syncUserRoleClaimsOnWrite
 * Sincroniza automáticamente los Custom Claims cada vez que un documento de jugador cambia su campo 'role'.
 */
exports.syncUserRoleClaimsOnWrite = functions.firestore
    .document('players/{userId}')
    .onWrite(async (change, context) => {
        const { userId } = context.params;
        if (!change.after.exists) return null;

        const beforeRole = change.before.exists ? change.before.data()?.role : null;
        const afterRole = change.after.data()?.role;

        if (afterRole && beforeRole !== afterRole) {
            try {
                let existingClaims = {};
                try {
                    existingClaims = (await admin.auth().getUser(userId)).customClaims || {};
                } catch (_) {}
                await admin.auth().setCustomUserClaims(userId, { ...existingClaims, role: afterRole });
                console.log(`✅ [syncUserRoleClaimsOnWrite] Sincronizado claim role='${afterRole}' para ${userId}`);
            } catch (err) {
                console.warn(`⚠️ [syncUserRoleClaimsOnWrite] Fallo al asignar claim a ${userId}:`, err.message);
            }
        }
        return null;
    });

/**
 * Callable: backfillRoleClaims
 * Migración en lote: sincroniza los claims de todos los usuarios existentes en base a su perfil de Firestore.
 */
exports.backfillRoleClaims = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede realizar la migración.');
    }

    const snapshot = await db.collection('players').get();
    let updatedCount = 0;
    let errorsCount = 0;

    for (const doc of snapshot.docs) {
        const p = doc.data();
        const role = p.role || 'player';
        try {
            await admin.auth().setCustomUserClaims(doc.id, { role });
            updatedCount++;
        } catch (e) {
            errorsCount++;
            console.warn(`⚠️ [backfillRoleClaims] Error en ${doc.id}:`, e.message);
        }
    }

    console.log(`✅ [backfillRoleClaims] Migración completada: ${updatedCount} actualizados, ${errorsCount} fallos.`);
    return { success: true, total: snapshot.size, updated: updatedCount, errors: errorsCount };
});

// ==========================================
// 14. GESTIÓN TRANSACCIONAL SEGURA DE INSCRIPCIONES
// ==========================================

/**
 * Callable: registerToEvent
 * Inscripción atómica con control de aforo estricto para prevenir overbooking bajo concurrencia.
 */
exports.registerToEvent = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Debes iniciar sesión para inscribirte.');
    }

    const { eventId, eventType = 'americana' } = data || {};
    if (!eventId) {
        throw new functions.https.HttpsError('invalid-argument', 'eventId es obligatorio.');
    }

    const collectionName = eventType === 'americana' ? 'americanas' : 'entrenos';
    const eventRef = db.collection(collectionName).doc(eventId);
    const userId = context.auth.uid;

    // Obtener datos del jugador
    const playerDoc = await db.collection('players').doc(userId).get();
    if (!playerDoc.exists) {
        throw new functions.https.HttpsError('not-found', 'Perfil de jugador no encontrado.');
    }
    const pData = playerDoc.data();

    return await db.runTransaction(async (transaction) => {
        const eventDoc = await transaction.get(eventRef);
        if (!eventDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'El evento no existe.');
        }

        const event = eventDoc.data();
        if (event.status !== 'open') {
            throw new functions.https.HttpsError('failed-precondition', 'Las inscripciones para este evento están cerradas.');
        }

        const players = Array.isArray(event.players) ? [...event.players] : [];
        const waitlist = Array.isArray(event.waitlist) ? [...event.waitlist] : [];
        const maxCourts = parseInt(event.max_courts) || 4;
        const maxPlayers = maxCourts * 4;

        // Comprobar si ya está inscrito
        const isEnrolled = players.some(p => String(p?.id || p?.uid) === userId);
        const isWaitlisted = waitlist.some(p => String(p?.id || p?.uid) === userId);

        if (isEnrolled) {
            return { success: true, status: 'already_enrolled', message: 'Ya estás inscrito en la lista principal.' };
        }
        if (isWaitlisted) {
            return { success: true, status: 'already_in_waitlist', message: 'Ya estás en la lista de espera.' };
        }

        const participantObject = {
            id: userId,
            uid: userId,
            name: pData.name || pData.displayName || 'Jugador',
            level: parseFloat(pData.level || pData.self_rate_level || 3.5),
            gender: pData.gender || '?',
            photoURL: pData.photoURL || pData.photo_url || null,
            joinedAt: new Date().toISOString()
        };

        if (players.length < maxPlayers) {
            players.push(participantObject);
            transaction.update(eventRef, {
                players: players,
                registeredPlayers: players,
                updated_at: admin.firestore.FieldValue.serverTimestamp()
            });
            return { success: true, status: 'enrolled', count: players.length, maxPlayers };
        } else {
            waitlist.push(participantObject);
            transaction.update(eventRef, {
                waitlist: waitlist,
                updated_at: admin.firestore.FieldValue.serverTimestamp()
            });
            return { success: true, status: 'waitlist', position: waitlist.length, maxPlayers };
        }
    });
});

/**
 * Callable: unregisterFromEvent
 * Baja atómica con promoción automática y justa del primero en lista de espera.
 */
exports.unregisterFromEvent = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Debes iniciar sesión.');
    }

    const { eventId, eventType = 'americana', targetPlayerId } = data || {};
    if (!eventId) {
        throw new functions.https.HttpsError('invalid-argument', 'eventId es obligatorio.');
    }

    // Permitir desapuntarse a sí mismo, o si es Staff, desapuntar a otro
    const isStaffCaller = await checkCallerIsStaff(context);
    const playerIdToRemove = (isStaffCaller && targetPlayerId) ? targetPlayerId : context.auth.uid;

    const collectionName = eventType === 'americana' ? 'americanas' : 'entrenos';
    const eventRef = db.collection(collectionName).doc(eventId);

    return await db.runTransaction(async (transaction) => {
        const eventDoc = await transaction.get(eventRef);
        if (!eventDoc.exists) {
            throw new functions.https.HttpsError('not-found', 'El evento no existe.');
        }

        const event = eventDoc.data();
        let players = Array.isArray(event.players) ? [...event.players] : [];
        let waitlist = Array.isArray(event.waitlist) ? [...event.waitlist] : [];
        let fixedPairs = Array.isArray(event.fixed_pairs) ? [...event.fixed_pairs] : [];

        const mainIndex = players.findIndex(p => String(p?.id || p?.uid) === playerIdToRemove);
        const waitIndex = waitlist.findIndex(p => String(p?.id || p?.uid) === playerIdToRemove);

        if (mainIndex === -1 && waitIndex === -1) {
            return { success: false, message: 'El jugador no figuraba inscrito en el evento.' };
        }

        let promotedPlayer = null;

        if (waitIndex !== -1) {
            // Estaba en lista de espera: solo se elimina
            waitlist.splice(waitIndex, 1);
        } else if (mainIndex !== -1) {
            // Estaba en lista principal: se elimina y se promociona al primero de waitlist si procede
            players.splice(mainIndex, 1);

            // Limpieza de parejas fijas
            fixedPairs = fixedPairs.filter(pair => {
                const p1 = String(pair?.player1_id || pair?.player1?.id || pair?.p1?.id || '');
                const p2 = String(pair?.player2_id || pair?.player2?.id || pair?.p2?.id || '');
                return p1 !== playerIdToRemove && p2 !== playerIdToRemove;
            });

            const maxCourts = parseInt(event.max_courts) || 4;
            const maxPlayers = maxCourts * 4;

            if (players.length < maxPlayers && waitlist.length > 0) {
                promotedPlayer = waitlist.shift();
                if (promotedPlayer && !promotedPlayer.level) promotedPlayer.level = 3.5;
                players.push(promotedPlayer);
            }
        }

        transaction.update(eventRef, {
            players: players,
            registeredPlayers: players,
            waitlist: waitlist,
            fixed_pairs: fixedPairs,
            updated_at: admin.firestore.FieldValue.serverTimestamp()
        });

        return {
            success: true,
            status: 'removed',
            promoted: promotedPlayer ? { id: promotedPlayer.id, name: promotedPlayer.name } : null
        };
    });
});

// ==========================================
// 15. GESTIÓN MULTI-TENANT DE ORGANIZACIONES Y CLUBES (FASE 1)
// ==========================================

const SAAS_PLAN_DEFAULTS = {
    core: {
        id: 'core',
        name: 'PACK 01 · CORE',
        monthlyFee: 99,
        setupFee: 390,
        maxPlayers: 80,
        maxAdmins: 2,
        customDomain: false,
        features: ['pwa', 'teams', 'convocatorias', 'entrenos', 'elo', 'chat', 'push', 'admin_panel']
    },
    pro: {
        id: 'pro',
        name: 'PACK 02 · PRO',
        monthlyFee: 199,
        setupFee: 790,
        maxPlayers: 300,
        maxAdmins: 5,
        customDomain: true,
        features: ['pwa', 'teams', 'convocatorias', 'entrenos', 'elo', 'chat', 'push', 'admin_panel', 'offline_cache', 'americanas_pareja_fija', 'americanas_twister', 'control_tower', 'tv_mode', 'exports_csv_pdf', 'journal_xp', 'referrals', 'tienda_sponsors']
    },
    pro_club: {
        id: 'pro_club',
        name: 'PACK 02+ · CLUB 1 SEDE',
        monthlyFee: 299,
        setupFee: 1190,
        maxPlayers: 600,
        maxAdmins: 10,
        customDomain: true,
        features: ['pwa', 'teams', 'convocatorias', 'entrenos', 'elo', 'chat', 'push', 'admin_panel', 'offline_cache', 'americanas_pareja_fija', 'americanas_twister', 'control_tower', 'tv_mode', 'exports_csv_pdf', 'journal_xp', 'referrals', 'tienda_sponsors', 'multiequipo', 'promo_studio', 'rbac_basic']
    },
    enterprise: {
        id: 'enterprise',
        name: 'PACK 03 · ENTERPRISE',
        monthlyFee: 499,
        setupFee: 1990,
        maxPlayers: 1000,
        maxAdmins: 999,
        customDomain: true,
        features: ['pwa', 'teams', 'convocatorias', 'entrenos', 'elo', 'chat', 'push', 'admin_panel', 'offline_cache', 'americanas_pareja_fija', 'americanas_twister', 'control_tower', 'tv_mode', 'exports_csv_pdf', 'journal_xp', 'referrals', 'tienda_sponsors', 'multiequipo', 'promo_studio', 'rbac_basic', 'multi_sede', 'playtomic_connector', 'erp_club', 'rbac_advanced', 'custom_integrations', 'priority_sla']
    }
};

/**
 * Callable: createOrganization
 * Permite a la directiva dar de alta un club o entidad organizadora con su espacio de gestión independiente (Modelo B).
 */
exports.createOrganization = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede crear nuevas organizaciones.');
    }

    const {
        name,
        slug,
        address,
        city = '',
        phone,
        contactEmail,
        maxCourts = 4,
        plan = 'pro',
        maxPlayers,
        customDomain = '',
        subdomain = '',
        branding = {},
        billing = {},
        onboarding = {}
    } = data || {};
    if (!name || !slug) {
        throw new functions.https.HttpsError('invalid-argument', 'El nombre y el slug de la organización son obligatorios.');
    }

    const cleanSlug = String(slug).trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    const cleanPlanKey = String(plan || 'pro').toLowerCase();
    const planCfg = SAAS_PLAN_DEFAULTS[cleanPlanKey] || SAAS_PLAN_DEFAULTS.pro;

    const orgRef = db.collection('organizations').doc(cleanSlug);
    const existingOrg = await orgRef.get();
    if (existingOrg.exists) {
        throw new functions.https.HttpsError('already-exists', 'Ya existe una organización con este identificador.');
    }

    const orgPayload = {
        name: String(name).trim(),
        slug: cleanSlug,
        city: String(city || '').trim(),
        address: address ? String(address).trim() : '',
        phone: phone ? String(phone).trim() : '',
        contactEmail: contactEmail ? String(contactEmail).trim() : '',
        maxCourts: parseInt(maxCourts, 10) || 4,
        plan: planCfg.id,
        maxPlayers: parseInt(maxPlayers, 10) || planCfg.maxPlayers,
        maxAdmins: planCfg.maxAdmins,
        features: planCfg.features,
        customDomain: String(customDomain || '').trim().toLowerCase(),
        subdomain: String(subdomain || `${cleanSlug}.somospadel.tech`).trim().toLowerCase(),
        branding: {
            appName: branding.appName || String(name).trim(),
            shortName: branding.shortName || String(name).trim().slice(0, 14),
            primaryColor: branding.primaryColor || '#CCFF00',
            secondaryColor: branding.secondaryColor || '#0F172A',
            accentColor: branding.accentColor || '#00E5FF',
            logoUrl: branding.logoUrl || 'img/logo_somospadel.png'
        },
        billing: {
            monthlyFee: Number(billing.monthlyFee) || planCfg.monthlyFee,
            setupFee: Number(billing.setupFee) || planCfg.setupFee,
            cycle: billing.cycle === 'annual' ? 'annual' : 'monthly',
            commitmentMonths: parseInt(billing.commitmentMonths, 10) || 6,
            sepaActive: Boolean(billing.sepaActive),
            dpaSigned: Boolean(billing.dpaSigned)
        },
        onboarding: {
            phase1Demo: onboarding.phase1Demo !== false,
            phase2Branding: Boolean(onboarding.phase2Branding),
            phase3Training: Boolean(onboarding.phase3Training),
            phase4Launch: Boolean(onboarding.phase4Launch)
        },
        dataIsolationMode: 'subcollections_v1',
        status: 'active',
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        created_by: context.auth.uid
    };

    await orgRef.set(orgPayload);

    console.log(`🏛️ [createOrganization] Club/Organización '${name}' (${planCfg.id}) creada por ${context.auth.uid}`);
    return { success: true, orgId: cleanSlug, organization: orgPayload };
});

/**
 * Callable: updateOrganizationPlanAndBranding
 * Actualiza plan, cuota de jugadores, dominio, branding y estado comercial de un tenant.
 */
exports.updateOrganizationPlanAndBranding = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede actualizar organizaciones.');
    }

    const { orgId, plan, maxPlayers, customDomain, branding, billing, onboarding, status } = data || {};
    if (!orgId) {
        throw new functions.https.HttpsError('invalid-argument', 'orgId es obligatorio.');
    }

    const orgRef = db.collection('organizations').doc(String(orgId).trim().toLowerCase());
    const snap = await orgRef.get();
    if (!snap.exists) {
        throw new functions.https.HttpsError('not-found', 'Organización no encontrada.');
    }

    const patch = {
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
        updated_by: context.auth.uid
    };

    if (plan && SAAS_PLAN_DEFAULTS[String(plan).toLowerCase()]) {
        const planCfg = SAAS_PLAN_DEFAULTS[String(plan).toLowerCase()];
        patch.plan = planCfg.id;
        patch.features = planCfg.features;
        patch.maxAdmins = planCfg.maxAdmins;
        patch.maxPlayers = parseInt(maxPlayers, 10) || planCfg.maxPlayers;
    } else if (maxPlayers) {
        patch.maxPlayers = parseInt(maxPlayers, 10);
    }

    if (customDomain !== undefined) patch.customDomain = String(customDomain).trim().toLowerCase();
    if (branding && typeof branding === 'object') patch.branding = branding;
    if (billing && typeof billing === 'object') patch.billing = billing;
    if (onboarding && typeof onboarding === 'object') patch.onboarding = onboarding;
    if (status) patch.status = String(status);

    await orgRef.set(patch, { merge: true });
    return { success: true, orgId, patch };
});

/**
 * Callable: checkOrganizationQuota
 * Verifica la cuota de jugadores activos de una organización antes de nuevas altas.
 */
exports.checkOrganizationQuota = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'Autenticación requerida.');
    }

    const orgId = String((data && data.orgId) || 'somospadel-bcn').trim().toLowerCase();
    const isLegacy = orgId === 'somospadel-bcn';
    let limit = 1000;
    let planId = 'enterprise';

    if (!isLegacy) {
        const orgSnap = await db.collection('organizations').doc(orgId).get();
        if (!orgSnap.exists) {
            throw new functions.https.HttpsError('not-found', 'Organización no encontrada.');
        }
        const orgData = orgSnap.data() || {};
        planId = String(orgData.plan || 'pro').toLowerCase();
        const planCfg = SAAS_PLAN_DEFAULTS[planId] || SAAS_PLAN_DEFAULTS.pro;
        limit = Number(orgData.maxPlayers) || planCfg.maxPlayers;
    }

    const playersRef = isLegacy
        ? db.collection('players')
        : db.collection('organizations').doc(orgId).collection('players');

    const countSnap = await playersRef.where('status', '==', 'active').count().get().catch(async () => {
        const fallbackSnap = await playersRef.select().get();
        return { data: () => ({ count: fallbackSnap.size }) };
    });

    const used = Number(countSnap.data().count) || 0;
    const remaining = Math.max(0, limit - used);
    const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

    return {
        orgId,
        plan: planId,
        used,
        limit,
        remaining,
        percent,
        canAdd: used < limit
    };
});

/**
 * Callable: assignUserToOrganization
 * Asocia un usuario a un club y le asigna claims de tenencia (orgId y role)
 */
exports.assignUserToOrganization = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede asignar miembros a una organización.');
    }

    const { targetUid, orgId, orgRole = 'organizer' } = data || {};
    if (!targetUid || !orgId) {
        throw new functions.https.HttpsError('invalid-argument', 'targetUid y orgId son obligatorios.');
    }

    const orgDoc = await db.collection('organizations').doc(orgId).get();
    if (!orgDoc.exists) {
        throw new functions.https.HttpsError('not-found', 'La organización no existe.');
    }

    // 1. Asignar custom claim en Auth incluyendo orgId
    const currentClaims = (await admin.auth().getUser(targetUid)).customClaims || {};
    await admin.auth().setCustomUserClaims(targetUid, {
        ...currentClaims,
        role: orgRole,
        orgId: orgId
    });

    // 2. Registrar en subcolección de miembros de la organización
    await db.collection('organizations').doc(orgId).collection('members').doc(targetUid).set({
        uid: targetUid,
        role: orgRole,
        assigned_at: admin.firestore.FieldValue.serverTimestamp(),
        assigned_by: context.auth.uid
    });

    // 3. Vincular en el documento del jugador
    await db.collection('players').doc(targetUid).set({
        orgId: orgId,
        role: orgRole,
        last_updated: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });

    console.log(`✅ [assignUserToOrganization] Usuario ${targetUid} asignado a ${orgId} con rol ${orgRole}`);
    return { success: true, targetUid, orgId, orgRole };
});

// ==========================================
// 16. LEADERBOARDS PRECALCULADOS EN SERVIDOR (FASE 2)
// ==========================================

/**
 * Callable: recomputeLeaderboard
 * Genera y almacena en un único documento el Top Ranking oficial de jugadores.
 * Sustituye la descarga de miles de jugadores en el móvil por una lectura unitaria.
 */
exports.recomputeLeaderboard = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede recalcular rankings.');
    }

    const { limit = 100 } = data || {};
    const playersSnap = await db.collection('players')
        .where('status', 'in', ['active', 'pending'])
        .orderBy('level', 'desc')
        .limit(parseInt(limit) || 100)
        .get();

    const topPlayers = [];
    let rank = 1;

    playersSnap.forEach(doc => {
        const p = doc.data();
        topPlayers.push({
            rank: rank++,
            id: doc.id,
            uid: doc.id,
            name: p.name || p.displayName || 'Jugador',
            level: parseFloat(p.level || 3.5),
            gender: p.gender || '?',
            photo_url: p.photo_url || p.photoURL || null,
            side_preference: p.side_preference || null,
            play_preference: p.play_preference || null,
            preferred_side: p.preferred_side || null,
            position: p.position || null,
            team_somospadel: p.team_somospadel || null,
            points: p.ranking_points || p.points || 0,
            matches_played: p.matches_played || 0,
            orgId: p.orgId || 'global'
        });
    });

    const payload = {
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
        total_players_sampled: topPlayers.length,
        rankings: topPlayers
    };

    await db.collection('leaderboards').doc('global_top').set(payload);

    console.log(`🏆 [recomputeLeaderboard] Leaderboard oficial precalculado con ${topPlayers.length} jugadores.`);
    return { success: true, count: topPlayers.length };
});

function extractMatchPlayerIds(matchData) {
    if (!matchData || typeof matchData !== 'object') return [];
    const raw = [];
    if (Array.isArray(matchData.team_a_ids)) raw.push(...matchData.team_a_ids);
    if (Array.isArray(matchData.team_b_ids)) raw.push(...matchData.team_b_ids);
    if (Array.isArray(matchData.players)) raw.push(...matchData.players);
    ['player1', 'player2', 'player3', 'player4'].forEach(k => {
        if (matchData[k]) raw.push(matchData[k].id || matchData[k].uid || matchData[k]);
    });
    const cleaned = raw
        .map(x => (typeof x === 'object' && x ? (x.id || x.uid || '') : String(x || '')).trim())
        .filter(id => id && id !== 'vacante_id' && !id.toLowerCase().includes('guest'));
    return Array.from(new Set(cleaned));
}

async function processFirstMatchReferralRewardsServer(matchData, matchId, sourceCollection) {
    if (!matchData || matchData.status !== 'finished') return [];
    const playerIds = extractMatchPlayerIds(matchData);
    if (playerIds.length === 0) return [];

    const REWARD_POINTS = 25;
    const granted = [];

    for (const pid of playerIds) {
        try {
            const playerRef = db.collection('players').doc(pid);
            const playerSnap = await playerRef.get();
            if (!playerSnap.exists) continue;

            const pData = playerSnap.data() || {};
            const rawRef = pData.referredBy ? String(pData.referredBy).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) : '';
            if (!rawRef) continue;
            if (pData.referralRewardGranted === true) continue;
            if (rawRef === pid || (pData.uid && rawRef === String(pData.uid))) continue;

            let referrerRef = db.collection('players').doc(rawRef);
            let referrerSnap = await referrerRef.get();
            if (!referrerSnap.exists) {
                const qSnap = await db.collection('players').where('uid', '==', rawRef).limit(1).get();
                if (!qSnap.empty) {
                    referrerRef = qSnap.docs[0].ref;
                    referrerSnap = qSnap.docs[0];
                } else {
                    continue;
                }
            }

            const isoNow = new Date().toISOString();
            const friendName = pData.name || pData.displayName || 'Tu amigo';
            const serverTs = admin.firestore.FieldValue.serverTimestamp();

            const txResult = await db.runTransaction(async (tx) => {
                const freshPlayer = await tx.get(playerRef);
                if (!freshPlayer.exists) return null;
                const fp = freshPlayer.data() || {};
                if (fp.referralRewardGranted === true || !fp.referredBy) return null;

                const freshReferrer = await tx.get(referrerRef);
                if (!freshReferrer.exists) return null;

                tx.update(playerRef, {
                    referralRewardGranted: true,
                    referralRewardMatchId: matchId || null,
                    referralRewardSource: sourceCollection,
                    referralRewardGrantedAt: serverTs
                });

                const rewardEntry = {
                    friendId: pid,
                    friendName,
                    matchId: matchId || null,
                    source: sourceCollection,
                    points: REWARD_POINTS,
                    grantedAt: isoNow
                };

                tx.update(referrerRef, {
                    referral_bonus_points: admin.firestore.FieldValue.increment(REWARD_POINTS),
                    ranking_points: admin.firestore.FieldValue.increment(REWARD_POINTS),
                    referrals_rewarded_count: admin.firestore.FieldValue.increment(1),
                    referral_rewards: admin.firestore.FieldValue.arrayUnion(rewardEntry)
                });

                return { referrerId: referrerRef.id, friendName };
            });

            if (txResult) {
                granted.push(txResult);
                try {
                    await db.collection('players').doc(txResult.referrerId).collection('notifications').add({
                        title: '🎁 ¡Tu amigo completó su 1er partido!',
                        body: `${txResult.friendName} ha jugado su primer partido. Has ganado +${REWARD_POINTS} pts en el Ranking oficial.`,
                        type: 'referral_reward',
                        points: REWARD_POINTS,
                        read: false,
                        created_at: serverTs
                    });
                } catch (_) {}
                console.log(`🎁 [ReferralReward] Padrino ${txResult.referrerId} premiado (+${REWARD_POINTS} pts) por ${pid}`);
            }
        } catch (err) {
            console.warn(`⚠️ [ReferralReward] Error procesando jugador ${pid} en ${sourceCollection}/${matchId}:`, err?.message || err);
        }
    }

    return granted;
}

/**
 * Trigger: onMatchFinishedUpdateStats
 * Cuando un partido se marca como 'finished', actualiza estadísticas y procesa recompensas de referidos
 */
exports.onMatchFinishedUpdateStats = functions.firestore
    .document('matches/{matchId}')
    .onWrite(async (change, context) => {
        const before = change.before.exists ? change.before.data() : null;
        const after = change.after.exists ? change.after.data() : null;
        if (!after) return null;

        const becameFinished = (!before || before.status !== 'finished') && after.status === 'finished';
        if (becameFinished) {
            const eventId = after.americana_id;
            if (eventId) {
                console.log(`🎾 [onMatchFinishedUpdateStats] Partido ${context.params.matchId} finalizado en americana ${eventId}.`);
            }
            await processFirstMatchReferralRewardsServer(after, context.params.matchId, 'matches');
        }
        return null;
    });

/**
 * Trigger: onEntrenoMatchFinishedUpdateStats
 * Cuando un partido de entreno se marca como 'finished', procesa recompensas de referidos
 */
exports.onEntrenoMatchFinishedUpdateStats = functions.firestore
    .document('entrenos_matches/{matchId}')
    .onWrite(async (change, context) => {
        const before = change.before.exists ? change.before.data() : null;
        const after = change.after.exists ? change.after.data() : null;
        if (!after) return null;

        const becameFinished = (!before || before.status !== 'finished') && after.status === 'finished';
        if (becameFinished) {
            console.log(`🎾 [onEntrenoMatchFinishedUpdateStats] Partido ${context.params.matchId} finalizado.`);
            await processFirstMatchReferralRewardsServer(after, context.params.matchId, 'entrenos_matches');
        }
        return null;
    });

// ==========================================
// 17. RED DE LIGAS Y CIRCUITOS INTERCLUBES (FASE 3)
// ==========================================

/**
 * Callable: createLeague
 * Crea un circuito o liga interclubes con calendario de jornadas compartido entre sedes.
 */
exports.createLeague = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede crear ligas o circuitos.');
    }

    const { name, code, participatingClubIds = [], season = '2026-T1' } = data || {};
    if (!name || !code) {
        throw new functions.https.HttpsError('invalid-argument', 'El nombre y el código de la liga son obligatorios.');
    }

    const leagueSlug = code.toLowerCase().trim();
    const leagueRef = db.collection('leagues').doc(leagueSlug);

    const payload = {
        name: String(name).trim(),
        code: leagueSlug,
        season: String(season).trim(),
        participatingClubIds: Array.isArray(participatingClubIds) ? participatingClubIds : [],
        status: 'active',
        created_at: admin.firestore.FieldValue.serverTimestamp(),
        created_by: context.auth.uid
    };

    await leagueRef.set(payload);

    console.log(`🏆 [createLeague] Liga interclubes '${name}' creada por ${context.auth.uid}`);
    return { success: true, leagueId: leagueSlug, league: payload };
});

/**
 * Callable: updateLeagueStandings
 * Recalcula la clasificación general acumulada entre todos los clubes de una liga.
 */
exports.updateLeagueStandings = functions.https.onCall(async (data, context) => {
    const isAuthorized = await checkCallerIsStaff(context);
    if (!isAuthorized) {
        throw new functions.https.HttpsError('permission-denied', 'Solo personal autorizado puede actualizar la clasificación de liga.');
    }

    const { leagueId, standings = [] } = data || {};
    if (!leagueId) {
        throw new functions.https.HttpsError('invalid-argument', 'leagueId es obligatorio.');
    }

    const standingsRef = db.collection('leagues').doc(leagueId).collection('standings').doc('current');
    await standingsRef.set({
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
        table: Array.isArray(standings) ? standings : []
    }, { merge: true });

    return { success: true, leagueId, count: standings.length };
});

// ==========================================
// 18. WHATSAPP CLOUD API OFICIAL META & IA AUTOMATION (BÚNKER SERVIDOR)
// ==========================================

function normalizeServerPhone(raw) {
    const digits = String(raw || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    if (digits.startsWith('0034') && digits.length === 13) return digits.slice(2);
    if (digits.length === 9 && /^[6789]/.test(digits)) return '34' + digits;
    return digits;
}

/**
 * Callable: saveWhatsAppMetaCredentials
 * Guarda las credenciales privadas de Meta WhatsApp Cloud API en 'auth_credentials/whatsapp_meta'
 * (colección bloqueada 100% al frontend con 'allow read, write: if false').
 * Nunca devuelve el token completo al cliente.
 */
exports.saveWhatsAppMetaCredentials = functions.https.onCall(async (data, context) => {
    const isSuper = await checkCallerIsSuperAdmin(context);
    if (!isSuper) {
        throw new functions.https.HttpsError('permission-denied', 'Solo un SuperAdmin puede gestionar las credenciales privadas de WhatsApp Cloud API.');
    }

    const payload = data || {};
    const phoneNumberId = String(payload.phoneNumberId || '').trim();
    const wabaId = String(payload.wabaId || '').trim();
    const verifyToken = String(payload.verifyToken || 'somospadel_bcn_verify_2026').trim();
    const businessPhone = String(payload.businessPhone || '+34 694 58 48 26').trim();
    const accessToken = String(payload.accessToken || '').trim();
    const appSecret = String(payload.appSecret || '').trim();

    const secretRef = db.collection('auth_credentials').doc('whatsapp_meta');
    const existingSnap = await secretRef.get();
    const existing = existingSnap.exists ? (existingSnap.data() || {}) : {};

    const finalToken = accessToken || existing.accessToken || '';
    const finalSecret = appSecret || existing.appSecret || '';
    const tokenLast4 = finalToken.length >= 4 ? finalToken.slice(-4) : '';

    await secretRef.set({
        businessPhone,
        phoneNumberId: phoneNumberId || existing.phoneNumberId || '',
        wabaId: wabaId || existing.wabaId || '',
        verifyToken,
        accessToken: finalToken,
        appSecret: finalSecret,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedBy: context.auth.uid
    }, { merge: true });

    // Metadatos públicos solo para Staff (sin secretos)
    await db.collection('config').doc('whatsapp_meta_public').set({
        businessPhone,
        phoneNumberId: phoneNumberId || existing.phoneNumberId || '',
        wabaId: wabaId || existing.wabaId || '',
        verifyToken,
        hasServerToken: Boolean(finalToken),
        hasAppSecret: Boolean(finalSecret),
        tokenLast4,
        updatedAt: new Date().toISOString()
    }, { merge: true });

    return {
        ok: true,
        hasServerToken: Boolean(finalToken),
        tokenLast4
    };
});

/**
 * Callable: sendWhatsAppCloudMessage
 * Envía un mensaje oficial por Meta Graph API (v21.0) respetando:
 * - Bloqueo de seguridad durante desarrollo (liveSendingEnabled === true obligatorio)
 * - Verificación de Staff autorizado
 * - Respeto estricto de bajas RGPD (STOP / BAJA)
 */
exports.sendWhatsAppCloudMessage = functions.https.onCall(async (data, context) => {
    const isStaffCaller = await checkCallerIsStaff(context);
    if (!isStaffCaller) {
        throw new functions.https.HttpsError('permission-denied', 'Solo administradores autorizados pueden enviar mensajes de WhatsApp.');
    }

    // Verificar que el entorno de producción esté explícitamente habilitado
    const sysCfgSnap = await db.collection('system_config').doc('whatsapp_ai_config').get();
    const sysCfg = sysCfgSnap.exists ? (sysCfgSnap.data()?.config || {}) : {};
    if (sysCfg.liveSendingEnabled !== true) {
        throw new functions.https.HttpsError(
            'failed-precondition',
            'Envíos reales desactivados por seguridad (Modo Sandbox / Pruebas activo). Activa producción en Fase 6 cuando desees enviar mensajes reales.'
        );
    }

    const toDigits = normalizeServerPhone(data?.to);
    if (!toDigits) {
        throw new functions.https.HttpsError('invalid-argument', 'Número de destino inválido.');
    }

    // Comprobar que el destinatario no esté dado de baja RGPD
    const convSnap = await db.collection('whatsapp_conversations').doc(`conv_${toDigits}`).get();
    if (convSnap.exists && convSnap.data()?.consentStatus === 'revoked' && data?.isGdprConfirmation !== true) {
        throw new functions.https.HttpsError('failed-precondition', 'Envío bloqueado: el contacto solicitó BAJA (RGPD Opt-Out).');
    }

    const credSnap = await db.collection('auth_credentials').doc('whatsapp_meta').get();
    const creds = credSnap.exists ? (credSnap.data() || {}) : {};
    if (!creds.accessToken || !creds.phoneNumberId) {
        throw new functions.https.HttpsError('failed-precondition', 'Faltan Phone Number ID o Access Token de Meta en el servidor.');
    }

    const msgType = data?.type === 'template' ? 'template' : 'text';
    const graphBody = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: toDigits,
        type: msgType
    };

    if (msgType === 'template') {
        graphBody.template = {
            name: String(data.templateName || '').trim(),
            language: { code: String(data.languageCode || 'es').trim() },
            components: Array.isArray(data.components) ? data.components : []
        };
    } else {
        graphBody.text = {
            preview_url: true,
            body: String(data?.text || '').trim()
        };
    }

    const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(creds.phoneNumberId)}/messages`;
    const response = await fetch(graphUrl, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${creds.accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(graphBody)
    });

    const respJson = await response.json().catch(() => ({}));
    if (!response.ok) {
        const errDetail = respJson?.error?.message || `Meta Graph HTTP ${response.status}`;
        throw new functions.https.HttpsError('internal', errDetail);
    }

    const messageId = respJson?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { ok: true, messageId };
});

/**
 * Genera y envía respuesta automática 24/7 en la nube (Server-Side) para el +34 694 58 48 26
 * usando los datos reales de Firestore (players, americanas, entrenos) y Gemini Free Tier / Motor Nativo.
 */
async function generateAndSendAutonomousCloudReply({ fromDigits, profileName, textBody, isOptOut, creds, convRef }) {
    if (!creds || !creds.accessToken || !creds.phoneNumberId) return;

    const [sysCfgSnap, convSnap] = await Promise.all([
        db.collection('system_config').doc('whatsapp_ai_config').get(),
        convRef.get()
    ]);
    const sysCfg = sysCfgSnap.exists ? (sysCfgSnap.data()?.config || {}) : {};
    const convData = convSnap.exists ? (convSnap.data() || {}) : {};

    if (sysCfg.liveSendingEnabled !== true) return;
    const aiActive = sysCfg.globalAiEnabled !== false && convData.aiEnabled !== false;
    const mode = sysCfg.operationMode || 'automatic';

    let replyText = '';
    let agentLabel = '🤖 Atención Jugador (IA 24/7)';

    if (isOptOut) {
        replyText = `Hemos procesado tu baja inmediatamente ✅. Tu número (+${fromDigits}) ya no recibirá campañas ni avisos promocionales de Somos Pádel Barcelona conforme al RGPD. Si deseas reactivarlos en el futuro, escribe ALTA. ¡Buen pádel! 🎾`;
        agentLabel = '🛡️ RGPD Somos Pádel';
    } else {
        if (!aiActive || mode === 'manual') return;

        const norm = String(textBody || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const needsHuman = /(hablar con alex|hablar con persona|reembolso|devolucion|queja|reclamacion|lesion|esguince)/.test(norm);
        if (mode === 'supervised' && needsHuman) {
            await convRef.set({ needsHuman: true, awaitingApproval: true }, { merge: true });
            return;
        }

        // Consultar jugador y eventos abiertos reales en Firestore
        const [playersSnap, amSnap, entSnap, aiCfgSnap] = await Promise.all([
            db.collection('players').limit(500).get(),
            db.collection('americanas').where('status', '==', 'open').limit(6).get(),
            db.collection('entrenos').where('status', '==', 'open').limit(5).get(),
            db.collection('config').doc('ai_config').get()
        ]);

        let matchedPlayer = null;
        playersSnap.docs.forEach(d => {
            const p = d.data() || {};
            const pDigits = normalizeServerPhone(p.phone || p.telefono || p.whatsapp || p.movil || '');
            if (pDigits && pDigits === fromDigits) {
                matchedPlayer = {
                    id: d.id,
                    name: p.name || profileName,
                    level: p.level || p.self_rate_level || 'Por definir',
                    points: Number(p.ranking_points || p.points || 0)
                };
            }
        });

        const mapEv = (doc, kind) => {
            const d = doc.data() || {};
            const reg = Array.isArray(d.players) ? d.players.length : 0;
            const max = Number(d.max_players || (Number(d.max_courts || 4) * 4)) || 16;
            const free = Math.max(0, max - reg);
            return `• [${kind}] ${d.name || kind} — ${d.date || ''} ${d.time || ''} en ${d.location || d.club || 'Barcelona'} (Nivel ${d.level || 'Abierto'}) · ${free} plazas libres — https://www.somospadel.eu/?event=${encodeURIComponent(doc.id)}#${kind === 'Entreno' ? 'entrenos' : 'americanas'}`;
        };

        const openEventsLines = [
            ...amSnap.docs.map(d => mapEv(d, 'Americana')),
            ...entSnap.docs.map(d => mapEv(d, 'Entreno'))
        ];

        const firstName = (matchedPlayer?.name || profileName || 'Jugador').split(' ')[0];
        const geminiKey = aiCfgSnap.exists ? String(aiCfgSnap.data()?.gemini_api_key || '').trim() : '';

        if (needsHuman) {
            replyText = `¡Hola ${firstName}! 🙌 Soy el asistente virtual de Somos Pádel Barcelona. He marcado tu mensaje como prioritario y acabo de avisar directamente a Alex para que te atienda personalmente por aquí enseguida. 🎾💛💙`;
            await convRef.set({ needsHuman: true, aiEnabled: false }, { merge: true });
        } else if (geminiKey) {
            try {
                const prompt = `Eres el asistente virtual oficial de WhatsApp de Somos Pádel Barcelona (+34 694 58 48 26).
Personalidad: cercana, deportiva, simpática y natural. Nunca te hagas pasar por humano. Usa máximo 2-3 emojis (🎾, 💛💙).
PROHIBIDO inventar datos. Usa SOLO estos datos verificados:
Jugador: ${matchedPlayer ? `${matchedPlayer.name} (Nivel ${matchedPlayer.level}, ${matchedPlayer.points} pts ELO)` : `${profileName} (No registrado aún -> invitar a https://www.somospadel.eu/)`}
Eventos abiertos hoy:
${openEventsLines.length ? openEventsLines.join('\n') : 'Consultar calendario actualizado en https://www.somospadel.eu/'}

Mensaje del jugador: "${textBody}"
Responde en máximo 5 líneas claras para WhatsApp:`;

                const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { temperature: 0.65, maxOutputTokens: 350 }
                    })
                });
                if (gRes.ok) {
                    const gJson = await gRes.json();
                    replyText = String(gJson?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
                    agentLabel = '⚡ Agente IA Gemini 24/7';
                }
            } catch (_) {}
        }

        if (!replyText) {
            if (/(americana|torneo|entreno|plaza|jugar)/.test(norm) && openEventsLines.length > 0) {
                agentLabel = '🎾 Torneos (IA 24/7)';
                replyText = `¡Hola ${firstName}! 🎾 Soy el asistente virtual de Somos Pádel Barcelona. Aquí tienes las próximas convocatorias abiertas en tiempo real:\n\n${openEventsLines.slice(0, 3).join('\n\n')}\n\n¿Te apetece apuntarte a alguna?`;
            } else if (matchedPlayer && /(punto|ranking|elo|nivel|estadistica|partido)/.test(norm)) {
                agentLabel = '💛💙 Comunidad (IA 24/7)';
                replyText = `¡Hola ${firstName}! 💛💙 Soy el asistente virtual de Somos Pádel. En tu ficha oficial tienes *Nivel ${matchedPlayer.level}* y *${matchedPlayer.points} pts* en el Ranking ELO. Puedes ver los próximos cuadros en https://www.somospadel.eu/ 🎾`;
            } else {
                replyText = `¡Hola ${firstName}! 🎾💛💙 Soy el asistente virtual de Somos Pádel Barcelona. Tenemos ${amSnap.size} americanas y ${entSnap.size} entrenos activos en 👉 https://www.somospadel.eu/ . ¿Quieres que te pase las plazas disponibles por fecha y nivel?`;
            }
        }
    }

    if (!replyText) return;

    const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(creds.phoneNumberId)}/messages`;
    const sendResp = await fetch(graphUrl, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${creds.accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: fromDigits,
            type: 'text',
            text: { preview_url: true, body: replyText }
        })
    });
    const sendJson = await sendResp.json().catch(() => ({}));
    const outId = sendJson?.messages?.[0]?.id || `auto_${Date.now()}`;
    const outIso = new Date().toISOString();

    const outMsg = {
        id: outId,
        direction: 'outbound',
        senderName: agentLabel,
        text: replyText,
        timestamp: outIso,
        status: sendResp.ok ? 'sent' : 'failed',
        isSimulated: false
    };

    await convRef.collection('messages').doc(outId).set(outMsg);
    await convRef.set({
        lastMessageAt: outIso,
        lastMessagePreview: replyText.slice(0, 220),
        recentMessages: admin.firestore.FieldValue.arrayUnion(outMsg)
    }, { merge: true });
}

/**
 * HTTP Endpoint: whatsappWebhook
 * Webhook oficial para Meta WhatsApp Cloud API:
 * - GET: Verificación hub.challenge con comparación timing-safe de hub.verify_token
 * - POST: Validación HMAC-SHA256 (X-Hub-Signature-256), deduplicación por wamid,
 *         actualización de estados de entrega (sent/delivered/read/failed),
 *         identificación de jugador registrado y gestión inmediata de BAJA RGPD.
 */
exports.whatsappWebhook = functions.https.onRequest(async (req, res) => {
    try {
        const credSnap = await db.collection('auth_credentials').doc('whatsapp_meta').get();
        const creds = credSnap.exists ? (credSnap.data() || {}) : {};
        const expectedVerifyToken = creds.verifyToken || 'somospadel_bcn_verify_2026';

        // 1. Verificación inicial del Webhook desde Meta App Dashboard (GET)
        if (req.method === 'GET') {
            const mode = String(req.query['hub.mode'] || '');
            const token = String(req.query['hub.verify_token'] || '');
            const challenge = String(req.query['hub.challenge'] || '');

            if (mode === 'subscribe' && timingSafeStringEqual(token, expectedVerifyToken)) {
                console.log('✅ [WhatsAppWebhook] Webhook oficial de Meta verificado correctamente.');
                return res.status(200).send(challenge);
            }
            return res.status(403).send('Forbidden: Invalid verify_token');
        }

        if (req.method !== 'POST') {
            return res.status(405).send('Method Not Allowed');
        }

        // 2. Verificación criptográfica X-Hub-Signature-256 si App Secret está configurado
        if (creds.appSecret && req.rawBody) {
            const sigHeader = String(req.get('X-Hub-Signature-256') || '');
            const expectedSig = 'sha256=' + crypto.createHmac('sha256', creds.appSecret).update(req.rawBody).digest('hex');
            if (!sigHeader || !timingSafeStringEqual(sigHeader, expectedSig)) {
                console.warn('🛑 [WhatsAppWebhook] Firma X-Hub-Signature-256 inválida rechazada.');
                return res.status(401).send('Invalid signature');
            }
        }

        const body = req.body || {};
        if (body.object !== 'whatsapp_business_account') {
            return res.status(200).send('EVENT_IGNORED');
        }

        const entries = Array.isArray(body.entry) ? body.entry : [];
        for (const entry of entries) {
            const changes = Array.isArray(entry?.changes) ? entry.changes : [];
            for (const change of changes) {
                const val = change?.value || {};

                // A) Estados de entrega (sent, delivered, read, failed)
                const statuses = Array.isArray(val.statuses) ? val.statuses : [];
                for (const st of statuses) {
                    const recipientDigits = normalizeServerPhone(st.recipient_id);
                    if (!recipientDigits || !st.id) continue;
                    const convRef = db.collection('whatsapp_conversations').doc(`conv_${recipientDigits}`);
                    await convRef.collection('messages').doc(st.id).set({
                        status: st.status || 'delivered',
                        statusUpdatedAt: new Date().toISOString()
                    }, { merge: true });
                }

                // B) Mensajes entrantes reales de jugadores
                const messages = Array.isArray(val.messages) ? val.messages : [];
                const contacts = Array.isArray(val.contacts) ? val.contacts : [];

                for (const msg of messages) {
                    const wamid = String(msg.id || '').trim();
                    const fromDigits = normalizeServerPhone(msg.from);
                    if (!wamid || !fromDigits) continue;

                    // Idempotencia anti-duplicados (Meta reintenta webhooks si hay latencia)
                    const dedupeRef = db.collection('whatsapp_processed_ids').doc(wamid);
                    const already = await dedupeRef.get();
                    if (already.exists) continue;
                    await dedupeRef.set({ processedAt: admin.firestore.FieldValue.serverTimestamp(), from: fromDigits });

                    const profileName = contacts.find(c => normalizeServerPhone(c.wa_id) === fromDigits)?.profile?.name || `WhatsApp +${fromDigits}`;
                    const textBody = msg.type === 'text'
                        ? String(msg.text?.body || '').trim()
                        : `[${msg.type || 'media'}] ${String(msg.button?.text || msg.interactive?.button_reply?.title || '').trim()}`.trim();

                    const normLower = textBody.toLowerCase().trim();
                    const isOptOut = /^(baja|stop|no molestar|darme de baja)\b/.test(normLower);

                    const convRef = db.collection('whatsapp_conversations').doc(`conv_${fromDigits}`);
                    const nowIso = new Date().toISOString();

                    await convRef.set({
                        id: `conv_${fromDigits}`,
                        phoneDigits: fromDigits,
                        phoneDisplay: `+${fromDigits}`,
                        contactName: profileName,
                        isSimulated: false,
                        lastMessageAt: nowIso,
                        lastMessagePreview: textBody.slice(0, 220),
                        ...(isOptOut ? { consentStatus: 'revoked' } : {}),
                        unreadCount: admin.firestore.FieldValue.increment(1)
                    }, { merge: true });

                    await convRef.collection('messages').doc(wamid).set({
                        id: wamid,
                        direction: 'inbound',
                        senderName: profileName,
                        text: textBody,
                        timestamp: nowIso,
                        status: 'received',
                        isSimulated: false
                    });

                    // C) Respuesta Autónoma 24/7 en Internet desde el servidor (+34 694 58 48 26)
                    await generateAndSendAutonomousCloudReply({
                        fromDigits,
                        profileName,
                        textBody,
                        isOptOut,
                        creds,
                        convRef
                    });
                }
            }
        }

        return res.status(200).send('EVENT_RECEIVED');
    } catch (err) {
        console.error('❌ [WhatsAppWebhook] Error procesando evento:', err?.message || err);
        return res.status(200).send('EVENT_HANDLED_WITH_LOG');
    }
});


