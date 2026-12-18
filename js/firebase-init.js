console.log("🔥 [v99] Initializing Firebase...");

let _reinitPromise = null;
let _recoveryAppSeq = 0;
let _lastEnableNetworkTs = 0;

function isFirestoreStateError(err) {
    const msg = (err && (err.message || err.code || (typeof err === 'string' ? err : String(err)))) || '';
    const lower = String(msg).toLowerCase();
    return (
        lower.includes('internal assertion failed') ||
        lower.includes('unexpected state') ||
        lower.includes('assertion failed') ||
        lower.includes('the client has already been terminated') ||
        lower.includes('client has already been terminated') ||
        lower.includes('failed-precondition')
    );
}
window.isFirestoreStateError = isFirestoreStateError;

function withTimeout(promise, ms, label = 'operation') {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`${label} timed out (${ms}ms)`)), ms)
        )
    ]);
}

function shouldSkipFirestorePersistence() {
    try {
        if (typeof firebase !== 'undefined' && firebase.SDK_VERSION && !String(firebase.SDK_VERSION).startsWith('8.')) {
            return true;
        }
        const pathname = (window.location && window.location.pathname) ? window.location.pathname : '';
        if (/admin|organizacion/i.test(pathname)) {
            return true;
        }
    } catch (_) {}
    return false;
}

// GLOBAL ERROR DIAGNOSTIC
window.onerror = function (msg, url, line, col, error) {
    const errorDetail = error ? error.stack : 'No stack trace';
    const lowerDetail = (String(msg) + ' ' + String(errorDetail)).toLowerCase();

    if (lowerDetail.includes('script error') && line === 0) {
        console.warn("⚠️ Suppressed CORS/Script Error:", msg);
        return false; // Let it propagate to console
    }

    // Suprimir errores benignos de aserción interna de Firestore / IndexedDB y RangeErrors en background
    if (
        isFirestoreStateError(msg) ||
        isFirestoreStateError(errorDetail) ||
        lowerDetail.includes('maximum call stack size exceeded') ||
        lowerDetail.includes('rangeerror')
    ) {
        console.warn("⚠️ [onerror] Error interceptado y suprimido para proteger la UI:", msg);
        if (isFirestoreStateError(msg) || isFirestoreStateError(errorDetail)) {
            if (!_reinitPromise) {
                reinitializeFirestore().catch(() => {});
            }
        }
        return true; // Prevents default handling and error dialogs
    }

    if (!url) url = 'Script Inline/Desconocido';

    console.error("Critical Error Catch:", msg, url, line, col, error);
    if (window.PremiumModal) {
        window.PremiumModal.alert({
            title: "🔴 ERROR DETECTADO",
            message: `<strong>Mensaje:</strong> ${msg}<br><strong>Archivo:</strong> ${url}<br><strong>Línea:</strong> ${line}<br><strong>Detalles:</strong> ${errorDetail.substring(0, 50)}...`,
            type: 'danger'
        });
    } else {
        console.error("Critical Error Catch:", msg, url, line, col, error);
    }
    return false;
};

window.addEventListener('unhandledrejection', function (event) {
    const reason = event.reason;
    const msg = (reason && (reason.message || (typeof reason === 'string' ? reason : reason.toString()))) || '';
    const name = (reason && reason.name) || '';
    const stack = (reason && reason.stack) || '';
    const lowerMsg = (msg + ' ' + name + ' ' + stack + ' ' + String(reason)).toLowerCase();

    // 1. Manejo específico y recuperación ante aserciones internas de Firestore/IndexedDB y RangeErrors
    if (
        isFirestoreStateError(reason) ||
        isFirestoreStateError(lowerMsg) ||
        lowerMsg.includes('maximum call stack size exceeded') ||
        lowerMsg.includes('rangeerror')
    ) {
        console.warn("⚠️ [unhandledrejection] Error interceptado y auto-recuperado de forma silenciosa.");
        if (typeof event.preventDefault === 'function') event.preventDefault();

        if (isFirestoreStateError(reason) || isFirestoreStateError(lowerMsg)) {
            if (!_reinitPromise) {
                reinitializeFirestore().catch(() => {});
            }
        }

        // No mostrar en ningún caso el modal por este error benigno de sincronización local
        return;
    }

    // 2. Silenciar errores benignos propios del ciclo de vida móvil, suspensión de pestañas en iOS Safari, cuotas de almacenamiento o cancelaciones de usuario
    if (
        lowerMsg.includes('the client has already been terminated') ||
        lowerMsg.includes('failed-precondition') ||
        lowerMsg.includes('aborterror') ||
        lowerMsg.includes('the request was aborted') ||
        lowerMsg.includes('resizeobserver loop') ||
        lowerMsg.includes('networkerror') ||
        lowerMsg.includes('failed to fetch') ||
        lowerMsg.includes('load failed') ||
        lowerMsg.includes('quota') ||
        lowerMsg.includes('quotaexceedederror') ||
        lowerMsg.includes('setitem') ||
        lowerMsg.includes('storage') ||
        lowerMsg.includes('exceeded the quota')
    ) {
        console.warn("⚠️ [unhandledrejection] Error benigno o de storage/red suprimido:", msg);
        if (typeof event.preventDefault === 'function') event.preventDefault();

        // Limpieza de emergencia de localStorage si se agota la cuota
        if (lowerMsg.includes('quota') || lowerMsg.includes('setitem') || lowerMsg.includes('storage')) {
            try {
                for (let i = localStorage.length - 1; i >= 0; i--) {
                    const key = localStorage.key(i);
                    if (key && (key.startsWith('firestore_') || (key.startsWith('sp_') && !key.includes('currentUser') && !key.includes('admin')))) {
                        localStorage.removeItem(key);
                    }
                }
                console.log("🧹 [LocalStorage] Liberada cuota eliminando claves temporales de Firestore/Cache.");
            } catch (e) { }
        }
        return;
    }

    if (window.PremiumModal) {
        window.PremiumModal.alert({
            title: "🔴 ERROR ASÍNCRONO",
            message: event.reason,
            type: 'danger'
        });
    }
});

// Recuperación automática de Firestore si el cliente queda terminado o desincronizado
async function reinitializeFirestore() {
    if (_reinitPromise) {
        return _reinitPromise;
    }

    _reinitPromise = (async () => {
        console.warn("🔄 [FirebaseInit] Re-inicializando cliente de Firestore ante desconexión o cliente terminado...");
        try {
            const currentDb = window.db || db;
            const currentApp = (currentDb && currentDb.app) ||
                (typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length > 0 ? firebase.app() : null);

            if (currentDb && typeof currentDb.terminate === 'function') {
                await withTimeout(currentDb.terminate(), 2500, 'terminate').catch(() => {});
            }

            if (!shouldSkipFirestorePersistence() && currentDb && typeof currentDb.clearPersistence === 'function') {
                await withTimeout(currentDb.clearPersistence(), 2000, 'clearPersistence').catch(() => {});
            }

            if (currentApp && typeof currentApp.delete === 'function') {
                await withTimeout(currentApp.delete(), 2500, 'app.delete').catch((delErr) => {
                    console.warn("⚠️ [FirebaseInit] firebase.app().delete() fallback:", delErr?.message || delErr);
                });
            }

            if (typeof firebase !== 'undefined' && window.FIREBASE_CONFIG) {
                const hasDefault = Array.isArray(firebase.apps) && firebase.apps.some(a => a.name === '[DEFAULT]');
                const app = !hasDefault
                    ? firebase.initializeApp(window.FIREBASE_CONFIG)
                    : firebase.initializeApp(window.FIREBASE_CONFIG, 'sp_recovery_' + (++_recoveryAppSeq) + '_' + Date.now());

                db = app.firestore();
                try {
                    db.settings({ experimentalAutoDetectLongPolling: true });
                } catch (_) {}

                // Conservar la instancia de Auth del app [DEFAULT] si aún existe para no perder la sesión autenticada
                const authApp = hasDefault ? firebase.app('[DEFAULT]') : app;
                auth = authApp.auth();
                window.db = db;
                window.auth = auth;

                if (auth && !auth.currentUser) {
                    if (typeof auth.authStateReady === 'function') {
                        await withTimeout(auth.authStateReady(), 1500, 'authStateReady').catch(() => {});
                    } else if (typeof auth.onAuthStateChanged === 'function') {
                        await new Promise((resolve) => {
                            let done = false;
                            const finish = () => { if (!done) { done = true; resolve(); } };
                            const unsub = auth.onAuthStateChanged(() => { try { unsub(); } catch (_) {} finish(); });
                            setTimeout(() => { try { unsub(); } catch (_) {} finish(); }, 1500);
                        });
                    }
                }

                if (auth && (!auth.currentUser || auth.currentUser.isAnonymous) && window.AdminAuth && typeof window.AdminAuth.ensureFirebaseAdminSession === 'function') {
                    await withTimeout(window.AdminAuth.ensureFirebaseAdminSession(), 3000, 're-auth').catch(() => {});
                }

                console.log("✅ [FirebaseInit] Firestore y Auth re-inicializados correctamente.");
                return db;
            }
        } catch (err) {
            console.error("❌ [FirebaseInit] Fallo crítico al re-inicializar Firebase:", err);
        }
        return window.db || db;
    })();

    try {
        return await _reinitPromise;
    } finally {
        _reinitPromise = null;
    }
}
window.reinitializeFirestore = reinitializeFirestore;

async function safeFirestoreWrite(operationFn, label = 'write') {
    const currentDb = window.db || db;
    if (!currentDb) throw new Error("Firebase DB not initialized yet");

    try {
        return await operationFn(currentDb);
    } catch (err) {
        if (isFirestoreStateError(err)) {
            console.warn(`⚠️ [safeFirestoreWrite:${label}] Estado inestable de Firestore detectado. Re-inicializando y reintentando...`, err?.message || err);
            const freshDb = await reinitializeFirestore();
            return await operationFn(freshDb);
        }
        throw err;
    }
}
window.safeFirestoreWrite = safeFirestoreWrite;

// Helper seguro para consultas Firestore con auto-recuperación ante aserciones corruptas o terminaciones y timeout de seguridad
async function safeFirestoreGet(ref, options, timeoutMs = 8000) {
    if (!ref) throw new Error("safeFirestoreGet: ref no válida");
    const getPromise = options ? ref.get(options) : ref.get();
    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Firestore operation timed out (" + (timeoutMs / 1000) + "s)")), timeoutMs)
    );

    try {
        return await Promise.race([getPromise, timeoutPromise]);
    } catch (err) {
        const msg = (err && (err.message || String(err))) || '';

        if (isFirestoreStateError(err)) {
            console.warn("⚠️ [safeFirestoreGet] Fallo de persistencia/terminación detectado. Auto-recuperando...", msg);
            try {
                const freshDb = await reinitializeFirestore();
                if (freshDb && ref.path) {
                    const freshDoc = freshDb.doc(ref.path);
                    return options ? await freshDoc.get(options) : await freshDoc.get();
                } else if (freshDb && ref.id) {
                    const freshCol = freshDb.collection(ref.id);
                    return options ? await freshCol.get(options) : await freshCol.get();
                }
            } catch (recoveryErr) {
                console.error("❌ [safeFirestoreGet] Fallo al recuperar tras terminación:", recoveryErr);
            }
        }
        throw err;
    }
}
window.safeFirestoreGet = safeFirestoreGet;

// Auto-recuperación de Firestore si la pestaña vuelve del segundo plano (ej: tras abrir WhatsApp)
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (_reinitPromise || (now - _lastEnableNetworkTs) < 10000) {
            return;
        }
        _lastEnableNetworkTs = now;
        if (window.db) {
            try {
                if (typeof window.db.enableNetwork === 'function') {
                    window.db.enableNetwork().catch(err => {
                        console.warn("⚠️ [FirebaseInit] enableNetwork al volver del segundo plano:", err?.message || err);
                        if (isFirestoreStateError(err)) {
                            reinitializeFirestore().catch(() => {});
                        }
                    });
                }
            } catch (e) {
                // Ignore
            }
        }
    }
});

// Initialize Firebase
let db, auth;

if (typeof window.FIREBASE_CONFIG === 'undefined') {
    console.error("❌ Firebase config not found! Please create firebase-config.js from the template.");
    // Do not alert immediately to avoid blocking UI on load, just log
} else {
    try {
        if (!firebase.apps.length) {
            firebase.initializeApp(window.FIREBASE_CONFIG);
            console.log("✅ Firebase initialized successfully");
        }
        db = firebase.firestore();
        try {
            db.settings({ experimentalAutoDetectLongPolling: true });
        } catch (_) {}

        if (shouldSkipFirestorePersistence()) {
            console.log("🧠 [FirebaseInit] Firestore iniciado en modo memoria/red (sin persistencia IndexedDB para evitar colisiones multi-SDK/multi-pestaña).");
            safeFirestoreGet(db.collection('players').limit(1))
                .then(snapshot => {
                    if (snapshot) console.log(`✅ Conexión Firestore OK, ${snapshot.size} documentos en 'players'`);
                })
                .catch(connErr => {
                    const isPermissionError = connErr.code === 'permission-denied' ||
                        (connErr.message && connErr.message.toLowerCase().includes('permission-denied')) ||
                        (connErr.message && connErr.message.toLowerCase().includes('missing or insufficient permissions'));
                    if (isPermissionError) {
                        console.log("ℹ️ Firestore connection requires authentication (normal behavior before login).");
                    } else {
                        console.warn('⚠️ Nota de conexión con Firestore al iniciar:', connErr.message || connErr);
                    }
                });
        } else {
            // Enable multi-tab offline persistence with automatic fallback to memory
            // Debe ser llamado INMEDIATAMENTE después de crear la instancia db y ANTES de cualquier consulta.
            const initPersistencePromise = (typeof db.enableMultiTabIndexedDbPersistence === 'function')
                ? db.enableMultiTabIndexedDbPersistence()
                : db.enablePersistence({ synchronizeTabs: true });

            initPersistencePromise
                .then(() => {
                    console.log("📦 Firestore multi-tab persistence enabled successfully.");
                    return safeFirestoreGet(db.collection('players').limit(1));
                })
                .then(snapshot => {
                    if (snapshot) console.log(`✅ Conexión Firestore OK, ${snapshot.size} documentos en 'players'`);
                })
                .catch(async err => {
                    const code = err.code || '';
                    console.warn("⚠️ Firestore persistence fallback:", code, err.message);

                    if (isFirestoreStateError(err)) {
                        console.warn("🚨 [FirebaseInit] Cache corrupta en IndexedDB detectada en inicio. Re-inicializando en modo seguro...");
                        await reinitializeFirestore().catch(() => {});
                    }

                    const activeDb = window.db || db;
                    // Verify connection even if persistence falls back to memory
                    return safeFirestoreGet(activeDb.collection('players').limit(1))
                        .then(snapshot => {
                            if (snapshot) console.log(`✅ Conexión Firestore OK (fallback en memoria), ${snapshot.size} documentos en 'players'`);
                        })
                        .catch(connErr => {
                            const isPermissionError = connErr.code === 'permission-denied' ||
                                (connErr.message && connErr.message.toLowerCase().includes('permission-denied')) ||
                                (connErr.message && connErr.message.toLowerCase().includes('missing or insufficient permissions'));
                            if (isPermissionError) {
                                console.log("ℹ️ Firestore connection requires authentication (normal behavior before login).");
                            } else {
                                console.warn('⚠️ Nota de conexión con Firestore al iniciar:', connErr.message || connErr);
                            }
                        });
                });
        }

        auth = firebase.auth();

        // Forzar persistencia local en Firebase Auth
        auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
            .then(() => {
                console.log("🔒 [FirebaseInit] Persistencia de Auth establecida en LOCAL");
            })
            .catch(err => {
                console.error("❌ [FirebaseInit] Error al establecer la persistencia de Auth:", err);
            });

        // Export to window for global access across scripts
        window.db = db;
        window.auth = auth;
        window.FirebaseFirestore = firebase.firestore; // ADDED: Global access to FieldPath, etc.

        // Listen for auth state changes and expose globally
        firebase.auth().onAuthStateChanged(user => {
            // Evitar sobreescribir con null si hay una sesión local activa
            const currentStoreUser = window.Store ? window.Store.getState('currentUser') : null;
            if (user || !(currentStoreUser && currentStoreUser.localAuth)) {
                window.currentUser = user;
            }
            console.log('🔐 Auth state changed:', user ? `uid=${user.uid}` : 'no user');
        });
        try {
            if (firebase.messaging.isSupported()) {
                messaging = firebase.messaging();
                window.messaging = messaging;
                console.log("📨 Firebase Messaging Initialized");
            } else {
                console.log("📴 Firebase Messaging not supported in this browser");
            }
        } catch (e) { console.warn("Messaging init error", e); }
    } catch (error) {
        console.error("❌ Firebase initialization error:", error);
        if (window.PremiumModal) {
            window.PremiumModal.alert({
                title: "🔴 FIREBASE ERROR",
                message: error.message,
                type: 'danger'
            });
        }
    }
}
if (typeof window.FIREBASE_CONFIG === 'undefined') {
    if (window.PremiumModal) {
        window.PremiumModal.alert({
            title: "🔴 CONFIG ERROR",
            message: "firebase-config.js no cargado",
            type: 'danger'
        });
    }
}
if (typeof firebase === 'undefined') {
    if (window.PremiumModal) {
        window.PremiumModal.alert({
            title: "🔴 NETWORK ERROR",
            message: "Firebase SDK no cargado. Revisa tu internet.",
            type: 'danger'
        });
    }
}


// ============================================
// FIRESTORE HELPERS
// ============================================

async function _updatePlayersSyncToken() {
    const currentDb = window.db || db;
    if (!currentDb) return;
    try {
        await safeFirestoreWrite(
            (targetDb) => targetDb.collection('metadata').doc('players').set({
                last_updated: firebase.firestore.FieldValue.serverTimestamp()
            }),
            'metadata.players'
        );
        console.log("🔄 [Sync Token] Server sync token updated successfully.");
    } catch (err) {
        console.warn("⚠️ [Sync Token] Failed to update server sync token:", err);
    }
}

const FirebaseDB = {
    // Players Collection
    players: {
        async getAll(force = false) {
            if (!(window.db || db)) throw new Error("Firebase DB not initialized yet");

            const fetchFn = async () => {
                const currentDb = window.db || db;
                try {
                    const snapshot = await safeFirestoreGet(currentDb.collection('players'));
                    return snapshot.docs.map(doc => {
                        const data = doc.data();
                        return { ...data, id: doc.id, uid: data.uid || doc.id };
                    });
                } catch (err) {
                    const msg = (err?.message || String(err)).toLowerCase();
                    if (msg.includes('client has already been terminated') || msg.includes('internal assertion')) {
                        console.warn("⚠️ [fetchFn] Firestore terminado en getAll. Auto-recuperando...", err);
                        try {
                            const freshDb = await reinitializeFirestore();
                            const snapshot = await freshDb.collection('players').get();
                            return snapshot.docs.map(doc => {
                                const data = doc.data();
                                return { ...data, id: doc.id, uid: data.uid || doc.id };
                            });
                        } catch (recErr) {
                            console.error("❌ [fetchFn] Falló recuperación en getAll:", recErr);
                        }
                    }
                    console.warn("⚠️ [fetchFn] Firestore server fetch failed, attempting offline cache fallback:", err.message);
                    try {
                        const cacheSnapshot = await currentDb.collection('players').get({ source: 'cache' });
                        if (cacheSnapshot && !cacheSnapshot.empty) {
                            console.log("🛡️ [fetchFn] Retrieved", cacheSnapshot.size, "players from Firestore offline cache.");
                            return cacheSnapshot.docs.map(doc => {
                                const data = doc.data();
                                return { ...data, id: doc.id, uid: data.uid || doc.id };
                            });
                        }
                    } catch (cacheErr) {
                        console.warn("⚠️ [fetchFn] Firestore offline cache not available:", cacheErr.message);
                    }
                    throw err;
                }
            };

            // === CONDITIONAL SYNC TOKEN CACHE VALIDATION ===
            if (window.CacheService && !force) {
                try {
                    // 1. Obtener el Sync Token más reciente del servidor (1 sola lectura ligera)
                    const currentDb = window.db || db;
                    const serverMeta = await safeFirestoreGet(currentDb.collection('metadata').doc('players'));
                    if (serverMeta.exists) {
                        const serverTime = serverMeta.data().last_updated?.toDate?.()?.getTime() || 0;
                        const localTime = parseInt(localStorage.getItem('players_sync_token') || '0');

                        // 2. Si coinciden y tenemos caché local, servimos de IndexedDB de inmediato
                        if (serverTime > 0 && localTime === serverTime) {
                            const cached = await window.CacheService.get('players', 'all');
                            if (cached && Array.isArray(cached) && cached.length > 0) {
                                console.log("⚡ [Sync Token] Cache HIT. Serving players from IndexedDB. ServerTime:", serverTime);
                                return cached;
                            }
                        }
                        
                        // 3. Si difieren o no hay caché, descargamos de red y actualizamos tokens
                        console.log("🔄 [Sync Token] Cache MISS/Stale. Fetching players from Firestore...", { localTime, serverTime });
                        const fresh = await fetchFn();
                        await window.CacheService.set('players', 'all', fresh);
                        localStorage.setItem('players_sync_token', serverTime.toString());
                        return fresh;
                    }
                } catch (cacheErr) {
                    console.warn("⚠️ [Sync Token] Fallback to standard SWR cache due to error:", cacheErr);
                }
                
                // Fallback standard SWR cache if metadata collection fails or is empty
                return await window.CacheService.swr('players', 'all', fetchFn, null, 1000 * 60 * 15);
            }

            try {
                const fresh = await fetchFn();
                if (window.CacheService) window.CacheService.set('players', 'all', fresh);
                return fresh;
            } catch (networkErr) {
                console.warn("⚠️ [players.getAll] Network fetch failed, checking local caches:", networkErr.message);
                if (window.CacheService) {
                    const cached = await window.CacheService.get('players', 'all');
                    if (cached && Array.isArray(cached) && cached.length > 0) {
                        console.log("🛡️ [players.getAll] Recovered", cached.length, "players from IndexedDB CacheService.");
                        return cached;
                    }
                }
                if (window.allUsersCache && Array.isArray(window.allUsersCache) && window.allUsersCache.length > 0) {
                    console.log("🛡️ [players.getAll] Recovered players from memory cache.");
                    return window.allUsersCache;
                }
                throw networkErr;
            }
        },

        async getById(id) {
            const currentDb = window.db || db;
            const doc = await safeFirestoreGet(currentDb.collection('players').doc(id));
            if (!doc.exists) return null;
            return { id: doc.id, ...doc.data() };
        },

        async getByPhone(phone) {
            if (!phone) return null;
            const raw = String(phone).trim();
            const cleanDigits = raw.replace(/\D/g, '');
            if (!cleanDigits && !raw) return null;

            // Variantes telefónicas prioritarias (+34, 34, 9 dígitos estándar)
            const variants = new Set();
            if (cleanDigits) {
                variants.add(cleanDigits);
                if (cleanDigits.length === 11 && cleanDigits.startsWith('34')) {
                    variants.add(cleanDigits.substring(2)); // Los 9 dígitos nacionales
                } else if (cleanDigits.length === 9) {
                    variants.add('34' + cleanDigits);      // Con prefijo 34
                    variants.add('+34' + cleanDigits);     // Con prefijo +34
                } else if (cleanDigits.length > 11 && cleanDigits.startsWith('0034')) {
                    variants.add(cleanDigits.substring(4));
                }
            }
            if (raw && !variants.has(raw)) variants.add(raw);

            const currentDb = window.db || db;
            if (!currentDb) return null;

            // 1. VÍA RÁPIDA: Búsqueda directa por ID (u_<variante>)
            for (const v of variants) {
                try {
                    const directDoc = await safeFirestoreGet(currentDb.collection('players').doc('u_' + v), null, 3000);
                    if (directDoc && directDoc.exists) {
                        return { id: directDoc.id, ...directDoc.data() };
                    }
                    const rawDoc = await safeFirestoreGet(currentDb.collection('players').doc(v), null, 3000);
                    if (rawDoc && rawDoc.exists) {
                        return { id: rawDoc.id, ...rawDoc.data() };
                    }
                } catch (e) {
                    // Ignorar fallo puntual de lectura directa
                }
            }

            // 2. Consulta en Firestore por campo 'phone' para cada variante
            for (const v of variants) {
                try {
                    let snapshot = await safeFirestoreGet(
                        currentDb.collection('players').where('phone', '==', v).limit(1),
                        null,
                        4000
                    );
                    if (snapshot && !snapshot.empty) {
                        const doc = snapshot.docs[0];
                        return { id: doc.id, ...doc.data() };
                    }

                    // Fallback como Number si es estrictamente numérico
                    if (!isNaN(v) && v !== '') {
                        snapshot = await safeFirestoreGet(
                            currentDb.collection('players').where('phone', '==', Number(v)).limit(1),
                            null,
                            3000
                        );
                        if (snapshot && !snapshot.empty) {
                            const doc = snapshot.docs[0];
                            return { id: doc.id, ...doc.data() };
                        }
                    }
                } catch (err) {
                    console.warn(`⚠️ [getByPhone] Error consultando variante ${v}:`, err?.message);
                }
            }

            // 3. Fallback de caché local si está disponible en memoria
            const cachedUsers = window.allUsersCache || (window.CacheService ? window.CacheService.get('players', 'all') : null);
            if (Array.isArray(cachedUsers)) {
                for (const u of cachedUsers) {
                    const uPhoneDigits = String(u.phone || '').replace(/\D/g, '');
                    for (const v of variants) {
                        const vDigits = String(v).replace(/\D/g, '');
                        if (uPhoneDigits && vDigits && (uPhoneDigits === vDigits || (uPhoneDigits.length === 9 && vDigits.endsWith(uPhoneDigits)) || (vDigits.length === 9 && uPhoneDigits.endsWith(vDigits)))) {
                            return u;
                        }
                    }
                }
            }

            return null;
        },

        async getByIdentifier(identifier) {
            if (!identifier) return null;
            const clean = String(identifier).trim();
            if (!clean) return null;

            // Si contiene dígitos suficientes, probar primero como teléfono
            const digits = clean.replace(/\D/g, '');
            if (digits.length >= 6) {
                const byPhone = await this.getByPhone(clean);
                if (byPhone) return byPhone;
            }

            const currentDb = window.db || db;
            if (!currentDb) return null;

            // Si es un email
            if (clean.includes('@')) {
                try {
                    const emailSnap = await safeFirestoreGet(
                        currentDb.collection('players').where('email', '==', clean.toLowerCase()).limit(1),
                        null,
                        4000
                    );
                    if (emailSnap && !emailSnap.empty) {
                        const doc = emailSnap.docs[0];
                        return { id: doc.id, ...doc.data() };
                    }
                } catch (_) {}
            }

            // Buscar por nombre exacto o como ID de documento
            try {
                const docDirect = await safeFirestoreGet(currentDb.collection('players').doc(clean), null, 3000);
                if (docDirect && docDirect.exists) {
                    return { id: docDirect.id, ...docDirect.data() };
                }
            } catch (_) {}

            try {
                const nameSnap = await safeFirestoreGet(
                    currentDb.collection('players').where('name', '==', clean).limit(1),
                    null,
                    4000
                );
                if (nameSnap && !nameSnap.empty) {
                    const doc = nameSnap.docs[0];
                    return { id: doc.id, ...doc.data() };
                }
            } catch (_) {}

            // Búsqueda en caché local por nombre (case-insensitive)
            const cachedUsers = window.allUsersCache || (window.CacheService ? window.CacheService.get('players', 'all') : null);
            if (Array.isArray(cachedUsers)) {
                const targetLower = clean.toLowerCase();
                const matched = cachedUsers.find(u => {
                    const uName = String(u.name || '').toLowerCase();
                    const uEmail = String(u.email || '').toLowerCase();
                    return uName === targetLower || uEmail === targetLower;
                });
                if (matched) return matched;
            }

            return null;
        },

        async create(data) {
            // Professional Validation & Normalization
            const name = (data.name || "").trim();
            const rawPhoneStr = (data.phone || "").toString().trim();
            const isNoaPhone = rawPhoneStr.toUpperCase() === 'NOA';
            let phone = isNoaPhone ? 'NOA' : rawPhoneStr.replace(/\D/g, '');
            if (!isNoaPhone) {
                if (phone.startsWith('0034') && phone.length > 11) {
                    phone = phone.slice(4);
                } else if (phone.startsWith('34') && phone.length === 11) {
                    phone = phone.slice(2);
                }
            }

            if (!name) {
                throw new Error("Por favor, introduce el nombre del jugador.");
            }
            if (!isNoaPhone && phone.length !== 9) {
                throw new Error("El teléfono debe tener 9 dígitos numéricos.");
            }

            // Sanitizar payload: Firestore rechaza valores undefined o NaN
            const payload = {};
            Object.keys(data || {}).forEach((k) => {
                const v = data[k];
                if (v === undefined) return;
                if (typeof v === 'number' && Number.isNaN(v)) return;
                payload[k] = v;
            });
            payload.name = name;
            payload.phone = phone;
            payload.created_at = firebase.firestore.FieldValue.serverTimestamp();

            const performCreate = async (targetDb) => {
                let docRef;
                if (data.id) {
                    await targetDb.collection('players').doc(data.id).set(payload);
                    docRef = targetDb.collection('players').doc(data.id);
                } else {
                    docRef = await targetDb.collection('players').add(payload);
                }

                // Invalidate Cache
                if (window.CacheService) window.CacheService.remove('players', 'all');
                await _updatePlayersSyncToken();

                try {
                    const doc = await safeFirestoreGet(docRef, null, 4000);
                    if (doc && doc.exists) {
                        return { ...doc.data(), id: doc.id };
                    }
                } catch (getErr) {
                    console.warn("⚠️ [players.create] No se pudo re-leer doc recién creado, usando payload:", getErr);
                }
                return { ...payload, id: docRef.id };
            };

            try {
                const currentDb = window.db || db;
                return await performCreate(currentDb);
            } catch (err) {
                if (isFirestoreStateError(err)) {
                    console.warn("⚠️ [players.create] Cliente Firestore terminado/inestable. Re-inicializando y reintentando...", err);
                    const freshDb = await reinitializeFirestore();
                    return await performCreate(freshDb);
                }
                throw err;
            }
        },

        async update(id, data) {
            const cleanId = (id || "").toString().trim();
            if (!cleanId) throw new Error("ID de jugador no válido para actualizar");

            const cleanData = {};
            Object.keys(data || {}).forEach((k) => {
                const v = data[k];
                if (v === undefined) return;
                if (typeof v === 'number' && Number.isNaN(v)) return;
                cleanData[k] = v;
            });

            const performUpdate = async (targetDb) => {
                await targetDb.collection('players').doc(cleanId).update(cleanData);
                // Invalidate Cache
                if (window.CacheService) window.CacheService.remove('players', 'all');
                await _updatePlayersSyncToken();

                let docData = { id: cleanId, ...cleanData };
                try {
                    const doc = await safeFirestoreGet(targetDb.collection('players').doc(cleanId));
                    if (doc && doc.exists) {
                        docData = { id: doc.id, ...doc.data() };
                    }
                } catch (getErr) {
                    console.warn("⚠️ [players.update] safeFirestoreGet tras update falló benignamente:", getErr.message);
                }
                return docData;
            };

            try {
                const currentDb = window.db || db;
                return await performUpdate(currentDb);
            } catch (err) {
                if (isFirestoreStateError(err)) {
                    console.warn("⚠️ [players.update] Cliente Firestore terminado/inestable. Re-inicializando y reintentando...", err);
                    const freshDb = await reinitializeFirestore();
                    return await performUpdate(freshDb);
                }
                console.error("Error in FirebaseDB.players.update:", err);
                if (err.message && err.message.includes("permission-denied")) {
                    throw new Error("No tienes permisos de escritura en la base de datos Firestore.");
                }
                throw err;
            }
        },

        async delete(id) {
            const cleanId = (id || "").toString().trim();
            if (!cleanId) throw new Error("ID de jugador no especificado");

            const performDelete = async (targetDb) => {
                const docRef = targetDb.collection('players').doc(cleanId);
                await docRef.delete();
                // Invalidate Cache
                if (window.CacheService) window.CacheService.remove('players', 'all');
                await _updatePlayersSyncToken();
            };

            try {
                const currentDb = window.db || db;
                await performDelete(currentDb);
            } catch (err) {
                if (isFirestoreStateError(err)) {
                    console.warn("⚠️ [players.delete] Cliente Firestore terminado. Re-inicializando y reintentando...", err);
                    const freshDb = await reinitializeFirestore();
                    await performDelete(freshDb);
                    return;
                }
                console.error("Error direct deleting:", err);
                throw new Error(`Error de Firebase: ${err.message}`);
            }
        },

        async cleanupFictional() {
            const currentDb = window.db || db;
            const snapshot = await safeFirestoreGet(currentDb.collection('players'));
            let deletedCount = 0;
            for (const doc of snapshot.docs) {
                const data = doc.data();
                if ((data.name || "").toLowerCase().includes('test')) {
                    await doc.ref.delete();
                    deletedCount++;
                }
            }
            if (deletedCount > 0 && window.CacheService) window.CacheService.remove('players', 'all');
            return deletedCount;
        }
    },

    // ============================================
    // SECURITY HELPERS
    // ============================================
    security: {
        async hashPassword(password) {
            if (!password) return "";
            const msgUint8 = new TextEncoder().encode(password);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }
    },

    // Americanas Collection
    americanas: {
        async getAll(forceRefresh = false) {
            const fetchFn = async () => {
                const currentDb = window.db || db;
                let snapshot = await safeFirestoreGet(
                    currentDb.collection('americanas').orderBy('date', 'desc'),
                    forceRefresh ? { source: 'server' } : undefined
                );
                if (snapshot.empty && (snapshot.metadata?.fromCache || !forceRefresh)) {
                    try {
                        snapshot = await safeFirestoreGet(
                            currentDb.collection('americanas').orderBy('date', 'desc'),
                            { source: 'server' }
                        );
                    } catch (_) {}
                }
                if (snapshot.empty) {
                    try {
                        snapshot = await safeFirestoreGet(
                            currentDb.collection('americanas'),
                            { source: 'server' }
                        );
                    } catch (_) {}
                }
                return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            };

            if (forceRefresh) {
                if (window.CacheService) await window.CacheService.remove('americanas', 'all');
                const fresh = await fetchFn();
                if (window.CacheService && fresh.length > 0) {
                    await window.CacheService.set('americanas', 'all', fresh);
                }
                return fresh;
            }

            if (window.CacheService) {
                return await window.CacheService.swr('americanas', 'all', fetchFn);
            }
            return await fetchFn();
        },

        async getById(id) {
            if (!id) return null;
            try {
                const currentDb = window.db || db;
                const doc = await safeFirestoreGet(currentDb.collection('americanas').doc(id));
                if (doc && doc.exists) {
                    const data = { id: doc.id, ...doc.data() };
                    if (window.CacheService) window.CacheService.set('americanas', id, data);
                    return data;
                }
            } catch (err) {
                console.warn('⚠️ [FirebaseDB.americanas.getById] Red lenta/error, comprobando caché:', err?.message || err);
            }
            if (window.CacheService) {
                try {
                    const cached = await window.CacheService.get('americanas', id);
                    if (cached) return cached;
                } catch (_) {}
                try {
                    const allCached = await window.CacheService.get('americanas', 'all');
                    if (Array.isArray(allCached)) {
                        const found = allCached.find(e => String(e.id) === String(id));
                        if (found) return found;
                    }
                } catch (_) {}
            }
            if (window._currentAmericanasCache && Array.isArray(window._currentAmericanasCache)) {
                const found = window._currentAmericanasCache.find(e => String(e.id) === String(id));
                if (found) return found;
            }
            return null;
        },

        async create(data) {
            const payload = {
                name: data.name || "Nueva Americana",
                date: data.date || new Date().toISOString().split('T')[0],
                time: data.time || "10:00",
                duration: data.duration || "2h",
                max_courts: data.max_courts || 4,
                category: data.category || 'open',
                image_url: data.image_url || 'img/default-americana.jpg',
                status: data.status || 'open',
                players: data.players || [],
                pair_mode: data.pair_mode || 'rotating',
                registeredPlayers: data.registeredPlayers || data.players || [],
                ...data,
                created_at: firebase.firestore.FieldValue.serverTimestamp()
            };

            const docRef = await safeFirestoreWrite(
                (targetDb) => targetDb.collection('americanas').add(payload),
                'americanas.create'
            );

            // Invalidate cache
            if (window.CacheService) window.CacheService.remove('americanas', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('americanas');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'americana', id: docRef.id } }));

            try {
                const doc = await safeFirestoreGet(docRef);
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [americanas.create] Post-create read falló benignamente, devolviendo payload:", getErr?.message || getErr);
            }
            return { id: docRef.id, ...payload };
        },

        async update(id, data) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('americanas').doc(id).update(data),
                'americanas.update'
            );
            // Invalidate cache
            if (window.CacheService) window.CacheService.remove('americanas', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('americanas');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'americana', id } }));

            try {
                const currentDb = window.db || db;
                const doc = await safeFirestoreGet(currentDb.collection('americanas').doc(id));
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [americanas.update] Post-update read falló benignamente:", getErr?.message || getErr);
            }
            return { id, ...data };
        },

        async addPlayer(americanaId, playerId) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('americanas').doc(americanaId).update({
                    players: firebase.firestore.FieldValue.arrayUnion(playerId)
                }),
                'americanas.addPlayer'
            );
            if (window.CacheService) window.CacheService.remove('americanas', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('americanas');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'americana', id: americanaId } }));
        },

        async removePlayer(americanaId, playerId) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('americanas').doc(americanaId).update({
                    players: firebase.firestore.FieldValue.arrayRemove(playerId)
                }),
                'americanas.removePlayer'
            );
            if (window.CacheService) window.CacheService.remove('americanas', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('americanas');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'americana', id: americanaId } }));
        },

        async delete(id) {
            console.log(`🗑️ [Telemetry] Purging Americana data: ${id}`);
            const purgedMatches = await safeFirestoreWrite(async (targetDb) => {
                const batch = targetDb.batch();
                batch.delete(targetDb.collection('americanas').doc(id));
                const matchesSnap = await safeFirestoreGet(targetDb.collection('matches').where('americana_id', '==', id));
                matchesSnap.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
                return matchesSnap.size;
            }, 'americanas.delete');
            console.log(`✅ [Telemetry] Cleanup successful. ${purgedMatches} matches purged.`);

            if (window.CacheService) window.CacheService.remove('americanas', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('americanas');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'americana', id } }));
        },

        // ========== WAITLIST MANAGEMENT ==========
        async addToWaitlist(eventId, player) {
            const event = await this.getById(eventId);
            const waitlist = event.waitlist || [];

            // Evitar duplicados
            if (waitlist.some(p => p.uid === player.uid)) {
                throw new Error("Ya estás en la lista de reserva");
            }

            // Verificar que no esté ya inscrito
            const players = event.players || [];
            if (players.some(p => (typeof p === 'string' ? p : p.uid) === player.uid)) {
                throw new Error("Ya estás inscrito en este evento");
            }

            waitlist.push({
                uid: player.uid,
                name: player.name,
                joinedAt: new Date().toISOString()
            });

            await this.update(eventId, { waitlist });
        },

        async removeFromWaitlist(eventId, playerId) {
            const event = await this.getById(eventId);
            const waitlist = (event.waitlist || []).filter(p => p.uid !== playerId);
            await this.update(eventId, { waitlist });
        },

        async promoteFromWaitlist(eventId) {
            const event = await this.getById(eventId);
            const waitlist = event.waitlist || [];

            if (waitlist.length === 0) return null;

            const promoted = waitlist.shift(); // Primero de la lista (FIFO)
            const players = event.players || [];

            // Añadir a players
            players.push({
                uid: promoted.uid,
                name: promoted.name,
                id: promoted.uid
            });

            await this.update(eventId, {
                players,
                waitlist,
                registeredPlayers: players // Sync
            });

            return promoted;
        }
    },

    // Matches Collection
    matches: {
        async getAll() {
            const fetchFn = async () => {
                const currentDb = window.db || db;
                const snapshot = await safeFirestoreGet(currentDb.collection('matches'));
                return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            };

            if (window.CacheService) {
                return await window.CacheService.swr('matches', 'all', fetchFn);
            }
            return await fetchFn();
        },
        async getByAmericana(americanaId) {
            const currentDb = window.db || db;
            const snapshot = await safeFirestoreGet(
                currentDb.collection('matches').where('americana_id', '==', americanaId)
            );
            return snapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .sort((a, b) => (a.round || 0) - (b.round || 0));
        },

        async getByPlayer(playerId) {
            const collections = ['matches', 'entrenos_matches'];
            console.log(`📡 [Telemetry] Initiating deep scan for player: ${playerId}`);

            try {
                const currentDb = window.db || db;
                // Optimized Query Array
                const fetchPromises = collections.flatMap(coll => [
                    safeFirestoreGet(currentDb.collection(coll).where('team_a_ids', 'array-contains', playerId)),
                    safeFirestoreGet(currentDb.collection(coll).where('team_b_ids', 'array-contains', playerId))
                ]);

                const snapshots = await Promise.all(fetchPromises);
                const matchesMap = new Map();

                snapshots.forEach((snap, index) => {
                    const collectionName = collections[Math.floor(index / 2)];
                    snap.docs.forEach(doc => {
                        if (!matchesMap.has(doc.id)) {
                            matchesMap.set(doc.id, {
                                id: doc.id,
                                collection: collectionName,
                                ...doc.data()
                            });
                        }
                    });
                });

                // FALLBACK for legacy data (names or direct match)
                if (matchesMap.size === 0) {
                    console.warn("⚠️ [Telemetry] Standard range scan returned 0. Deploying legacy sonar...");
                    // Simplified exhaustive scan for better battery/data performance
                    const activeDb = window.db || db;
                    const legacyPromises = collections.flatMap(coll => [
                        safeFirestoreGet(activeDb.collection(coll).where('players', 'array-contains', playerId)),
                        safeFirestoreGet(activeDb.collection(coll).where('player1', '==', playerId))
                    ]);
                    const legacySnaps = await Promise.all(legacyPromises);
                    legacySnaps.forEach(snap => snap.docs.forEach(doc => {
                        if (!matchesMap.has(doc.id)) matchesMap.set(doc.id, { id: doc.id, ...doc.data() });
                    }));
                }

                const results = Array.from(matchesMap.values()).sort((a, b) => {
                    const getVal = (d) => d.date || d.created_at?.toDate?.() || d.timestamp || 0;
                    return new Date(getVal(b)) - new Date(getVal(a));
                });

                console.log(`✅ [Telemetry] Signal locked: ${results.length} matches found.`);
                return results;
            } catch (err) {
                console.error("🛑 [Telemetry ERROR] Critical failure in match sonar:", err);
                throw err;
            }
        },

        async create(data) {
            const payload = {
                ...data,
                created_at: firebase.firestore.FieldValue.serverTimestamp()
            };
            const docRef = await safeFirestoreWrite(
                (targetDb) => targetDb.collection('matches').add(payload),
                'matches.create'
            );
            try {
                const doc = await safeFirestoreGet(docRef);
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [matches.create] Post-create read falló benignamente:", getErr?.message || getErr);
            }
            return { id: docRef.id, ...payload };
        },

        async update(id, data) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('matches').doc(id).update(data),
                'matches.update'
            );
            try {
                const currentDb = window.db || db;
                const doc = await safeFirestoreGet(currentDb.collection('matches').doc(id));
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [matches.update] Post-update read falló benignamente:", getErr?.message || getErr);
            }
            return { id, ...data };
        },

        async delete(id) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('matches').doc(id).delete(),
                'matches.delete'
            );
        }
    },

    // Entrenos Collection
    entrenos: {
        async getAll(forceRefresh = false) {
            const fetchFn = async () => {
                const currentDb = window.db || db;
                let snapshot = await safeFirestoreGet(
                    currentDb.collection('entrenos').orderBy('date', 'desc'),
                    forceRefresh ? { source: 'server' } : undefined
                );
                if (snapshot.empty && (snapshot.metadata?.fromCache || !forceRefresh)) {
                    try {
                        snapshot = await safeFirestoreGet(
                            currentDb.collection('entrenos').orderBy('date', 'desc'),
                            { source: 'server' }
                        );
                    } catch (_) {}
                }
                if (snapshot.empty) {
                    try {
                        snapshot = await safeFirestoreGet(
                            currentDb.collection('entrenos'),
                            { source: 'server' }
                        );
                    } catch (_) {}
                }
                return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            };

            if (forceRefresh) {
                if (window.CacheService) await window.CacheService.remove('entrenos', 'all');
                const fresh = await fetchFn();
                if (window.CacheService && fresh.length > 0) {
                    await window.CacheService.set('entrenos', 'all', fresh);
                }
                return fresh;
            }

            if (window.CacheService) {
                return await window.CacheService.swr('entrenos', 'all', fetchFn);
            }
            return await fetchFn();
        },
        async getById(id) {
            if (!id) return null;
            try {
                const currentDb = window.db || db;
                const doc = await safeFirestoreGet(currentDb.collection('entrenos').doc(id));
                if (doc && doc.exists) {
                    const data = { id: doc.id, ...doc.data() };
                    if (window.CacheService) window.CacheService.set('entrenos', id, data);
                    return data;
                }
            } catch (err) {
                console.warn('⚠️ [FirebaseDB.entrenos.getById] Red lenta/error, comprobando caché:', err?.message || err);
            }
            if (window.CacheService) {
                try {
                    const cached = await window.CacheService.get('entrenos', id);
                    if (cached) return cached;
                } catch (_) {}
                try {
                    const allCached = await window.CacheService.get('entrenos', 'all');
                    if (Array.isArray(allCached)) {
                        const found = allCached.find(e => String(e.id) === String(id));
                        if (found) return found;
                    }
                } catch (_) {}
            }
            if (window._currentEntrenosCache && Array.isArray(window._currentEntrenosCache)) {
                const found = window._currentEntrenosCache.find(e => String(e.id) === String(id));
                if (found) return found;
            }
            return null;
        },
        async create(data) {
            const payload = {
                name: data.name || "Nuevo Entreno",
                date: data.date || new Date().toISOString().split('T')[0],
                status: data.status || 'open',
                ...data,
                created_at: firebase.firestore.FieldValue.serverTimestamp()
            };

            const docRef = await safeFirestoreWrite(
                (targetDb) => targetDb.collection('entrenos').add(payload),
                'entrenos.create'
            );

            if (window.CacheService) window.CacheService.remove('entrenos', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('entrenos');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'entreno', id: docRef.id } }));

            try {
                const doc = await safeFirestoreGet(docRef);
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [entrenos.create] Post-create read falló benignamente, devolviendo payload:", getErr?.message || getErr);
            }
            return { id: docRef.id, ...payload };
        },
        async update(id, data) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('entrenos').doc(id).update(data),
                'entrenos.update'
            );
            if (window.CacheService) window.CacheService.remove('entrenos', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('entrenos');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'entreno', id } }));
            try {
                const currentDb = window.db || db;
                const doc = await safeFirestoreGet(currentDb.collection('entrenos').doc(id));
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [entrenos.update] Post-update read falló benignamente:", getErr?.message || getErr);
            }
            return { id, ...data };
        },
        async delete(id) {
            console.log(`🗑️ [Telemetry] Purging Entreno data: ${id}`);
            const purgedMatches = await safeFirestoreWrite(async (targetDb) => {
                const batch = targetDb.batch();
                batch.delete(targetDb.collection('entrenos').doc(id));
                const matchesSnap = await safeFirestoreGet(targetDb.collection('entrenos_matches').where('americana_id', '==', id));
                matchesSnap.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
                return matchesSnap.size;
            }, 'entrenos.delete');
            console.log(`✅ [Telemetry] Cleanup successful. ${purgedMatches} matches purged.`);

            if (window.CacheService) window.CacheService.remove('entrenos', 'all');
            if (window.clearDatabaseCache) window.clearDatabaseCache('entrenos');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'entreno', id } }));
        },

        // ========== WAITLIST MANAGEMENT ==========
        async addToWaitlist(eventId, player) {
            const event = await this.getById(eventId);
            const waitlist = event.waitlist || [];

            // Evitar duplicados
            if (waitlist.some(p => p.uid === player.uid)) {
                throw new Error("Ya estás en la lista de reserva");
            }

            // Verificar que no esté ya inscrito
            const players = event.players || [];
            if (players.some(p => (typeof p === 'string' ? p : p.uid) === player.uid)) {
                throw new Error("Ya estás inscrito en este evento");
            }

            waitlist.push({
                uid: player.uid,
                name: player.name,
                joinedAt: new Date().toISOString()
            });

            await this.update(eventId, { waitlist });
            if (window.clearDatabaseCache) window.clearDatabaseCache('entrenos');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'entreno', id: eventId } }));
        },

        async removeFromWaitlist(eventId, playerId) {
            const event = await this.getById(eventId);
            const waitlist = (event.waitlist || []).filter(p => p.uid !== playerId);
            await this.update(eventId, { waitlist });
            if (window.clearDatabaseCache) window.clearDatabaseCache('entrenos');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'entreno', id: eventId } }));
        },

        async promoteFromWaitlist(eventId) {
            const event = await this.getById(eventId);
            const waitlist = event.waitlist || [];

            if (waitlist.length === 0) return null;

            const promoted = waitlist.shift(); // Primero de la lista (FIFO)
            const players = event.players || [];

            // Añadir a players
            players.push({
                uid: promoted.uid,
                name: promoted.name,
                id: promoted.uid
            });

            await this.update(eventId, {
                players,
                waitlist,
                registeredPlayers: players // Sync
            });
            if (window.clearDatabaseCache) window.clearDatabaseCache('entrenos');
            window.dispatchEvent(new CustomEvent('eventModified', { detail: { type: 'entreno', id: eventId } }));

            return promoted;
        }
    },

    // Entrenos Matches
    entrenos_matches: {
        async getAll() {
            const currentDb = window.db || db;
            const snapshot = await safeFirestoreGet(currentDb.collection('entrenos_matches'));
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        },
        async getByPlayer(playerId) {
            const currentDb = window.db || db;
            const [snapshotA, snapshotB] = await Promise.all([
                safeFirestoreGet(currentDb.collection('entrenos_matches').where('team_a_ids', 'array-contains', playerId)),
                safeFirestoreGet(currentDb.collection('entrenos_matches').where('team_b_ids', 'array-contains', playerId))
            ]);
            const matchesA = snapshotA.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const matchesB = snapshotB.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            return [...matchesA, ...matchesB];
        },
        async getByAmericana(entrenoId) {
            const currentDb = window.db || db;
            const snapshot = await safeFirestoreGet(
                currentDb.collection('entrenos_matches').where('americana_id', '==', entrenoId)
            );
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => (a.round || 0) - (b.round || 0));
        },
        async create(data) {
            const payload = {
                ...data,
                created_at: firebase.firestore.FieldValue.serverTimestamp()
            };
            const docRef = await safeFirestoreWrite(
                (targetDb) => targetDb.collection('entrenos_matches').add(payload),
                'entrenos_matches.create'
            );
            try {
                const doc = await safeFirestoreGet(docRef);
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [entrenos_matches.create] Post-create read falló benignamente:", getErr?.message || getErr);
            }
            return { id: docRef.id, ...payload };
        },
        async update(id, data) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('entrenos_matches').doc(id).update(data),
                'entrenos_matches.update'
            );
            try {
                const currentDb = window.db || db;
                const doc = await safeFirestoreGet(currentDb.collection('entrenos_matches').doc(id));
                if (doc && doc.exists) {
                    return { id: doc.id, ...doc.data() };
                }
            } catch (getErr) {
                console.warn("⚠️ [entrenos_matches.update] Post-update read falló benignamente:", getErr?.message || getErr);
            }
            return { id, ...data };
        },
        async delete(id) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('entrenos_matches').doc(id).delete(),
                'entrenos_matches.delete'
            );
        }
    },

    // Menu Collection
    menu: {
        async getAll() {
            const currentDb = window.db || db;
            const snapshot = await safeFirestoreGet(currentDb.collection('menu_items').orderBy('order', 'asc'));
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        },
        async create(data) {
            const payload = {
                ...data,
                order: parseInt(data.order || 10),
                active: data.active === 'true' || data.active === true
            };
            const docRef = await safeFirestoreWrite(
                (targetDb) => targetDb.collection('menu_items').add(payload),
                'menu.create'
            );
            return { id: docRef.id, ...data };
        },
        async update(id, data) {
            const updateData = { ...data };
            if (updateData.order) updateData.order = parseInt(updateData.order);
            if (updateData.active) updateData.active = (updateData.active === 'true' || updateData.active === true);
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('menu_items').doc(id).update(updateData),
                'menu.update'
            );
        },
        async delete(id) {
            await safeFirestoreWrite(
                (targetDb) => targetDb.collection('menu_items').doc(id).delete(),
                'menu.delete'
            );
        }
    }
};

// Make accessible globally
window.FirebaseDB = FirebaseDB;

// ============================================
// SEED ADMIN USER (Run once on first load)
// ============================================

// ============================================
// SEED INITIAL USERS (Admin & Test Users)
// ============================================

async function seedInitialUsers() {
    // Modo seguro: función deshabilitada en producción para evitar sobreescritura no autorizada de credenciales
    console.log("ℹ️ [Security] seedInitialUsers se encuentra desactivado en producción.");
}

// Exponer de forma restringida si fuera necesario para mantenimiento
window._seedInitialUsers = seedInitialUsers;

console.log("🔥 Firebase Init Module Fully Loaded & Executed");