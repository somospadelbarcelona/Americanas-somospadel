/**
 * NotificationService.js
 * 
 * Gestiona el sistema de notificaciones híbrido (Push + In-App).
 */
window.NotificationServiceClass = class NotificationService {
    constructor() {
        this.unsubscribe = null;
        this.notifications = [];
        this.eventNotifications = [];
        this.broadcastNotifications = [];
        this._broadcastsObserverStarted = false;
        this._hasInitialBroadcastsLoaded = false;
        this.eventsUnsubscribes = [];
        this._eventsObserverStarted = false;
        this._hasInitialEventsLoaded = false;
        this._isProcessingEventsFeed = false;
        this._eventsMap = new Map();
        this.unreadCount = 0;
        this.callbacks = [];
        this.chatNotifications = [];
        this.chatUnsubscribes = new Map();
        this.serviceStartTime = Date.now();
        this.token = null;
        this.hasLoadedInitialBatch = false;

        // Almacén in-app de notificaciones push recibidas (garantía de que todo push aparezca en la bandeja interna)
        this.inboundNotifications = [];
        this._swSyncInitialized = false;

        // Lista reactiva de notificaciones purgadas globalmente por SuperAdmin
        this.globalPurgedIds = new Set();
        this.purgedUnsubscribe = null;
        
        console.log("🔔 [NotificationServiceClass] Instanciando servicio de notificaciones...");
        // Auto-arranque autónomo garantizado
        try {
            this.init();
        } catch (initErr) {
            console.warn("⚠️ [NotificationService] Advertencia en auto-init:", initErr);
        }
    }

    init() {
        if (this._initialized) return;
        this._initialized = true;
        console.log("🔔 [NotificationService] Initializing notifications pipeline...");

        // 1. Cargar historial local de push entrantes (inbox persistente)
        this.loadInboundPushesFromStorage();

        // 2. Conectar escucha y sincronización con el Service Worker (Background & Push API)
        this.initServiceWorkerSync();

        // 3. Iniciar observador de feed de eventos globales (funciona tanto para invitados como autenticados)
        this.initEventsFeedObserver();

        // 4. Iniciar observador de comunicados del club en tiempo real ('broadcasts')
        this.initBroadcastsObserver();

        // 5. Iniciar observador de notificaciones purgadas globalmente por el SuperAdmin
        this.initGlobalPurgedObserver();

        // 6. Iniciar receptor FCM en primer plano (Push en vivo mientras el usuario navega)
        this.initFcmForegroundListener();

        // 7. Conexión resiliente a Firebase Auth / Sesión de usuario
        this.connectAuthResiliently();
    }

    /**
     * Carga el historial de notificaciones push recibidas desde localStorage (caché inmediata)
     */
    loadInboundPushesFromStorage() {
        if (typeof localStorage === 'undefined') return;
        try {
            const raw = localStorage.getItem('sp_inbound_push_history');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    const now = Date.now();
                    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
                    this.inboundNotifications = parsed.filter(item => {
                        if (!item) return false;
                        const ts = this._getTimestampValue(item.timestamp);
                        return ts === 0 || (now - ts) <= SEVEN_DAYS;
                    });
                    if (this.inboundNotifications.length !== parsed.length) {
                        this._persistInboundNotifications();
                    }
                }
            }
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error leyendo sp_inbound_push_history:", e);
        }
    }

    /**
     * Conecta con el Service Worker para recibir notificaciones en segundo plano y clics
     */
    initServiceWorkerSync() {
        if (this._swSyncInitialized) return;
        this._swSyncInitialized = true;

        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
            navigator.serviceWorker.addEventListener('message', (event) => {
                const msg = event.data;
                if (!msg) return;

                if (msg.type === 'SP_INBOUND_NOTIFICATION' && msg.item) {
                    console.log("📬 [NotificationService] Notificación push recibida desde Service Worker:", msg.item);
                    this.recordInboundNotification(msg.item);
                } else if (msg.type === 'SP_NOTIFICATION_CLICKED' || msg.type === 'NOTIFICATION_CLICKED') {
                    console.log("🔔 [NotificationService] Clic en notificación push detectado desde Service Worker:", msg);
                    if (msg.item) {
                        this.recordInboundNotification(msg.item);
                    }
                    if (window.NotificationUi && typeof window.NotificationUi.open === 'function') {
                        setTimeout(() => window.NotificationUi.open(), 300);
                    }
                }
            });

            // Sincronizar desde IndexedDB
            this.syncInboundPushesFromIDB();
            if (typeof window !== 'undefined') {
                window.addEventListener('focus', () => this.syncInboundPushesFromIDB());
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') {
                        this.syncInboundPushesFromIDB();
                    }
                });
            }
        }
    }

    /**
     * Sincroniza las notificaciones guardadas por el Service Worker en IndexedDB
     */
    async syncInboundPushesFromIDB() {
        if (typeof indexedDB === 'undefined') return;
        try {
            const items = await new Promise((resolve) => {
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
                        const tx = db.transaction('inbound_pushes', 'readonly');
                        const store = tx.objectStore('inbound_pushes');
                        const getAllReq = store.getAll();
                        getAllReq.onsuccess = () => {
                            db.close();
                            resolve(getAllReq.result || []);
                        };
                        getAllReq.onerror = () => {
                            db.close();
                            resolve([]);
                        };
                    } catch (_) { resolve([]); }
                };
                req.onerror = () => resolve([]);
            });

            if (Array.isArray(items) && items.length > 0) {
                let updated = false;
                items.forEach(it => {
                    if (it && it.id && !this.inboundNotifications.some(x => x.id === it.id)) {
                        this.inboundNotifications.unshift(it);
                        updated = true;
                    }
                });

                if (updated) {
                    this._persistInboundNotifications();
                    this.notifySubscribers();
                    this.updateAppBadge();
                }
            }
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error sincronizando con IndexedDB:", e);
        }
    }

    /**
     * Registra una notificación push entrante en la bandeja in-app (garantía 100% de renderizado)
     * @param {object} raw
     */
    recordInboundNotification(raw) {
        if (!raw) return;

        const notifId = raw.id || raw.data?.notificationId || raw.notificationId || ('push_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5));
        const broadcastId = raw.data?.broadcastId || raw.broadcastId;
        const eventId = raw.data?.eventId || raw.eventId;

        // Si ya existe en la lista de inbound, actualizar o evitar duplicado
        const existingIdx = this.inboundNotifications.findIndex(x => x.id === notifId || (broadcastId && x.data?.broadcastId === broadcastId));
        if (existingIdx !== -1) {
            return;
        }

        const normalized = {
            id: notifId,
            title: raw.title || 'SomosPadel BCN 🎾',
            body: raw.body || '',
            icon: raw.icon || 'img/logo_somospadel.png',
            timestamp: raw.timestamp || new Date().toISOString(),
            type: raw.type || (broadcastId ? 'broadcast' : 'push'),
            category: raw.category || (broadcastId ? 'broadcast' : (raw.type === 'entreno' ? 'entrenos' : 'matches')),
            read: false,
            data: {
                ...(raw.data || {}),
                id: notifId,
                broadcastId: broadcastId,
                eventId: eventId,
                url: raw.data?.url || raw.url || 'dashboard'
            }
        };

        this.inboundNotifications.unshift(normalized);
        if (this.inboundNotifications.length > 60) {
            this.inboundNotifications.pop();
        }

        this._persistInboundNotifications();
        this.notifySubscribers();
        this.updateAppBadge();
    }

    _persistInboundNotifications() {
        if (typeof localStorage === 'undefined') return;
        try {
            localStorage.setItem('sp_inbound_push_history', JSON.stringify(this.inboundNotifications.slice(0, 50)));
        } catch (_) {}
    }

    _clearInboundPushesFromIDB() {
        if (typeof indexedDB === 'undefined') return;
        try {
            const req = indexedDB.open('somospadel_inbox_db', 1);
            req.onsuccess = (e) => {
                try {
                    const db = e.target.result;
                    const tx = db.transaction('inbound_pushes', 'readwrite');
                    tx.objectStore('inbound_pushes').clear();
                    tx.oncomplete = () => db.close();
                } catch (_) {}
            };
        } catch (_) {}
    }

    /**
     * Conexión resiliente con reintento automático para Firebase Auth y Store
     */
    connectAuthResiliently() {
        let attempts = 0;
        const maxAttempts = 60; // 15 segundos

        const setupAuth = () => {
            if (this._authConnected) return true;

            // Si hay sesión local en Store o localStorage, suscribir inmediatamente
            const localUser = (window.Store && typeof window.Store.getState === 'function') ? window.Store.getState('currentUser') : null;
            if (localUser && localUser.uid) {
                console.log("🔔 [NotificationService] Sesión local instantánea detectada:", localUser.uid);
                this.currentUserUid = localUser.uid;
                this.subscribeToFirestore(localUser.uid);
                this.checkPermissionStatus();
            }

            if (window.auth && typeof window.auth.onAuthStateChanged === 'function') {
                this._authConnected = true;
                window.auth.onAuthStateChanged(user => {
                    if (user) {
                        console.log("🔔 [NotificationService] Firebase Auth session detected:", user.uid);
                        this.currentUserUid = user.uid;
                        this.subscribeToFirestore(user.uid);
                        this.checkPermissionStatus();
                    } else {
                        const storeUser = window.Store ? window.Store.getState('currentUser') : null;
                        if (storeUser && storeUser.uid) {
                            console.log("🔔 [NotificationService] Store session detected:", storeUser.uid);
                            this.currentUserUid = storeUser.uid;
                            this.subscribeToFirestore(storeUser.uid);
                            this.checkPermissionStatus();
                        } else {
                            this.currentUserUid = null;
                            this.unsubscribeFirestore();
                        }
                    }
                });
                return true;
            }
            return false;
        };

        if (!setupAuth()) {
            const authTimer = setInterval(() => {
                attempts++;
                if (setupAuth() || attempts >= maxAttempts) {
                    clearInterval(authTimer);
                }
            }, 250);
        }

        // Escuchar cambios en el Store de la app
        if (window.Store && typeof window.Store.subscribe === 'function') {
            window.Store.subscribe('currentUser', (user) => {
                if (user && user.uid) {
                    this.currentUserUid = user.uid;
                    if (!this.unsubscribe) {
                        console.log("🔔 [NotificationService] Session started/changed in Store:", user.uid);
                        this.subscribeToFirestore(user.uid);
                    }
                    this.initChatObserver();
                    this.checkPermissionStatus();
                } else if (!user) {
                    this.currentUserUid = null;
                    this.unsubscribeFirestore();
                    this.stopChatObserver();
                }
            });
        }
    }

    /**
     * Conecta el receptor en primer plano de Firebase Cloud Messaging para que,
     * si llega un mensaje Push mientras el jugador tiene la app abierta, aparezca
     * el aviso dinámico Toast y se actualice el contador en vivo.
     */
    initFcmForegroundListener() {
        if (this._fcmForegroundListenerAttached) return;

        const attach = (msgInstance) => {
            if (msgInstance && typeof msgInstance.onMessage === 'function' && !this._fcmForegroundListenerAttached) {
                this._fcmForegroundListenerAttached = true;
                try {
                    msgInstance.onMessage((payload) => {
                        console.log("📬 [FCM In-App] Mensaje push en primer plano recibido:", payload);
                        const title = payload.notification?.title || payload.data?.title || 'SomosPadel BCN 🎾';
                        const body = payload.notification?.body || payload.data?.body || 'Nueva notificación recibida';
                        const url = payload.data?.url || payload.data?.link || '';
                        const type = payload.data?.type || 'broadcast';

                        // 1. Guardar de forma inmediata y garantizada en la bandeja in-app
                        this.recordInboundNotification({
                            id: payload.messageId || payload.data?.notificationId || payload.data?.id || ('push_fg_' + Date.now()),
                            title: title,
                            body: body,
                            timestamp: payload.data?.timestamp || new Date().toISOString(),
                            icon: payload.notification?.icon || payload.data?.icon || 'img/logo_somospadel.png',
                            type: type,
                            category: payload.data?.category || (type === 'broadcast' ? 'broadcast' : (type === 'entreno' ? 'entrenos' : 'matches')),
                            read: false,
                            data: {
                                url: url,
                                ...payload.data
                            }
                        });

                        // 2. Mostrar Toast in-app interactivo y elegante
                        this.showInAppToast(title, body, type, url);

                        // 3. Reproducir sonido si está activado
                        if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                            window.NotificationUi.playNotificationSound();
                        }
                    });
                    console.log("✅ [NotificationService] FCM Foreground Push Listener activo.");
                } catch (e) {
                    console.warn("⚠️ [NotificationService] Error configurando onMessage:", e);
                }
            }
        };

        if (window.messaging) {
            attach(window.messaging);
        } else {
            let attempts = 0;
            const timer = setInterval(() => {
                attempts++;
                if (window.messaging) {
                    clearInterval(timer);
                    attach(window.messaging);
                } else if (attempts > 40) {
                    clearInterval(timer);
                }
            }, 250);
        }
    }


    /**
     * Observa en tiempo real la lista de notificaciones purgadas globalmente por el SuperAdmin
     */
    initGlobalPurgedObserver() {
        const firestore = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
        if (!firestore) {
            let pAttempts = 0;
            const pTimer = setInterval(() => {
                pAttempts++;
                const fs = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
                if (fs || pAttempts > 60) {
                    clearInterval(pTimer);
                    if (fs && !this.purgedUnsubscribe) this.initGlobalPurgedObserver();
                }
            }, 250);
            return;
        }
        if (this.purgedUnsubscribe) {
            return;
        }

        try {
            this.purgedUnsubscribe = firestore.collection('system_config').doc('purged_notifications')
                .onSnapshot(docSnap => {
                    try {
                        if (docSnap && docSnap.exists) {
                            const data = docSnap.data() || {};
                            const list = data.purgedIds || data.ids || [];
                            this.globalPurgedIds = new Set(
                                Array.isArray(list) ? list.map(item => String(item).trim()).filter(Boolean) : []
                            );
                            this.purgedAllBefore = data.purgedAllBefore ? Number(data.purgedAllBefore) : null;
                        } else {
                            this.globalPurgedIds = new Set();
                            this.purgedAllBefore = null;
                        }
                        this.notifySubscribers();
                    } catch (snapErr) {
                        console.warn("⚠️ [NotificationService] Error procesando snapshot de purged_notifications:", snapErr);
                    }
                }, error => {
                    // Fallback silencioso si no existe aún el documento o colección
                    console.warn("⚠️ [NotificationService] purged_notifications doc listener notice (silent fallback):", error?.message);
                });
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error suscribiendo a purged_notifications:", e);
        }
    }

    /**
     * Observa en tiempo real la colección de comunicados globales del club ('broadcasts')
     */
    initBroadcastsObserver() {
        if (this._broadcastsObserverStarted) return;
        const firestore = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
        if (!firestore) {
            let bAttempts = 0;
            const bTimer = setInterval(() => {
                bAttempts++;
                const fs = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
                if (fs || bAttempts > 60) {
                    clearInterval(bTimer);
                    if (fs && !this._broadcastsObserverStarted) this.initBroadcastsObserver();
                }
            }, 250);
            return;
        }

        this._broadcastsObserverStarted = true;
        console.log("📢 [NotificationService] Subscribing to global 'broadcasts' collection...");

        try {
            const col = firestore.collection('broadcasts');

            const handleSnapshot = (snapshot) => {
                const list = [];
                const isFirstLoad = !this._hasInitialBroadcastsLoaded;

                snapshot.docs.forEach(doc => {
                    const data = doc.data() || {};
                    if (data.status === 'pending_approval' || data.status === 'blocked_paused' || data.pushBlockedReason) {
                        return;
                    }
                    const bId = doc.id;
                    const item = {
                        id: bId,
                        title: data.title || '📢 Comunicado Oficial SomosPadel',
                        body: data.body || '',
                        timestamp: data.timestamp || data.createdAt || new Date(),
                        type: 'broadcast',
                        category: 'broadcast',
                        read: false,
                        data: {
                            broadcastId: bId,
                            url: data.url || 'dashboard',
                            ...data
                        }
                    };
                    if (!this._isItemGloballyPurged(item) && !this._isItemUserDeleted(item)) {
                        list.push(item);
                    }
                });

                // Notificaciones en tiempo real para nuevos comunicados tras la carga inicial
                if (!isFirstLoad && snapshot.docChanges().length > 0) {
                    snapshot.docChanges().forEach(change => {
                        if (change.type === 'added') {
                            const data = change.doc.data() || {};
                            if (data.status === 'pending_approval' || data.status === 'blocked_paused' || data.pushBlockedReason) {
                                return;
                            }
                            const bItem = {
                                id: change.doc.id,
                                title: data.title || '📢 Comunicado Oficial',
                                body: data.body || '',
                                timestamp: data.timestamp || data.createdAt || new Date(),
                                type: 'broadcast',
                                category: 'broadcast',
                                read: false,
                                data: {
                                    broadcastId: change.doc.id,
                                    url: data.url || 'dashboard',
                                    ...data
                                }
                            };
                            if (!this._isItemGloballyPurged(bItem) && !this._isItemUserDeleted(bItem)) {
                                const title = bItem.title;
                                const body = bItem.body;
                                const targetUrl = bItem.data.url;
                                
                                // 1. Guardar inmediatamente en la bandeja in-app
                                this.recordInboundNotification(bItem);

                                // 2. Mostrar Toast y reproducir sonido
                                this.showInAppToast(title, body, 'broadcast', targetUrl);
                                if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                                    window.NotificationUi.playNotificationSound();
                                }
                                const dedupeKey = 'sp_pushed_bc_' + change.doc.id;
                                let alreadyNativePushed = false;
                                try { alreadyNativePushed = localStorage.getItem(dedupeKey) === 'true'; } catch (_) {}
                                if (!alreadyNativePushed) {
                                    try { localStorage.setItem(dedupeKey, 'true'); } catch (_) {}
                                    this.showNativeNotification(title, body, { id: change.doc.id, broadcastId: change.doc.id, url: targetUrl });
                                }
                            }
                        }
                    });
                }

                this._hasInitialBroadcastsLoaded = true;
                this.broadcastNotifications = list;
                this.unreadCount = this.getMergedNotifications().filter(n => !n.read).length;
                this.updateAppBadge();
                this.notifySubscribers();
            };

            const query = (typeof col.orderBy === 'function')
                ? col.orderBy('timestamp', 'desc').limit(25)
                : (typeof col.limit === 'function' ? col.limit(25) : col);

            const unsub = query.onSnapshot(handleSnapshot, err => {
                console.warn("⚠️ [NotificationService] Fallback a escucha directa en 'broadcasts':", err?.message);
                try {
                    const fallbackUnsub = col.limit(25).onSnapshot(handleSnapshot, fbErr => {
                        console.error("❌ [NotificationService] Fallback de 'broadcasts' también falló:", fbErr?.message);
                    });
                    this.eventsUnsubscribes.push(fallbackUnsub);
                } catch (_) {}
            });

            this.eventsUnsubscribes.push(unsub);
        } catch (e) {
            console.warn("⚠️ [NotificationService] Excepción suscribiendo a 'broadcasts':", e);
        }
    }

    /**
     * Comprueba si el usuario actual tiene rol de Administrador o SuperAdmin
     * @returns {boolean}
     */
    _isAdminUser() {
        const currentUser = (window.Store && window.Store.getState('currentUser')) || window.auth?.currentUser || window.AdminAuth?.user || {};
        const role = (currentUser.role || window.AdminAuth?.user?.role || '').toString().toLowerCase().trim();
        return ['super_admin', 'superadmin', 'admin', 'admin_player'].includes(role) ||
            (window.AdminAuth && typeof window.AdminAuth.hasAdminRole === 'function' && window.AdminAuth.hasAdminRole(role));
    }

    /**
     * Comprueba si una notificación o evento ha sido purgado globalmente por el SuperAdmin
     * @param {object} rawItem 
     * @returns {boolean}
     */
    _isItemGloballyPurged(rawItem) {
        if (!rawItem) return false;

        // Comprobación de Purga Total por marca temporal
        if (this.purgedAllBefore && this.purgedAllBefore > 0) {
            const rawTs = rawItem.timestamp || rawItem.createdAt || rawItem.data?.timestamp;
            const itemTs = this._getTimestampValue(rawTs);
            if (itemTs > 0 && itemTs <= this.purgedAllBefore) {
                return true;
            }
        }

        if (!this.globalPurgedIds || this.globalPurgedIds.size === 0) {
            return false;
        }

        const id = rawItem.id ? String(rawItem.id).trim() : null;
        if (id && this.globalPurgedIds.has(id)) return true;

        const broadcastId = (rawItem.data?.broadcastId || rawItem.broadcastId) ? String(rawItem.data?.broadcastId || rawItem.broadcastId).trim() : null;
        if (broadcastId && this.globalPurgedIds.has(broadcastId)) return true;

        const eventId = (rawItem.data?.eventId || rawItem.eventId) ? String(rawItem.data?.eventId || rawItem.eventId).trim() : null;
        if (eventId) {
            if (this.globalPurgedIds.has(eventId)) return true;
            if (this.globalPurgedIds.has(`evt_cancelled_entreno_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`evt_cancelled_americana_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`notif_cancelled_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`notif_deleted_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`evt_new_entreno_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`evt_new_americana_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`evt_spot_entreno_${eventId}`)) return true;
            if (this.globalPurgedIds.has(`evt_spot_americana_${eventId}`)) return true;
        }

        if (id) {
            const strippedId = id.replace(/^evt_[a-z]+_[a-z]+_/, '')
                                 .replace(/^evt_[a-z]+_/, '')
                                 .replace(/^notif_[a-z]+_/, '');
            if (strippedId && strippedId !== id) {
                if (this.globalPurgedIds.has(strippedId)) return true;
                if (this.globalPurgedIds.has(`evt_cancelled_entreno_${strippedId}`)) return true;
                if (this.globalPurgedIds.has(`evt_cancelled_americana_${strippedId}`)) return true;
                if (this.globalPurgedIds.has(`notif_cancelled_${strippedId}`)) return true;
            }
        }

        const title = String(rawItem.title || rawItem.name || '').trim();
        const body = String(rawItem.body || rawItem.text || rawItem.message || '').trim();

        if (title && this.globalPurgedIds.has(title)) return true;

        const textSignature = `txt_${title.toLowerCase()}|${body.toLowerCase()}`;
        if (this.globalPurgedIds.has(textSignature)) return true;

        return false;
    }

    /**
     * Comprueba si una notificación o evento ha sido eliminado localmente por el usuario
     * @param {object} rawItem
     * @returns {boolean}
     */
    _isItemUserDeleted(rawItem) {
        if (!rawItem) return false;
        if (typeof localStorage === 'undefined') return false;
        try {
            const userPurgedAllTs = Number(localStorage.getItem('sp_user_purged_all_ts') || 0);
            const itemTs = this._getTimestampValue(rawItem.timestamp || rawItem.createdAt || rawItem.data?.timestamp);

            // Si el usuario vació su bandeja previamente:
            if (userPurgedAllTs > 0) {
                // Notificaciones anteriores al vaciado quedan eliminadas
                if (itemTs > 0 && itemTs <= userPurgedAllTs) {
                    return true;
                }
            }

            const id = rawItem.id ? String(rawItem.id).trim() : null;
            if (id) {
                if (localStorage.getItem('sp_deleted_notif_' + id) === 'true') return true;
                if (localStorage.getItem('sp_evt_deleted_' + id) === 'true') return true;
                if (id === 'system_radar_clima_relocated' && localStorage.getItem('sp_radar_relocated_notif_deleted') === 'true') return true;
            }

            const broadcastId = (rawItem.data?.broadcastId || rawItem.broadcastId) ? String(rawItem.data?.broadcastId || rawItem.broadcastId).trim() : null;
            if (broadcastId) {
                if (localStorage.getItem('sp_deleted_notif_' + broadcastId) === 'true') return true;
                if (localStorage.getItem('sp_evt_deleted_' + broadcastId) === 'true') return true;
            }

            const eventId = (rawItem.data?.eventId || rawItem.eventId) ? String(rawItem.data?.eventId || rawItem.eventId).trim() : null;
            if (eventId) {
                if (localStorage.getItem('sp_deleted_notif_' + eventId) === 'true') return true;
                if (localStorage.getItem('sp_evt_deleted_' + eventId) === 'true') return true;
            }

            const title = String(rawItem.title || rawItem.name || '').trim();
            const body = String(rawItem.body || rawItem.text || rawItem.message || '').trim();
            if (title || body) {
                const textSig = `sp_deleted_sig_${title}|${body}`;
                if (localStorage.getItem(textSig) === 'true') {
                    // Si la notificación es reciente (< 2 horas o posterior al vaciado), ignorar firma antigua
                    if (itemTs > 0 && (Date.now() - itemTs < 7200000 || (userPurgedAllTs > 0 && itemTs > userPurgedAllTs))) {
                        return false;
                    }
                    return true;
                }
            }
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error en _isItemUserDeleted:", e);
        }
        return false;
    }

    /**
     * Comprueba si una notificación ha sido leída por el usuario (en Firestore o en localStorage)
     * @param {object} rawItem
     * @returns {boolean}
     */
    _isItemUserRead(rawItem) {
        if (!rawItem) return false;
        if (rawItem.read === true) return true;
        if (typeof localStorage === 'undefined') return false;
        try {
            const id = rawItem.id ? String(rawItem.id).trim() : null;
            if (id) {
                if (localStorage.getItem('sp_read_notif_' + id) === 'true') return true;
                if (localStorage.getItem('sp_evt_read_' + id) === 'true') return true;
                if (id === 'system_radar_clima_relocated' && localStorage.getItem('sp_radar_relocated_notif_read') === 'true') return true;
            }

            const broadcastId = (rawItem.data?.broadcastId || rawItem.broadcastId) ? String(rawItem.data?.broadcastId || rawItem.broadcastId).trim() : null;
            if (broadcastId) {
                if (localStorage.getItem('sp_read_notif_' + broadcastId) === 'true') return true;
                if (localStorage.getItem('sp_evt_read_' + broadcastId) === 'true') return true;
            }

            const eventId = (rawItem.data?.eventId || rawItem.eventId) ? String(rawItem.data?.eventId || rawItem.eventId).trim() : null;
            if (eventId) {
                if (localStorage.getItem('sp_read_notif_' + eventId) === 'true') return true;
                if (localStorage.getItem('sp_evt_read_' + eventId) === 'true') return true;
            }
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error en _isItemUserRead:", e);
        }
        return false;
    }

    /**
     * Suscribe una función de callback para recibir actualizaciones de UI
     * @param {Function} callback (data) => void
     */
    onUpdate(callback) {
        this.callbacks.push(callback);
    }

    notifySubscribers() {
        const items = this.getMergedNotifications();
        this.unreadCount = items.filter(n => !n.read).length;
        const data = {
            count: this.unreadCount,
            items: items
        };
        this.callbacks.forEach(cb => cb(data));
    }

    /**
     * Fusiona las notificaciones de Firestore con los mensajes de chat y eventos del club
     */
    getMergedNotifications() {
        try {
            // 1. Filtrar notificaciones de Firestore: purga global + borrado local del usuario
            const firestoreNotifs = (this.notifications || []).filter(item => {
                if (!item || !item.id) return false;
                if (this._isItemGloballyPurged(item)) return false;
                if (this._isItemUserDeleted(item)) return false;
                return true;
            }).map(item => ({
                ...item,
                read: this._isItemUserRead(item)
            }));

            // 2. Filtrar mensajes de chat: purga global + borrado local del usuario
            const chatNotifs = (this.chatNotifications || []).filter(item => {
                if (!item || !item.id) return false;
                if (this._isItemGloballyPurged(item)) return false;
                if (this._isItemUserDeleted(item)) return false;
                return true;
            }).map(item => ({
                ...item,
                read: this._isItemUserRead(item)
            }));

            // 2b. Filtrar comunicados globales ('broadcasts') deduplicando si ya existen en firestoreNotifs
            const existingBroadcastIds = new Set(
                firestoreNotifs.map(f => f.data?.broadcastId || f.broadcastId || f.id).filter(Boolean)
            );
            const broadcastNotifs = (this.broadcastNotifications || []).filter(item => {
                if (!item || !item.id) return false;
                if (this._isItemGloballyPurged(item)) return false;
                if (this._isItemUserDeleted(item)) return false;
                if (existingBroadcastIds.has(item.id)) return false;
                return true;
            }).map(item => ({
                ...item,
                read: this._isItemUserRead(item)
            }));

            // 2c. Notificaciones push recibidas directamente en el dispositivo (FCM / Service Worker / Inbound)
            const inboundPushNotifs = (this.inboundNotifications || []).filter(item => {
                if (!item || !item.id) return false;
                if (this._isItemGloballyPurged(item)) return false;
                if (this._isItemUserDeleted(item)) return false;
                if (firestoreNotifs.some(f => f.id === item.id || (item.data?.broadcastId && f.data?.broadcastId === item.data.broadcastId))) return false;
                if (broadcastNotifs.some(b => b.id === item.id || (item.data?.broadcastId && b.id === item.data.broadcastId))) return false;
                return true;
            }).map(item => ({
                ...item,
                read: this._isItemUserRead(item)
            }));

            // 3. Filtrar eventos reales no eliminados por el usuario ni purgados globalmente
            const activeEventNotifs = (this.eventNotifications || []).filter(item => {
                if (!item || !item.id) return false;
                if (this._isItemGloballyPurged(item)) return false;
                if (this._isItemUserDeleted(item)) return false;
                return true;
            }).map(item => ({
                ...item,
                read: this._isItemUserRead(item)
            }));

            // 4. Integrar eventos cancelados persistidos en localStorage (resiliencia offline y tras borrado en Firestore)
            const cancelledLogs = this._getCancelledEventsLog().filter(item => {
                if (!item || !item.id) return false;
                if (this._isItemGloballyPurged(item)) return false;
                if (this._isItemUserDeleted(item)) return false;
                item.read = this._isItemUserRead(item);
                const itemEvtId = item.data?.eventId || item.eventId;
                return !activeEventNotifs.some(a => {
                    if (!a) return false;
                    if (a.id === item.id) return true;
                    const aEvtId = a.data?.eventId || a.eventId;
                    if (itemEvtId && aEvtId && itemEvtId === aEvtId) return true;
                    return false;
                });
            });

            const combined = [...firestoreNotifs, ...broadcastNotifs, ...inboundPushNotifs, ...chatNotifs, ...activeEventNotifs, ...cancelledLogs];

            // Inyectar notificación de sistema del nuevo Radar & Clima (si no ha sido eliminada por el usuario ni purgada globalmente)
            const isRadarDeleted = this._isItemUserDeleted({ id: 'system_radar_clima_relocated' });
            if (!isRadarDeleted && !this._isItemGloballyPurged({ id: 'system_radar_clima_relocated' })) {
                const isRadarRead = this._isItemUserRead({ id: 'system_radar_clima_relocated' });
                // Fecha estática histórica, NUNCA new Date().toISOString()
                const radarTs = (typeof localStorage !== 'undefined' ? localStorage.getItem('sp_radar_relocated_notif_ts') : null) || '2026-09-21T09:00:00.000Z';
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('sp_radar_relocated_notif_ts')) {
                    try { localStorage.setItem('sp_radar_relocated_notif_ts', radarTs); } catch (_) {}
                }
                combined.unshift({
                    id: 'system_radar_clima_relocated',
                    title: '🌦️ Radar Táctico y Clima de Pistas',
                    body: 'Nuevo mapa de viento/lluvia y telemetría de pistas en El Prat y Cornellà. ¡Disponible en Americanas y Entrenos!',
                    timestamp: radarTs,
                    read: isRadarRead,
                    icon: 'cloud-sun',
                    category: 'clima',
                    data: {
                        url: 'clima'
                    }
                });
            }

            // Inyectar Notificación del Tiempo / Clima de Hoy
            const isWeatherDeleted = this._isItemUserDeleted({ id: 'system_weather_today_forecast' });
            if (!isWeatherDeleted && !this._isItemGloballyPurged({ id: 'system_weather_today_forecast' })) {
                const isWeatherRead = this._isItemUserRead({ id: 'system_weather_today_forecast' });
                const weatherTs = (typeof localStorage !== 'undefined' ? localStorage.getItem('sp_weather_today_ts') : null) || new Date(Date.now() - 3600000 * 2).toISOString();
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('sp_weather_today_ts')) {
                    try { localStorage.setItem('sp_weather_today_ts', weatherTs); } catch (_) {}
                }
                combined.unshift({
                    id: 'system_weather_today_forecast',
                    title: '🌤️ Previsión del Tiempo: Pistas 100% Jugables',
                    body: 'Condiciones ideales hoy en Cornellà y El Prat: 21°C, 0% prob. de lluvia y brisa suave de 11 km/h. Bola rápida y cristal en perfecto agarre.',
                    timestamp: weatherTs,
                    read: isWeatherRead,
                    icon: 'cloud-sun',
                    category: 'clima',
                    data: {
                        url: 'clima'
                    }
                });
            }

            // Inyectar Noticia Relevante del Día en la App
            const isHeadlineDeleted = this._isItemUserDeleted({ id: 'system_daily_headline_news' });
            if (!isHeadlineDeleted && !this._isItemGloballyPurged({ id: 'system_daily_headline_news' })) {
                const isHeadlineRead = this._isItemUserRead({ id: 'system_daily_headline_news' });
                const headlineTs = (typeof localStorage !== 'undefined' ? localStorage.getItem('sp_headline_today_ts') : null) || new Date(Date.now() - 3600000 * 4).toISOString();
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('sp_headline_today_ts')) {
                    try { localStorage.setItem('sp_headline_today_ts', headlineTs); } catch (_) {}
                }
                combined.unshift({
                    id: 'system_daily_headline_news',
                    title: '🔥 Noticia Relevante: Nueva Temporada & Ranking XP',
                    body: '¡Ya activo en la App! Nueva tabla de clasificación interactiva con ascensos de división, cromos PadelFut dinámicos y bonus XP en cada partido.',
                    timestamp: headlineTs,
                    read: isHeadlineRead,
                    icon: 'fire',
                    category: 'broadcast',
                    type: 'broadcast',
                    data: {
                        url: 'dashboard'
                    }
                });
            }

            // Inyectar Noticia 1 del Journal: Técnica Pro
            const isJournal1Deleted = this._isItemUserDeleted({ id: 'system_journal_article_wall_smash' });
            if (!isJournal1Deleted && !this._isItemGloballyPurged({ id: 'system_journal_article_wall_smash' })) {
                const isJournal1Read = this._isItemUserRead({ id: 'system_journal_article_wall_smash' });
                const j1Ts = (typeof localStorage !== 'undefined' ? localStorage.getItem('sp_journal1_ts') : null) || new Date(Date.now() - 3600000 * 6).toISOString();
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('sp_journal1_ts')) {
                    try { localStorage.setItem('sp_journal1_ts', j1Ts); } catch (_) {}
                }
                combined.unshift({
                    id: 'system_journal_article_wall_smash',
                    title: '📰 SomosPadel Journal: Dominar la Bajada de Pared',
                    body: 'Técnica Pro: cómo anticipar el rebote tras el cristal, cargar el peso del cuerpo y acelerar de arriba a abajo para ganar la red en momentos calientes.',
                    timestamp: j1Ts,
                    read: isJournal1Read,
                    icon: 'newspaper',
                    category: 'broadcast',
                    type: 'daily_news',
                    data: {
                        url: 'journal'
                    }
                });
            }

            // Inyectar Noticia 2 del Journal: Material y Pelotas
            const isJournal2Deleted = this._isItemUserDeleted({ id: 'system_journal_article_carbon_padel' });
            if (!isJournal2Deleted && !this._isItemGloballyPurged({ id: 'system_journal_article_carbon_padel' })) {
                const isJournal2Read = this._isItemUserRead({ id: 'system_journal_article_carbon_padel' });
                const j2Ts = (typeof localStorage !== 'undefined' ? localStorage.getItem('sp_journal2_ts') : null) || new Date(Date.now() - 3600000 * 9).toISOString();
                if (typeof localStorage !== 'undefined' && !localStorage.getItem('sp_journal2_ts')) {
                    try { localStorage.setItem('sp_journal2_ts', j2Ts); } catch (_) {}
                }
                combined.unshift({
                    id: 'system_journal_article_carbon_padel',
                    title: '🎾 SomosPadel Journal: Palas de Carbono y Salida de Bola',
                    body: 'Guía Técnica: cómo influye la humedad nocturna de Barcelona en la fibra de carbono 12K y el rebote en la moqueta azul oficial.',
                    timestamp: j2Ts,
                    read: isJournal2Read,
                    icon: 'newspaper',
                    category: 'broadcast',
                    type: 'daily_news',
                    data: {
                        url: 'journal'
                    }
                });
            }

            // Ordenar por tiempo (descendente)
            const sorted = combined.sort((a, b) => {
                const timeA = this._getTimestampValue(a.timestamp);
                const timeB = this._getTimestampValue(b.timestamp);
                return timeB - timeA;
            });

            // Enriquecer y Deduplicar contenido para evitar spam repetitivo
            const seen = new Set();
            const deduplicated = [];

            const now = Date.now();
            const MAX_EVENT_AGE_MS = 48 * 60 * 60 * 1000; // 48 horas tras la fecha del evento
            const MAX_GENERAL_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 días para notificaciones generales

            for (const rawItem of sorted) {
                if (!rawItem) continue;
                if (this._isItemGloballyPurged(rawItem)) continue;
                if (this._isItemUserDeleted(rawItem)) continue;

                let title = String(rawItem.title || rawItem.name || '').trim();
                let body = String(rawItem.body || rawItem.text || rawItem.message || '').trim();

                // Normalización de títulos repetitivos antiguos
                if (title === 'Inscripción OK' || title === 'Inscripcion OK') {
                    title = '✅ Inscripción Confirmada';
                    if (!body) body = 'Tu plaza está reservada para el próximo evento. ¡Nos vemos en la pista!';
                } else if (title === 'Baja Confirmada') {
                    title = '📋 Baja de Torneo Tramitada';
                    if (!body) body = 'Has liberado tu plaza para el evento correctamente.';
                } else if (title.includes('PLAZA LIBRE') || title.includes('Plaza Libre')) {
                    if (!title.startsWith('⚡')) {
                        title = '⚡ ¡Plaza Libre Disponible!';
                        if (!body) body = 'Hay una plaza vacante en el torneo de hoy. Entra y resérvala antes de que se agote.';
                    }
                }

                // Extracción canónica profunda de eventId
                let eventId = rawItem.data?.eventId || rawItem.eventId || rawItem.data?.entrenoId || rawItem.entrenoId || rawItem.data?.americanaId || rawItem.americanaId;
                if (!eventId && rawItem.id) {
                    const m = String(rawItem.id).match(/evt_(?:cancelled|new|spot)_(?:americana|entreno)_([a-zA-Z0-9_-]+)/);
                    if (m) eventId = m[1];
                }
                if (!eventId && rawItem.data?.id) {
                    const m = String(rawItem.data.id).match(/evt_(?:cancelled|new|spot)_(?:americana|entreno)_([a-zA-Z0-9_-]+)/);
                    if (m) eventId = m[1];
                }

                const lowerTitle = title.toLowerCase();
                const lowerBody = body.toLowerCase();
                const isCancelled = Boolean(rawItem.isCancelled || rawItem.data?.isCancelled || lowerTitle.includes('cancelad') || lowerTitle.includes('suspendid') || lowerTitle.includes('eliminad') || lowerTitle.includes('anulad') || lowerBody.includes('cancelado') || lowerBody.includes('anulado'));
                const isSpot = Boolean(String(rawItem.id || '').startsWith('evt_spot_') || lowerTitle.includes('plaza libre') || lowerBody.includes('plazas vacantes'));
                const isNew = Boolean(String(rawItem.id || '').startsWith('evt_new_') || lowerTitle.includes('nuevo entreno') || lowerTitle.includes('nueva americana') || lowerTitle.includes('nueva convocatoria'));

                // 1. Filtrar eventos pasados: Si el evento ya ocurrió hace más de 48h, descartar de la bandeja activa
                const eventMs = this._getEventDateTimeMs(rawItem);
                if (eventMs > 0 && (now - eventMs) > MAX_EVENT_AGE_MS) {
                    continue;
                }

                // 2. Filtrar notificaciones generales muy antiguas (> 7 días), excepto del sistema
                const notifTs = this._getTimestampValue(rawItem.timestamp || rawItem.createdAt);
                const isSystemPinned = String(rawItem.id || '').startsWith('system_');
                if (!isSystemPinned && notifTs > 0 && (now - notifTs) > MAX_GENERAL_AGE_MS) {
                    continue;
                }

                // Firmas de deduplicación complementarias:
                // 1. Clave por Evento + Acción Canónica (unifica Firestore, in-app y push)
                const evtSignature = eventId ? `evt_${eventId}_${isCancelled ? 'cancelled' : (isSpot ? 'spot' : (isNew ? 'new' : 'action'))}` : null;
                // 2. Clave Semántica por Fecha y Hora si no hay ID canónico
                const semanticMatch = `${lowerTitle} ${lowerBody}`.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\b.*?(\d{1,2}:\d{2})/);
                const semanticSignature = semanticMatch ? `sem_${isCancelled ? 'canc' : (isSpot ? 'spot' : 'info')}_${semanticMatch[1]}_${semanticMatch[2]}` : null;
                // 3. Clave por Contenido Textual Exacto
                const textSignature = `txt_${lowerTitle}|${lowerBody}`;
                // 4. Clave por ID explícito
                const idSignature = rawItem.id ? `id_${rawItem.id}` : null;

                // Descartar si alguna de las firmas está en las purgas globales
                if (evtSignature && this.globalPurgedIds && this.globalPurgedIds.has(evtSignature)) continue;
                if (semanticSignature && this.globalPurgedIds && this.globalPurgedIds.has(semanticSignature)) continue;
                if (textSignature && this.globalPurgedIds && this.globalPurgedIds.has(textSignature)) continue;
                if (idSignature && this.globalPurgedIds && this.globalPurgedIds.has(idSignature)) continue;

                if (evtSignature && seen.has(evtSignature)) continue;
                if (semanticSignature && seen.has(semanticSignature)) continue;
                if (seen.has(textSignature)) continue;
                if (idSignature && seen.has(idSignature)) continue;

                if (evtSignature) seen.add(evtSignature);
                if (semanticSignature) seen.add(semanticSignature);
                seen.add(textSignature);
                if (idSignature) seen.add(idSignature);

                deduplicated.push({
                    ...rawItem,
                    title: title || 'Aviso SomosPadel',
                    body: body || 'Nueva actualización disponible en tu cuenta.',
                    read: this._isItemUserRead(rawItem)
                });
            }

            return deduplicated.slice(0, 50);
        } catch (e) {
            console.error("❌ [NotificationService] Merging failed:", e);
            return (this.notifications || []).filter(n => !this._isItemUserDeleted(n) && !this._isItemGloballyPurged(n)).slice(0, 20);
        }
    }

    _getTimestampValue(ts) {
        if (!ts) return 0;
        if (ts.toMillis && typeof ts.toMillis === 'function') return ts.toMillis();
        if (ts.toDate && typeof ts.toDate === 'function') return ts.toDate().getTime();
        if (ts instanceof Date) return ts.getTime();
        if (typeof ts === 'string') {
            const parsed = Date.parse(ts);
            return isNaN(parsed) ? 0 : parsed;
        }
        if (typeof ts === 'number') {
            return ts < 10000000000 ? ts * 1000 : ts;
        }
        return 0;
    }

    /**
     * Extrae el timestamp real de creación o modificación del evento,
     * o infiere la fecha y hora a partir de 'date' y 'time'.
     */
    _extractEventTimestamp(evt) {
        if (!evt) return '2026-09-21T09:00:00.000Z';

        // 1. Extraer de cancelledAt, cancelled_at, createdAt, created_at, timestamp, updatedAt, updated_at
        const raw = evt.cancelledAt || evt.cancelled_at || evt.createdAt || evt.created_at || evt.timestamp || evt.updatedAt || evt.updated_at;
        if (raw) {
            if (raw.toDate && typeof raw.toDate === 'function') {
                return raw.toDate().toISOString();
            }
            if (raw.toMillis && typeof raw.toMillis === 'function') {
                return new Date(raw.toMillis()).toISOString();
            }
            if (raw instanceof Date) {
                return raw.toISOString();
            }
            if (typeof raw === 'number') {
                const ms = raw < 10000000000 ? raw * 1000 : raw;
                return new Date(ms).toISOString();
            }
            if (typeof raw === 'string') {
                const parsed = Date.parse(raw);
                if (!isNaN(parsed)) {
                    return new Date(parsed).toISOString();
                }
            }
        }

        // 2. Si no, inferir fecha/hora real a partir de date ('YYYY-MM-DD' o 'DD/MM/YYYY') y time ('HH:mm')
        if (evt.date) {
            try {
                const timeStr = String(evt.time || '10:00').trim();
                const dateStr = String(evt.date).trim();
                let year, month, day;

                if (dateStr.includes('-')) {
                    const parts = dateStr.split('-');
                    if (parts[0].length === 4) {
                        year = parseInt(parts[0], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[2], 10);
                    } else if (parts[2] && parts[2].length === 4) {
                        year = parseInt(parts[2], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[0], 10);
                    }
                } else if (dateStr.includes('/')) {
                    const parts = dateStr.split('/');
                    if (parts[2] && parts[2].length === 4) {
                        year = parseInt(parts[2], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[0], 10);
                    } else if (parts[0] && parts[0].length === 4) {
                        year = parseInt(parts[0], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[2], 10);
                    }
                }

                const timeParts = timeStr.split(':');
                const hours = parseInt(timeParts[0] || '10', 10);
                const minutes = parseInt(timeParts[1] || '0', 10);

                if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
                    const inferred = new Date(year, month, day, hours, minutes, 0, 0);
                    if (!isNaN(inferred.getTime())) {
                        return inferred.toISOString();
                    }
                }
            } catch (_) {}
        }

        return new Date().toISOString();
    }

    /**
     * Obtiene los milisegundos de la fecha y hora prevista del evento o los infiere de sus datos / descripción
     * @param {object} evt 
     * @returns {number} ms timestamp
     */
    _getEventDateTimeMs(evt) {
        if (!evt) return 0;
        let dateStr = evt.date || evt.eventDate || (evt.data && (evt.data.date || evt.data.eventDate));
        let timeStr = evt.time || evt.startTime || evt.eventTime || (evt.data && (evt.data.time || evt.data.startTime || evt.data.eventTime));

        if (!dateStr && evt.body) {
            const dateMatch = String(evt.body).match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\b/);
            if (dateMatch) {
                dateStr = dateMatch[1];
            }
            const timeMatch = String(evt.body).match(/\b(\d{1,2}:\d{2})\b/);
            if (timeMatch) {
                timeStr = timeMatch[1];
            }
        }

        if (dateStr) {
            try {
                timeStr = String(timeStr || '20:00').trim();
                dateStr = String(dateStr).trim();
                let year, month, day;

                if (dateStr.includes('-')) {
                    const parts = dateStr.split('-');
                    if (parts[0].length === 4) {
                        year = parseInt(parts[0], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[2], 10);
                    } else if (parts[2] && parts[2].length === 4) {
                        year = parseInt(parts[2], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[0], 10);
                    }
                } else if (dateStr.includes('/')) {
                    const parts = dateStr.split('/');
                    if (parts[2] && parts[2].length === 4) {
                        year = parseInt(parts[2], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[0], 10);
                    } else if (parts[0] && parts[0].length === 4) {
                        year = parseInt(parts[0], 10);
                        month = parseInt(parts[1], 10) - 1;
                        day = parseInt(parts[2], 10);
                    }
                }

                const timeParts = timeStr.split(':');
                const hours = parseInt(timeParts[0] || '20', 10);
                const minutes = parseInt(timeParts[1] || '0', 10);

                if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
                    const dt = new Date(year, month, day, hours, minutes, 0, 0);
                    if (!isNaN(dt.getTime())) {
                        return dt.getTime();
                    }
                }
            } catch (_) {}
        }

        const raw = evt.cancelledAt || evt.cancelled_at || evt.timestamp || evt.createdAt || evt.created_at || (evt.data && (evt.data.timestamp || evt.data.createdAt));
        if (raw) {
            return this._getTimestampValue(raw);
        }
        return 0;
    }

    /**
     * Comprueba si la fecha/hora programada de un evento ya ha transcurrido en el calendario.
     * Los eventos del pasado NUNCA deben disparar notificaciones push ni avisos como nuevos/plazas.
     * @param {object} evt 
     * @param {number} [gracePeriodMs=3600000] - Margen de cortesía (1 hora por defecto)
     * @returns {boolean} true si el evento ya ocurrió
     */
    _isEventPast(evt, gracePeriodMs = 3600000) {
        if (!evt) return false;
        const eventMs = this._getEventDateTimeMs(evt);
        if (eventMs > 0 && (Date.now() - eventMs) > gracePeriodMs) {
            return true;
        }
        return false;
    }

    /**
     * Comprueba si un evento o notificación de evento está caducado por TTL (> 48h tras la fecha programada o creación).
     * @param {object} evt - Objeto de evento o notificación
     * @param {number} [ttlMs=172800000] - Tiempo de vida en milisegundos (48 horas por defecto)
     * @returns {boolean} true si está caducado
     */
    _isEventExpiredByTTL(evt, ttlMs = 48 * 60 * 60 * 1000) {
        if (!evt) return false;
        const now = Date.now();
        const eventMs = this._getEventDateTimeMs(evt);
        if (eventMs > 0 && (now - eventMs) > ttlMs) {
            return true;
        }
        return false;
    }

    /**
     * Alias de caducidad para eventos cancelados (> 48h)
     */
    _isEventCancelledExpired(evt, maxAgeHours = 48) {
        return this._isEventExpiredByTTL(evt, maxAgeHours * 60 * 60 * 1000);
    }

    /**
     * Obtiene el historial persistente de eventos cancelados/eliminados de localStorage,
     * sanea automáticamente duplicados preexistentes, filtra elementos purgados globalmente
     * y purga de forma transparente eventos caducados (> 7 días).
     * @returns {Array<object>}
     */
    _getCancelledEventsLog() {
        if (typeof localStorage === 'undefined') return [];
        try {
            const raw = localStorage.getItem('sp_cancelled_events_log');
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];

            // Deduplicación estricta y filtro de TTL (7 días) y purgados globalmente
            const unique = [];
            const seen = new Set();
            const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

            for (const item of parsed) {
                if (!item || !item.id) continue;
                if (this._isItemGloballyPurged(item)) continue;

                // Comprobar TTL de 7 días
                if (this._isEventExpiredByTTL(item, TTL_MS)) {
                    continue; // Excluir evento cancelado antiguo (> 7 días)
                }

                const evtId = item.data?.eventId || item.eventId || '';
                const titleStr = String(item.title || '').trim().toLowerCase();
                const bodyStr = String(item.body || '').trim().toLowerCase();
                const key = evtId ? `evt_${evtId}` : (item.id ? `id_${item.id}` : `${titleStr}|${bodyStr}`);

                if (!seen.has(key)) {
                    seen.add(key);
                    unique.push(item);
                }
            }

            // Si se detectaron y limpiaron duplicados, purgados o caducados, actualizar localStorage
            if (unique.length !== parsed.length) {
                try {
                    localStorage.setItem('sp_cancelled_events_log', JSON.stringify(unique));
                } catch (_) {}
            }

            return unique;
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error leyendo sp_cancelled_events_log:", e);
            return [];
        }
    }

    /**
     * Guarda de forma persistente un evento cancelado/eliminado en localStorage
     * para que no desaparezca cuando el documento sea borrado en Firestore.
     * Deduplica estrictamente para evitar entradas redundantes.
     * @param {object} notif 
     */
    _saveCancelledEvent(notif) {
        if (!notif || !notif.id) return;
        if (typeof localStorage === 'undefined') return;
        try {
            let log = this._getCancelledEventsLog();
            const notifEvtId = notif.data?.eventId || notif.eventId;
            const notifTitle = String(notif.title || '').trim().toLowerCase();
            const notifBody = String(notif.body || '').trim().toLowerCase();
            const notifTextSig = `${notifTitle}|${notifBody}`;

            const idx = log.findIndex(item => {
                if (!item) return false;
                if (item.id === notif.id) return true;
                const itemEvtId = item.data?.eventId || item.eventId;
                if (notifEvtId && itemEvtId && itemEvtId === notifEvtId) return true;
                const itemTitle = String(item.title || '').trim().toLowerCase();
                const itemBody = String(item.body || '').trim().toLowerCase();
                if (`${itemTitle}|${itemBody}` === notifTextSig) return true;
                return false;
            });

            if (idx >= 0) {
                const prev = log[idx];
                log[idx] = {
                    ...prev,
                    ...notif,
                    timestamp: prev.timestamp || notif.timestamp
                };
            } else {
                log.unshift(notif);
            }

            // Mantener un historial controlado de hasta 50 eventos cancelados
            if (log.length > 50) {
                log = log.slice(0, 50);
            }
            localStorage.setItem('sp_cancelled_events_log', JSON.stringify(log));
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error guardando en sp_cancelled_events_log:", e);
        }
    }

    /**
     * Elimina las notificaciones de 'nuevo evento' o 'plazas libres' asociadas a un ID
     * tanto en memoria, en localStorage (evita reaparición) como en la bandeja nativa.
     * @param {string} type 
     * @param {string} id 
     */
    _removeEventActiveNotifs(type, id) {
        if (!id) return;
        const normType = (type === 'entreno' || String(type).toLowerCase().includes('entreno')) ? 'entreno' : 'americana';
        const newId = `evt_new_${normType}_${id}`;
        const spotId = `evt_spot_${normType}_${id}`;

        // Limpiar en memoria
        let hadMemory = false;
        if (Array.isArray(this.eventNotifications)) {
            const prevLen = this.eventNotifications.length;
            this.eventNotifications = this.eventNotifications.filter(n => n && n.id !== newId && n.id !== spotId);
            hadMemory = this.eventNotifications.length !== prevLen;
        }

        const wasDeletedNew = localStorage.getItem('sp_evt_deleted_' + newId) === 'true';
        const wasDeletedSpot = localStorage.getItem('sp_evt_deleted_' + spotId) === 'true';

        // Solo persistir y limpiar nativo si no estaban ya marcadas como borradas o si estaban en memoria
        if (!wasDeletedNew || !wasDeletedSpot || hadMemory) {
            try {
                localStorage.setItem('sp_evt_deleted_' + newId, 'true');
                localStorage.setItem('sp_evt_deleted_' + spotId, 'true');
            } catch (_) {}

            // Limpiar de la bandeja de notificaciones nativa del SO
            this.clearNativeNotification(newId);
            this.clearNativeNotification(spotId);
        }
    }

    /**
     * Maneja la eliminación física de un evento en Firestore o llamada desde EventService
     * @param {string} type 
     * @param {string} id 
     * @param {object} eventData 
     */
    handleEventDeleted(type, id, eventData = {}) {
        if (!id) return;
        const normType = (type === 'entreno' || String(eventData.name || '').toLowerCase().includes('entreno')) ? 'entreno' : 'americana';
        const notifId = `evt_cancelled_${normType}_${id}`;

        // Retirar notificaciones previas de nuevo evento o plazas libres
        this._removeEventActiveNotifs(normType, id);

        // Si el evento es del pasado o está caducado (>48h) o ya fue purgado globalmente, no guardar ni notificar
        const isPast = this._isEventPast(eventData);
        if (this._isEventExpiredByTTL(eventData, 48 * 60 * 60 * 1000) || this._isItemGloballyPurged({ id: notifId, eventId: id, title: eventData.name })) {
            return;
        }

        const isRead = localStorage.getItem('sp_evt_read_' + notifId) === 'true';
        const isDeleted = localStorage.getItem('sp_evt_deleted_' + notifId) === 'true';

        const notif = {
            id: notifId,
            title: `⛔ ${normType === 'entreno' ? 'Entreno Eliminado' : 'Americana Eliminada'}: ${eventData.name || 'Convocatoria'}`,
            body: `El evento previsto para el ${eventData.date || ''} a las ${eventData.time || ''} ha sido cancelado o eliminado por la organización.`,
            timestamp: this._extractEventTimestamp(eventData),
            category: normType === 'entreno' ? 'entrenos' : 'matches',
            isCancelled: true,
            read: isRead,
            data: {
                id: notifId,
                url: normType === 'entreno' ? 'entrenos' : 'americanas',
                eventId: id,
                isCancelled: true
            }
        };

        // Guardar persistentemente en sp_cancelled_events_log (sin auto-push cliente en Opción A)
        this._saveCancelledEvent(notif);

        if (!this._isInsideSnapshotBatch && this._hasInitialEventsLoaded && !this._isProcessingEventsFeed) {
            this._processEventsFeed();
        }
    }

    /**
     * Maneja la cancelación o suspensión de un evento (cambio de estado o llamada directa)
     * @param {string} type 
     * @param {string} id 
     * @param {object} eventData 
     * @param {string} reasonOrStatus 
     * @param {boolean} skipPush 
     */
    handleEventCancelled(type, id, eventData = {}, reasonOrStatus = '', skipPush = false) {
        if (!id) return;
        const normType = (type === 'entreno' || String(eventData.name || '').toLowerCase().includes('entreno')) ? 'entreno' : 'americana';
        const notifId = `evt_cancelled_${normType}_${id}`;

        // Retirar notificaciones previas de plazas libres o nuevo evento
        this._removeEventActiveNotifs(normType, id);

        // Si el evento ya ocurrió en el pasado, NUNCA enviar push nativo
        if (this._isEventPast(eventData)) {
            skipPush = true;
        }

        // Si el evento está caducado (>48h) o ya fue purgado globalmente, no guardar ni notificar
        if (this._isEventExpiredByTTL(eventData, 48 * 60 * 60 * 1000) || this._isItemGloballyPurged({ id: notifId, eventId: id, title: eventData.name })) {
            return;
        }

        const status = String(reasonOrStatus || eventData.status || 'cancelled').toLowerCase().trim();
        const isSuspended = ['suspendido', 'suspended', 'postponed'].includes(status);
        const actionLabel = isSuspended
            ? (normType === 'americana' ? 'Suspendida' : 'Suspendido')
            : (status === 'anulado'
                ? (normType === 'americana' ? 'Anulada' : 'Anulado')
                : (normType === 'americana' ? 'Cancelada' : 'Cancelado'));
        const icon = isSuspended ? '⚠️' : '⛔';

        const isRead = localStorage.getItem('sp_evt_read_' + notifId) === 'true';
        const isDeleted = localStorage.getItem('sp_evt_deleted_' + notifId) === 'true';

        const reason = eventData.cancelReason || eventData.reason || '';
        const bodyText = reason
            ? `El evento del ${eventData.date || ''} a las ${eventData.time || ''} ha sido ${actionLabel.toLowerCase()}: ${reason}`
            : `El evento previsto para el ${eventData.date || ''} a las ${eventData.time || ''} ha sido ${isSuspended ? 'suspendido' : 'cancelado o anulado'} por la organización.`;

        const notif = {
            id: notifId,
            title: `${icon} ${normType === 'entreno' ? 'Entreno ' + actionLabel : 'Americana ' + actionLabel}: ${eventData.name || 'Convocatoria'}`,
            body: bodyText,
            timestamp: this._extractEventTimestamp(eventData),
            category: normType === 'entreno' ? 'entrenos' : 'matches',
            isCancelled: true,
            read: isRead,
            data: {
                id: notifId,
                url: normType === 'entreno' ? 'entrenos' : 'americanas',
                eventId: id,
                isCancelled: true
            }
        };

        // Guardar persistentemente en sp_cancelled_events_log (sin auto-push cliente en Opción A)
        this._saveCancelledEvent(notif);

        if (!this._isInsideSnapshotBatch && this._hasInitialEventsLoaded && !this._isProcessingEventsFeed) {
            this._processEventsFeed();
        }
    }

    /**
     * Observa las colecciones 'americanas' y 'entrenos' en tiempo real
     * para sincronizar eventos reales y plazas libres tanto para usuarios como invitados.
     */
    initEventsFeedObserver() {
        if (this._eventsObserverStarted) return;
        this._eventsObserverStarted = true;
        console.log("🏆 [NotificationService] initEventsFeedObserver starting...");

        const firestore = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);

        if (!firestore) {
            console.log("⏳ [NotificationService] Firestore no disponible de inmediato para feed de eventos, reintentando...");
            const retryInterval = setInterval(() => {
                const fs = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
                if (fs) {
                    clearInterval(retryInterval);
                    this._eventsObserverStarted = false;
                    this.initEventsFeedObserver();
                }
            }, 500);

            setTimeout(() => {
                clearInterval(retryInterval);
                if (this.eventsUnsubscribes.length === 0) {
                    this._loadEventsFallback();
                }
            }, 3000);
            return;
        }

        const collectionsToWatch = [
            { name: 'americanas', type: 'americana' },
            { name: 'entrenos', type: 'entreno' }
        ];

        let directConnectionFailed = false;

        collectionsToWatch.forEach(({ name, type }) => {
            try {
                const unsub = firestore.collection(name).onSnapshot(
                    snapshot => {
                        try {
                            let hasChanges = false;
                            this._isInsideSnapshotBatch = true;
                            try {
                                snapshot.docChanges().forEach(change => {
                                    const data = change.doc.data() || {};
                                    const evtId = change.doc.id;
                                    const evt = { id: evtId, ...data };
                                    const isEntreno = type === 'entreno' ||
                                        evt.type === 'entreno' ||
                                        String(evt.name || evt.title || '').toLowerCase().includes('entreno');
                                    const normType = isEntreno ? 'entreno' : 'americana';

                                    if (change.type === 'removed') {
                                        // 1. Obtener datos previos del evento desde this._eventsMap
                                        const prev = this._eventsMap.get(evtId);
                                        const prevEvent = (prev && prev.event) ? prev.event : evt;
                                        const prevType = (prev && prev.type) ? prev.type : normType;
                                        this._eventsMap.delete(evtId);

                                        // Generar notificación de cancelación/eliminación y disparar push nativo si no ha expirado
                                        if (!this._isEventExpiredByTTL(prevEvent)) {
                                            this.handleEventDeleted(prevType, evtId, prevEvent);
                                        } else {
                                            this._removeEventActiveNotifs(prevType, evtId);
                                        }
                                        hasChanges = true;
                                    } else if (change.type === 'modified') {
                                        const prev = this._eventsMap.get(evtId);
                                        const prevStatus = prev && prev.event ? String(prev.event.status || '').toLowerCase().trim() : '';
                                        const wasPrevCancelled = ['cancelled', 'cancelado', 'suspendido', 'anulado', 'suspended', 'postponed'].includes(prevStatus) || Boolean(prev?.event?.isCancelled);

                                        const status = String(evt.status || '').toLowerCase().trim();
                                        const isCancelled = ['cancelled', 'cancelado', 'suspendido', 'anulado', 'suspended', 'postponed'].includes(status) || Boolean(evt.isCancelled);
                                        this._eventsMap.set(evtId, { event: evt, type: normType });

                                        // Si un evento pasa a estar cancelado o suspendido
                                        if (isCancelled) {
                                            if (!this._isEventExpiredByTTL(evt)) {
                                                const isNewlyCancelled = !wasPrevCancelled;
                                                const isPast = this._isEventPast(evt);
                                                // Si ya estaba cancelado antes o ya ocurrió en el pasado, JAMÁS disparar push
                                                const skipPush = !isNewlyCancelled || isPast;
                                                this.handleEventCancelled(normType, evtId, evt, status, skipPush);
                                            } else {
                                                this._removeEventActiveNotifs(normType, evtId);
                                            }
                                        }
                                        hasChanges = true;
                                    } else {
                                        // 'added'
                                        const status = String(evt.status || '').toLowerCase().trim();
                                        const isCancelled = ['cancelled', 'cancelado', 'suspendido', 'anulado', 'suspended', 'postponed'].includes(status) || Boolean(evt.isCancelled);
                                        this._eventsMap.set(evtId, { event: evt, type: normType });

                                        if (isCancelled) {
                                            if (!this._isEventExpiredByTTL(evt)) {
                                                const isPast = this._isEventPast(evt);
                                                const skipPush = !this._hasInitialEventsLoaded || isPast;
                                                this.handleEventCancelled(normType, evtId, evt, status, skipPush);
                                            } else {
                                                this._removeEventActiveNotifs(normType, evtId);
                                            }
                                        }
                                        hasChanges = true;
                                    }
                                });
                            } finally {
                                this._isInsideSnapshotBatch = false;
                            }

                            if (hasChanges || !this._hasInitialEventsLoaded) {
                                this._hasInitialEventsLoaded = true;
                                this._processEventsFeed();
                            }
                        } catch (feedErr) {
                            console.error("❌ [NotificationService] Error procesando snapshot de eventos:", feedErr);
                        }
                    },
                    err => {
                        console.warn(`⚠️ [NotificationService] onSnapshot error on collection '${name}':`, err);
                        if (!directConnectionFailed) {
                            directConnectionFailed = true;
                            this._loadEventsFallback();
                        }
                    }
                );
                this.eventsUnsubscribes.push(unsub);
            } catch (err) {
                console.warn(`⚠️ [NotificationService] Error attaching listener to '${name}':`, err);
                if (!directConnectionFailed) {
                    directConnectionFailed = true;
                    this._loadEventsFallback();
                }
            }
        });
    }

    /**
     * Fallback para cargar eventos a través de AmericanaService si falla la conexión directa de Firestore
     */
    async _loadEventsFallback() {
        console.log("🔄 [NotificationService] Cargando eventos vía AmericanaService.getAllActiveEvents()...");
        try {
            if (!window.AmericanaService) return;
            const events = await window.AmericanaService.getAllActiveEvents();
            if (Array.isArray(events) && events.length > 0) {
                events.forEach(evt => {
                    const isEntreno = evt.type === 'entreno' ||
                        String(evt.name || evt.title || '').toLowerCase().includes('entreno');
                    const type = isEntreno ? 'entreno' : 'americana';
                    this._eventsMap.set(evt.id, { event: evt, type });
                });
                this._processEventsFeed();
            }
        } catch (e) {
            console.error("❌ [NotificationService] Fallback de eventos falló:", e);
        }
    }

    /**
     * Procesa los eventos detectados en el feed y genera notificaciones de nuevos eventos, plazas libres
     * e integra el registro persistente de eventos cancelados y eliminados.
     */
    _processEventsFeed() {
        if (this._isProcessingEventsFeed) {
            return;
        }
        this._isProcessingEventsFeed = true;

        try {
            const generated = [];

            this._eventsMap.forEach(({ event: evt, type }) => {
                if (!evt || !evt.id) return;

                const isEntreno = type === 'entreno' ||
                    evt.type === 'entreno' ||
                    String(evt.name || evt.title || '').toLowerCase().includes('entreno');
                const normType = isEntreno ? 'entreno' : 'americana';
                const notifCancelledId = `evt_cancelled_${normType}_${evt.id}`;

                const status = String(evt.status || '').toLowerCase().trim();
                const isCancelled = ['cancelled', 'cancelado', 'suspendido', 'anulado', 'suspended', 'postponed'].includes(status);

                // Si el evento está cancelado o suspendido, no generar aviso de nuevo ni plazas libres
                if (isCancelled) {
                    this._removeEventActiveNotifs(normType, evt.id);
                    // Si el evento está caducado (>48h) o purgado globalmente, no generar aviso
                    if (this._isEventExpiredByTTL(evt) || this._isItemGloballyPurged({ id: notifCancelledId, eventId: evt.id, title: evt.name })) {
                        return;
                    }
                    const cancelledLogs = this._getCancelledEventsLog();
                    const alreadyLogged = cancelledLogs.some(c => {
                        if (!c) return false;
                        return c.id === notifCancelledId ||
                               c.id === `evt_cancelled_americana_${evt.id}` ||
                               c.id === `evt_cancelled_entreno_${evt.id}` ||
                               c.eventId === evt.id ||
                               (c.data && c.data.eventId === evt.id);
                    });

                    if (!alreadyLogged) {
                        this.handleEventCancelled(normType, evt.id, evt, status, true);
                    }
                    return;
                }

                // Descartar si el evento ya ocurrió en el pasado
                const isPast = this._isEventPast(evt, 30 * 60 * 1000);
                if (isPast) {
                    return;
                }

                const realTimestamp = this._extractEventTimestamp(evt);
                const timeMs = this._getTimestampValue(realTimestamp);
                const now = Date.now();
                const isRecentCreation = !isNaN(timeMs) && (now - timeMs) >= 0 && (now - timeMs) <= (72 * 60 * 60 * 1000);

                const isFinished = ['finished', 'finalizado', 'completed'].includes(status);
                const isActive = !isFinished;

                // 1. Si el evento es reciente (creado en las últimas 72 horas o activo actualmente)
                if (isRecentCreation || isActive) {
                    const newId = `evt_new_${normType}_${evt.id}`;
                    const isDeleted = localStorage.getItem('sp_evt_deleted_' + newId) === 'true';
                    if (!isDeleted) {
                        const isRead = localStorage.getItem('sp_evt_read_' + newId) === 'true';

                        const newNotif = {
                            id: newId,
                            title: `${normType === 'entreno' ? '💪 Nuevo Entreno' : '🏆 Nueva Americana'}: ${evt.name || 'Torneo SomosPadel'}`,
                            body: `Fecha: ${evt.date || ''} a las ${evt.time || ''} · ${evt.courts || 4} pistas · ${evt.location || 'SomosPadel'}. ¡Inscripciones abiertas!`,
                            timestamp: realTimestamp,
                            category: normType === 'entreno' ? 'entrenos' : 'matches',
                            read: isRead,
                            data: { url: normType === 'entreno' ? 'entrenos' : 'americanas', eventId: evt.id, id: newId }
                        };

                        generated.push(newNotif);
                    }
                }

                // 2. Si el evento tiene plazas libres y está abierto
                const maxPlayers = Number(evt.max_players || evt.maxPlayers || (evt.courts ? evt.courts * 4 : 16));
                const registeredCount = Array.isArray(evt.players)
                    ? evt.players.length
                    : (Array.isArray(evt.registeredPlayers) ? evt.registeredPlayers.length : 0);
                const openSpots = maxPlayers - registeredCount;
                const isOpen = (status === 'open' || !isFinished);

                if (openSpots > 0 && isOpen) {
                    const spotId = `evt_spot_${normType}_${evt.id}`;
                    const isSpotDeleted = localStorage.getItem('sp_evt_deleted_' + spotId) === 'true';
                    if (!isSpotDeleted) {
                        const isSpotRead = localStorage.getItem('sp_evt_read_' + spotId) === 'true';

                        const spotNotif = {
                            id: spotId,
                            title: `⚡ ¡${openSpots} ${openSpots === 1 ? 'Plaza Libre' : 'Plazas Libres'}! ${evt.name || 'Torneo'}`,
                            body: `Quedan ${openSpots} plazas vacantes para jugar el ${evt.date || ''} a las ${evt.time || ''}. ¡Reserva antes de que se completen!`,
                            timestamp: realTimestamp,
                            category: normType === 'entreno' ? 'entrenos' : 'matches',
                            read: isSpotRead,
                            data: { url: normType === 'entreno' ? 'entrenos' : 'americanas', eventId: evt.id, id: spotId }
                        };

                        generated.push(spotNotif);
                    }
                }
            });

            // 3. Integrar los eventos del registro persistente 'sp_cancelled_events_log'
            const cancelledLogs = this._getCancelledEventsLog();
            cancelledLogs.forEach(cNotif => {
                if (!cNotif || !cNotif.id) return;

                // Respetar si el usuario la ha eliminado individualmente
                if (localStorage.getItem('sp_evt_deleted_' + cNotif.id) === 'true') return;

                // Respetar si el usuario la ha leído individualmente
                cNotif.read = localStorage.getItem('sp_evt_read_' + cNotif.id) === 'true';

                // Evitar duplicados en generated
                if (!generated.some(n => n.id === cNotif.id)) {
                    generated.push(cNotif);
                }
            });

            this.eventNotifications = generated;
            this.notifySubscribers();
            this.updateAppBadge();
        } catch (err) {
            console.error("❌ [NotificationService] Error en _processEventsFeed:", err);
        } finally {
            this._isProcessingEventsFeed = false;
        }
    }

    /**
     * Soporte FUERA DE LA APP (Web Push / Push Notifications nativas)
     * e In-App feedback si está en primer plano.
     */
    _checkAndTriggerPush(notif) {
        if (!notif || !notif.id) return;
        const id = notif.id;

        if (localStorage.getItem('sp_pushed_' + id) === 'true') {
            return;
        }

        // Si es un evento cuya fecha ya ocurrió en el pasado, NUNCA disparar push nativo
        if (this._isEventPast(notif)) {
            try { localStorage.setItem('sp_pushed_' + id, 'true'); } catch (_) {}
            return;
        }

        const isPushAllowed = (typeof Notification !== 'undefined' && Notification.permission === 'granted') ||
            (localStorage.getItem('somospadel_push_enabled') === 'true');

        if (isPushAllowed) {
            this.showNativeNotification(notif.title, notif.body, notif.data);
            try {
                localStorage.setItem('sp_pushed_' + id, 'true');
            } catch (_) {}

            const isForeground = typeof document !== 'undefined' && !document.hidden;
            if (isForeground) {
                this.showInAppToast(notif.title, notif.body);
                if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                    window.NotificationUi.playNotificationSound();
                }
            }
        }
    }

    stopEventsFeedObserver() {
        this.eventsUnsubscribes.forEach(unsub => {
            try { unsub(); } catch (_) {}
        });
        this.eventsUnsubscribes = [];
        this._eventsObserverStarted = false;
    }

    /**
     * Escucha en tiempo real la subcolección de notificaciones del usuario
     */
    subscribeToFirestore(userId) {
        if (this.unsubscribe) return;
        if (!userId) return;

        const firestore = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
        if (!firestore) {
            if (this._subRetryPending) return;
            this._subRetryPending = true;
            let subAttempts = 0;
            const subTimer = setInterval(() => {
                subAttempts++;
                const fs = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
                if (fs || subAttempts > 60) {
                    clearInterval(subTimer);
                    this._subRetryPending = false;
                    if (fs && !this.unsubscribe) this.subscribeToFirestore(userId);
                }
            }, 300);
            return;
        }

        console.log("🔔 [NotificationService] Subscribing to Firestore...");
        this.unsubscribe = firestore.collection('players').doc(userId).collection('notifications')
            .orderBy('timestamp', 'desc')
            .limit(50)
            .onSnapshot(snapshot => {
                const items = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                this.notifications = items;
                this.unreadCount = this.getMergedNotifications().filter(n => !n.read).length;

                console.log(`🔔 [NotificationService] Updated: ${this.unreadCount} unread`);

                // Iniciar observación de chats al cargar notificaciones (solo la primera vez)
                if (!this._chatObserverStarted) {
                    this._chatObserverStarted = true;
                    this.initChatObserver();
                }

                // NEW: Visual feedback for local/dev environment
                let isFirstLoad = !this.hasLoadedInitialBatch;

                if (snapshot.docChanges().length > 0) {
                    snapshot.docChanges().forEach(change => {
                        if (change.type === 'added') {
                            const data = change.doc.data() || {};
                            const changeItem = { id: change.doc.id, ...data };
                            if (this._isItemGloballyPurged(changeItem) || this._isItemUserDeleted(changeItem)) {
                                return;
                            }
                            const isRead = this._isItemUserRead(changeItem);

                            // Notificación en vivo para llegadas nuevas tras la carga inicial
                            if (!isRead && !isFirstLoad) {
                                console.log("📣 NEW NOTIFICATION RECEIVED:", data.title, data.body);
                                const targetUrl = data.data?.url || data.url || 'dashboard';
                                const notifType = data.type || data.data?.type || 'match';

                                // 1. Mostrar Toast in-app visual garantizado
                                this.showInAppToast(data.title, data.body, notifType, targetUrl);

                                // 2. Reproducir tono de aviso de pádel si el audio está disponible
                                if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                                    window.NotificationUi.playNotificationSound();
                                }

                                // 3. Emisión de notificación nativa / Web Push del navegador (solo si no viene marcada skipPush ni ya fue notificada por broadcast)
                                const bcId = data.data?.broadcastId || data.broadcastId || '';
                                let alreadyBcPushed = false;
                                if (bcId) {
                                    try { alreadyBcPushed = localStorage.getItem('sp_pushed_bc_' + bcId) === 'true'; } catch (_) {}
                                }
                                if (data.skipPush !== true && !alreadyBcPushed) {
                                    if (bcId) {
                                        try { localStorage.setItem('sp_pushed_bc_' + bcId, 'true'); } catch (_) {}
                                    }
                                    this.showNativeNotification(data.title, data.body, { ...data.data, id: change.doc.id, url: targetUrl });
                                }
                            }
                        }
                    });
                }

                this.hasLoadedInitialBatch = true;

                this.notifySubscribers();
                this.updateAppBadge(); // NEW: Actualizar badge del icono de la app
            }, error => {
                console.error("🔔 [NotificationService] Listener Error:", error);
            });
    }

    /**
     * Actualiza el badge (contador) en el icono de la app instalada (PWA)
     * Funciona en Android, iOS (PWA 16.4+) y Desktop
     */
    async updateAppBadge() {
        if ('setAppBadge' in navigator) {
            try {
                if (this.unreadCount > 0) {
                    await navigator.setAppBadge(this.unreadCount);
                    console.log(`🔢 [NotificationService] App Badge set to: ${this.unreadCount}`);
                } else {
                    await navigator.clearAppBadge();
                    console.log("VX [NotificationService] App Badge cleared");
                }
            } catch (e) {
                console.warn("⚠️ [NotificationService] Error setting app badge:", e);
            }
        }
    }

    /**
     * Procesa mensajes nuevos entrantes para chat general, eventos y directos,
     * integrándolos con el sistema de alertas in-app, sonido y badges de SomosPadel.
     */
    _processIncomingChatMessage({ chatId, chatTitle, chatType, changeDoc, currentUid, eventId = null, targetUrl = 'chat' }) {
        if (!changeDoc) return;
        const msg = (typeof changeDoc.data === 'function') ? changeDoc.data() : (changeDoc.data || changeDoc);
        if (!msg) return;

        // Ignorar mensajes enviados por el propio usuario actual
        if (msg.senderId && currentUid && msg.senderId === currentUid) {
            return;
        }

        // Timestamp del mensaje (soporta FieldValue / Date / Timestamp Firestore / Epoch)
        const msgTime = msg.timestamp
            ? (typeof msg.timestamp.toMillis === 'function'
                ? msg.timestamp.toMillis()
                : (msg.timestamp instanceof Date
                    ? msg.timestamp.getTime()
                    : (Number(msg.timestamp) || Date.now())))
            : Date.now();

        // Condición: timestamp posterior a this.serviceStartTime o dentro de los últimos 2 minutos
        const isAfterStart = msgTime >= (this.serviceStartTime - 5000); // 5s margen por discrepancia horaria
        const isWithinLast2Min = msgTime >= (Date.now() - 120000);
        if (!isAfterStart && !isWithinLast2Min) {
            return;
        }

        // Deduplicación por ID único para evitar entradas repetidas
        const docId = changeDoc.id || ('msg_' + msgTime);
        const chatNotifId = `chat_${chatId}_${docId}`;
        if (this.chatNotifications.some(n => n && n.id === chatNotifId)) {
            return;
        }

        // Formato del contenido y remitente
        const senderName = msg.senderName || 'Jugador';
        let previewText = msg.text || '';
        if (!previewText && msg.attachment) {
            previewText = (msg.attachmentType === 'audio') ? '🎤 Mensaje de voz' : '📷 Imagen adjunta';
        }

        let title = '';
        if (chatType === 'general' || chatId === 'general_somospadel') {
            title = `💬 Chat General SomosPadel`;
        } else if (chatType === 'direct') {
            title = `💬 Mensaje de ${senderName}`;
        } else {
            title = `🎾 ${chatTitle || 'Chat de Partido'}`;
        }

        const body = (chatType === 'direct') ? previewText : `${senderName}: ${previewText}`;

        // Agrega a this.chatNotifications con read: false (para que sume al badge y aparezca como alerta pendiente)
        const notifItem = {
            id: chatNotifId,
            title: title,
            body: body,
            timestamp: msg.timestamp || new Date(),
            read: false,
            icon: 'comment-dots',
            type: 'chat',
            category: 'chat',
            isChat: true,
            data: {
                chatId: chatId,
                eventId: eventId || null,
                chatType: chatType,
                senderId: msg.senderId || null,
                senderName: senderName,
                url: targetUrl || 'chat'
            }
        };

        this.chatNotifications.unshift(notifItem);
        if (this.chatNotifications.length > 50) {
            this.chatNotifications.pop();
        }

        // Emitir alerta interactiva (Toast, Sonido y Notificación Nativa) deduplicando si ya se alertó en 10s
        this._recentlyAlertedChats = this._recentlyAlertedChats || new Set();
        if (!this._recentlyAlertedChats.has(chatNotifId)) {
            this._recentlyAlertedChats.add(chatNotifId);
            setTimeout(() => {
                if (this._recentlyAlertedChats) this._recentlyAlertedChats.delete(chatNotifId);
            }, 10000);

            // 1. In-app Toast interactivo
            this.showInAppToast(title, body, 'chat', targetUrl || 'chat');

            // 2. Reproducir sonido si está disponible
            if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                try {
                    window.NotificationUi.playNotificationSound();
                } catch (_) {}
            }

            // 3. Notificación nativa Web Push / OS
            this.showNativeNotification(title, body, {
                id: chatNotifId,
                chatId: chatId,
                eventId: eventId,
                chatType: chatType,
                senderId: msg.senderId,
                senderName: senderName,
                url: targetUrl || 'chat'
            });
        }

        // 4. Notificar suscriptores y actualizar el badge de la app
        this.notifySubscribers();
        this.updateAppBadge();
    }

    /**
     * Observa los chats en tiempo real integrados con el sistema global de alertas de SomosPadel:
     * a) Eventos activos donde el usuario esté apuntado (o todos los eventos activos si es invitado/miembro)
     * b) Chat general ('chats/general_somospadel/messages')
     * c) Chats privados del usuario actual ('chats' con participants array-contains currentUser.uid y type === 'direct')
     */
    async initChatObserver() {
        const firestore = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
        if (!firestore) {
            let attempts = 0;
            const timer = setInterval(() => {
                attempts++;
                const fs = window.db || (window.firebase && typeof window.firebase.firestore === 'function' ? window.firebase.firestore() : null);
                if (fs || attempts > 40) {
                    clearInterval(timer);
                    if (fs) this.initChatObserver();
                }
            }, 250);
            return;
        }

        const currentUid = this.currentUserUid || (window.auth?.currentUser?.uid) || (window.Store?.getState('currentUser')?.uid) || null;

        // b) Chat General del Club ('chats/general_somospadel/messages')
        if (!this.chatUnsubscribes.has('general_somospadel')) {
            try {
                const unsubGeneral = firestore.collection('chats')
                    .doc('general_somospadel')
                    .collection('messages')
                    .orderBy('timestamp', 'desc')
                    .limit(5)
                    .onSnapshot(snap => {
                        snap.docChanges().forEach(change => {
                            if (change.type === 'added') {
                                this._processIncomingChatMessage({
                                    chatId: 'general_somospadel',
                                    chatTitle: 'Chat General SomosPadel',
                                    chatType: 'general',
                                    changeDoc: change.doc,
                                    currentUid: currentUid,
                                    targetUrl: 'chat'
                                });
                            }
                        });
                    }, err => {
                        console.warn("⚠️ [NotificationService] Error observando chat general:", err?.message);
                    });

                this.chatUnsubscribes.set('general_somospadel', unsubGeneral);
            } catch (errGen) {
                console.warn("⚠️ [NotificationService] Error suscribiendo a chat general:", errGen);
            }
        }

        // c) Chats Privados 1 a 1 del usuario actual ('chats' con participants array-contains currentUid y type === 'direct')
        if (currentUid && !this.chatUnsubscribes.has('direct_chats_listener')) {
            try {
                const attachDirectMessagesListener = (roomId, otherName) => {
                    if (this.chatUnsubscribes.has(roomId)) return;
                    const unsubRoom = firestore.collection('chats')
                        .doc(roomId)
                        .collection('messages')
                        .orderBy('timestamp', 'desc')
                        .limit(5)
                        .onSnapshot(msgSnap => {
                            msgSnap.docChanges().forEach(change => {
                                if (change.type === 'added') {
                                    this._processIncomingChatMessage({
                                        chatId: roomId,
                                        chatTitle: otherName,
                                        chatType: 'direct',
                                        changeDoc: change.doc,
                                        currentUid: currentUid,
                                        targetUrl: 'chat'
                                    });
                                }
                            });
                        }, err => {
                            console.warn(`⚠️ [NotificationService] Error escuchando mensajes directos en ${roomId}:`, err?.message);
                        });
                    this.chatUnsubscribes.set(roomId, unsubRoom);
                };

                const handleDirectRoomsSnap = (roomsSnap) => {
                    roomsSnap.docs.forEach(roomDoc => {
                        const rData = roomDoc.data() || {};
                        const rId = roomDoc.id;
                        let otherName = 'Chat Privado';
                        if (rData.participantDetails) {
                            const otherKey = Object.keys(rData.participantDetails).find(k => k !== currentUid);
                            if (otherKey && rData.participantDetails[otherKey]?.name) {
                                otherName = rData.participantDetails[otherKey].name;
                            }
                        }
                        attachDirectMessagesListener(rId, otherName);
                    });
                };

                const directQuery = firestore.collection('chats')
                    .where('type', '==', 'direct')
                    .where('participants', 'array-contains', currentUid);

                const unsubDirect = directQuery.onSnapshot(handleDirectRoomsSnap, fallbackErr => {
                    console.warn("⚠️ [NotificationService] Fallback index en chats directos:", fallbackErr?.message);
                    try {
                        const fallbackUnsub = firestore.collection('chats')
                            .where('participants', 'array-contains', currentUid)
                            .onSnapshot(fbSnap => {
                                const directDocs = fbSnap.docs.filter(d => (d.data() || {}).type === 'direct');
                                handleDirectRoomsSnap({ docs: directDocs });
                            }, fbErr => console.warn("⚠️ [NotificationService] Fallback direct chats query falló:", fbErr?.message));
                        this.chatUnsubscribes.set('direct_chats_listener', fallbackUnsub);
                    } catch (_) {}
                });

                this.chatUnsubscribes.set('direct_chats_listener', unsubDirect);
            } catch (errDirect) {
                console.warn("⚠️ [NotificationService] Excepción configurando chats directos:", errDirect);
            }
        }

        // a) Eventos activos donde el usuario esté apuntado (o todos los eventos activos si es invitado/miembro)
        try {
            if (window.AmericanaService && typeof window.AmericanaService.getAllActiveEvents === 'function') {
                let events = await window.AmericanaService.getAllActiveEvents();
                if (!events || events.length === 0) {
                    await new Promise(r => setTimeout(r, 1500));
                    events = await window.AmericanaService.getAllActiveEvents();
                }

                if (Array.isArray(events) && events.length > 0) {
                    const isUserInEvent = (evt) => {
                        if (!currentUid) return true;
                        const checkList = (list) => {
                            if (!Array.isArray(list)) return false;
                            return list.some(p => {
                                if (!p) return false;
                                if (typeof p === 'string') return p === currentUid;
                                return p.id === currentUid || p.uid === currentUid || p.playerId === currentUid;
                            });
                        };
                        return checkList(evt.players) || checkList(evt.registeredPlayers) || checkList(evt.participants) || checkList(evt.registeredPlayerIds);
                    };

                    let eventsToMonitor = events;
                    if (currentUid) {
                        const userEvents = events.filter(isUserInEvent);
                        if (userEvents.length > 0) {
                            eventsToMonitor = userEvents;
                        }
                    }

                    eventsToMonitor.forEach(evt => {
                        const cleanEventId = String(evt.id || '').replace(/^event_/, '');
                        const canonicalChatId = String(evt.id || '').startsWith('event_') ? String(evt.id) : `event_${cleanEventId}`;
                        const eventTitle = evt.name || evt.title || 'Chat de Partido';

                        if (!this.chatUnsubscribes.has(canonicalChatId)) {
                            try {
                                const unsubEvt = firestore.collection('chats')
                                    .doc(canonicalChatId)
                                    .collection('messages')
                                    .orderBy('timestamp', 'desc')
                                    .limit(5)
                                    .onSnapshot(snap => {
                                        snap.docChanges().forEach(change => {
                                            if (change.type === 'added') {
                                                this._processIncomingChatMessage({
                                                    chatId: canonicalChatId,
                                                    chatTitle: eventTitle,
                                                    chatType: 'event',
                                                    changeDoc: change.doc,
                                                    currentUid: currentUid,
                                                    eventId: cleanEventId,
                                                    targetUrl: 'chat'
                                                });
                                            }
                                        });
                                    }, errEvt => {
                                        console.warn(`⚠️ [NotificationService] Error observando chat evento ${canonicalChatId}:`, errEvt?.message);
                                    });

                                this.chatUnsubscribes.set(canonicalChatId, unsubEvt);
                            } catch (e) {
                                console.warn(`⚠️ [NotificationService] Excepción observando ${canonicalChatId}:`, e);
                            }
                        }
                    });
                }
            }
        } catch (errEvents) {
            console.warn("⚠️ [NotificationService] Error cargando eventos para chat:", errEvents);
        }
    }

    stopChatObserver() {
        const executed = new Set();
        this.chatUnsubscribes.forEach((unsub, key) => {
            try {
                if (typeof unsub === 'function' && !executed.has(unsub)) {
                    executed.add(unsub);
                    unsub();
                }
            } catch (e) {
                console.warn(`⚠️ [NotificationService] Error desuscribiendo listener de chat ${key}:`, e);
            }
        });
        this.chatUnsubscribes.clear();
        this.chatNotifications = [];
        this._chatObserverStarted = false;
        console.log("🛑 [NotificationService] Chat observers detenidos limpiamente.");
    }

    unsubscribeFirestore() {
        if (this.unsubscribe) {
            this.unsubscribe();
            this.unsubscribe = null;
        }
        this.notifications = [];
        this.unreadCount = 0;
        this.notifySubscribers();
    }

    /**
     * Obtiene o genera un identificador único persistente para este navegador/dispositivo
     */
    getDeviceId() {
        let deviceId = null;
        try {
            deviceId = localStorage.getItem('sp_device_id');
        } catch (e) {}

        if (!deviceId) {
            deviceId = 'dev_' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9)));
            try {
                localStorage.setItem('sp_device_id', deviceId);
            } catch (e) {
                console.warn("⚠️ [NotificationService] No se pudo guardar sp_device_id en localStorage:", e);
            }
        }
        return deviceId;
    }

    /**
     * Detecta la plataforma del dispositivo actual ('ios', 'android', 'desktop')
     */
    getDevicePlatform() {
        const ua = navigator.userAgent || '';
        if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
            return 'ios';
        }
        if (/android/i.test(ua)) {
            return 'android';
        }
        return 'desktop';
    }

    /**
     * Convierte una clave VAPID Base64 URL-safe a Uint8Array (estándar W3C Push API)
     */
    _urlB64ToUint8Array(base64String) {
        if (!base64String || typeof base64String !== 'string') return new Uint8Array(0);
        const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');
        const rawData = (typeof window !== 'undefined' && window.atob) ? window.atob(base64) : Buffer.from(base64, 'base64').toString('binary');
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    /**
     * Solicita permiso para Push Notifications.
     * IMPORTANTE: El permiso nativo del navegador se solicita SIEMPRE con soporte Promise y callback,
     * independientemente de si FCM/messaging está disponible.
     * El token FCM es opcional y su fallo no impide marcar el permiso como activo.
     */
    async requestPushPermission() {
        // DETECCIÓN ESPECÍFICA PARA IPHONE (iOS) sin modo standalone
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

        if (isIOS && !isStandalone) {
            if (window.PremiumModal) {
                window.PremiumModal.alert({
                    title: "📲 INSTALAR EN IPHONE",
                    message: "Para recibir avisos en tu iPhone, añade esta App a tu pantalla de inicio:<br><br>1. Pulsa el botón <strong>'Compartir'</strong> (cuadrado con flecha)<br>2. Selecciona <strong>'Añadir a pantalla de inicio'</strong>",
                    type: 'info'
                });
            }
            return false;
        }

        if (!('Notification' in window)) {
            console.warn("⚠️ API de Notificaciones no soportada en este entorno.");
            return false;
        }

        try {
            console.log("🔔 Solicitando permiso nativo de notificaciones...");

            // PASO 1: Petición de permiso nativo con soporte dual Promise y callback para navegadores móviles
            let permission = null;
            try {
                const req = Notification.requestPermission();
                if (req && typeof req.then === 'function') {
                    permission = await req;
                } else {
                    permission = await new Promise(resolve => Notification.requestPermission(resolve));
                }
            } catch (permErr) {
                console.warn("⚠️ Fallback por callback en requestPermission:", permErr);
                permission = await new Promise(resolve => Notification.requestPermission(resolve));
            }

            if (permission !== 'granted') {
                const isDenied = permission === 'denied';
                console.log(`🚫 Permiso no concedido por el usuario (${permission}).`);

                try {
                    localStorage.setItem('somospadel_push_enabled', 'false');
                } catch (_) {}

                await this.savePushSubscriptionStatus(false);

                window.dispatchEvent(new CustomEvent('sp_push_permission_changed', {
                    detail: { granted: false, denied: isDenied }
                }));

                if (isDenied && window.PremiumModal) {
                    window.PremiumModal.alert({
                        title: "AVISO BLOQUEADO",
                        message: "Has denegado las notificaciones. No podrás recibir avisos de nuevos partidos o plazas libres en tiempo real.",
                        type: 'warning'
                    });
                }

                return false;
            }

            // PASO 2: Permiso concedido - ACTIVACIÓN INSTANTÁNEA (0ms)
            console.log("✅ Permiso concedido por el navegador.");

            // 1. Guardar de forma síncrona e inmediata en localStorage
            try {
                localStorage.setItem('somospadel_push_enabled', 'true');
            } catch (_) {}

            // 2. Emitir evento global DE INMEDIATO para actualizar la UI en 0ms
            window.dispatchEvent(new CustomEvent('sp_push_permission_changed', {
                detail: { granted: true }
            }));

            // 3. Disparar notificación push de bienvenida real al dispositivo
            this.sendWelcomeNotification().catch(err => {
                console.warn("⚠️ Error en notificación de bienvenida:", err);
            });

            // 4. Tareas en segundo plano (Firestore, Web Push nativo y FCM) sin bloquear al usuario
            (async () => {
                try {
                    // Persistir en Firestore en perfil del usuario y subcolección devices
                    await this.savePushSubscriptionStatus(true);

                    let swReg = null;
                    if ('serviceWorker' in navigator) {
                        try { swReg = await navigator.serviceWorker.ready; } catch (_) {}
                    }

                    const VAPID_KEY = "BCQ_YjYrpwremCwo-xQhtP1x5TDi39LWQ2fuwnBAcyjxN3bJTD8WtXNYsFM7IDxHd3hzEPn2z7JRsLdT0l2L87E";
                    let nativePushSub = null;

                    // A. Suscripción nativa Web Push mediante W3C PushManager (funciona aunque FCM falle)
                    if (swReg && swReg.pushManager && VAPID_KEY && !VAPID_KEY.includes('placeholder')) {
                        try {
                            const convertedKey = this._urlB64ToUint8Array(VAPID_KEY);
                            nativePushSub = await swReg.pushManager.getSubscription();
                            if (!nativePushSub) {
                                nativePushSub = await swReg.pushManager.subscribe({
                                    userVisibleOnly: true,
                                    applicationServerKey: convertedKey
                                });
                            }
                            console.log("📡 [PushManager] Suscripción nativa Web Push OK:", nativePushSub.endpoint);
                        } catch (subErr) {
                            console.warn("⚠️ [PushManager] Aviso en suscripción nativa:", subErr);
                        }
                    }

                    // B. Registro de Token FCM si Firebase Messaging está activo
                    let currentFcmToken = null;
                    if (window.messaging) {
                        try {
                            const tokenOptions = {};
                            if (VAPID_KEY && !VAPID_KEY.includes('placeholder')) {
                                tokenOptions.vapidKey = VAPID_KEY;
                            }
                            if (swReg) {
                                tokenOptions.serviceWorkerRegistration = swReg;
                            }
                            currentFcmToken = await window.messaging.getToken(tokenOptions);
                            if (currentFcmToken) {
                                this.token = currentFcmToken;
                                console.log("🔑 FCM Token Registrado:", currentFcmToken);
                            }
                        } catch (fcmErr) {
                            console.warn("⚠️ [FCM] Aviso obteniendo token FCM:", fcmErr.message || fcmErr);
                        }
                    }

                    // C. Guardar en el perfil del jugador en Firestore (token FCM estricto + pushSubscription nativa)
                    if (currentFcmToken || nativePushSub) {
                        await this.saveTokenToProfile(currentFcmToken, nativePushSub);
                    }
                } catch (bgErr) {
                    console.warn("⚠️ Sincronización push en segundo plano:", bgErr.message || bgErr);
                }
            })();

            return true;

        } catch (e) {
            console.error("🚨 Error en el flujo de permisos:", e);
            const isGranted = typeof Notification !== 'undefined' && Notification.permission === 'granted';
            if (isGranted) {
                try { localStorage.setItem('somospadel_push_enabled', 'true'); } catch (_) {}
                window.dispatchEvent(new CustomEvent('sp_push_permission_changed', { detail: { granted: true } }));
                this.savePushSubscriptionStatus(true).catch(() => {});
            }
            return isGranted;
        }
    }

    /**
     * Persiste el estado de suscripción de notificaciones push tanto en localStorage
     * como en Firestore (perfil del jugador y subcolección de devices).
     * @param {boolean} granted
     */
    async savePushSubscriptionStatus(granted) {
        try {
            localStorage.setItem('somospadel_push_enabled', granted ? 'true' : 'false');
        } catch (storageErr) {
            console.warn("⚠️ [NotificationService] Error guardando estado push en localStorage:", storageErr);
        }

        const uid = this.currentUserUid || (window.auth && window.auth.currentUser?.uid) || (window.Store ? window.Store.getState('currentUser')?.uid : null);
        if (!uid || !window.db) {
            console.log("ℹ️ [NotificationService] savePushSubscriptionStatus: Usuario no autenticado o Firestore no inicializado.");
            return;
        }

        const deviceId = this.getDeviceId();
        const platform = this.getDevicePlatform();
        const nowIso = new Date().toISOString();
        const permStatus = granted ? 'granted' : (typeof Notification !== 'undefined' ? Notification.permission : 'denied');
        const serverTs = (typeof firebase !== 'undefined' && firebase?.firestore?.FieldValue?.serverTimestamp)
            ? firebase.firestore.FieldValue.serverTimestamp()
            : ((window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue)
                ? window.firebase.firestore.FieldValue.serverTimestamp()
                : nowIso);

        try {
            // 1. Guardar en perfil del usuario
            const profileData = {
                push_notifications_enabled: !!granted,
                push_permission: permStatus,
                push_platform: platform,
                push_updated_at: serverTs,
                last_push_status_update: nowIso
            };
            if (granted) {
                profileData.last_push_enabled_at = nowIso;
            } else {
                profileData.last_push_disabled_at = nowIso;
            }

            await window.db.collection('players').doc(uid).set(profileData, { merge: true });

            // 2. Guardar en subcolección de devices
            const deviceData = {
                deviceId: deviceId,
                platform: platform,
                push_enabled: !!granted,
                push_permission: permStatus,
                userAgent: navigator.userAgent || '',
                updated_at: serverTs,
                last_active: nowIso
            };

            await window.db.collection('players').doc(uid)
                .collection('devices').doc(deviceId)
                .set(deviceData, { merge: true });

            console.log(`📡 [NotificationService] Estado push persistido en Firestore: granted=${granted} [${platform} / ${deviceId}]`);
        } catch (dbErr) {
            console.error("❌ [NotificationService] Error guardando estado push en Firestore:", dbErr);
        }
    }

    /**
     * Envía una notificación nativa real de prueba/bienvenida al dispositivo
     * @param {ServiceWorkerRegistration} [swReg]
     */
    async sendWelcomeNotification(swReg = null) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;

        try {
            let registration = swReg;
            if (!registration && 'serviceWorker' in navigator) {
                try {
                    registration = await navigator.serviceWorker.ready;
                } catch (swErr) {
                    console.warn("⚠️ [NotificationService] ServiceWorker no listo para bienvenida:", swErr);
                }
            }

            const title = '🎾 ¡Alertas Push Activadas!';
            const options = {
                body: 'Ya tienes activados los avisos en tiempo real para partidos, plazas libres y chat.',
                icon: 'img/logo_somospadel.png',
                badge: 'img/badge_somospadel.png',
                color: '#CCFF00',
                data: { url: './', type: 'welcome' },
                vibrate: [200, 100, 200],
                tag: 'somospadel-welcome',
                renotify: true
            };

            if (registration && typeof registration.showNotification === 'function') {
                await registration.showNotification(title, options);
                console.log("🔔 [NotificationService] Notificación de bienvenida enviada vía Service Worker");
            } else {
                new Notification(title, options);
                console.log("🔔 [NotificationService] Notificación de bienvenida enviada vía Window Notification");
            }

            // Registrar inmediatamente en la bandeja interna in-app
            this.recordInboundNotification({
                id: 'sys_welcome_' + Date.now(),
                title: title,
                body: options.body,
                timestamp: new Date().toISOString(),
                icon: 'bell',
                type: 'welcome',
                category: 'broadcast',
                read: false,
                data: { url: './', type: 'welcome' }
            });
        } catch (err) {
            console.warn("⚠️ [NotificationService] No se pudo lanzar la notificación de bienvenida:", err);
        }
    }

    /**
     * Sincroniza automáticamente el estado de permisos y suscripción al iniciar la app.
     */
    async checkPermissionStatus() {
        if (!('Notification' in window)) return;

        const currentPerm = Notification.permission;
        console.log(`🔔 [NotificationService] checkPermissionStatus: permiso actual = ${currentPerm}`);

        if (currentPerm === 'granted') {
            try {
                localStorage.setItem('somospadel_push_enabled', 'true');
            } catch (_) {}

            await this.savePushSubscriptionStatus(true);

            // Intentar sincronizar token FCM si messaging está activo
            if (window.messaging) {
                try {
                    let swRegistration = undefined;
                    if ('serviceWorker' in navigator) {
                        try {
                            swRegistration = await navigator.serviceWorker.ready;
                        } catch (swErr) {
                            // Fallback silencioso
                        }
                    }

                    const VAPID_KEY = "BCQ_YjYrpwremCwo-xQhtP1x5TDi39LWQ2fuwnBAcyjxN3bJTD8WtXNYsFM7IDxHd3hzEPn2z7JRsLdT0l2L87E";
                    const tokenOptions = {};
                    if (VAPID_KEY && !VAPID_KEY.includes('placeholder')) {
                        tokenOptions.vapidKey = VAPID_KEY;
                    }
                    if (swRegistration) {
                        tokenOptions.serviceWorkerRegistration = swRegistration;
                    }

                    const token = await window.messaging.getToken(tokenOptions);
                    if (token) {
                        this.token = token;
                        await this.saveTokenToProfile(token);
                    }
                } catch (e) {
                    console.warn("⚠️ [NotificationService] Error al sincronizar token existente al inicio:", e);
                }
            }

            window.dispatchEvent(new CustomEvent('sp_push_permission_changed', {
                detail: { granted: true }
            }));
        } else if (currentPerm === 'denied') {
            try {
                localStorage.setItem('somospadel_push_enabled', 'false');
            } catch (_) {}

            await this.savePushSubscriptionStatus(false);

            window.dispatchEvent(new CustomEvent('sp_push_permission_changed', {
                detail: { granted: false, denied: true }
            }));
        } else {
            // 'default' (sin decidir aún)
            try {
                const wasEnabled = localStorage.getItem('somospadel_push_enabled') === 'true';
                if (wasEnabled) {
                    localStorage.setItem('somospadel_push_enabled', 'false');
                }
            } catch (_) {}

            window.dispatchEvent(new CustomEvent('sp_push_permission_changed', {
                detail: { granted: false, denied: false }
            }));
        }
    }

    /**
     * Sincroniza el token del dispositivo (alias explícito)
     */
    async syncDeviceToken(token) {
        return this.saveTokenToProfile(token);
    }

    /**
     * Registra o actualiza el dispositivo en la subcolección players/{userId}/devices/{deviceId}
     * y mantiene fcm_token en el perfil del jugador para compatibilidad.
     */
    async saveTokenToProfile(token, pushSubscription = null) {
        if (!token && !pushSubscription) return;

        const uid = this.currentUserUid || (window.auth && window.auth.currentUser?.uid) || (window.Store ? window.Store.getState('currentUser')?.uid : null);
        if (!uid || !window.db) {
            console.warn("⚠️ [NotificationService] No se puede guardar token: Usuario no autenticado o Firestore no inicializado.");
            return;
        }

        const deviceId = this.getDeviceId();
        const platform = this.getDevicePlatform();
        const nowIso = new Date().toISOString();
        const serverTs = (typeof firebase !== 'undefined' && firebase?.firestore?.FieldValue?.serverTimestamp)
            ? firebase.firestore.FieldValue.serverTimestamp()
            : ((window.firebase && window.firebase.firestore && window.firebase.firestore.FieldValue)
                ? window.firebase.firestore.FieldValue.serverTimestamp()
                : nowIso);

        const subJson = pushSubscription ? (typeof pushSubscription.toJSON === 'function' ? pushSubscription.toJSON() : pushSubscription) : null;
        const isRealToken = Boolean(token && typeof token === 'string' && !token.startsWith('http://') && !token.startsWith('https://') && token.trim().length > 10);
        const finalToken = isRealToken ? token.trim() : '';

        try {
            // 1. Registrar en subcolección multi-dispositivo players/{userId}/devices/{deviceId}
            const deviceData = {
                deviceId: deviceId,
                platform: platform,
                push_enabled: true,
                push_permission: 'granted',
                userAgent: navigator.userAgent || '',
                updated_at: serverTs,
                last_active: nowIso
            };
            if (finalToken) {
                deviceData.token = finalToken;
            }
            if (subJson) {
                deviceData.subscription = subJson;
                deviceData.endpoint = subJson.endpoint || '';
            }

            await window.db.collection('players').doc(uid)
                .collection('devices').doc(deviceId).set(deviceData, { merge: true });

            // 2. Actualizar campo de compatibilidad en documento raíz de jugador
            const rootUpdate = {
                push_notifications_enabled: true,
                push_permission: 'granted',
                last_token_update: nowIso,
                last_platform: platform
            };
            // Compatibilidad legacy: fcm_token: token
            if (finalToken) {
                rootUpdate.fcm_token = finalToken;
            }
            if (subJson) {
                rootUpdate.push_subscription = subJson;
            }

            await window.db.collection('players').doc(uid).set(rootUpdate, { merge: true });

            console.log(`📱 [NotificationService] Dispositivo registrado con éxito [${platform} / ${deviceId}]`);
        } catch (err) {
            console.error("❌ [NotificationService] Error registrando dispositivo en Firestore:", err);
        }
    }

    /**
     * Marca una notificación como leída
     */
    async markAsRead(notificationId) {
        if (!notificationId) return;

        // 1. Registrar siempre en localStorage para persistencia garantizada
        try {
            localStorage.setItem('sp_read_notif_' + notificationId, 'true');
        } catch (_) {}

        if (notificationId === 'system_radar_clima_relocated') {
            try { localStorage.setItem('sp_radar_relocated_notif_read', 'true'); } catch (_) {}
        }

        if (String(notificationId).startsWith('evt_')) {
            try { localStorage.setItem('sp_evt_read_' + notificationId, 'true'); } catch (_) {}
        }

        // Buscar datos en memoria para asociar broadcastId o eventId
        const allItems = [
            ...(this.notifications || []),
            ...(this.eventNotifications || []),
            ...(this.chatNotifications || []),
            ...this._getCancelledEventsLog()
        ];
        const targetItem = allItems.find(n => n && (n.id === notificationId || n.data?.broadcastId === notificationId));
        if (targetItem?.data?.broadcastId) {
            try { localStorage.setItem('sp_read_notif_' + targetItem.data.broadcastId, 'true'); } catch (_) {}
        }

        // Marcar en memoria
        if (targetItem) {
            targetItem.read = true;
        }
        const notifMem = (this.notifications || []).find(n => n && n.id === notificationId);
        if (notifMem) notifMem.read = true;
        const evtMem = (this.eventNotifications || []).find(n => n && n.id === notificationId);
        if (evtMem) evtMem.read = true;
        const chatMem = (this.chatNotifications || []).find(n => n && n.id === notificationId);
        if (chatMem) chatMem.read = true;

        this.clearNativeNotification(notificationId);

        // Recalcular contador y notificar
        this.unreadCount = this.getMergedNotifications().filter(n => !n.read).length;
        this.updateAppBadge();
        this.notifySubscribers();

        // Si es de Firestore, actualizar en background
        const uid = this.currentUserUid || (window.auth && window.auth.currentUser?.uid) || (window.Store && window.Store.getState('currentUser')?.uid);
        if (uid && window.db && !String(notificationId).startsWith('evt_') && !String(notificationId).startsWith('chat_') && notificationId !== 'system_radar_clima_relocated') {
            try {
                await window.db.collection('players').doc(uid)
                    .collection('notifications').doc(notificationId)
                    .update({ read: true });
            } catch (e) {
                console.warn("⚠️ [NotificationService] Error actualizando read en Firestore:", e?.message);
            }
        }
    }

    async deleteNotification(notificationId) {
        console.log("🗑️ [NotificationService] Deleting notification:", notificationId);

        if (!notificationId) return;

        // 1. Lápida de borrado permanente en localStorage SIEMPRE
        try {
            localStorage.setItem('sp_deleted_notif_' + notificationId, 'true');
            localStorage.setItem('sp_read_notif_' + notificationId, 'true');
        } catch (_) {}

        if (notificationId === 'system_radar_clima_relocated') {
            try {
                localStorage.setItem('sp_radar_relocated_notif_read', 'true');
                localStorage.setItem('sp_radar_relocated_notif_deleted', 'true');
            } catch (_) {}
        }

        if (String(notificationId).startsWith('evt_')) {
            try {
                localStorage.setItem('sp_evt_deleted_' + notificationId, 'true');
                localStorage.setItem('sp_evt_read_' + notificationId, 'true');
            } catch (_) {}
        }

        // 2. Extraer metadatos para lápida profunda (broadcastId, eventId, firma de texto)
        const allItems = [
            ...(this.notifications || []),
            ...(this.eventNotifications || []),
            ...(this.chatNotifications || []),
            ...this._getCancelledEventsLog()
        ];
        const targetItem = allItems.find(n => n && (n.id === notificationId || n.data?.broadcastId === notificationId || n.data?.eventId === notificationId));

        if (targetItem) {
            const bId = targetItem.data?.broadcastId || targetItem.broadcastId;
            if (bId) {
                try {
                    localStorage.setItem('sp_deleted_notif_' + bId, 'true');
                    localStorage.setItem('sp_read_notif_' + bId, 'true');
                } catch (_) {}
            }
            const eId = targetItem.data?.eventId || targetItem.eventId;
            if (eId) {
                try {
                    localStorage.setItem('sp_deleted_notif_' + eId, 'true');
                    localStorage.setItem('sp_evt_deleted_' + eId, 'true');
                    localStorage.setItem('sp_read_notif_' + eId, 'true');
                } catch (_) {}
            }
            const t = String(targetItem.title || targetItem.name || '').trim();
            const b = String(targetItem.body || targetItem.text || targetItem.message || '').trim();
            if (t || b) {
                try {
                    localStorage.setItem(`sp_deleted_sig_${t}|${b}`, 'true');
                } catch (_) {}
            }
        }

        // 3. Si está en sp_cancelled_events_log, retirarlo del array
        try {
            const log = this._getCancelledEventsLog();
            const updated = log.filter(item => {
                if (!item) return false;
                if (item.id === notificationId) return false;
                if (targetItem && targetItem.id === item.id) return false;
                const itEvtId = item.data?.eventId || item.eventId;
                if (itEvtId && (itEvtId === notificationId || (targetItem && (targetItem.data?.eventId || targetItem.eventId) === itEvtId))) return false;
                return true;
            });
            localStorage.setItem('sp_cancelled_events_log', JSON.stringify(updated));
        } catch (_) {}

        // 4. Limpieza en memoria inmediata
        this.notifications = (this.notifications || []).filter(n => n && n.id !== notificationId && (!targetItem || n.id !== targetItem.id));
        this.eventNotifications = (this.eventNotifications || []).filter(n => n && n.id !== notificationId && (!targetItem || n.id !== targetItem.id));
        this.chatNotifications = (this.chatNotifications || []).filter(n => n && n.id !== notificationId && (!targetItem || n.id !== targetItem.id));

        // 5. Cerrar notificación nativa
        this.clearNativeNotification(notificationId);

        // 6. Recalcular contador y notificar subscribers INMEDIATAMENTE
        this.unreadCount = this.getMergedNotifications().filter(n => !n.read).length;
        this.updateAppBadge();
        this.notifySubscribers();

        // 7. Borrado en Firestore si aplica (background sin bloquear ni revertir local)
        const uid = this.currentUserUid || (window.auth && window.auth.currentUser?.uid) || (window.Store && window.Store.getState('currentUser')?.uid);
        if (uid && window.db && !String(notificationId).startsWith('evt_') && !String(notificationId).startsWith('chat_') && notificationId !== 'system_radar_clima_relocated') {
            try {
                console.log(`📡 [NotificationService] Deleting from: players/${uid}/notifications/${notificationId}`);
                await window.db.collection('players').doc(uid)
                    .collection('notifications').doc(notificationId)
                    .delete();
                console.log("✅ [NotificationService] Firestore delete success");
            } catch (e) {
                console.warn("⚠️ [NotificationService] Firestore delete failed/offline, local tombstone preserved:", e?.message);
            }
        }
    }

    async deleteAllMyNotifications(skipConfirm = false) {
        const uid = this.currentUserUid || (window.auth && window.auth.currentUser?.uid) || (window.Store && window.Store.getState('currentUser')?.uid);

        if (!skipConfirm && !confirm("¿Seguro que quieres borrar todas tus notificaciones?")) return;

        // 1. Registrar marca temporal del vaciado para no ocultar notificaciones futuras
        const nowTs = Date.now();
        try {
            localStorage.setItem('sp_user_purged_all_ts', String(nowTs));
            localStorage.removeItem('sp_inbound_push_history');
        } catch (_) {}

        // Limpiar almacén IndexedDB de notificaciones recibidas
        this._clearInboundPushesFromIDB();

        // 1.b. Obtener todas las notificaciones actuales y marcar lápida de borrado local permanente
        try {
            const allItems = this.getMergedNotifications();
            allItems.forEach(n => {
                if (!n || !n.id) return;
                try {
                    localStorage.setItem('sp_deleted_notif_' + n.id, 'true');
                    localStorage.setItem('sp_read_notif_' + n.id, 'true');
                    if (String(n.id).startsWith('evt_')) {
                        localStorage.setItem('sp_evt_deleted_' + n.id, 'true');
                        localStorage.setItem('sp_evt_read_' + n.id, 'true');
                    }
                    if (n.data?.broadcastId) {
                        localStorage.setItem('sp_deleted_notif_' + n.data.broadcastId, 'true');
                        localStorage.setItem('sp_read_notif_' + n.data.broadcastId, 'true');
                    }
                    const t = String(n.title || n.name || '').trim();
                    const b = String(n.body || n.text || n.message || '').trim();
                    if (t || b) {
                        localStorage.setItem(`sp_deleted_sig_${t}|${b}`, 'true');
                    }
                } catch (_) {}
            });
        } catch (_) {}

        // 2. Limpiar radar y logs de cancelaciones
        try {
            localStorage.setItem('sp_radar_relocated_notif_read', 'true');
            localStorage.setItem('sp_radar_relocated_notif_deleted', 'true');
            localStorage.removeItem('sp_cancelled_events_log');
        } catch (_) {}

        // 3. Limpieza en memoria inmediata
        this.notifications = [];
        this.inboundNotifications = [];
        this.broadcastNotifications = [];
        this.eventNotifications = [];
        this.chatNotifications = [];
        this.unreadCount = 0;
        this.clearAllNativeNotifications();
        this.updateAppBadge();
        this.notifySubscribers();

        if (!uid || !window.db) return;

        try {
            const snapshot = await window.db.collection('players').doc(uid).collection('notifications').get();
            if (snapshot.empty) return;

            const batch = window.db.batch();
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();

            console.log("🧹 [NotificationService] User notifications cleared in Firestore");
        } catch (e) {
            console.error("Error clearing notifications:", e);
        }
    }

    async markAllAsRead() {
        try { localStorage.setItem('sp_radar_relocated_notif_read', 'true'); } catch (_) {}

        // 1. Registrar lectura persistente para todos los items
        const allItems = this.getMergedNotifications();
        allItems.forEach(n => {
            if (!n || !n.id) return;
            n.read = true;
            try {
                localStorage.setItem('sp_read_notif_' + n.id, 'true');
                if (String(n.id).startsWith('evt_')) {
                    localStorage.setItem('sp_evt_read_' + n.id, 'true');
                }
                if (n.data?.broadcastId) {
                    localStorage.setItem('sp_read_notif_' + n.data.broadcastId, 'true');
                }
            } catch (_) {}
        });

        if (Array.isArray(this.notifications)) {
            this.notifications.forEach(n => { if (n) n.read = true; });
        }
        if (Array.isArray(this.eventNotifications)) {
            this.eventNotifications.forEach(n => { if (n) n.read = true; });
        }
        if (Array.isArray(this.chatNotifications)) {
            this.chatNotifications.forEach(n => { if (n) n.read = true; });
        }

        this.unreadCount = 0;
        this.clearAllNativeNotifications();
        this.updateAppBadge();
        this.notifySubscribers();

        // 2. En Firestore si existe sesión
        const uid = this.currentUserUid || (window.auth && window.auth.currentUser?.uid) || (window.Store && window.Store.getState('currentUser')?.uid);
        if (uid && window.db) {
            try {
                const unreadFirestore = (this.notifications || []).filter(n => n && !n.read);
                if (unreadFirestore.length > 0) {
                    const batch = window.db.batch();
                    unreadFirestore.forEach(n => {
                        const ref = window.db.collection('players').doc(uid).collection('notifications').doc(n.id);
                        batch.update(ref, { read: true });
                    });
                    await batch.commit();
                }
            } catch (e) {
                console.warn("⚠️ [NotificationService] Error marcando todo leído en Firestore:", e?.message);
            }
        }
    }

    /**
     * Envía una notificación a un usuario (Admin triggered)
     * Soporta: 
     * - Posicional: (uid, title, body, metadata)
     * - Objeto: (uid, { title, body, icon, data, ... })
     */
    async sendNotificationToUser(targetUserId, titleOrConfig, body, metadata = {}) {
        let finalTitle = titleOrConfig;
        let finalBody = body;
        let finalData = metadata;
        let finalIcon = 'bell';

        // Detectar si el segundo argumento es un objeto de configuración
        if (typeof titleOrConfig === 'object' && titleOrConfig !== null) {
            finalTitle = titleOrConfig.title;
            finalBody = titleOrConfig.body;
            finalData = titleOrConfig.data || titleOrConfig.metadata || {};
            finalIcon = titleOrConfig.icon || 'bell';
        }

        try {
            await window.db.collection('players').doc(targetUserId).collection('notifications').add({
                title: finalTitle,
                body: finalBody,
                read: false,
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                data: finalData,
                icon: finalIcon
            });

            // Si el usuario destino es el actual, forzamos un toast visual (In-App Feedback)
            const currentUser = window.Store ? window.Store.getState('currentUser') : null;
            if (currentUser && currentUser.uid === targetUserId) {
                this.showInAppToast(finalTitle, finalBody);
            }
        } catch (e) {
            console.error("Error sending notification to user", targetUserId, e);
        }
    }

    /**
     * MÉTODO DE SUPERADMIN: Borra TODAS las notificaciones de la comunidad entera.
     * Útil para limpiar el historial global de ruidos antiguos.
     */
    async clearAllCommunityNotifications() {
        const currentUser = window.auth.currentUser || (window.Store ? window.Store.getState('currentUser') : null);
        if (!currentUser || currentUser.role !== 'admin') {
            throw new Error("Acceso denegado: Se requieren permisos de Super Admin.");
        }

        try {
            console.log("🧹 [NotificationService] Inicianodo limpieza global...");
            const playersSnap = await window.db.collection('players').get();

            const promises = playersSnap.docs.map(async (playerDoc) => {
                const notifsSnap = await playerDoc.ref.collection('notifications').get();
                if (notifsSnap.empty) return;

                const batch = window.db.batch();
                notifsSnap.docs.forEach(nDoc => batch.delete(nDoc.ref));
                return batch.commit();
            });

            await Promise.all(promises);
            console.log("✅ [NotificationService] Comunidad limpia.");

            // Refrescar UI localmente
            this.notifications = [];
            this.unreadCount = 0;
            this.notifySubscribers();

            return true;
        } catch (e) {
            console.error("Error en limpieza global:", e);
            throw e;
        }
    }

    /**
     * Limpia una notificación específica de la bandeja de entrada del Sistema Operativo
     */
    async clearNativeNotification(id) {
        if (!('serviceWorker' in navigator)) return;
        try {
            const reg = await navigator.serviceWorker.ready;
            const notifications = await reg.getNotifications();
            notifications.forEach(n => {
                // Si guardamos el ID en data, podemos compararlo.
                // Si no, al menos intentamos cerrar la que coincida por tag o contenido
                if (n.data && n.data.id === id) {
                    n.close();
                }
            });
        } catch (e) {
            console.warn("⚠️ No se pudo limpiar la notificación nativa:", e);
        }
    }

    /**
     * Limpia todas las notificaciones de esta app de la bandeja del móvil
     */
    async clearAllNativeNotifications() {
        if (!('serviceWorker' in navigator)) return;
        try {
            const reg = await navigator.serviceWorker.ready;
            const notifications = await reg.getNotifications();
            notifications.forEach(n => n.close());
            console.log("🧹 Bandeja de entrada nativa limpia.");
        } catch (e) {
            console.warn("⚠️ Error limpiando bandeja nativa:", e);
        }
    }

    /**
     * Muestra una notificación nativa del navegador si hay permiso.
     * Útil cuando el usuario tiene la app abierta.
     */
    showNativeNotification(title, body, data = {}) {
        if (!('Notification' in window)) return;

        if (Notification.permission === 'granted') {
            const options = {
                body: body,
                icon: 'img/logo_somospadel.png',
                badge: 'img/badge_somospadel.png',
                color: '#CCFF00',
                data: data,
                vibrate: [200, 100, 200],
                tag: data.id || 'somospadel-notification', // TAG único por ID para poder borrarla específicamente
                renotify: true
            };

            // Si el SW está listo, usamos el registro del SW para mostrarla
            if (navigator.serviceWorker && navigator.serviceWorker.controller) {
                navigator.serviceWorker.ready.then(registration => {
                    registration.showNotification(title, options);
                });
            } else {
                // Fallback a notificación estándar
                new Notification(title, options);
            }
        }
    }

    /**
     * Alias for showInAppToast to allow cleaner calls like showToast(msg, type)
     */
    showToast(msg, type = 'info') {
        this.showInAppToast(msg, type);
    }

    /**
     * Muestra un aviso visual interactivo dentro de la app con sistema de apilado (Stacking) Premium,
     * sonido opcional, cuerpo de mensaje y navegación directa al pulsar.
     */
    showInAppToast(title, body, type = 'info', actionUrl = null) {
        // 1. Asegurar contenedor de Toasts
        let container = document.getElementById('toast-stack-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-stack-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = 'premium-toast';

        // Icono y etiqueta según tipo
        let iconHtml = '<i class="fas fa-bell"></i>';
        let labelText = 'AVISO RECIENTE';
        if (type === 'match' || type === 'americana') {
            iconHtml = '<i class="fas fa-trophy"></i>';
            labelText = '🎾 AMERICANA';
        } else if (type === 'entreno') {
            iconHtml = '<i class="fas fa-dumbbell"></i>';
            labelText = '🎾 ENTRENO';
        } else if (type === 'broadcast') {
            iconHtml = '<i class="fas fa-bullhorn"></i>';
            labelText = '📢 COMUNICADO CLUB';
        } else if (type === 'chat') {
            iconHtml = '<i class="fas fa-comment-dots"></i>';
            labelText = '💬 CHAT';
        } else if (type === 'news') {
            iconHtml = '<i class="fas fa-newspaper"></i>';
            labelText = '📰 DIARIO SOMOSPADEL';
        } else if (type === 'success') {
            iconHtml = '<i class="fas fa-check-circle"></i>';
            labelText = 'SISTEMA';
        }

        const safeTitle = (title || 'Aviso SomosPadel').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeBody = body ? (body.length > 120 ? body.substring(0, 117) + '...' : body).replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';

        toast.innerHTML = `
            <div class="toast-icon">
                ${iconHtml}
            </div>
            <div class="toast-content">
                <div class="toast-label">${labelText}</div>
                <div class="toast-title">${safeTitle}</div>
                ${safeBody ? `<div class="toast-body">${safeBody}</div>` : ''}
            </div>
            <button class="toast-close" type="button" aria-label="Cerrar">
                <i class="fas fa-times"></i>
            </button>
        `;

        let isRemoved = false;
        const removeToast = () => {
            if (isRemoved) return;
            isRemoved = true;
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-20px) scale(0.95)';
            setTimeout(() => {
                toast.remove();
                if (container.children.length === 0) container.remove();
            }, 300);
        };

        // Interacción al hacer clic en el toast
        const handleToastClick = (e) => {
            if (e && e.target && e.target.closest && e.target.closest('.toast-close')) {
                if (e.stopPropagation) e.stopPropagation();
                removeToast();
                return;
            }
            if (actionUrl) {
                if (actionUrl.startsWith('#') || actionUrl.startsWith('/#')) {
                    window.location.hash = actionUrl.replace(/^\/?#/, '');
                } else if (actionUrl.includes('?')) {
                    window.location.href = actionUrl;
                }
            } else if (window.NotificationUi && typeof window.NotificationUi.openDrawer === 'function') {
                window.NotificationUi.openDrawer();
            }
            removeToast();
        };

        if (typeof toast.addEventListener === 'function') {
            toast.addEventListener('click', handleToastClick);
        } else {
            toast.onclick = handleToastClick;
        }

        // Reproducir sonido sutil y vibración
        try {
            if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                window.NotificationUi.playNotificationSound();
            }
            if (navigator.vibrate) {
                navigator.vibrate([80, 50, 80]);
            }
        } catch (_) {}

        container.appendChild(toast);

        // Auto-remove a los 6 segundos
        setTimeout(() => {
            removeToast();
        }, 6000);
    }

    /**
     * Elimina una notificación de forma global para TODOS los jugadores del sistema.
     * Solo ejecutable por SuperAdmin.
     * @param {string} targetId
     * @param {object} meta { broadcastId, eventId, title, ... }
     * @returns {Promise<{ success: boolean, deletedFromPlayersCount: number, broadcastDeleted: boolean }>}
     */
    async deleteNotificationGlobally(targetId, meta = {}) {
        if (!targetId && !meta?.broadcastId) {
            throw new Error("Se requiere targetId o meta.broadcastId para eliminar globalmente.");
        }

        // Verificación de rol SuperAdmin
        const currentUser = (window.Store && window.Store.getState('currentUser')) || window.auth?.currentUser || window.AdminAuth?.user || {};
        const role = (currentUser.role || window.AdminAuth?.user?.role || '').toString().toLowerCase().trim();
        const isSuperAdmin = ['super_admin', 'superadmin'].includes(role) ||
            (window.AdminAuth && typeof window.AdminAuth.hasAdminRole === 'function' && window.AdminAuth.hasAdminRole(role));

        if (!isSuperAdmin) {
            throw new Error("Acceso denegado: Se requieren privilegios de SuperAdmin para purgar notificaciones globalmente.");
        }

        if (!window.db) {
            throw new Error("Base de datos Firestore no disponible.");
        }

        const idToPurge = String(targetId || meta.broadcastId).trim();
        let broadcastDeleted = false;

        // 1. Borrar documento en la colección 'broadcasts' de Firestore si existe
        const broadcastIdsToCheck = new Set();
        if (meta?.broadcastId) broadcastIdsToCheck.add(String(meta.broadcastId).trim());
        if (idToPurge) broadcastIdsToCheck.add(idToPurge);

        for (const bId of broadcastIdsToCheck) {
            if (!bId) continue;
            try {
                const bRef = window.db.collection('broadcasts').doc(bId);
                const bSnap = await bRef.get();
                if (bSnap.exists) {
                    await bRef.delete();
                    broadcastDeleted = true;
                    console.log(`📢 [NotificationService] Broadcast '${bId}' eliminado de Firestore.`);
                }
            } catch (bErr) {
                console.warn(`⚠️ [NotificationService] Error borrando broadcast '${bId}':`, bErr);
            }
        }

        // 2. Registrar el ID y todas sus firmas derivadas en system_config/purged_notifications
        const FieldValue = window.firebase?.firestore?.FieldValue;
        let evtId = meta?.eventId || meta?.data?.eventId;
        if (!evtId) {
            const match = String(idToPurge).match(/^(?:evt_(?:cancelled|new|spot)_(?:entreno|americana)_|notif_cancelled_|notif_deleted_)(.+)$/);
            if (match) {
                evtId = match[1];
            }
        }

        // Marcar en Firestore en las colecciones de eventos para que nunca más se regenere
        if (evtId) {
            for (const colName of ['americanas', 'entrenos']) {
                try {
                    const evtDocRef = window.db.collection(colName).doc(evtId);
                    evtDocRef.get().then(snap => {
                        if (snap && snap.exists) {
                            evtDocRef.update({
                                notificationPurged: true,
                                notificationDismissed: true,
                                hideFromNotifications: true,
                                updatedAt: new Date().toISOString()
                            }).catch(() => {});
                        }
                    }).catch(() => {});
                } catch (_) {}
            }
        }

        const purgedIdsToAdd = [idToPurge];
        if (evtId) {
            purgedIdsToAdd.push(
                evtId,
                `evt_cancelled_entreno_${evtId}`,
                `evt_cancelled_americana_${evtId}`,
                `evt_new_entreno_${evtId}`,
                `evt_new_americana_${evtId}`,
                `evt_spot_entreno_${evtId}`,
                `evt_spot_americana_${evtId}`,
                `notif_cancelled_${evtId}`,
                `notif_deleted_${evtId}`
            );
        }
        if (meta?.broadcastId && String(meta.broadcastId).trim() !== idToPurge) {
            purgedIdsToAdd.push(String(meta.broadcastId).trim());
        }
        if (meta?.title && String(meta.title).trim()) {
            purgedIdsToAdd.push(String(meta.title).trim());
        }

        try {
            const configRef = window.db.collection('system_config').doc('purged_notifications');
            if (FieldValue && typeof FieldValue.arrayUnion === 'function') {
                // Trocear en bloques de máximo 200 para respetar el límite de 500 de Firestore
                const chunkSize = 200;
                for (let i = 0; i < purgedIdsToAdd.length; i += chunkSize) {
                    const slice = purgedIdsToAdd.slice(i, i + chunkSize);
                    await configRef.set({
                        purgedIds: FieldValue.arrayUnion(...slice),
                        updatedAt: FieldValue.serverTimestamp ? FieldValue.serverTimestamp() : new Date().toISOString()
                    }, { merge: true });
                }
            } else {
                const docSnap = await configRef.get();
                const existing = (docSnap && docSnap.exists && Array.isArray(docSnap.data()?.purgedIds)) ? docSnap.data().purgedIds : [];
                const merged = Array.from(new Set([...existing, ...purgedIdsToAdd]));
                await configRef.set({
                    purgedIds: merged,
                    updatedAt: new Date().toISOString()
                }, { merge: true });
            }
            console.log("🛡️ [NotificationService] IDs registrados en system_config/purged_notifications:", purgedIdsToAdd);
        } catch (cfgErr) {
            console.warn("⚠️ [NotificationService] Error al actualizar purged_notifications en Firestore:", cfgErr);
        }

        // Actualizar instantáneamente en el Set local y notificar UI
        if (this.globalPurgedIds) {
            purgedIdsToAdd.forEach(id => this.globalPurgedIds.add(id));
        }

        // Limpiar de sp_cancelled_events_log en localStorage
        try {
            const rawLogs = localStorage.getItem('sp_cancelled_events_log');
            if (rawLogs) {
                const logs = JSON.parse(rawLogs);
                if (Array.isArray(logs)) {
                    const remaining = logs.filter(item => {
                        if (!item) return false;
                        if (purgedIdsToAdd.includes(item.id)) return false;
                        const itemEvtId = item.data?.eventId || item.eventId;
                        if (itemEvtId && (purgedIdsToAdd.includes(itemEvtId) || (evtId && itemEvtId === evtId))) return false;
                        if (meta?.title && String(item.title || '').trim().toLowerCase() === String(meta.title).trim().toLowerCase()) return false;
                        return true;
                    });
                    localStorage.setItem('sp_cancelled_events_log', JSON.stringify(remaining));
                }
            }
        } catch (_) {}

        // Marcar localmente como eliminados para evitar reaparición
        purgedIdsToAdd.forEach(id => {
            try { localStorage.setItem('sp_evt_deleted_' + id, 'true'); } catch (_) {}
        });

        this.notifySubscribers();

        // 3. Realizar fan-out de borrado en Firestore por lotes (batch) en las subcolecciones 'notifications' de cada jugador
        let deletedFromPlayersCount = 0;
        const targetBroadcastId = meta?.broadcastId || idToPurge;
        const targetTitle = meta?.title ? String(meta.title).trim() : null;

        try {
            const playersSnap = await window.db.collection('players').get();
            if (!playersSnap.empty) {
                const playerDocs = playersSnap.docs;
                const allRefsToDelete = [];

                const inspectPlayer = async (pDoc) => {
                    const playerNotifsRef = window.db.collection('players').doc(pDoc.id).collection('notifications');
                    const matchedRefs = new Map();

                    // Comprobación A: ID idéntico al targetId
                    try {
                        const directDoc = await playerNotifsRef.doc(idToPurge).get();
                        if (directDoc.exists) {
                            matchedRefs.set(directDoc.ref.path, directDoc.ref);
                        }
                    } catch (_) {}

                    // Comprobación B: data.broadcastId === targetBroadcastId
                    if (targetBroadcastId) {
                        try {
                            const bSnap = await playerNotifsRef.where('data.broadcastId', '==', targetBroadcastId).get();
                            bSnap.forEach(d => matchedRefs.set(d.ref.path, d.ref));
                        } catch (_) {}
                    }

                    // Comprobación C: Título coincidente
                    if (targetTitle) {
                        try {
                            const tSnap = await playerNotifsRef.where('title', '==', targetTitle).get();
                            tSnap.forEach(d => matchedRefs.set(d.ref.path, d.ref));
                        } catch (_) {}
                    }

                    // Comprobación D: EventId coincidente
                    const targetEventId = meta?.eventId || meta?.data?.eventId || (String(idToPurge).startsWith('notif_cancelled_') ? idToPurge.replace('notif_cancelled_', '') : null);
                    if (targetEventId) {
                        try {
                            const eSnap1 = await playerNotifsRef.where('data.eventId', '==', targetEventId).get();
                            eSnap1.forEach(d => matchedRefs.set(d.ref.path, d.ref));
                        } catch (_) {}
                        try {
                            const eSnap2 = await playerNotifsRef.where('eventId', '==', targetEventId).get();
                            eSnap2.forEach(d => matchedRefs.set(d.ref.path, d.ref));
                        } catch (_) {}
                    }

                    return Array.from(matchedRefs.values());
                };

                // Inspección paralela por bloques
                const chunkSize = 20;
                for (let i = 0; i < playerDocs.length; i += chunkSize) {
                    const chunk = playerDocs.slice(i, i + chunkSize);
                    const chunkResults = await Promise.all(chunk.map(inspectPlayer));
                    chunkResults.forEach(refs => allRefsToDelete.push(...refs));
                }

                // Borrado en batches de Firestore (hasta 450 ops)
                deletedFromPlayersCount = allRefsToDelete.length;
                if (allRefsToDelete.length > 0) {
                    const batches = [];
                    let currentBatch = window.db.batch();
                    let opCount = 0;

                    for (const ref of allRefsToDelete) {
                        currentBatch.delete(ref);
                        opCount++;
                        if (opCount >= 450) {
                            batches.push(currentBatch.commit());
                            currentBatch = window.db.batch();
                            opCount = 0;
                        }
                    }
                    if (opCount > 0) {
                        batches.push(currentBatch.commit());
                    }
                    await Promise.all(batches);
                    console.log(`🧹 [NotificationService] Borrado fan-out completado: ${deletedFromPlayersCount} notificaciones eliminadas de jugadores.`);
                }
            }
        } catch (fanOutErr) {
            console.warn("⚠️ [NotificationService] Error durante fan-out de eliminación en jugadores:", fanOutErr);
        }

        // 4. Retornar resumen del borrado
        return {
            success: true,
            deletedFromPlayersCount,
            broadcastDeleted
        };
    }

    /**
     * Obtiene los comunicados de 'broadcasts', los avisos del sistema y un muestreo consolidado
     * para presentarlas al SuperAdmin en la vista de administración.
     * Devuelve un array ordenado por fecha con campos: id, title, body, type, createdAt, authorName, targetCount.
     * @returns {Promise<Array<object>>}
     */
    async fetchAllGlobalNotifications() {
        if (!window.db) {
            console.warn("⚠️ [NotificationService] window.db no disponible para fetchAllGlobalNotifications.");
            return [];
        }

        const items = [];
        const seenIds = new Set();

        // 1. Obtener comunicados de la colección 'broadcasts'
        try {
            let broadcastQuery;
            try {
                const bCol = window.db.collection('broadcasts');
                if (typeof bCol.orderBy === 'function') {
                    broadcastQuery = await bCol.orderBy('timestamp', 'desc').limit(50).get();
                } else if (typeof bCol.limit === 'function') {
                    broadcastQuery = await bCol.limit(50).get();
                } else {
                    broadcastQuery = await bCol.get();
                }
            } catch (_) {
                try {
                    broadcastQuery = await window.db.collection('broadcasts').get();
                } catch (e2) {
                    broadcastQuery = [];
                }
            }

            broadcastQuery.forEach(doc => {
                const data = doc.data() || {};
                const bItem = { id: doc.id, ...data };
                if (this._isItemGloballyPurged(bItem)) return;

                let createdAtStr = new Date().toISOString();
                if (data.createdAt) {
                    createdAtStr = data.createdAt;
                } else if (data.timestamp) {
                    const tsVal = this._getTimestampValue(data.timestamp);
                    if (tsVal > 0) createdAtStr = new Date(tsVal).toISOString();
                }

                const item = {
                    id: doc.id,
                    title: data.title || 'Comunicado General',
                    body: data.body || '',
                    type: data.type || 'broadcast',
                    createdAt: createdAtStr,
                    authorName: data.authorName || 'SuperAdmin',
                    targetCount: data.targetCount || 'Todos',
                    data: data
                };
                seenIds.add(doc.id);
                items.push(item);
            });
        } catch (err) {
            console.warn("⚠️ [NotificationService] Error al obtener broadcasts:", err);
        }

        // 2. Avisos del sistema
        const systemNotifs = [
            {
                id: 'system_radar_clima_relocated',
                title: '🌦️ Radar Táctico y Clima de Pistas',
                body: 'Nuevo mapa de viento/lluvia y telemetría de pistas en El Prat y Cornellà. ¡Disponible en Americanas y Entrenos!',
                type: 'system',
                createdAt: '2026-09-21T09:00:00.000Z',
                authorName: 'Sistema SomosPadel',
                targetCount: 'Todos'
            }
        ];

        for (const sysItem of systemNotifs) {
            if (!seenIds.has(sysItem.id) && !this._isItemGloballyPurged(sysItem) && (!this.globalPurgedIds || !this.globalPurgedIds.has(sysItem.id))) {
                seenIds.add(sysItem.id);
                items.push(sysItem);
            }
        }

        // 3. Muestreo consolidado de notificaciones de jugadores
        try {
            const pCol = window.db.collection('players');
            const samplePlayers = typeof pCol.limit === 'function' ? await pCol.limit(5).get() : await pCol.get();
            for (const pDoc of (samplePlayers.docs || [])) {
                try {
                    const nCol = window.db.collection('players').doc(pDoc.id).collection('notifications');
                    const notifsSnap = typeof nCol.orderBy === 'function'
                        ? await nCol.orderBy('timestamp', 'desc').limit(20).get()
                        : (typeof nCol.limit === 'function' ? await nCol.limit(20).get() : await nCol.get());

                    notifsSnap.forEach(nDoc => {
                        const nData = nDoc.data() || {};
                        const bId = nData.data?.broadcastId;
                        if (bId && seenIds.has(bId)) return;
                        if (seenIds.has(nDoc.id)) return;
                        if (this._isItemGloballyPurged({ id: nDoc.id, data: nData.data, title: nData.title })) return;

                        let createdAtStr = new Date().toISOString();
                        if (nData.timestamp) {
                            const tsVal = this._getTimestampValue(nData.timestamp);
                            if (tsVal > 0) createdAtStr = new Date(tsVal).toISOString();
                        }

                        seenIds.add(nDoc.id);
                        items.push({
                            id: nDoc.id,
                            title: nData.title || 'Aviso General',
                            body: nData.body || '',
                            type: nData.type || (bId ? 'broadcast' : 'general'),
                            createdAt: createdAtStr,
                            authorName: nData.authorName || 'Organización',
                            targetCount: 'Jugadores',
                            data: nData.data || {}
                        });
                    });
                } catch (_) {}
            }
        } catch (sampleErr) {
            console.warn("⚠️ [NotificationService] Error al muestrear notificaciones de jugadores:", sampleErr);
        }

        // 3.5. Obtener convocatorias canceladas (americanas y entrenos)
        try {
            const cancelledCollections = ['americanas', 'entrenos'];
            for (const colName of cancelledCollections) {
                try {
                    const snap = await window.db.collection(colName).get();
                    snap.forEach(doc => {
                        const data = doc.data() || {};
                        // 1. Descartar si el evento ya fue purgado o silenciado en Firestore
                        if (data.notificationPurged || data.purgedNotification || data.hideFromNotifications || data.notificationDismissed) return;

                        // 2. Descartar si es anterior a una purga total previa (purgedAllBefore)
                        const evtCreatedAt = this._extractEventTimestamp(data);
                        const evtTs = this._getTimestampValue(evtCreatedAt);
                        if (this.purgedAllBefore && evtTs > 0 && evtTs <= this.purgedAllBefore) return;

                        // 3. Descartar si el evento cancelado ya expiró por TTL (> 72 horas de antigüedad)
                        if (this._isEventExpiredByTTL(data, 72 * 60 * 60 * 1000)) return;

                        const status = String(data.status || '').toLowerCase().trim();
                        const isCancelled = ['cancelled', 'cancelado', 'suspendido', 'anulado', 'suspended', 'postponed'].includes(status) || Boolean(data.isCancelled);
                        if (isCancelled) {
                            const normType = colName === 'entrenos' ? 'entreno' : 'americana';
                            const notifId = `evt_cancelled_${normType}_${doc.id}`;
                            const legacyKey = 'notif_cancelled_' + doc.id;
                            if (seenIds.has(notifId) || seenIds.has(doc.id) || seenIds.has(legacyKey)) return;
                            if (this._isItemGloballyPurged({ id: notifId, data: { eventId: doc.id }, title: data.name || data.title })) return;
                            if (this.globalPurgedIds && (this.globalPurgedIds.has(doc.id) || this.globalPurgedIds.has(notifId) || this.globalPurgedIds.has(legacyKey))) return;

                            const actionLabel = ['suspendido', 'suspended'].includes(status) ? 'Suspendido' : (status === 'anulado' ? 'Anulado' : 'Cancelado');
                            const reason = data.cancelReason || data.reason || '';
                            const bodyText = reason
                                ? `El evento del ${data.date || ''} a las ${data.time || ''} ha sido ${actionLabel.toLowerCase()}: ${reason}`
                                : `El evento previsto para el ${data.date || ''} a las ${data.time || ''} ha sido cancelado o anulado por la organización.`;

                            seenIds.add(notifId);
                            seenIds.add(legacyKey);
                            seenIds.add(doc.id);

                            items.push({
                                id: notifId,
                                title: `⛔ ${normType === 'entreno' ? 'Entreno ' + actionLabel : 'Americana ' + actionLabel}: ${data.name || data.title || 'Convocatoria'}`,
                                body: bodyText,
                                type: 'event_cancelled',
                                createdAt: this._extractEventTimestamp(data),
                                authorName: 'Organización SomosPadel',
                                targetCount: 'Inscritos / Jugadores',
                                eventId: doc.id,
                                data: {
                                    id: notifId,
                                    eventId: doc.id,
                                    eventDate: data.date || '',
                                    eventTime: data.time || data.startTime || '',
                                    eventType: normType,
                                    status: status || 'cancelled',
                                    isCancelled: true,
                                    collection: colName
                                }
                            });
                        }
                    });
                } catch (colErr) {
                    console.warn(`⚠️ [NotificationService] Error al consultar ${colName} canceladas:`, colErr);
                }
            }
        } catch (evtErr) {
            console.warn("⚠️ [NotificationService] Error al cargar eventos cancelados:", evtErr);
        }

        // 3.6. Incorporar eventos cancelados persistidos en sp_cancelled_events_log
        try {
            const cancelledLogs = this._getCancelledEventsLog();
            for (const cLog of cancelledLogs) {
                if (!cLog || !cLog.id) continue;
                const cEvtId = cLog.data?.eventId || cLog.eventId;
                if (seenIds.has(cLog.id) || (cEvtId && (seenIds.has(cEvtId) || seenIds.has('notif_cancelled_' + cEvtId)))) continue;
                if (this._isItemGloballyPurged(cLog)) continue;

                seenIds.add(cLog.id);
                items.push({
                    id: cLog.id,
                    title: cLog.title || 'Evento Cancelado',
                    body: cLog.body || '',
                    type: 'event_cancelled',
                    isCancelled: true,
                    createdAt: cLog.timestamp || new Date().toISOString(),
                    authorName: 'Organización SomosPadel',
                    targetCount: 'Todos los jugadores',
                    eventId: cEvtId,
                    data: cLog.data || { eventId: cEvtId, isCancelled: true }
                });
            }
        } catch (cLogErr) {
            console.warn("⚠️ [NotificationService] Error al obtener sp_cancelled_events_log para vista global:", cLogErr);
        }

        // 4. Excluir las purgadas globalmente
        const filtered = items.filter(item => !this._isItemGloballyPurged(item));

        // 5. Ordenar por fecha descendente
        filtered.sort((a, b) => {
            const timeA = this._getTimestampValue(a.createdAt);
            const timeB = this._getTimestampValue(b.createdAt);
            return timeB - timeA;
        });

        return filtered;
    }

    /**
     * Purga en masa todas las notificaciones caducadas, eventos pasados o cancelados
     * de Firestore (subcolecciones de jugadores y system_config) y de localStorage.
     * @returns {Promise<{success: boolean, purgedCount: number, deletedFromPlayersCount: number}>}
     */
    async purgeExpiredAndOldNotifications(options = {}) {
        if (!this._isAdminUser()) {
            throw new Error("No tienes permisos suficientes de SuperAdmin para ejecutar la purga masiva.");
        }
        if (!window.db) {
            throw new Error("Base de datos Firestore no disponible.");
        }

        const isPurgeAll = Boolean(options?.all);
        const now = Date.now();
        const olderThanMs = Number(options?.olderThanMs) || (24 * 60 * 60 * 1000); // 24h por defecto
        const purgeThreshold = now - olderThanMs;
        const purgedIdsToAdd = [];
        let deletedFromPlayersCount = 0;
        let purgedCancelledEventsCount = 0;
        let purgedBroadcastsCount = 0;

        try {
            // 0. Limpiar sp_cancelled_events_log en localStorage
            try {
                if (typeof localStorage !== 'undefined') {
                    const rawLogs = localStorage.getItem('sp_cancelled_events_log');
                    if (rawLogs) {
                        const parsedLogs = JSON.parse(rawLogs);
                        if (Array.isArray(parsedLogs)) {
                            const remainingLogs = [];
                            for (const cItem of parsedLogs) {
                                if (!cItem) continue;
                                const tsVal = this._getTimestampValue(cItem.timestamp || cItem.createdAt);
                                const isExpired = isPurgeAll || (!isNaN(tsVal) && (now - tsVal) > olderThanMs);
                                const isPurged = this._isItemGloballyPurged(cItem);
                                if (isExpired || isPurged) {
                                    purgedCancelledEventsCount++;
                                    if (cItem.id) {
                                        purgedIdsToAdd.push(cItem.id);
                                        try { localStorage.setItem('sp_evt_deleted_' + cItem.id, 'true'); } catch (_) {}
                                    }
                                    const eId = cItem.data?.eventId || cItem.eventId;
                                    if (eId) {
                                        purgedIdsToAdd.push(
                                            eId,
                                            `evt_cancelled_entreno_${eId}`,
                                            `evt_cancelled_americana_${eId}`,
                                            `evt_new_entreno_${eId}`,
                                            `evt_new_americana_${eId}`,
                                            `evt_spot_entreno_${eId}`,
                                            `evt_spot_americana_${eId}`,
                                            `notif_cancelled_${eId}`,
                                            `notif_deleted_${eId}`
                                        );
                                    }
                                } else {
                                    remainingLogs.push(cItem);
                                }
                            }
                            if (isPurgeAll) {
                                localStorage.removeItem('sp_cancelled_events_log');
                            } else {
                                localStorage.setItem('sp_cancelled_events_log', JSON.stringify(remainingLogs));
                            }
                        }
                    }
                }
            } catch (cErr) {
                console.warn("⚠️ [NotificationService] Error purgando sp_cancelled_events_log:", cErr);
            }

            // 0.b. PURGAR LA COLECCIÓN 'broadcasts' DE FIRESTORE (¡Vital para que los comunicados no queden fijados!)
            try {
                const bSnap = await window.db.collection('broadcasts').get();
                if (!bSnap.empty) {
                    const bBatches = [];
                    let currentBBatch = window.db.batch();
                    let bOpCount = 0;

                    bSnap.forEach(bDoc => {
                        const bData = bDoc.data() || {};
                        const tsVal = this._getTimestampValue(bData.timestamp || bData.createdAt);
                        const isExpired = isPurgeAll || (tsVal > 0 && tsVal < purgeThreshold) || this._isItemGloballyPurged({ id: bDoc.id, ...bData });

                        if (isExpired) {
                            purgedBroadcastsCount++;
                            purgedIdsToAdd.push(bDoc.id);
                            currentBBatch.delete(bDoc.ref);
                            bOpCount++;
                            if (bOpCount >= 450) {
                                bBatches.push(currentBBatch.commit());
                                currentBBatch = window.db.batch();
                                bOpCount = 0;
                            }
                        }
                    });

                    if (bOpCount > 0) {
                        bBatches.push(currentBBatch.commit());
                    }
                    await Promise.all(bBatches);
                    console.log(`📢 [NotificationService] Purgados ${purgedBroadcastsCount} comunicados oficiales de la colección 'broadcasts'.`);
                }
            } catch (bErr) {
                console.warn("⚠️ [NotificationService] Error purgando colección 'broadcasts':", bErr);
            }

            // 1. Identificar eventos pasados o cancelados en base de datos para registrar sus IDs
            const cancelledCollections = ['americanas', 'entrenos'];
            for (const colName of cancelledCollections) {
                try {
                    const snap = await window.db.collection(colName).get();
                    snap.forEach(doc => {
                        const data = doc.data() || {};
                        const status = String(data.status || '').toLowerCase().trim();
                        const isCancelled = ['cancelled', 'cancelado', 'suspendido', 'anulado', 'suspended'].includes(status) || Boolean(data.isCancelled);
                        
                        let isPast = false;
                        if (data.date) {
                            try {
                                const d = new Date(data.date);
                                if (!isNaN(d.getTime()) && (now - d.getTime() > 24 * 60 * 60 * 1000)) {
                                    isPast = true;
                                }
                            } catch (_) {}
                        }

                        if (isPurgeAll || isCancelled || isPast) {
                            try {
                                doc.ref.update({
                                    notificationPurged: true,
                                    notificationDismissed: true,
                                    hideFromNotifications: true,
                                    updatedAt: new Date().toISOString()
                                }).catch(() => {});
                            } catch (_) {}

                            purgedIdsToAdd.push(
                                doc.id,
                                'notif_cancelled_' + doc.id,
                                'notif_deleted_' + doc.id,
                                'evt_cancelled_entreno_' + doc.id,
                                'evt_cancelled_americana_' + doc.id,
                                'evt_new_entreno_' + doc.id,
                                'evt_new_americana_' + doc.id,
                                'evt_spot_entreno_' + doc.id,
                                'evt_spot_americana_' + doc.id
                            );
                        }
                    });
                } catch (_) {}
            }

            // 2. Recorrer jugadores y eliminar notificaciones (todas si isPurgeAll, u obsoletas/canceladas/realizadas si es selectivo)
            const playersSnap = await window.db.collection('players').get();
            if (!playersSnap.empty) {
                const allRefsToDelete = [];
                const inspectPlayer = async (pDoc) => {
                    const playerNotifsRef = window.db.collection('players').doc(pDoc.id).collection('notifications');
                    try {
                        const notifsSnap = await playerNotifsRef.get();
                        const matched = [];
                        notifsSnap.forEach(d => {
                            const data = d.data() || {};
                            const tsVal = this._getTimestampValue(data.timestamp || data.createdAt);
                            const nType = String(data.type || '').toLowerCase();
                            const nTitle = String(data.title || '').toLowerCase();
                            const eId = data.data?.eventId || data.eventId;
                            const bId = data.data?.broadcastId || data.broadcastId;

                            const isOld = tsVal > 0 && tsVal < purgeThreshold;
                            const isCancelled = nType === 'event_cancelled' || nTitle.includes('cancelad') || nTitle.includes('anulad') || (eId && purgedIdsToAdd.includes(eId));
                            const isPurgedBroadcast = bId && purgedIdsToAdd.includes(bId);

                            let isPastEvent = false;
                            const eventDateStr = data.data?.eventDate || data.data?.date || data.eventDate || data.date;
                            if (eventDateStr) {
                                try {
                                    const d = new Date(eventDateStr);
                                    if (!isNaN(d.getTime()) && (now - d.getTime() > 24 * 60 * 60 * 1000)) {
                                        isPastEvent = true;
                                    }
                                } catch (_) {}
                            }
                            const isRealizado = isPastEvent || nTitle.includes('realizad') || nTitle.includes('finalizad') || nTitle.includes('resultado');

                            if (isPurgeAll || isOld || isCancelled || isRealizado || isPurgedBroadcast || this._isItemGloballyPurged({ id: d.id, ...data })) {
                                matched.push(d.ref);
                                purgedIdsToAdd.push(d.id);
                            }
                        });
                        return matched;
                    } catch (_) {
                        return [];
                    }
                };

                const chunkSize = 20;
                for (let i = 0; i < playersSnap.docs.length; i += chunkSize) {
                    const chunk = playersSnap.docs.slice(i, i + chunkSize);
                    const chunkResults = await Promise.all(chunk.map(inspectPlayer));
                    chunkResults.forEach(refs => allRefsToDelete.push(...refs));
                }

                deletedFromPlayersCount = allRefsToDelete.length;
                if (allRefsToDelete.length > 0) {
                    const batches = [];
                    let currentBatch = window.db.batch();
                    let opCount = 0;
                    for (const ref of allRefsToDelete) {
                        currentBatch.delete(ref);
                        opCount++;
                        if (opCount >= 450) {
                            batches.push(currentBatch.commit());
                            currentBatch = window.db.batch();
                            opCount = 0;
                        }
                    }
                    if (opCount > 0) {
                        batches.push(currentBatch.commit());
                    }
                    await Promise.all(batches);
                }
            }

            // 3. Persistir en system_config/purged_notifications
            const uniquePurged = Array.from(new Set(purgedIdsToAdd.filter(Boolean)));
            const FieldValue = window.firebase?.firestore?.FieldValue;
            const configRef = window.db.collection('system_config').doc('purged_notifications');

            const payloadUpdate = {
                updatedAt: FieldValue && FieldValue.serverTimestamp ? FieldValue.serverTimestamp() : new Date().toISOString()
            };

            if (isPurgeAll) {
                payloadUpdate.purgedAllBefore = now;
                payloadUpdate.purgedIds = [];
                payloadUpdate.purgedCount = 0;
                this.purgedAllBefore = now;
                this.globalPurgedIds = new Set();
                this.notifications = [];
                this.broadcastNotifications = [];
                this.unreadCount = 0;
                try {
                    await configRef.set(payloadUpdate, { merge: true });
                } catch (allCfgErr) {
                    console.warn("⚠️ [NotificationService] Error actualizando configRef en Purga Total:", allCfgErr);
                }
            } else if (uniquePurged.length > 0) {
                try {
                    if (FieldValue && typeof FieldValue.arrayUnion === 'function') {
                        // Trocear en bloques de 200 para cumplir el límite de 500 de Firestore
                        const pChunkSize = 200;
                        for (let i = 0; i < uniquePurged.length; i += pChunkSize) {
                            const pChunk = uniquePurged.slice(i, i + pChunkSize);
                            await configRef.set({
                                purgedIds: FieldValue.arrayUnion(...pChunk),
                                updatedAt: FieldValue.serverTimestamp ? FieldValue.serverTimestamp() : new Date().toISOString()
                            }, { merge: true });
                        }
                    } else {
                        const docSnap = await configRef.get();
                        const existing = (docSnap && docSnap.exists && Array.isArray(docSnap.data()?.purgedIds)) ? docSnap.data().purgedIds : [];
                        const merged = Array.from(new Set([...existing, ...uniquePurged]));
                        await configRef.set({
                            purgedIds: merged,
                            updatedAt: new Date().toISOString()
                        }, { merge: true });
                    }
                } catch (cfgErr) {
                    console.warn("⚠️ [NotificationService] Error guardando configRef:", cfgErr);
                }
            }

            if (this.globalPurgedIds) {
                uniquePurged.forEach(id => this.globalPurgedIds.add(id));
            }

            // 4. Limpiar LocalStorage local
            try {
                if (typeof localStorage !== 'undefined') {
                    if (isPurgeAll) {
                        ['somospadel_notifications', 'sp_notifications_cache', 'sp_read_notifications', 'sp_cancelled_events_log'].forEach(k => {
                            try { localStorage.removeItem(k); } catch (_) {}
                        });
                        localStorage.setItem('sp_radar_relocated_notif_deleted', 'true');
                    } else {
                        ['somospadel_notifications', 'sp_notifications_cache', 'sp_read_notifications'].forEach(k => {
                            try {
                                const raw = localStorage.getItem(k);
                                if (raw) {
                                    const parsed = JSON.parse(raw);
                                    if (Array.isArray(parsed)) {
                                        const cleaned = parsed.filter(item => {
                                            const id = item.id || item;
                                            return !this._isItemGloballyPurged({ id, title: item.title, data: item.data });
                                        });
                                        localStorage.setItem(k, JSON.stringify(cleaned));
                                    }
                                }
                            } catch (_) {}
                        });
                    }
                }
            } catch (_) {}

            this.updateAppBadge();
            this.notifySubscribers();

            const totalPurgedCount = deletedFromPlayersCount + purgedBroadcastsCount + purgedCancelledEventsCount + uniquePurged.length;
            console.log(`🧹 [NotificationService] Purga completada (total=${isPurgeAll}): ${totalPurgedCount} registros (${deletedFromPlayersCount} en jugadores, ${purgedBroadcastsCount} en broadcasts, ${purgedCancelledEventsCount} cancelaciones).`);

            return {
                success: true,
                isPurgeAll,
                purgedCount: totalPurgedCount,
                purgedBroadcastsCount,
                purgedCancelledEventsCount,
                deletedFromPlayersCount
            };
        } catch (err) {
            console.error("❌ [NotificationService] Error en purgeExpiredAndOldNotifications:", err);
            throw err;
        }
    }

    /**
     * Prueba interactiva inmediata de notificaciones en el dispositivo local.
     * Dispara sonido, vibración, toast in-app y notificación nativa Web Push si hay permisos.
     */
    async testLocalPushNotification() {
        console.log("🧪 [NotificationService] Ejecutando prueba de notificación local...");
        const title = "🎾 ¡Prueba de Notificación SomosPadel!";
        const body = "¡Tu dispositivo está correctamente configurado para recibir alertas y comunicados push!";
        
        // 1. Sonido oficial
        if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
            window.NotificationUi.playNotificationSound();
        }
        
        // 2. Toast in-app visual
        this.showInAppToast(title, body, 'broadcast', 'dashboard');
        
        // 3. Vibración táctil
        if (navigator.vibrate) {
            try { navigator.vibrate([200, 100, 200]); } catch (_) {}
        }

        // 4. Solicitar permiso si no está concedido
        let perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
        if (perm === 'default') {
            try {
                await this.requestPushPermission();
                perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
            } catch (_) {}
        }

        // 5. Notificación nativa si hay permiso concedido
        if (perm === 'granted' || (typeof Notification !== 'undefined' && Notification.permission === 'granted')) {
            this.showNativeNotification(title, body, { url: 'dashboard', id: 'test_push_' + Date.now() });
        }

        return {
            success: true,
            permission: (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported',
            hasServiceWorker: 'serviceWorker' in navigator && !!navigator.serviceWorker.controller
        };
    }

    /**
     * Emite la Noticia del Día a todos los dispositivos registrados en SomosPadel.
     * Intenta primero vía Cloud Function Callable ('sendDailyNewsPushNow').
     * Si no está disponible o falla, ejecuta la emisión directa en Firestore (broadcasts + fanout a players).
     */
    async sendDailyNewsPushNow(options = {}) {
        const force = options?.force !== false;
        const requestedArticleId = options?.articleId || null;
        const approvedBySuperAdmin = options?.approvedBySuperAdmin === true;
        const queueOnly = options?.queueOnly === true;

        // 1. Intentar Cloud Function si el SDK de Functions está disponible
        if (window.firebase && typeof window.firebase.functions === 'function') {
            try {
                console.log("☁️ [NotificationService] Invocando Cloud Function 'sendDailyNewsPushNow'...");
                const sendCallable = window.firebase.functions().httpsCallable('sendDailyNewsPushNow');
                const res = await sendCallable({
                    articleId: requestedArticleId,
                    force: true,
                    approvedBySuperAdmin,
                    queueOnly
                });
                const data = res && res.data ? res.data : res;
                if (data && data.success) {
                    console.log("✅ [NotificationService] Cloud Function 'sendDailyNewsPushNow' ejecutada con éxito:", data);
                    return data;
                }
            } catch (cloudErr) {
                console.warn("⚠️ [NotificationService] Falló Cloud Function 'sendDailyNewsPushNow', activando flujo directo en Firestore:", cloudErr.message);
            }
        }

        // 2. Flujo directo en Firestore (Opción A: encola si no está aprobado por SuperAdmin)
        return await this.emitDailyNewsToFirestoreDirectly({
            articleId: requestedArticleId,
            force,
            approvedBySuperAdmin,
            queueOnly
        });
    }

    /**
     * Emisión directa cliente en Firestore de la Noticia del Día con réplica a broadcasts y jugadores.
     */
    async emitDailyNewsToFirestoreDirectly(options = {}) {
        if (!window.db) {
            throw new Error("Base de datos Firestore no disponible para emitir noticia.");
        }

        const curatedArticles = [
            {
                id: 'app-noticia-notificaciones-push-movil',
                title: '¡Llegan las Notificaciones Push en Vivo a SomosPadel Barcelona!',
                category: '🚀 NOVEDADES APP',
                icon: 'bell',
                summary: 'Ya están activas las notificaciones push en tiempo real en la app: avisos de torneos, entrenos técnicos y bajas de última hora en un solo toque.'
            },
            {
                id: 'cultura-fair-play',
                title: "Cultura Fair Play: Protocolo de Convivencia y Regla de 'Dos Bolas' ante Dudas",
                category: '🤝 COMUNIDAD',
                icon: 'users',
                summary: 'El respeto al rival y la honestidad en cada bote definen a SomosPadel Barcelona. Descubre el código de etiqueta y cómo resolver bolas dudosas con deportividad ejemplar.'
            },
            {
                id: 'match-point-oro',
                title: 'El Punto de Oro (40-40): Psicología y Táctica de Resto sin Margen de Error',
                category: '🧠 MENTAL',
                icon: 'brain',
                summary: 'Sin ventajas ni segundas oportunidades: una sola bola decide el juego. Estrategias frías de resto, elección del receptor y gestión de la adrenalina.'
            },
            {
                id: 'palas-control-potencia',
                title: 'Palas de Control vs Potencia: ¿Qué Formato Maximiza Tu Rendimiento Real?',
                category: '👟 MATERIAL',
                icon: 'table-tennis-paddle-ball',
                summary: 'Redonda, lágrima o diamante: analiza el balance, la dureza del plano y el punto dulce para evitar lesiones de codo y definir con soltura.'
            },
            {
                id: 'nutricion-hidratacion',
                title: 'Hidratación Inteligente: Por Qué el Agua Sola No Evita el Bajón en el Tercer Set',
                category: '🍎 NUTRICIÓN',
                icon: 'bottle-water',
                summary: 'En 120 minutos de americana pierdes hasta 1.8 litros de sudor y electrolitos clave. Aprende a pautar sales minerales para evitar calambres y niebla mental.'
            },
            {
                id: 'tactica-defensa-cristal',
                title: 'Defensa de Doble Pared: Los Giros Mecánicos y la Lectura del Rebote',
                category: '💡 CONSEJOS',
                icon: 'arrows-spin',
                summary: 'Acompañar la trayectoria en lugar de perseguir la bola: domina la apertura de apoyos y sal del cristal con globos milimétricos al rincón.'
            }
        ];

        let article = null;
        if (options?.articleId) {
            article = curatedArticles.find(a => a.id === options.articleId);
        }
        if (!article && window.NewsCatalog && typeof window.NewsCatalog.getFullCatalog === 'function') {
            try {
                const catalog = window.NewsCatalog.getFullCatalog();
                if (Array.isArray(catalog) && catalog.length > 0) {
                    const todayDay = new Date().getDate();
                    article = catalog[todayDay % catalog.length];
                }
            } catch (_) {}
        }
        if (!article) {
            const todayDay = new Date().getDate();
            article = curatedArticles[todayDay % curatedArticles.length] || curatedArticles[0];
        }

        const title = `📰 NOTICIA DEL DÍA: ${article.title}`;
        const body = article.summary || article.snippet || 'Descubre la táctica y novedades de hoy en SomosPadel Barcelona.';
        const targetUrl = `dashboard?article=${article.id}`;
        const todayStr = new Date().toISOString().split('T')[0];

        const timestamp = (window.firebase?.firestore?.FieldValue?.serverTimestamp?.()) || new Date();

        // Opción A: si no viene aprobado explícitamente por SuperAdmin (o es queueOnly), encolar en pending_push_queue sin notificar a jugadores
        if (options?.approvedBySuperAdmin !== true || options?.queueOnly === true) {
            const queueRef = window.db.collection('pending_push_queue').doc();
            await queueRef.set({
                id: queueRef.id,
                title: title,
                body: body,
                url: targetUrl,
                topic: 'all_players',
                icon: 'newspaper',
                source: 'manual_daily_news',
                sourceLabel: '📰 Noticia del Día',
                sourceId: article.id,
                dedupeKey: `daily_news_${todayStr}_${article.id}`,
                status: 'pending',
                createdAt: new Date().toISOString(),
                timestamp: timestamp,
                createdBy: window.auth?.currentUser?.uid || 'super_admin',
                createdByName: 'SomosPadel Journal',
                extraData: {
                    articleId: article.id,
                    type: 'daily_news',
                    category: article.category || 'SOMOSPADEL JOURNAL'
                }
            });

            return {
                success: true,
                queued: true,
                queueId: queueRef.id,
                title: title,
                article: {
                    id: article.id,
                    title: article.title,
                    category: article.category,
                    summary: body
                },
                date: todayStr,
                inAppPlayersCount: 0,
                timestamp: new Date().toISOString()
            };
        }

        // 1. Guardar UNA sola vez en broadcasts (sin fan-out duplicado desde cliente; Cloud Function envía por Topic)
        const broadcastPayload = {
            title: title,
            body: body,
            url: targetUrl,
            topic: 'all_players',
            timestamp: timestamp,
            createdAt: new Date().toISOString(),
            authorName: 'SomosPadel Journal',
            createdBy: window.auth?.currentUser?.uid || 'admin',
            approvedBySuperAdmin: true,
            approvedByUid: window.auth?.currentUser?.uid || 'admin',
            status: 'published',
            type: 'daily_news',
            articleId: article.id,
            category: article.category || 'SOMOSPADEL JOURNAL'
        };

        let broadcastId = 'bc_daily_' + Date.now();
        try {
            const bRef = await window.db.collection('broadcasts').add(broadcastPayload);
            if (bRef && bRef.id) broadcastId = bRef.id;
            console.log("📢 [NotificationService] Noticia aprobada guardada en 'broadcasts':", broadcastId);
        } catch (bErr) {
            console.warn("⚠️ [NotificationService] Aviso guardando en 'broadcasts':", bErr.message);
        }

        // 2. Registrar estado en system_config/daily_news_state
        try {
            await window.db.collection('system_config').doc('daily_news_state').set({
                lastSentDate: todayStr,
                articleId: article.id,
                title: article.title,
                summary: body,
                category: article.category || 'SOMOSPADEL JOURNAL',
                sentAt: timestamp,
                sentVia: 'manual_admin_console',
                targetUrl: targetUrl
            }, { merge: true });
        } catch (stateErr) {
            console.warn("⚠️ [NotificationService] Aviso registrando daily_news_state:", stateErr.message);
        }

        return {
            success: true,
            queued: false,
            title: title,
            article: {
                id: article.id,
                title: article.title,
                category: article.category,
                summary: body
            },
            broadcastId: broadcastId,
            date: todayStr,
            inAppPlayersCount: 0,
            timestamp: new Date().toISOString()
        };
    }

    /**
     * Vacía permanentemente el registro de purgas realizadas (contador a 0)
     * y fija la barrera temporal purgedAllBefore en este instante para que
     * ninguna notificación antigua o evento realizado reaparezca jamás.
     */
    async resetPurgedRegistry() {
        if (!this._isAdminUser()) {
            throw new Error("Se requieren privilegios de SuperAdmin para vaciar el registro de purgas.");
        }
        if (!window.db) {
            throw new Error("Base de datos no disponible.");
        }

        const now = Date.now();
        const configRef = window.db.collection('system_config').doc('purged_notifications');
        try {
            await configRef.set({
                purgedIds: [],
                purgedCount: 0,
                purgedAllBefore: now,
                updatedAt: window.firebase?.firestore?.FieldValue?.serverTimestamp?.() || new Date().toISOString()
            });
        } catch (e) {
            console.warn("⚠️ [NotificationService] Error al resetear documento purged_notifications:", e);
        }

        this.globalPurgedIds = new Set();
        this.purgedAllBefore = now;

        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.removeItem('sp_cancelled_events_log');
                ['somospadel_notifications', 'sp_notifications_cache', 'sp_read_notifications'].forEach(k => {
                    try { localStorage.removeItem(k); } catch (_) {}
                });
            }
        } catch (_) {}

        this.notifySubscribers();
        console.log("🧹 [NotificationService] Historial de purgas realizadas vaciado con éxito (contador a 0).");
        return { success: true };
    }

    /**
     * Delegación estática para vaciar y resetear a 0 el historial de purgas realizadas (SuperAdmin)
     */
    static async resetPurgedRegistry() {
        if (window.NotificationService && typeof window.NotificationService.resetPurgedRegistry === 'function') {
            return await window.NotificationService.resetPurgedRegistry();
        }
        const instance = new window.NotificationServiceClass();
        return await instance.resetPurgedRegistry();
    }

    /**
     * Delegación estática para eliminar notificaciones globalmente (SuperAdmin)
     */
    static async deleteNotificationGlobally(targetId, meta = {}) {
        if (window.NotificationService && typeof window.NotificationService.deleteNotificationGlobally === 'function') {
            return await window.NotificationService.deleteNotificationGlobally(targetId, meta);
        }
        const instance = new window.NotificationServiceClass();
        return await instance.deleteNotificationGlobally(targetId, meta);
    }

    /**
     * Delegación estática para purgar notificaciones antiguas y caducadas (SuperAdmin)
     */
    static async purgeExpiredAndOldNotifications(options = {}) {
        if (window.NotificationService && typeof window.NotificationService.purgeExpiredAndOldNotifications === 'function') {
            return await window.NotificationService.purgeExpiredAndOldNotifications(options);
        }
        const instance = new window.NotificationServiceClass();
        return await instance.purgeExpiredAndOldNotifications(options);
    }

    /**
     * Delegación estática para emitir la Noticia del Día (SuperAdmin)
     */
    static async sendDailyNewsPushNow(options = {}) {
        if (window.NotificationService && typeof window.NotificationService.sendDailyNewsPushNow === 'function') {
            return await window.NotificationService.sendDailyNewsPushNow(options);
        }
        const instance = new window.NotificationServiceClass();
        return await instance.sendDailyNewsPushNow(options);
    }

    /**
     * Delegación estática para consultar notificaciones globales (SuperAdmin)
     */
    static async fetchAllGlobalNotifications() {
        if (window.NotificationService && typeof window.NotificationService.fetchAllGlobalNotifications === 'function') {
            return await window.NotificationService.fetchAllGlobalNotifications();
        }
        const instance = new window.NotificationServiceClass();
        return await instance.fetchAllGlobalNotifications();
    }

    /**
     * Delegación estática para prueba interactiva de notificaciones en el dispositivo local
     */
    static async testLocalPushNotification() {
        if (window.NotificationService && typeof window.NotificationService.testLocalPushNotification === 'function') {
            return await window.NotificationService.testLocalPushNotification();
        }
        const instance = new window.NotificationServiceClass();
        return await instance.testLocalPushNotification();
    }

    /**
     * Delegación estática para registrar la eliminación de un evento
     */
    static handleEventDeleted(type, id, eventData = {}) {
        if (window.NotificationService && typeof window.NotificationService.handleEventDeleted === 'function') {
            window.NotificationService.handleEventDeleted(type, id, eventData);
        }
    }

    /**
     * Delegación estática para registrar la cancelación o suspensión de un evento
     */
    static handleEventCancelled(type, id, eventData = {}, reasonOrStatus = '') {
        if (window.NotificationService && typeof window.NotificationService.handleEventCancelled === 'function') {
            window.NotificationService.handleEventCancelled(type, id, eventData, reasonOrStatus);
        }
    }
}

// Auto-init defensivo y registro global
if (typeof window !== 'undefined') {
    if (!window.NotificationService && window.NotificationServiceClass) {
        try {
            window.NotificationService = new window.NotificationServiceClass();
            console.log("🔔 [NotificationService] Instancia global inicializada automáticamente.");
        } catch (e) {
            console.warn("⚠️ [NotificationService] Auto-instancia falló:", e);
        }
    }
}
console.log("🔔 NotificationService Module Loaded (Class definition)");
