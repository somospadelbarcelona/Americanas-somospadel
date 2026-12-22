// ============================================================================
// 🎾 SOMOSPADEL PWA SERVICE WORKER
// Versión: somospadel-pwa-v2.1.0
// Estrategias:
//  - Documentos de navegación: Network First con fallback a caché offline
//  - Recursos estáticos pesados (fuentes, imágenes, CSS, JS): Stale-While-Revalidate / Cache First
//  - Firestore y APIs externas: Excluidas de caché (conexión directa)
// ============================================================================

const CACHE_NAME = 'somospadel-pwa-v2026.12.22.1-real-crowd-share1080p';

// Recursos críticos para el funcionamiento offline básico (App Shell)
const PRECACHE_ASSETS = [
    './',
    './index.html',
    './admin.html',
    './manifest.json',
    './js/core/LazyLoader.js',
    './css/skeleton-turbo.css',
    './js/tournament-engine/DecisionLogger.js',
    './js/tournament-engine/TournamentConstraints.js',
    './js/tournament-engine/FeasibilityValidator.js',
    './js/tournament-engine/TournamentSolver.js',
    './js/tournament-engine/modes/BaseTournamentMode.js',
    './js/tournament-engine/modes/AmericanaClasicaMode.js',
    './js/tournament-engine/modes/AmericanaMexicanaMode.js',
    './js/tournament-engine/modes/AmericanaMixtaMode.js',
    './js/tournament-engine/modes/AmericanaTwisterMode.js',
    './js/tournament-engine/modes/ReyDeLaPistaMode.js',
    './js/tournament-engine/modes/PozoAmericanoMode.js',
    './js/tournament-engine/modes/EntrenoRotacionesMode.js',
    './js/tournament-engine/modes/EntrenoNivelesMode.js',
    './js/tournament-engine/modes/EntrenoLibreMode.js',
    './js/tournament-engine/TwisterInvariantGuard.js',
    './js/tournament-engine/TournamentEngine.js',
    './js/PreFlightRoundVerifier.js',
    './js/MatchMakingService.js',
    './js/modules/logic/PreFlightRoundVerifier.js',
    './js/modules/logic/MatchMakingService.js',
    './js/fixed-pairs-logic.js',
    './js/rotating-pozo-logic.js',
    './css/theme-playtomic.css',
    './css/notifications.css',
    './css/nav-mobile.css',
    './css/glassmorphism.css',
    './css/dashboard-premium.css',
    './css/mobile-header-fix.css',
    './css/responsive-global.css',
    './css/sp-chat-modal.css',
    './css/side-drawer-pro.css',
    './css/seasonal-overlay.css',
    './js/modules/seasonal-engine.js',
    './img/logo_somospadel.png',
    './img/badge_somospadel.png',
    './img/ball.png',
    './img/ball-masculina.png',
    './img/ball-femenina.png',
    './img/ball-mixta.png',
    './audio/speaker/entreno_bcn_prat.mp3',
    './audio/speaker/entreno_general.mp3',
    './audio/speaker/torneo_intro.mp3',
    './audio/speaker/speaker_call.mp3'
];

// Dominios excluidos del Service Worker (APIs dinámicas y Firebase)
const EXCLUDED_HOSTS = [
    'firestore.googleapis.com',
    'identitytoolkit.googleapis.com',
    'securetoken.googleapis.com',
    'firebaseinstallations.googleapis.com',
    'firebaseio.com',
    'apis.google.com',
    'www.googleapis.com',
    'api.openai.com'
];

// Imágenes con versión WebP verificada en disco para entrega transparente sin cambiar URLs en BD
const WEBP_MANIFEST = new Set([
    '/img/agents_3d/app_chrono.png',
    '/img/agents_3d/app_kira.png',
    '/img/agents_3d/app_vera.png',
    '/img/agents_3d/ceo_nexus.png',
    '/img/agents_3d/coord_orion.png',
    '/img/ai_avatar_babolat.png',
    '/img/americana-mixed.png',
    '/img/americana-night.png',
    '/img/americana-pro.png',
    '/img/ball-femenina.png',
    '/img/ball-masculina.png',
    '/img/ball-mixta.png',
    '/img/ball.png',
    '/img/blog/padel_carbon_macro.jpg',
    '/img/blog/padel_doubles_team.jpg',
    '/img/blog/padel_hydration_bench.jpg',
    '/img/blog/padel_night_tournament.jpg',
    '/img/blog/padel_sunset_smash.jpg',
    '/img/blog/padel_training_clinic.jpg',
    '/img/blog/padel_volley_net.jpg',
    '/img/blog/padel_warmup_health.jpg',
    '/img/blog_action_smash.png',
    '/img/blog_ball_glass.png',
    '/img/blog_club_lounge.png',
    '/img/blog_court_night.png',
    '/img/blog_padel_health.jpg',
    '/img/blog_padel_nutrition.jpg',
    '/img/blog_padel_trophy.jpg',
    '/img/blog_padel_twister_team.jpg',
    '/img/blog_player_victory.png',
    '/img/blog_racket_ball.png',
    '/img/brain_ball_mascot_3d.png',
    '/img/cem_tennis_hospitalet.png',
    '/img/dossier_app_marcador.png',
    '/img/dossier_app_presentation.png',
    '/img/dossier_app_tienda.png',
    '/img/dossier_app_tienda_catalogo.png',
    '/img/dossier_p3_m5_tienda.jpg',
    '/img/dossier_p8_americanas_pro.png',
    '/img/dossier_p8_comunidad_365.png',
    '/img/dossier_p8_tu_marca_pista.png',
    '/img/dossier_paso1_demo.png',
    '/img/dossier_paso2_branding.png',
    '/img/dossier_paso3_formacion.png',
    '/img/dossier_paso4_lanzamiento.png',
    '/img/flyer-lit-somospadel.png',
    '/img/flyer_temporada_2027.jpg',
    '/img/logo.png',
    '/img/logo_neon.png',
    '/img/logo_somospadel.png',
    '/img/new_play_padel_pro.png',
    '/img/official_ball_logo.png',
    '/img/padel-event.jpg',
    '/img/pista_padel_azul.png',
    '/img/portfolio_agenda.png'
]);

// ============================================================================
// CICLO DE VIDA: INSTALACIÓN
// ============================================================================
self.addEventListener('install', (event) => {
    console.log(`🎾 [SW] Instalando Service Worker (${CACHE_NAME})...`);
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(async (cache) => {
                console.log('🎾 [SW] Precargando App Shell crítico...');
                // Precache resiliente: si algún recurso individual falla, no aborta la instalación
                await Promise.allSettled(
                    PRECACHE_ASSETS.map((asset) =>
                        cache.add(asset).catch((err) => {
                            console.warn(`[SW] Aviso: No se pudo precargar recurso ${asset}:`, err);
                        })
                    )
                );
            })
            .then(() => {
                console.log('🎾 [SW] App Shell precargado con éxito. Activando de inmediato...');
                return self.skipWaiting();
            })
    );
});

// ============================================================================
// CICLO DE VIDA: ACTIVACIÓN Y PURGA DE CACHÉS OBSOLETAS
// ============================================================================
self.addEventListener('activate', (event) => {
    console.log(`🎾 [SW] Activando Service Worker (${CACHE_NAME})...`);
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((name) => {
                        if (name !== CACHE_NAME) {
                            console.log(`🧹 [SW] Purgando caché obsoleta: ${name}`);
                            return caches.delete(name);
                        }
                    })
                );
            })
            .then(() => {
                console.log('🎾 [SW] Reclamando control de todos los clientes activos.');
                return self.clients.claim();
            })
    );
});

// ============================================================================
// MENSAJERÍA (Para soportar actualizaciones suaves bajo demanda)
// ============================================================================
self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        console.log('🎾 [SW] Mensaje SKIP_WAITING recibido.');
        self.skipWaiting();
    }
});

// ============================================================================
// ESTRATEGIAS DE FETCH
// ============================================================================
self.addEventListener('fetch', (event) => {
    const request = event.request;

    // 1. Excluir peticiones no GET (POST, PUT, DELETE...)
    if (request.method !== 'GET') {
        return;
    }

    let url;
    try {
        url = new URL(request.url);
    } catch (e) {
        return;
    }

    // 2. Excluir esquemas no HTTP/HTTPS (chrome-extension, file, etc.)
    if (!url.protocol.startsWith('http')) {
        return;
    }

    // 3. Excluir APIs de Firebase / Firestore y rutas de backend dinámicas
    if (EXCLUDED_HOSTS.some((host) => url.hostname.includes(host))) {
        return;
    }

    if (url.pathname.startsWith('/api/') || url.pathname.includes('/api/')) {
        return;
    }

    // 4. Estrategia NETWORK FIRST: Documentos de navegación HTML
    // Garantiza que el usuario reciba siempre la versión más fresca si hay red,
    // pero si está en la pista con mala cobertura, sirve la copia en caché.
    const isNavigation = request.mode === 'navigate' ||
        (request.headers.get('Accept') && request.headers.get('Accept').includes('text/html')) ||
        url.pathname.endsWith('.html') ||
        url.pathname === '/' ||
        url.pathname.endsWith('/');

    if (isNavigation) {
        event.respondWith(handleNetworkFirstNavigation(request, event));
        return;
    }

    // 5. Estrategia CACHE FIRST: Fuentes externas pesadas (Google Fonts, FontAwesome)
    const isFont = request.destination === 'font' ||
        url.hostname.includes('fonts.gstatic.com') ||
        url.hostname.includes('fonts.googleapis.com') ||
        url.hostname.includes('cdnjs.cloudflare.com') ||
        /\.(woff|woff2|ttf|otf|eot)(\?.*)?$/i.test(url.pathname);

    if (isFont) {
        event.respondWith(handleCacheFirst(request));
        return;
    }

    // 5.5 Estrategia NETWORK FIRST: Scripts del Motor de Torneos y Lógica Crítica
    // Garantiza que cualquier actualización en los algoritmos matemáticos se aplique inmediatamente
    const isCriticalLogicScript = url.pathname.includes('/tournament-engine/') ||
        url.pathname.includes('MatchMakingService.js') ||
        url.pathname.includes('PreFlightRoundVerifier.js') ||
        url.pathname.includes('rotating-pozo-logic.js') ||
        url.pathname.includes('fixed-pairs-logic.js') ||
        url.pathname.includes('RoundAutoRegenerationService.js') ||
        url.pathname.includes('LazyLoader.js') ||
        url.pathname.endsWith('/admin.js') ||
        url.pathname.includes('admin-users.js') ||
        url.pathname.includes('AuthService.js') ||
        url.pathname.includes('admin-dashboard.js') ||
        url.pathname.includes('CommunitySomos20Engine.js') ||
        url.pathname.includes('community-pixel-office.js') ||
        url.pathname.includes('admin-community-somos20.js');

    if (isCriticalLogicScript) {
        event.respondWith(handleNetworkFirstLogic(request));
        return;
    }

    // 5.8 Entrega transparente WebP para imágenes pesadas locales si el navegador lo soporta
    if (
        url.origin === self.location.origin &&
        /\.(png|jpe?g)$/i.test(url.pathname) &&
        (request.headers.get('Accept') || '').includes('image/webp')
    ) {
        let decodedPath = url.pathname;
        try { decodedPath = decodeURIComponent(url.pathname); } catch (_) {}
        const imgIdx = decodedPath.indexOf('/img/');
        const manifestKey = imgIdx !== -1 ? decodedPath.slice(imgIdx) : decodedPath;
        if (WEBP_MANIFEST.has(manifestKey)) {
            const webpUrl = url.origin + url.pathname.replace(/\.(png|jpe?g)$/i, '.webp') + url.search;
            const webpRequest = new Request(webpUrl, {
                method: 'GET',
                headers: request.headers,
                mode: request.mode === 'navigate' ? 'same-origin' : request.mode,
                credentials: request.credentials,
                redirect: request.redirect
            });
            event.respondWith(handleImageWithWebpFallback(request, webpRequest));
            return;
        }
    }

    // 6. Estrategia STALE-WHILE-REVALIDATE: Imágenes, CSS, JS locales estándar
    const isStaticAsset = request.destination === 'image' ||
        request.destination === 'style' ||
        request.destination === 'script' ||
        url.pathname.includes('/img/') ||
        url.pathname.includes('/css/') ||
        url.pathname.includes('/js/') ||
        /\.(png|jpg|jpeg|svg|webp|gif|ico|css|js)(\?.*)?$/i.test(url.pathname);

    if (isStaticAsset) {
        event.respondWith(handleStaleWhileRevalidate(request));
        return;
    }

    // Para cualquier otro recurso estático GET, intentar Stale-While-Revalidate
    event.respondWith(handleStaleWhileRevalidate(request));
});

// ============================================================================
// IMPLEMENTACIÓN DE ESTRATEGIAS
// ============================================================================

/**
 * Helper para obtener documento de navegación desde caché local con fallbacks ordenados
 */
async function getCachedNavigationFallback(request) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
        return cachedResponse;
    }

    // Fallback secundario a la raíz o index.html en caso de que la URL varíe
    const fallbackResponse = await caches.match('./index.html') ||
                             await caches.match('index.html') ||
                             await caches.match('./') ||
                             await caches.match('/');
    if (fallbackResponse) {
        return fallbackResponse;
    }
    return null;
}

/**
 * Estrategia Network First para documentos de navegación con Timeout Rápido
 * Timeout de 1600ms (rango 1500ms - 1800ms): si la red en pista o móvil es lenta,
 * la app abre instantáneamente desde la caché local en menos de 200ms en lugar de quedarse
 * congelada durante 15-30 segundos esperando a la red.
 * Si la red responde después, actualiza la caché silenciosamente en segundo plano.
 */
async function handleNetworkFirstNavigation(request, event) {
    const FAST_TIMEOUT_MS = 1600;

    // Promesa de fetch a la red que continúa en segundo plano para actualizar caché silenciosamente
    const networkFetchPromise = fetch(request)
        .then(async (networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
                try {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put(request, networkResponse.clone());
                    console.log('🎾 [SW] Caché de navegación actualizada en segundo plano:', request.url);
                } catch (cacheErr) {
                    console.warn('🎾 [SW] Aviso al guardar navegación en caché:', cacheErr);
                }
            }
            return networkResponse;
        })
        .catch((networkError) => {
            console.warn('🎾 [SW] Fallo de red en navegación:', networkError);
            return null;
        });

    // Mantener con vida el Service Worker en segundo plano para completar el guardado en caché si la red responde tarde
    if (event && typeof event.waitUntil === 'function') {
        event.waitUntil(networkFetchPromise);
    }

    // Timeout rápido para fallback inmediato a la caché
    const timeoutPromise = new Promise((resolve) => {
        setTimeout(() => resolve(null), FAST_TIMEOUT_MS);
    });

    try {
        // Carrera entre la red rápida y el timeout de seguridad
        const quickResponse = await Promise.race([networkFetchPromise, timeoutPromise]);

        if (quickResponse && quickResponse.status === 200) {
            return quickResponse;
        }

        // Si la red excedió el timeout (1600ms) o falló de inmediato por falta de conexión
        console.warn(`🎾 [SW] Red lenta o inaccesible (>${FAST_TIMEOUT_MS}ms). Sirviendo App Shell desde caché local:`, request.url);
        const cachedResponse = await getCachedNavigationFallback(request);

        if (cachedResponse) {
            // Nota: networkFetchPromise continúa en background para actualizar la caché cuando la red responda
            return cachedResponse;
        }

        // Si no había copia previa en caché (ej. primera visita sin precaché previa), esperar a la red como último recurso
        console.warn('🎾 [SW] Sin copia previa en caché. Esperando respuesta de red restante...');
        const networkResponse = await networkFetchPromise;
        if (networkResponse) {
            return networkResponse;
        }

        throw new Error('Sin conexión a red y sin documento en caché disponible.');
    } catch (error) {
        console.warn('🎾 [SW] Sin conexión a internet o error en navegación. Buscando documento en caché offline:', request.url);
        const cachedResponse = await getCachedNavigationFallback(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        throw error;
    }
}

/**
 * Estrategia Cache First (ideal para fuentes y recursos inmutables)
 */
/**
 * Estrategia Network First para scripts de lógica de torneos
 * Prioriza descargar el código más reciente de la red; si no hay conexión, usa caché.
 */
async function handleNetworkFirstLogic(request) {
    try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone()).catch(() => {});
            return networkResponse;
        }
    } catch (e) {
        console.warn(`[SW] Red no disponible para script crítico ${request.url}, usando copia en caché:`, e.message);
    }

    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
        return cachedResponse;
    }

    return fetch(request);
}

async function handleCacheFirst(request) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
        return cachedResponse;
    }

    try {
        const networkResponse = await fetch(request);
        if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        return networkResponse;
    } catch (error) {
        console.warn('🎾 [SW] Fallo al obtener recurso font/cache-first offline:', request.url);
        return new Response('', { status: 408, statusText: 'Offline' });
    }
}

async function handleImageWithWebpFallback(originalRequest, webpRequest) {
    try {
        const res = await handleStaleWhileRevalidate(webpRequest);
        if (res && (res.ok || res.type === 'opaque')) {
            return res;
        }
    } catch (_) {}
    return handleStaleWhileRevalidate(originalRequest);
}

/**
 * Estrategia Stale-While-Revalidate (ideal para CSS, JS e imágenes)
 * Responde instantáneamente desde la caché si existe, mientras actualiza la caché
 * en segundo plano para la próxima visita.
 */
async function handleStaleWhileRevalidate(request) {
    try {
        const cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(request);

        const networkFetchPromise = fetch(request)
            .then((networkResponse) => {
                if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
                    cache.put(request, networkResponse.clone()).catch(() => {});
                }
                return networkResponse;
            })
            .catch(() => null);

        if (cachedResponse) {
            return cachedResponse;
        }

        const freshResponse = await networkFetchPromise;
        if (freshResponse) {
            return freshResponse;
        }

        // Fallback final a fetch directo de red
        return await fetch(request);
    } catch (err) {
        console.warn('🎾 [SW] Fallback en handleStaleWhileRevalidate:', err);
        try {
            return await fetch(request);
        } catch (fetchErr) {
            return new Response('', { status: 408, statusText: 'Offline' });
        }
    }
}

// ============================================================================
// PUSH NOTIFICATIONS & INTERACCIÓN (Dual FCM + Web Push Nativo)
// ============================================================================

let isFcmMessagingInitialized = false;
const processedPushCache = new Set();
function markAndCheckPush(id) {
    if (!id) return false;
    if (processedPushCache.has(id)) return true;
    processedPushCache.add(id);
    if (processedPushCache.size > 100) {
        const first = processedPushCache.values().next().value;
        processedPushCache.delete(first);
    }
    return false;
}

// Soporte oficial Firebase Cloud Messaging en segundo plano (app cerrada en Android/iOS PWA)
try {
    importScripts('https://www.gstatic.com/firebasejs/8.10.0/firebase-app.js');
    importScripts('https://www.gstatic.com/firebasejs/8.10.0/firebase-messaging.js');

    if (typeof firebase !== 'undefined' && firebase.initializeApp) {
        if (!firebase.apps || !firebase.apps.length) {
            firebase.initializeApp({
                apiKey: "AIzaSyBCy8nN4wKL2Cqvxp_mkmYpsA923N1g5iE",
                authDomain: "americanas-somospadel.firebaseapp.com",
                projectId: "americanas-somospadel",
                storageBucket: "americanas-somospadel.firebasestorage.app",
                messagingSenderId: "486590022834",
                appId: "1:486590022834:web:069bc96e1e11c0edb75ab"
            });
        }
        const swMessaging = firebase.messaging();
        isFcmMessagingInitialized = true;
        swMessaging.onBackgroundMessage((payload) => {
            console.log('📬 [FCM SW] Push recibido con app en segundo plano/cerrada:', payload);
            const data = payload.data || {};
            const dedupeId = payload.messageId || data.notificationId || data.id || data.tag || (payload.notification?.title + ':' + payload.notification?.body);
            if (markAndCheckPush(dedupeId)) {
                console.log('🛡️ [FCM SW] Push ya mostrado, omitiendo duplicado:', dedupeId);
                return;
            }

            const title = (payload.notification && payload.notification.title) ||
                          (payload.data && payload.data.title) ||
                          'SomosPadel BCN 🎾';
            const body = (payload.notification && payload.notification.body) ||
                         (payload.data && payload.data.body) ||
                         'Tienes una nueva actualización en SomosPadel.';
            const icon = (payload.notification && payload.notification.icon) || data.icon || './img/logo_somospadel.png';
            const tag = data.notificationId || data.id || data.tag || 'somospadel-fcm';

            if (typeof self.navigator !== 'undefined' && 'setAppBadge' in self.navigator) {
                try {
                    const badgeCount = parseInt(data.unreadCount || data.count || 1, 10);
                    self.navigator.setAppBadge(badgeCount).catch(() => {});
                } catch (_) {}
            }

            return self.registration.showNotification(title, {
                body,
                icon,
                badge: './img/badge_somospadel.png',
                color: '#CCFF00',
                tag,
                data,
                vibrate: [200, 100, 200],
                renotify: true
            });
        });
        console.log('🎾 [SW] Firebase Messaging integrado con éxito en Service Worker principal.');
    }
} catch (swFcmErr) {
    console.warn('ℹ️ [SW] Firebase Messaging SDK no cargado en SW, operando mediante Push API estándar:', swFcmErr);
}

self.addEventListener('push', (event) => {
    console.log('📬 [SW Principal] Evento PUSH nativo recibido.');

    let payload = {};
    if (event.data) {
        try {
            payload = event.data.json();
        } catch (e) {
            try {
                payload = { notification: { body: event.data.text() } };
            } catch (err) {
                payload = {};
            }
        }
    }

    const data = payload.data || {};
    const isFcmPayload = Boolean(payload.from || payload['google.c.sender.id'] || payload.fcmMessageId || payload.fcmOptions);
    const dedupeId = payload.fcmMessageId || payload.messageId || data.notificationId || data.id || data.tag || (payload.notification?.title + ':' + payload.notification?.body);

    if (markAndCheckPush(dedupeId)) {
        console.log('🛡️ [SW Principal] Push ya procesado por FCM/SW, omitiendo duplicado:', dedupeId);
        return;
    }

    // Si FCM SDK está activo y procesando el mensaje FCM, evitar doble notificación
    if (isFcmMessagingInitialized && isFcmPayload) {
        console.log('ℹ️ [SW Principal] Mensaje gestionado por FCM onBackgroundMessage.');
        return;
    }

    const notification = payload.notification || {};
    const title = notification.title || data.title || 'SomosPadel BCN 🎾';
    const body = notification.body || data.body || 'Tienes una nueva notificación.';
    const icon = notification.icon || data.icon || './img/logo_somospadel.png';
    const tag = data.notificationId || data.id || data.tag || 'somospadel-notif';

    const options = {
        body: body,
        icon: icon,
        badge: './img/badge_somospadel.png',
        color: '#CCFF00',
        data: data,
        tag: tag,
        vibrate: [200, 100, 200],
        renotify: true
    };

    if (typeof self.navigator !== 'undefined' && 'setAppBadge' in self.navigator) {
        try {
            const badgeCount = parseInt(data.unreadCount || data.count || 1, 10);
            self.navigator.setAppBadge(badgeCount).catch(() => {});
        } catch (_) {}
    }

    // ============================================================================
    // PERSISTENCIA IN-APP DE PUSH ENTRANTES EN INDEXEDDB Y POSTMESSAGE A CLIENTES
    // ============================================================================
    const inboxItem = {
        id: data.notificationId || data.id || ('push_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6)),
        title: title,
        body: body,
        icon: icon,
        timestamp: data.timestamp || new Date().toISOString(),
        type: data.type || (data.broadcastId ? 'broadcast' : 'push'),
        category: data.category || (data.broadcastId || data.type === 'broadcast' ? 'broadcast' : (data.type === 'entreno' ? 'entrenos' : 'matches')),
        read: false,
        data: data
    };

    const saveAndNotify = async () => {
        try {
            if (typeof indexedDB !== 'undefined') {
                await new Promise((resolve) => {
                    const req = indexedDB.open('somospadel_inbox_db', 1);
                    req.onupgradeneeded = (e) => {
                        const db = e.target.result;
                        if (!db.objectStoreNames.contains('inbound_pushes')) {
                            db.createObjectStore('inbound_pushes', { keyPath: 'id' });
                        }
                    };
                    req.onsuccess = (e) => {
                        try {
                            const db = e.target.result;
                            const tx = db.transaction('inbound_pushes', 'readwrite');
                            tx.objectStore('inbound_pushes').put(inboxItem);
                            tx.oncomplete = () => { db.close(); resolve(); };
                            tx.onerror = () => { db.close(); resolve(); };
                        } catch (_) { resolve(); }
                    };
                    req.onerror = () => resolve();
                });
            }
        } catch (_) {}

        try {
            const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            clientList.forEach((client) => {
                if (client.postMessage) {
                    client.postMessage({
                        type: 'SP_INBOUND_NOTIFICATION',
                        item: inboxItem
                    });
                }
            });
        } catch (_) {}
    };

    event.waitUntil(
        Promise.all([
            self.registration.showNotification(title, options),
            saveAndNotify()
        ])
    );
});

self.addEventListener('notificationclick', (event) => {
    console.log('🔔 [SW Principal] Clic en notificación push:', event.notification);
    event.notification.close();

    if (typeof self.navigator !== 'undefined' && 'clearAppBadge' in self.navigator) {
        try { self.navigator.clearAppBadge().catch(() => {}); } catch (_) {}
    }

    const data = event.notification.data || {};
    let targetPath = data.url || data.link || './';
    const articleId = data.articleId || data.article;

    // Si viene articleId en data y la URL no contiene parámetro de artículo, adjuntarlo
    if (articleId && !targetPath.includes('article=') && !targetPath.includes('post=')) {
        if (targetPath === './' || targetPath === '/' || !targetPath) {
            targetPath = `dashboard?article=${encodeURIComponent(articleId)}`;
        } else {
            const separator = targetPath.includes('?') ? '&' : '?';
            targetPath = `${targetPath}${separator}article=${encodeURIComponent(articleId)}`;
        }
    }

    // Normalizar destino relativo al scope del Service Worker (evita 404 en GitHub Pages)
    let urlToOpen;
    try {
        const baseScope = (self.registration && self.registration.scope) 
            ? self.registration.scope 
            : (self.location.origin + self.location.pathname.replace(/\/[^/]*$/, '/'));

        if (targetPath.startsWith('http://') || targetPath.startsWith('https://')) {
            urlToOpen = targetPath;
        } else if (targetPath.startsWith('#')) {
            urlToOpen = new URL(targetPath, baseScope).href;
        } else if (targetPath.startsWith('./') || targetPath.startsWith('?')) {
            urlToOpen = new URL(targetPath, baseScope).href;
        } else if (targetPath.startsWith('/')) {
            urlToOpen = new URL('.' + targetPath, baseScope).href;
        } else {
            // Convierte 'dashboard?article=...' o 'journal?article=...' a ruta hash (#dashboard?article=...)
            urlToOpen = new URL('#' + targetPath.replace(/^#/, ''), baseScope).href;
        }
    } catch (e) {
        urlToOpen = (self.registration && self.registration.scope) ? self.registration.scope : self.location.href;
    }

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // 1. Si ya existe una pestaña abierta con el mismo origen, enfocarla
                for (const client of clientList) {
                    if (client.url && client.url.includes(self.location.origin) && 'focus' in client) {
                        if ('navigate' in client && urlToOpen) {
                            client.navigate(urlToOpen);
                        }
                        if (client.postMessage) {
                            client.postMessage({
                                type: 'NOTIFICATION_CLICKED',
                                data: data,
                                url: urlToOpen,
                                articleId: articleId || (targetPath.match(/[?&#](?:article|articleId|post)=([^&#]+)/) || [])[1]
                            });
                        }
                        return client.focus();
                    }
                }

                // 2. Si no hay pestaña abierta, abrir nueva ventana
                if (clients.openWindow) {
                    return clients.openWindow(urlToOpen);
                }
            })
    );
});
