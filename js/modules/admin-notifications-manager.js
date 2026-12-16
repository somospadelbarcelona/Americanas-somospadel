/**
 * admin-notifications-manager.js
 * Gestor Global de Notificaciones (SuperAdmin)
 * Permite purgar alertas y notificaciones masivas de TODAS las cuentas de jugadores en SomosPadel.
 */

(function () {
    'use strict';

    window.AdminViews = window.AdminViews || {};

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function formatDate(dateStr) {
        if (!dateStr) return 'Fecha desconocida';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return String(dateStr);
            return d.toLocaleString('es-ES', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (_) {
            return String(dateStr);
        }
    }

    class AdminNotificationsManagerController {
        constructor() {
            this.items = [];
            this.filteredItems = [];
            this.purgedCount = 0;
            this.searchQuery = '';
            this.selectedCategory = 'all';
            this.isLoading = false;
            this.deletingId = null;
            this.gateConfig = {
                approvalRequired: true,
                globalPaused: false,
                maxBroadcastsPerDay: 2
            };
            this.pendingQueue = [];
            this.sentTodayCount = 0;
            this.processingQueueId = null;
            this.testDailyNewsPush = this.testDailyNewsPush.bind(this);
            this.triggerDailyNewsPush = this.triggerDailyNewsPush.bind(this);
        }

        hasPrivileges() {
            const user = window.AdminAuth && window.AdminAuth.user;
            if (!user) return false;
            const role = (user.role || '').toString().toLowerCase().trim();
            // Los organizadores estándar no deben acceder a la purga masiva de jugadores
            if (['organizer', 'organizador', 'organizadores', 'organizers'].includes(role)) {
                return false;
            }
            if (typeof window.AdminAuth.hasAdminRole === 'function') {
                return window.AdminAuth.hasAdminRole(role);
            }
            return ['super_admin', 'superadmin', 'admin', 'admin_player'].includes(role);
        }

        async init() {
            if (typeof document === 'undefined') return;
            const container = document.getElementById('content-area');
            if (!container) return;

            if (!this.hasPrivileges()) {
                container.innerHTML = `
                    <div class="glass-card-enterprise animate-fade-in" style="padding: 3.5rem 2rem; text-align: center; max-width: 650px; margin: 3rem auto; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 20px;">
                        <div style="font-size: 3.5rem; color: #ef4444; margin-bottom: 1.25rem;">
                            <i class="fas fa-shield-halved"></i>
                        </div>
                        <h2 style="color: #ef4444; font-weight: 900; margin-bottom: 0.75rem; letter-spacing: 0.5px;">ACCESO RESTRINGIDO A SUPERADMIN</h2>
                        <p style="color: #64748b; font-size: 0.95rem; line-height: 1.6; margin-bottom: 1.5rem;">
                            El Gestor Global de Notificaciones requiere permisos elevados de SuperAdmin para evitar alteraciones no deseadas en las bandejas de entrada de los jugadores.
                        </p>
                        <button onclick="window.loadAdminView && window.loadAdminView('users')" class="btn-micro" style="padding: 10px 20px !important; font-size: 0.85rem !important; background: #0f172a; color: #fff;">
                            <i class="fas fa-arrow-left"></i> Volver a Base de Datos
                        </button>
                    </div>
                `;
                return;
            }

            // Spinner de carga inicial
            container.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 380px; gap: 15px;">
                    <i class="fas fa-circle-notch fa-spin" style="font-size: 2.5rem; color: #ef4444;"></i>
                    <span style="font-weight: 700; color: #64748b; font-size: 0.95rem; letter-spacing: 0.5px;">Cargando Centro Global de Notificaciones...</span>
                </div>
            `;

            await this.loadData();
            this.render();
        }

        async loadData() {
            this.isLoading = true;
            try {
                // 0. Asegurar sesión Firebase si existe helper de AdminAuth
                try {
                    if (window.AdminAuth && typeof window.AdminAuth.ensureFirebaseAdminSession === 'function') {
                        await window.AdminAuth.ensureFirebaseAdminSession();
                    }
                } catch (_) {}

                // 1. Obtener lista consolidada de notificaciones globales
                if (window.AdminNotifications && typeof window.AdminNotifications.fetchGlobalList === 'function') {
                    this.items = await window.AdminNotifications.fetchGlobalList();
                } else if (window.NotificationService && typeof window.NotificationService.fetchAllGlobalNotifications === 'function') {
                    this.items = await window.NotificationService.fetchAllGlobalNotifications();
                } else {
                    this.items = [];
                }

                // 2. Obtener conteo de purgas realizadas
                this.purgedCount = await this.fetchPurgedCount();

                // 3. Cargar configuración maestra de PushGate y Bandeja Pendiente (Opción A)
                await Promise.all([
                    this.fetchPushGateConfig(),
                    this.fetchPendingPushQueue()
                ]);

                // 4. Calcular cuántos comunicados reales se enviaron hoy
                const todayPrefix = new Date().toISOString().slice(0, 10);
                this.sentTodayCount = this.items.filter(it => {
                    if (!it || it.type !== 'broadcast') return false;
                    if (it.status === 'pending_approval' || it.status === 'blocked_paused' || it.pushBlockedReason) return false;
                    const rawDate = it.createdAt || it.timestamp;
                    if (!rawDate) return false;
                    try {
                        const iso = typeof rawDate === 'string'
                            ? rawDate
                            : (typeof rawDate.toDate === 'function' ? rawDate.toDate().toISOString() : new Date(rawDate).toISOString());
                        return iso.slice(0, 10) === todayPrefix;
                    } catch (_) {
                        return false;
                    }
                }).length;
            } catch (err) {
                console.error("❌ [AdminNotificationsManager] Error al cargar datos:", err);
                this.items = [];
            } finally {
                this.isLoading = false;
                this.applyFilters();
            }
        }

        async fetchPushGateConfig() {
            const defaults = { approvalRequired: true, globalPaused: false, maxBroadcastsPerDay: 2 };
            try {
                if (!window.db) {
                    this.gateConfig = defaults;
                    return;
                }
                const snap = await window.db.collection('system_config').doc('push_gate_config').get();
                if (!snap.exists) {
                    this.gateConfig = defaults;
                    return;
                }
                const d = snap.data() || {};
                this.gateConfig = {
                    approvalRequired: d.approvalRequired !== false,
                    globalPaused: d.globalPaused === true,
                    maxBroadcastsPerDay: Number(d.maxBroadcastsPerDay) > 0 ? Number(d.maxBroadcastsPerDay) : 2
                };
            } catch (e) {
                console.warn("⚠️ [AdminNotificationsManager] No se pudo leer push_gate_config (usando fail-closed):", e.message);
                this.gateConfig = defaults;
            }
        }

        async fetchPendingPushQueue() {
            try {
                if (!window.db) {
                    this.pendingQueue = [];
                    return;
                }
                const snap = await window.db.collection('pending_push_queue')
                    .where('status', '==', 'pending')
                    .get();
                const list = snap.docs.map(d => ({ id: d.id, ...(d.data() || {}) }));
                list.sort((a, b) => {
                    const ta = Date.parse(a.createdAt || '') || (a.timestamp?.toMillis ? a.timestamp.toMillis() : 0);
                    const tb = Date.parse(b.createdAt || '') || (b.timestamp?.toMillis ? b.timestamp.toMillis() : 0);
                    return tb - ta;
                });
                this.pendingQueue = list;
            } catch (e) {
                console.warn("⚠️ [AdminNotificationsManager] Error leyendo pending_push_queue:", e.message);
                this.pendingQueue = [];
            }
        }

        async _savePushGatePatch(patch) {
            if (!window.db) throw new Error("Firestore no disponible.");
            const uid = window.auth?.currentUser?.uid || window.AdminAuth?.user?.uid || 'super_admin';
            const next = {
                ...this.gateConfig,
                ...patch,
                updatedBy: uid,
                updatedAt: new Date().toISOString()
            };
            await window.db.collection('system_config').doc('push_gate_config').set(next, { merge: true });
            this.gateConfig = {
                approvalRequired: next.approvalRequired !== false,
                globalPaused: next.globalPaused === true,
                maxBroadcastsPerDay: Number(next.maxBroadcastsPerDay) > 0 ? Number(next.maxBroadcastsPerDay) : 2
            };
        }

        async toggleGlobalPause() {
            const nextPaused = !this.gateConfig.globalPaused;
            try {
                await this._savePushGatePatch({ globalPaused: nextPaused });
                this.render();
                if (window.NotificationService?.showToast) {
                    window.NotificationService.showToast(
                        nextPaused
                            ? "⏸️ PAUSA GLOBAL ACTIVADA: Ninguna notificación push saldrá a los jugadores."
                            : "▶️ Envíos Push reanudados (siguen requiriendo tu validación manual).",
                        nextPaused ? "warning" : "success"
                    );
                }
            } catch (err) {
                alert("Error cambiando Pausa Global: " + (err.message || err));
            }
        }

        async toggleApprovalRequired() {
            const nextRequired = !this.gateConfig.approvalRequired;
            if (!nextRequired) {
                const ok = window.confirm("⚠️ ¿Seguro que quieres DESACTIVAR la validación manual obligatoria?\n\nSi la desactivas, las automatizaciones volverían a enviar push sin preguntarte.");
                if (!ok) return;
            }
            try {
                await this._savePushGatePatch({ approvalRequired: nextRequired });
                this.render();
                if (window.NotificationService?.showToast) {
                    window.NotificationService.showToast(
                        nextRequired
                            ? "🛡️ Validación Final Obligatoria ACTIVADA (Opción A)."
                            : "⚠️ Validación manual desactivada.",
                        nextRequired ? "success" : "warning"
                    );
                }
            } catch (err) {
                alert("Error actualizando modo de validación: " + (err.message || err));
            }
        }

        updatePendingField(queueId, field, value) {
            const item = this.pendingQueue.find(q => String(q.id) === String(queueId));
            if (!item) return;
            item[field] = value;
            const prevTitleEl = document.getElementById(`pq-preview-title-${queueId}`);
            const prevBodyEl = document.getElementById(`pq-preview-body-${queueId}`);
            if (field === 'title' && prevTitleEl) prevTitleEl.textContent = value || 'Sin título';
            if (field === 'body' && prevBodyEl) prevBodyEl.textContent = value || '';
        }

        async testPendingInMyPhone(queueId) {
            const item = this.pendingQueue.find(q => String(q.id) === String(queueId));
            if (!item) return;

            const titleEl = document.getElementById(`pq-title-${queueId}`);
            const bodyEl = document.getElementById(`pq-body-${queueId}`);
            const title = (titleEl ? titleEl.value : item.title || '').trim();
            const body = (bodyEl ? bodyEl.value : item.body || '').trim();
            const url = item.url || 'dashboard';

            if (!title || !body) {
                alert("Escribe título y mensaje antes de probar.");
                return;
            }

            this.processingQueueId = queueId;
            this.render();

            try {
                const myUid = window.auth?.currentUser?.uid || window.AdminAuth?.user?.uid || window.Store?.getState('currentUser')?.uid;
                let sentViaCloud = false;

                if (window.firebase && typeof window.firebase.functions === 'function') {
                    try {
                        const fn = window.firebase.functions().httpsCallable('sendTestPushToSelf');
                        const res = await fn({ title, body, url, targetUserId: myUid });
                        if (res?.data?.success) {
                            sentViaCloud = true;
                        }
                    } catch (fnErr) {
                        console.warn("⚠️ [PushTestSelf] Callable no disponible, usando prueba local/privada:", fnErr.message);
                    }
                }

                if (!sentViaCloud) {
                    if (myUid && window.db) {
                        await window.db.collection('players').doc(myUid).collection('notifications').add({
                            title: `[PRUEBA] ${title}`,
                            body,
                            read: false,
                            isSuperAdminTest: true,
                            type: 'superadmin_test',
                            timestamp: (window.firebase?.firestore?.FieldValue?.serverTimestamp?.()) || new Date(),
                            data: { url, type: 'superadmin_test' }
                        });
                    }
                    if (window.NotificationService?.showNativeNotification) {
                        window.NotificationService.showNativeNotification(`[PRUEBA] ${title}`, body, { url, id: 'test_' + queueId });
                    }
                    if (window.NotificationService?.showInAppToast) {
                        window.NotificationService.showInAppToast(`[PRUEBA] ${title}`, body, 'info', url);
                    }
                }

                if (window.PremiumModal?.alert) {
                    await window.PremiumModal.alert({
                        title: "📱 PRUEBA ENVIADA SOLO A TU MÓVIL",
                        message: `Se ha enviado una vista previa únicamente a tu dispositivo/cuenta (${sentViaCloud ? 'vía Push FCM directo' : 'vía notificación privada'}).<br><br><strong>Ningún jugador ha recibido nada.</strong>`,
                        type: 'success'
                    });
                } else {
                    alert("📱 Prueba enviada únicamente a tu móvil/dispositivo (0 jugadores notificados).");
                }
            } catch (err) {
                alert("Error enviando prueba a tu móvil: " + (err.message || err));
            } finally {
                this.processingQueueId = null;
                this.render();
            }
        }

        async approveAndSendPending(queueId) {
            if (this.gateConfig.globalPaused) {
                alert("⏸️ La Pausa Global de Push está activada. Pulsa 'Reanudar Push' primero si quieres enviar un aviso.");
                return;
            }

            const item = this.pendingQueue.find(q => String(q.id) === String(queueId));
            if (!item) return;

            const titleEl = document.getElementById(`pq-title-${queueId}`);
            const bodyEl = document.getElementById(`pq-body-${queueId}`);
            const title = (titleEl ? titleEl.value : item.title || '').trim();
            const body = (bodyEl ? bodyEl.value : item.body || '').trim();
            const url = item.url || 'dashboard';
            const topic = item.topic || 'all_players';

            if (!title || !body) {
                alert("El título y el mensaje no pueden estar vacíos.");
                return;
            }

            const limitWarning = this.sentTodayCount >= this.gateConfig.maxBroadcastsPerDay
                ? `<div style="margin-top:10px; padding:8px 10px; border-radius:8px; background:#fef2f2; color:#b91c1c; font-weight:800; font-size:0.82rem;">⚠️ AVISO ANTI-SATURACIÓN: Ya has enviado ${this.sentTodayCount} comunicados hoy (límite recomendado: ${this.gateConfig.maxBroadcastsPerDay}/día).</div>`
                : '';

            let confirmed = false;
            if (window.PremiumModal?.confirm) {
                confirmed = await window.PremiumModal.confirm({
                    title: "✅ ¿APROBAR Y ENVIAR A TODOS LOS JUGADORES?",
                    message: `Este aviso se enviará <strong>UNA SOLA VEZ</strong> al móvil de los jugadores (topic: <code>${escapeHtml(topic)}</code>):<br><br><strong>${escapeHtml(title)}</strong><br><span style="color:#475569;">${escapeHtml(body)}</span>${limitWarning}`,
                    confirmText: "SÍ, ENVIAR AHORA",
                    cancelText: "CANCELAR",
                    type: 'info'
                });
            } else {
                confirmed = window.confirm(`¿Enviar este aviso UNA sola vez a los jugadores?\n\n${title}\n\n${body}`);
            }

            if (!confirmed) return;

            this.processingQueueId = queueId;
            this.render();

            try {
                let sentViaCallable = false;
                if (window.firebase && typeof window.firebase.functions === 'function') {
                    try {
                        const fn = window.firebase.functions().httpsCallable('approveAndSendPendingPush');
                        const res = await fn({ queueId, title, body, url, topic });
                        if (res?.data?.success) sentViaCallable = true;
                    } catch (fnErr) {
                        console.warn("⚠️ [ApprovePush] Callable no disponible aún, usando flujo SuperAdmin directo en Firestore:", fnErr.message);
                    }
                }

                if (!sentViaCallable) {
                    if (!window.db) throw new Error("Firestore no disponible.");
                    const uid = window.auth?.currentUser?.uid || window.AdminAuth?.user?.uid || 'super_admin';
                    const reviewerName = window.AdminAuth?.user?.name || 'SuperAdmin';
                    const ts = (window.firebase?.firestore?.FieldValue?.serverTimestamp?.()) || new Date();

                    const bRef = await window.db.collection('broadcasts').add({
                        title,
                        body,
                        message: body,
                        url,
                        topic,
                        icon: item.icon || 'bullhorn',
                        authorName: reviewerName,
                        author_name: reviewerName,
                        createdBy: uid,
                        approvedBySuperAdmin: true,
                        approvedByUid: uid,
                        fromQueueId: queueId,
                        source: item.source || 'pending_queue',
                        type: (item.extraData && item.extraData.type) || 'broadcast',
                        status: 'published',
                        createdAt: new Date().toISOString(),
                        timestamp: ts
                    });

                    await window.db.collection('pending_push_queue').doc(queueId).set({
                        status: 'approved_sent',
                        title,
                        body,
                        url,
                        topic,
                        sentBroadcastId: bRef.id,
                        reviewedBy: uid,
                        reviewedByName: reviewerName,
                        reviewedAt: ts
                    }, { merge: true });
                }

                this.pendingQueue = this.pendingQueue.filter(q => String(q.id) !== String(queueId));
                if (window.PremiumModal?.alert) {
                    await window.PremiumModal.alert({
                        title: "✅ PUSH APROBADA Y ENVIADA",
                        message: `El aviso <strong>${escapeHtml(title)}</strong> se ha emitido 1 sola vez por canal oficial.`,
                        type: 'success'
                    });
                }
                await this.loadData();
                this.render();
            } catch (err) {
                alert("Error al aprobar y enviar: " + (err.message || err));
            } finally {
                this.processingQueueId = null;
                this.render();
            }
        }

        async rejectPending(queueId) {
            this.processingQueueId = queueId;
            this.render();
            try {
                if (window.db) {
                    const uid = window.auth?.currentUser?.uid || window.AdminAuth?.user?.uid || 'super_admin';
                    await window.db.collection('pending_push_queue').doc(queueId).set({
                        status: 'rejected',
                        reviewedBy: uid,
                        reviewedAt: (window.firebase?.firestore?.FieldValue?.serverTimestamp?.()) || new Date()
                    }, { merge: true });
                }
                this.pendingQueue = this.pendingQueue.filter(q => String(q.id) !== String(queueId));
                if (window.NotificationService?.showToast) {
                    window.NotificationService.showToast("🗑️ Aviso descartado (no se envió a ningún jugador).", "info");
                }
            } catch (err) {
                alert("Error al descartar: " + (err.message || err));
            } finally {
                this.processingQueueId = null;
                this.render();
            }
        }

        async rejectAllPending() {
            if (this.pendingQueue.length === 0) return;
            const ok = window.confirm(`¿Descartar los ${this.pendingQueue.length} avisos pendientes de tu bandeja? Ningún jugador recibirá notificación.`);
            if (!ok) return;

            try {
                if (window.db) {
                    const uid = window.auth?.currentUser?.uid || window.AdminAuth?.user?.uid || 'super_admin';
                    const ts = (window.firebase?.firestore?.FieldValue?.serverTimestamp?.()) || new Date();
                    const batch = window.db.batch();
                    this.pendingQueue.forEach(q => {
                        batch.set(window.db.collection('pending_push_queue').doc(q.id), {
                            status: 'rejected',
                            reviewedBy: uid,
                            reviewedAt: ts
                        }, { merge: true });
                    });
                    await batch.commit();
                }
                this.pendingQueue = [];
                this.render();
                if (window.NotificationService?.showToast) {
                    window.NotificationService.showToast("🧹 Bandeja de validación vaciada sin enviar nada a jugadores.", "info");
                }
            } catch (err) {
                alert("Error vaciando bandeja: " + (err.message || err));
            }
        }

        async fetchPurgedCount() {
            try {
                if (window.db) {
                    const snap = await window.db.collection('system_config').doc('purged_notifications').get();
                    if (snap.exists) {
                        const data = snap.data() || {};
                        if (typeof data.purgedCount === 'number') {
                            return data.purgedCount;
                        }
                        if (Array.isArray(data.purgedIds)) {
                            return data.purgedIds.length;
                        }
                    }
                }
                if (window.NotificationService?.globalPurgedIds) {
                    return window.NotificationService.globalPurgedIds.size;
                }
            } catch (e) {
                console.warn("⚠️ [AdminNotificationsManager] No se pudo leer purged_notifications:", e);
            }
            return 0;
        }

        applyFilters() {
            const query = (this.searchQuery || '').toLowerCase().trim();
            const cat = this.selectedCategory;

            this.filteredItems = this.items.filter(item => {
                // Filtro por categoría
                if (cat === 'broadcast' && item.type !== 'broadcast') return false;
                if (cat === 'system' && item.type !== 'system') return false;
                if ((cat === 'cancelled' || cat === 'event_cancelled') && item.type !== 'event_cancelled' && !item.isCancelled) return false;

                // Filtro por texto
                if (query) {
                    const titleText = (item.title || '').toLowerCase();
                    const bodyText = (item.body || '').toLowerCase();
                    const authorText = (item.authorName || '').toLowerCase();
                    const targetText = (item.targetCount || '').toLowerCase();
                    if (!titleText.includes(query) && !bodyText.includes(query) && !authorText.includes(query) && !targetText.includes(query)) {
                        return false;
                    }
                }

                return true;
            });
        }

        onSearch(val) {
            this.searchQuery = val;
            this.applyFilters();
            this.renderListOnly();
        }

        onCategoryChange(val) {
            this.selectedCategory = val;
            this.applyFilters();
            this.renderListOnly();
        }

        async refresh() {
            const refreshBtn = document.getElementById('notif-manager-refresh-btn');
            if (refreshBtn) {
                refreshBtn.innerHTML = '<i class="fas fa-rotate fa-spin"></i> Refrescando...';
                refreshBtn.disabled = true;
            }
            await this.loadData();
            this.render();
        }

        /**
         * Purgar en masa todas las notificaciones caducadas, pasadas o canceladas de todas las cuentas
         */
        async purgeExpiredAndOld() {
            const btn = document.getElementById('notif-manager-purge-old-btn') || document.getElementById('notif-manager-purge-expired-btn');
            let confirmed = false;

            if (window.PremiumModal && typeof window.PremiumModal.confirm === 'function') {
                confirmed = await window.PremiumModal.confirm({
                    title: "¿Purgar notificaciones y eventos antiguos de todas las cuentas?",
                    message: "Se purgarán y bloquearán globalmente todas las notificaciones de eventos pasados, entrenos cancelados antiguos y alertas obsoletas para todos los jugadores.",
                    confirmText: "PURGAR MASIVAMENTE",
                    cancelText: "CANCELAR",
                    type: 'danger'
                });
            } else {
                confirmed = window.confirm("¿Purgar notificaciones y eventos antiguos de todas las cuentas?\n\nSe purgarán y bloquearán globalmente todas las notificaciones de eventos pasados, entrenos cancelados antiguos y alertas obsoletas para todos los jugadores.");
            }

            if (!confirmed) return;

            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Purgando masivamente...';
                btn.style.opacity = '0.7';
            }

            try {
                let result = null;
                if (window.AdminNotifications && typeof window.AdminNotifications.purgeExpiredAndOldNotifications === 'function') {
                    result = await window.AdminNotifications.purgeExpiredAndOldNotifications();
                } else if (window.NotificationService && typeof window.NotificationService.purgeExpiredAndOldNotifications === 'function') {
                    result = await window.NotificationService.purgeExpiredAndOldNotifications();
                } else if (window.NotificationServiceClass && typeof window.NotificationServiceClass.purgeExpiredAndOldNotifications === 'function') {
                    result = await window.NotificationServiceClass.purgeExpiredAndOldNotifications();
                } else {
                    throw new Error("El servicio de purga masiva no está disponible en este momento.");
                }

                const totalPurged = result?.purgedCount || result?.deletedFromPlayersCount || 0;

                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "🧹 PURGA MASIVA COMPLETADA",
                        message: `Se han purgado y bloqueado globalmente <strong>${totalPurged}</strong> notificaciones y convocatorias antiguas en las cuentas de los jugadores.`,
                        type: 'success'
                    });
                } else {
                    alert(`✅ Purga masiva completada: ${totalPurged} notificaciones y convocatorias retiradas.`);
                }

                await this.loadData();
                this.render();
            } catch (err) {
                console.error("❌ Error en purga masiva:", err);
                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "❌ ERROR EN LA PURGA MASIVA",
                        message: "Ocurrió un error al purgar las notificaciones antiguas: " + (err.message || err),
                        type: 'danger'
                    });
                } else {
                    alert("Error en la purga: " + (err.message || err));
                }
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-broom"></i> 🧹 Purgar Antiguas y Caducadas';
                    btn.style.opacity = '1';
                }
            }
        }

        /**
         * Purgar absolutamente TODAS las notificaciones del club (Purga Total: 0 Notificaciones activas)
         */
        async purgeAllNotifications() {
            const btn = document.getElementById('notif-manager-purge-all-btn');
            let confirmed = false;

            if (window.PremiumModal && typeof window.PremiumModal.confirm === 'function') {
                confirmed = await window.PremiumModal.confirm({
                    title: "💥 ¿VACIAR Y PURGAR TODAS LAS NOTIFICACIONES?",
                    message: "<strong>¡Atención!</strong> Se eliminarán permanentemente <strong>TODOS</strong> los comunicados oficiales ('broadcasts') y <strong>TODAS</strong> las notificaciones de las cuentas de los jugadores del club. El contador quedará en 0 absoluto.",
                    confirmText: "SÍ, VACIAR TODO",
                    cancelText: "CANCELAR",
                    type: 'danger'
                });
            } else {
                confirmed = window.confirm("💥 ¿VACIAR Y PURGAR TODAS LAS NOTIFICACIONES?\n\n¡Atención! Se eliminarán permanentemente TODOS los comunicados oficiales ('broadcasts') y TODAS las notificaciones de las cuentas de los jugadores del club. El contador quedará en 0 absoluto.");
            }

            if (!confirmed) return;

            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Vaciando todo...';
                btn.style.opacity = '0.7';
            }

            try {
                let result = null;
                if (window.NotificationService && typeof window.NotificationService.purgeExpiredAndOldNotifications === 'function') {
                    result = await window.NotificationService.purgeExpiredAndOldNotifications({ all: true });
                } else if (window.AdminNotifications && typeof window.AdminNotifications.purgeAllNotifications === 'function') {
                    result = await window.AdminNotifications.purgeAllNotifications();
                } else if (window.NotificationServiceClass && typeof window.NotificationServiceClass.purgeExpiredAndOldNotifications === 'function') {
                    result = await window.NotificationServiceClass.purgeExpiredAndOldNotifications({ all: true });
                } else {
                    throw new Error("El servicio de purga total no está disponible.");
                }

                const totalPurged = result?.purgedCount || 0;
                const bcPurged = result?.purgedBroadcastsCount || 0;
                const plPurged = result?.deletedFromPlayersCount || 0;

                // Limpieza instantánea reactiva
                this.items = [];
                this.filteredItems = [];
                this.purgedCount = 0;
                this.render();

                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "💥 PURGA TOTAL COMPLETADA",
                        message: `Bandejas 100% limpias: Se han eliminado <strong>${totalPurged}</strong> registros (${bcPurged} comunicados oficiales en broadcasts y ${plPurged} en jugadores). Contadores restablecidos a 0.`,
                        type: 'success'
                    });
                } else {
                    alert(`✅ Purga total completada: ${totalPurged} registros eliminados.`);
                }

                await this.loadData();
                this.render();
            } catch (err) {
                console.error("❌ Error en purga total:", err);
                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "❌ ERROR EN LA PURGA TOTAL",
                        message: "Ocurrió un error al vaciar las notificaciones: " + (err.message || err),
                        type: 'danger'
                    });
                } else {
                    alert("Error en la purga total: " + (err.message || err));
                }
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-radiation"></i> 💥 Purga Total (Vaciar Todo)';
                    btn.style.opacity = '1';
                }
            }
        }

        /**
         * Vaciar permanentemente el historial acumulado de purgas realizadas (contador a 0)
         */
        async clearPurgedRegistry() {
            let confirmed = false;
            if (window.PremiumModal && typeof window.PremiumModal.confirm === 'function') {
                confirmed = await window.PremiumModal.confirm({
                    title: "🗑️ ¿VACIAR HISTORIAL DE PURGAS REALIZADAS?",
                    message: "Esta acción <strong>eliminará para siempre</strong> el registro acumulado de purgas realizadas y dejará el contador en <strong>0</strong>. El bloqueo de seguridad seguirá activo para que las alertas antiguas no vuelvan a salir jamás.",
                    confirmText: "VACIAR Y PONER A 0",
                    cancelText: "CANCELAR",
                    type: 'danger'
                });
            } else {
                confirmed = window.confirm("¿Vaciar permanentemente el historial de purgas realizadas y poner el contador a 0?");
            }

            if (!confirmed) return;

            const btn = document.getElementById('btn-clear-purged-registry');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Vaciando...';
                btn.style.opacity = '0.7';
            }

            try {
                if (window.NotificationService && typeof window.NotificationService.resetPurgedRegistry === 'function') {
                    await window.NotificationService.resetPurgedRegistry();
                } else if (window.AdminNotifications && typeof window.AdminNotifications.resetPurgedRegistry === 'function') {
                    await window.AdminNotifications.resetPurgedRegistry();
                } else if (window.NotificationServiceClass && typeof window.NotificationServiceClass.resetPurgedRegistry === 'function') {
                    await window.NotificationServiceClass.resetPurgedRegistry();
                }

                this.purgedCount = 0;
                await this.loadData();
                this.render();

                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "🧹 HISTORIAL DE PURGAS VACIADO",
                        message: "El registro de purgas realizadas se ha vaciado por completo para siempre. El contador ha quedado en 0 y la base de datos optimizada.",
                        type: 'success'
                    });
                } else {
                    alert("✅ Historial de purgas vaciado con éxito (contador a 0).");
                }
            } catch (err) {
                console.error("❌ Error vaciando historial de purgas:", err);
                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "❌ ERROR AL VACIAR PURGAS",
                        message: "Ocurrió un error al vaciar el registro: " + (err.message || err),
                        type: 'danger'
                    });
                } else {
                    alert("Error: " + (err.message || err));
                }
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-broom"></i> Vaciar';
                    btn.style.opacity = '1';
                }
            }
        }

        /**
         * Prueba interactiva en el dispositivo actual del Administrador
         */
        async testDevicePushNow() {
            const btn = document.getElementById('notif-manager-test-device-btn');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Probando...';
            }

            try {
                if (window.NotificationService && typeof window.NotificationService.testLocalPushNotification === 'function') {
                    await window.NotificationService.testLocalPushNotification();
                } else if (window.NotificationUi && typeof window.NotificationUi.testPushAlert === 'function') {
                    await window.NotificationUi.testPushAlert();
                } else {
                    if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                        window.NotificationUi.playNotificationSound();
                    }
                    if (window.NotificationService && typeof window.NotificationService.showInAppToast === 'function') {
                        window.NotificationService.showInAppToast("🎾 ¡Prueba de Notificación!", "Dispositivo verificado correctamente.");
                    }
                }
                this.renderPushStatusBox();
            } catch (err) {
                console.error("❌ Error en prueba local de push:", err);
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-bolt"></i> 🧪 Probar Aviso en mi Dispositivo (Sonido + Toast + Push)';
                }
            }
        }

        /**
         * Solicitar activación de push en el dispositivo actual
         */
        async enablePushOnDevice() {
            try {
                if (window.NotificationService && typeof window.NotificationService.requestPushPermission === 'function') {
                    const granted = await window.NotificationService.requestPushPermission();
                    if (granted) {
                        if (window.NotificationUi && typeof window.NotificationUi.playNotificationSound === 'function') {
                            window.NotificationUi.playNotificationSound();
                        }
                        if (window.NotificationService.showInAppToast) {
                            window.NotificationService.showInAppToast("🔔 ¡Notificaciones Push Activadas!", "Recibirás todos los avisos y comunicados.", "success");
                        }
                    }
                }
                this.renderPushStatusBox();
            } catch (e) {
                console.warn("⚠️ Aviso al activar push en dispositivo:", e);
            }
        }

        renderPushStatusBox() {
            const box = document.getElementById('notif-device-push-status-card');
            if (box) {
                box.outerHTML = this.getPushStatusCardHTML();
            }
        }

        getPushStatusCardHTML() {
            const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
            const isGranted = perm === 'granted';
            const isDenied = perm === 'denied';
            const isDefault = perm === 'default';

            let statusColor = isGranted ? '#65a30d' : (isDenied ? '#dc2626' : '#d97706');
            let statusBg = isGranted ? 'rgba(204, 255, 0, 0.12)' : (isDenied ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)');
            let statusBorder = isGranted ? 'rgba(204, 255, 0, 0.35)' : (isDenied ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)');
            let statusText = isGranted ? 'ACTIVO Y CONCEDIDO 🔔' : (isDenied ? 'BLOQUEADO EN EL NAVEGADOR ❌' : 'PENDIENTE DE ACTIVAR ⚠️');
            let statusDesc = isGranted 
                ? 'Tu dispositivo recibe notificaciones push, avisos in-app en pantalla y sonido oficial.'
                : (isDenied 
                    ? 'Las notificaciones están bloqueadas en los ajustes de tu navegador. Haz clic en el candado de la barra de direcciones para permitirlas.'
                    : 'Aún no has concedido permisos para recibir notificaciones en este navegador / teléfono.');

            return `
                <div id="notif-device-push-status-card" style="background: ${statusBg}; border: 1px solid ${statusBorder}; border-radius: 16px; padding: 1.25rem 1.5rem; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                    <div style="display: flex; align-items: center; gap: 14px; max-width: 650px;">
                        <div style="width: 44px; height: 44px; border-radius: 12px; background: #ffffff; color: ${statusColor}; display: flex; align-items: center; justify-content: center; font-size: 1.3rem; box-shadow: 0 2px 8px rgba(0,0,0,0.06); flex-shrink: 0;">
                            <i class="fas ${isGranted ? 'fa-bell' : (isDenied ? 'fa-bell-slash' : 'fa-bell')}"></i>
                        </div>
                        <div>
                            <div style="font-size: 0.72rem; font-weight: 900; text-transform: uppercase; color: ${statusColor}; letter-spacing: 0.8px;">
                                Estado Push en tu Dispositivo: <span style="background: #ffffff; padding: 2px 8px; border-radius: 6px; margin-left: 4px;">${statusText}</span>
                            </div>
                            <div style="font-size: 0.82rem; color: #475569; margin-top: 3px; font-weight: 600;">
                                ${statusDesc}
                            </div>
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                        ${!isGranted ? `
                            <button onclick="window.AdminNotificationsManagerCtrl.enablePushOnDevice()" 
                                    style="background: #0f172a; color: #CCFF00; border: 1px solid rgba(204, 255, 0, 0.4); padding: 9px 15px; border-radius: 10px; font-weight: 850; font-size: 0.78rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                                <i class="fas fa-toggle-on"></i> Activar Notificaciones Push Ahora
                            </button>
                        ` : ''}
                        <button id="notif-manager-test-device-btn"
                                onclick="window.AdminNotificationsManagerCtrl.testDevicePushNow()" 
                                style="background: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; padding: 9px 16px; border-radius: 10px; font-weight: 850; font-size: 0.78rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
                            <i class="fas fa-bolt" style="color: #ea580c;"></i> 🧪 Probar Aviso en mi Dispositivo (Sonido + Toast + Push)
                        </button>
                    </div>
                </div>
            `;
        }

        async triggerDailyNewsPush() {
            return this.testDailyNewsPush();
        }

        async testDailyNewsPush() {
            const btn = document.getElementById('notif-manager-test-daily-news-btn');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparando en bandeja...';
                btn.style.opacity = '0.7';
            }

            try {
                let result = null;
                if (window.NotificationService && typeof window.NotificationService.sendDailyNewsPushNow === 'function') {
                    try {
                        result = await window.NotificationService.sendDailyNewsPushNow({ force: true, queueOnly: true });
                    } catch (nsErr) {
                        console.warn("⚠️ NotificationService.sendDailyNewsPushNow falló, intentando directo:", nsErr);
                    }
                }

                if (!result && window.NotificationServiceClass && typeof window.NotificationServiceClass.sendDailyNewsPushNow === 'function') {
                    try {
                        result = await window.NotificationServiceClass.sendDailyNewsPushNow({ force: true, queueOnly: true });
                    } catch (nscErr) {
                        console.warn("⚠️ NotificationServiceClass.sendDailyNewsPushNow falló:", nscErr);
                    }
                }

                if (!result && window.firebase && typeof window.firebase.functions === 'function') {
                    try {
                        const sendCallable = window.firebase.functions().httpsCallable('sendDailyNewsPushNow');
                        const res = await sendCallable({ force: true, queueOnly: true });
                        result = res && res.data ? res.data : res;
                    } catch (funcErr) {
                        console.warn("⚠️ Cloud Function no disponible, usando encolado directo:", funcErr.message);
                    }
                }

                if (!result) {
                    result = await this.emitDailyNewsDirectly();
                }

                const articleTitle = result?.title || result?.articleTitle || result?.article?.title || result?.newsTitle || 'Noticia SomosPadel Journal';

                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "🛡️ NOTICIA PREPARADA EN BANDEJA",
                        message: `Se ha añadido a tu Bandeja de Validación Final: <strong>${escapeHtml(articleTitle)}</strong>.<br><br>Ningún jugador ha recibido notificación todavía. Revísala arriba, pruébala en tu móvil si quieres o apruébala cuando decidas.`,
                        type: 'success'
                    });
                } else {
                    alert(`Noticia preparada en tu Bandeja de Validación Final: ${articleTitle}`);
                }

                try {
                    await this.refresh();
                } catch (refreshErr) {
                    console.warn("⚠️ [AdminNotificationsManager] Aviso al refrescar vista:", refreshErr);
                }
            } catch (err) {
                console.error("❌ Error preparando noticia del día:", err);
                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "❌ ERROR AL PREPARAR NOTICIA",
                        message: "Ocurrió un error al preparar la noticia: " + (err.message || err),
                        type: 'danger'
                    });
                } else {
                    alert("Error al preparar noticia: " + (err.message || err));
                }
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-newspaper"></i> 📰 Preparar Noticia del Día';
                    btn.style.opacity = '1';
                }
            }
        }

        /**
         * Encolado directo en 'pending_push_queue' (Opción A: jamás envía push directo a jugadores)
         */
        async emitDailyNewsDirectly() {
            if (!window.db) {
                return { success: true, queued: true, title: '¡Llegan las Notificaciones Push en Vivo a SomosPadel Barcelona!', articleTitle: '¡Llegan las Notificaciones Push en Vivo a SomosPadel Barcelona!' };
            }

            const curated = [
                {
                    id: 'app-noticia-notificaciones-push-movil',
                    title: '¡Llegan las Notificaciones Push en Vivo a SomosPadel Barcelona!',
                    summary: 'Ya están activas las notificaciones push en tiempo real en la app: avisos de torneos, entrenos técnicos y bajas de última hora en un solo toque.',
                    category: '🚀 NOVEDADES APP'
                },
                {
                    id: 'cultura-fair-play',
                    title: "Cultura Fair Play: Protocolo de Convivencia y Regla de 'Dos Bolas' ante Dudas",
                    summary: 'El respeto al rival y la honestidad en cada bote definen a SomosPadel Barcelona. Descubre el código de etiqueta y cómo resolver bolas dudosas con deportividad ejemplar.',
                    category: '🤝 COMUNIDAD'
                },
                {
                    id: 'match-point-oro',
                    title: 'El Punto de Oro (40-40): Psicología y Táctica de Resto sin Margen de Error',
                    summary: 'Sin ventajas ni segundas oportunidades: una sola bola decide el juego. Estrategias frías de resto, elección del receptor y gestión de la adrenalina.',
                    category: '🧠 MENTAL'
                }
            ];

            const todayDay = new Date().getDate();
            const article = curated[todayDay % curated.length] || curated[0];
            const title = `📰 NOTICIA DEL DÍA: ${article.title}`;
            const body = article.summary;
            const targetUrl = `dashboard?article=${article.id}`;
            const todayStr = new Date().toISOString().split('T')[0];
            const timestamp = (window.firebase?.firestore?.FieldValue?.serverTimestamp?.()) || new Date();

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
                    category: article.category
                }
            });

            return {
                success: true,
                queued: true,
                queueId: queueRef.id,
                title: title,
                articleTitle: article.title,
                article: article
            };
        }

        async confirmDelete(itemId) {
            const item = this.items.find(i => String(i.id) === String(itemId));
            if (!item) {
                console.warn("Notificación no encontrada:", itemId);
                return;
            }

            let confirmed = false;
            if (window.PremiumModal && typeof window.PremiumModal.confirm === 'function') {
                confirmed = await window.PremiumModal.confirm({
                    title: "¿Eliminar esta notificación de TODAS las cuentas?",
                    message: "Esta acción eliminará el mensaje permanentemente de la bandeja y teléfonos de todos los jugadores del club.",
                    confirmText: "ELIMINAR DE TODAS LAS CUENTAS",
                    cancelText: "CANCELAR",
                    type: 'danger'
                });
            } else {
                confirmed = window.confirm("¿Eliminar esta notificación de TODAS las cuentas?\n\nEsta acción eliminará el mensaje permanentemente de la bandeja y teléfonos de todos los jugadores del club.");
            }

            if (!confirmed) return;

            this.deletingId = itemId;
            this.updateCardLoading(itemId, true);

            try {
                const broadcastId = item.broadcastId || item.data?.broadcastId || item.id;
                const eventId = item.data?.eventId || item.eventId;
                const meta = {
                    broadcastId: broadcastId,
                    eventId: eventId,
                    title: item.title
                };
                let result = null;

                if (window.AdminNotifications && typeof window.AdminNotifications.deleteGlobal === 'function') {
                    result = await window.AdminNotifications.deleteGlobal(item.id, meta);
                } else if (window.NotificationService && typeof window.NotificationService.deleteNotificationGlobally === 'function') {
                    result = await window.NotificationService.deleteNotificationGlobally(item.id, meta);
                } else {
                    throw new Error("El servicio de eliminación global no está disponible en este momento.");
                }

                // Feedback visual de éxito
                const deletedCount = result?.deletedFromPlayersCount || 0;

                // 1. Limpieza instantánea en caliente en memoria para feedback inmediato
                this.items = this.items.filter(i => String(i.id) !== String(itemId) && (!meta.broadcastId || String(i.broadcastId || i.id) !== String(meta.broadcastId)));
                this.purgedCount++;
                this.applyFilters();
                this.render();

                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "🗑️ PURGA GLOBAL COMPLETADA",
                        message: `La notificación "<strong>${escapeHtml(item.title)}</strong>" se ha eliminado permanentemente de todas las cuentas (${deletedCount} alertas retiradas).`,
                        type: 'success'
                    });
                } else {
                    alert(`✅ Notificación purgada con éxito (${deletedCount} alertas retiradas).`);
                }

                // 2. Refrescar datos reales consolidados de Firestore
                await this.loadData();
                this.render();
            } catch (err) {
                console.error("❌ Error durante la purga global:", err);
                if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                    await window.PremiumModal.alert({
                        title: "❌ ERROR EN LA PURGA",
                        message: "Ocurrió un error al eliminar la notificación: " + (err.message || err),
                        type: 'danger'
                    });
                } else {
                    alert("Error: " + (err.message || err));
                }
                this.updateCardLoading(itemId, false);
            } finally {
                this.deletingId = null;
            }
        }

        updateCardLoading(itemId, isLoading) {
            const btn = document.getElementById(`btn-purge-${itemId}`);
            if (btn) {
                if (isLoading) {
                    btn.disabled = true;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Purgando de todas las cuentas...';
                    btn.style.opacity = '0.7';
                } else {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-trash-alt"></i> ELIMINAR DE TODAS LAS CUENTAS';
                    btn.style.opacity = '1';
                }
            }
        }

        render() {
            if (typeof document === 'undefined') return;
            const container = document.getElementById('content-area');
            if (!container) return;

            const totalActive = this.items.length;
            const officialBroadcasts = this.items.filter(i => i.type === 'broadcast').length;
            const cancelledCount = this.items.filter(i => i.type === 'event_cancelled' || i.isCancelled).length;
            const purgesDone = this.purgedCount;

            container.innerHTML = `
                <div class="glass-card-enterprise animate-fade-in" style="padding: 2.5rem; max-width: 1200px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.04);">
                    
                    <!-- 1. CABECERA ENTERPRISE & DEPORTIVA -->
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1.5rem; margin-bottom: 2rem; border-bottom: 1px solid #f1f5f9; padding-bottom: 1.5rem;">
                        <div style="max-width: 780px;">
                            <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(239, 68, 68, 0.1); color: #dc2626; padding: 4px 12px; border-radius: 20px; font-size: 0.72rem; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 10px; border: 1px solid rgba(239, 68, 68, 0.2);">
                                <i class="fas fa-shield-virus"></i> Seguridad & Moderación Global
                            </div>
                            <h2 style="color: #0f172a; margin: 0 0 6px 0; font-size: 1.85rem; font-weight: 950; display: flex; align-items: center; gap: 12px; letter-spacing: -0.5px;">
                                <span>🔔 GESTOR GLOBAL DE NOTIFICACIONES</span>
                                <span style="background: #ef4444; color: #ffffff; font-size: 0.65rem; font-weight: 950; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px;">SUPERADMIN</span>
                            </h2>
                            <p style="color: #64748b; font-size: 0.95rem; margin: 0; line-height: 1.5;">
                                Elimina notificaciones masivas de TODAS las cuentas de jugadores para mantener la bandeja limpia y sin avisos innecesarios.
                            </p>
                        </div>
                        <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
                            <button id="notif-manager-purge-old-btn" 
                                    onclick="window.AdminNotificationsManagerCtrl.purgeExpiredAndOld()" 
                                    class="btn-danger-pro" 
                                    style="background: #dc2626 !important; color: #ffffff !important; border: 1px solid #b91c1c !important; font-weight: 900 !important; font-size: 0.88rem !important; padding: 11px 18px !important; border-radius: 12px !important; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(220, 38, 38, 0.3); cursor: pointer; transition: transform 0.15s ease;"
                                    title="Purgar masivamente eventos pasados, entrenos cancelados y notificaciones caducadas">
                                <i class="fas fa-broom"></i> 🧹 Purgar Antiguas y Caducadas
                            </button>
                            <button id="notif-manager-purge-all-btn" 
                                    onclick="window.AdminNotificationsManagerCtrl.purgeAllNotifications()" 
                                    class="btn-danger-pro" 
                                    style="background: #7f1d1d !important; color: #fecaca !important; border: 1px solid #ef4444 !important; font-weight: 900 !important; font-size: 0.88rem !important; padding: 11px 18px !important; border-radius: 12px !important; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(127, 29, 29, 0.4); cursor: pointer; transition: transform 0.15s ease;"
                                    title="Vaciar absolutamente todas las notificaciones y comunicados de todos los jugadores (0 notificaciones)">
                                <i class="fas fa-radiation"></i> 💥 Purga Total (Vaciar Todo)
                            </button>
                            <button id="notif-manager-test-daily-news-btn" 
                                    onclick="window.AdminNotificationsManagerCtrl.triggerDailyNewsPush ? window.AdminNotificationsManagerCtrl.triggerDailyNewsPush() : window.AdminNotificationsManagerCtrl.testDailyNewsPush()" 
                                    class="btn-secondary-pro" 
                                    style="background: #0284c7 !important; color: #ffffff !important; border: 1px solid #0369a1 !important; font-weight: 900 !important; font-size: 0.88rem !important; padding: 11px 18px !important; border-radius: 12px !important; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(2, 132, 199, 0.3); cursor: pointer; transition: transform 0.15s ease;"
                                    title="Prepara la Noticia del Día en tu Bandeja de Validación Final (sin enviar a jugadores)">
                                <i class="fas fa-newspaper"></i> 📰 Preparar Noticia del Día
                            </button>
                            <button onclick="window.emitAdminBroadcast ? window.emitAdminBroadcast() : (window.AdminNotifications && window.AdminNotifications.openBroadcastModal())" 
                                    class="btn-primary-pro" 
                                    style="background: #CCFF00 !important; color: #000000 !important; border: 1px solid #99cc00 !important; font-weight: 900 !important; font-size: 0.88rem !important; padding: 11px 18px !important; border-radius: 12px !important; display: inline-flex; align-items: center; gap: 8px; box-shadow: 0 4px 14px rgba(204, 255, 0, 0.35); cursor: pointer; transition: transform 0.15s ease;">
                                <i class="fas fa-bullhorn"></i> 📢 Redactar Comunicado
                            </button>
                            <button id="notif-manager-refresh-btn" 
                                    onclick="window.AdminNotificationsManagerCtrl.refresh()" 
                                    style="background: #ffffff; color: #0f172a; border: 1px solid #cbd5e1; font-weight: 800; font-size: 0.88rem; padding: 11px 16px; border-radius: 12px; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: background 0.15s ease; box-shadow: 0 2px 4px rgba(0,0,0,0.03);">
                                <i class="fas fa-rotate"></i> Refrescar
                            </button>
                        </div>
                    </div>

                    <!-- 1.5 PANEL MAESTRO DE CONTROL PUSH & BANDEJA DE VALIDACIÓN FINAL (OPCIÓN A) -->
                    ${this.renderPushGateAndQueueHTML()}

                    <!-- 2. TARJETAS DE MÉTRICAS -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem; margin-bottom: 2rem;">
                        <!-- Métrica 1: Notificaciones Activas -->
                        <div style="background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border: 1px solid #e2e8f0; border-radius: 18px; padding: 1.4rem; display: flex; align-items: center; gap: 1.25rem; box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                            <div style="width: 52px; height: 52px; border-radius: 14px; background: rgba(56, 189, 248, 0.15); color: #0284c7; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;">
                                <i class="fas fa-bell"></i>
                            </div>
                            <div>
                                <div style="font-size: 0.75rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Notificaciones Activas</div>
                                <div style="font-size: 2rem; font-weight: 950; color: #0f172a; line-height: 1.1; margin-top: 4px;">${totalActive}</div>
                                <div style="font-size: 0.72rem; color: #0284c7; font-weight: 700; margin-top: 2px;">En bandejas de entrada</div>
                            </div>
                        </div>

                        <!-- Métrica 2: Comunicados Oficiales -->
                        <div style="background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border: 1px solid #e2e8f0; border-radius: 18px; padding: 1.4rem; display: flex; align-items: center; gap: 1.25rem; box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                            <div style="width: 52px; height: 52px; border-radius: 14px; background: rgba(204, 255, 0, 0.2); color: #65a30d; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;">
                                <i class="fas fa-bullhorn"></i>
                            </div>
                            <div>
                                <div style="font-size: 0.75rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Comunicados Oficiales</div>
                                <div style="font-size: 2rem; font-weight: 950; color: #0f172a; line-height: 1.1; margin-top: 4px;">${officialBroadcasts}</div>
                                <div style="font-size: 0.72rem; color: #65a30d; font-weight: 700; margin-top: 2px;">Canal masivo broadcast</div>
                            </div>
                        </div>

                        <!-- Métrica 3: Convocatorias Canceladas -->
                        <div style="background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border: 1px solid #e2e8f0; border-radius: 18px; padding: 1.4rem; display: flex; align-items: center; gap: 1.25rem; box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                            <div style="width: 52px; height: 52px; border-radius: 14px; background: rgba(249, 115, 22, 0.15); color: #ea580c; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;">
                                <i class="fas fa-calendar-xmark"></i>
                            </div>
                            <div>
                                <div style="font-size: 0.75rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Canceladas</div>
                                <div style="font-size: 2rem; font-weight: 950; color: #0f172a; line-height: 1.1; margin-top: 4px;">${cancelledCount}</div>
                                <div style="font-size: 0.72rem; color: #ea580c; font-weight: 700; margin-top: 2px;">Eventos / Entrenos</div>
                            </div>
                        </div>

                        <!-- Métrica 4: Purgas Realizadas -->
                        <div style="background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border: 1px solid #e2e8f0; border-radius: 18px; padding: 1.4rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                            <div style="display: flex; align-items: center; gap: 1.25rem;">
                                <div style="width: 52px; height: 52px; border-radius: 14px; background: rgba(239, 68, 68, 0.15); color: #dc2626; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;">
                                    <i class="fas fa-trash-can"></i>
                                </div>
                                <div>
                                    <div style="font-size: 0.75rem; font-weight: 800; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Purgas Realizadas</div>
                                    <div style="font-size: 2rem; font-weight: 950; color: #0f172a; line-height: 1.1; margin-top: 4px;">${purgesDone}</div>
                                    <div style="font-size: 0.72rem; color: #dc2626; font-weight: 700; margin-top: 2px;">Bloqueadas globalmente</div>
                                </div>
                            </div>
                            ${purgesDone > 0 ? `
                                <button id="btn-clear-purged-registry" 
                                        onclick="window.AdminNotificationsManagerCtrl.clearPurgedRegistry()" 
                                        style="background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; padding: 7px 12px; border-radius: 10px; font-weight: 850; font-size: 0.75rem; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.15s ease; box-shadow: 0 2px 6px rgba(239,68,68,0.15); white-space: nowrap;"
                                        title="Eliminar historial acumulado de purgas realizadas para siempre y reiniciar contador a 0">
                                    <i class="fas fa-broom"></i> Vaciar
                                </button>
                            ` : ''}
                        </div>
                    </div>

                    <!-- 2.b. ESTADO PUSH DEL DISPOSITIVO DEL ADMINISTRADOR -->
                    ${this.getPushStatusCardHTML()}

                    <!-- 3. BARRA DE HERRAMIENTAS Y FILTROS -->
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 1rem 1.25rem; margin-bottom: 2rem; display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; justify-content: space-between;">
                        <div style="display: flex; gap: 1rem; flex: 1; min-width: 280px; align-items: center;">
                            <!-- Buscador en tiempo real -->
                            <div style="position: relative; flex: 1;">
                                <i class="fas fa-magnifying-glass" style="position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 0.9rem;"></i>
                                <input type="text" 
                                       id="notif-search-input" 
                                       value="${escapeHtml(this.searchQuery)}"
                                       placeholder="Buscar por título, contenido o autor..." 
                                       oninput="window.AdminNotificationsManagerCtrl.onSearch(this.value)"
                                       style="padding-left: 38px !important; height: 42px !important; border-radius: 10px !important; border: 1px solid #cbd5e1 !important; background: #ffffff !important; font-size: 0.9rem !important;">
                            </div>

                            <!-- Selector por Categoría -->
                            <div style="min-width: 210px;">
                                <select id="notif-category-filter" 
                                        onchange="window.AdminNotificationsManagerCtrl.onCategoryChange(this.value)"
                                        style="height: 42px !important; border-radius: 10px !important; border: 1px solid #cbd5e1 !important; background: #ffffff !important; font-weight: 700 !important; font-size: 0.88rem !important;">
                                    <option value="all" ${this.selectedCategory === 'all' ? 'selected' : ''}>📁 Todas las categorías</option>
                                    <option value="broadcast" ${this.selectedCategory === 'broadcast' ? 'selected' : ''}>📢 Comunicados Oficiales</option>
                                    <option value="cancelled" ${this.selectedCategory === 'cancelled' ? 'selected' : ''}>📅 Convocatorias Canceladas</option>
                                    <option value="system" ${this.selectedCategory === 'system' ? 'selected' : ''}>⚙️ Avisos del Sistema</option>
                                </select>
                            </div>
                        </div>

                        <!-- Info Contador filtrado -->
                        <div id="notif-counter-label" style="font-size: 0.82rem; font-weight: 800; color: #64748b;">
                            Mostrando <span style="color: #0f172a; font-weight: 900;">${this.filteredItems.length}</span> de ${this.items.length} notificaciones
                        </div>
                    </div>

                    <!-- 4. CONTENEDOR DE LA LISTA / TABLA DE NOTIFICACIONES -->
                    <div id="notifications-list-container">
                        ${this.renderListHTML()}
                    </div>

                </div>
            `;
        }

        renderPushGateAndQueueHTML() {
            const gate = this.gateConfig || { approvalRequired: true, globalPaused: false, maxBroadcastsPerDay: 2 };
            const isPaused = gate.globalPaused === true;
            const isApprovalOn = gate.approvalRequired !== false;
            const queue = Array.isArray(this.pendingQueue) ? this.pendingQueue : [];
            const overDailyLimit = this.sentTodayCount >= (gate.maxBroadcastsPerDay || 2);

            return `
                <div style="margin-bottom: 2rem; display: flex; flex-direction: column; gap: 1.25rem;">
                    <!-- Barra Maestra de Control -->
                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); color: #ffffff; border-radius: 20px; padding: 1.4rem 1.6rem; border: 1px solid ${isPaused ? '#ef4444' : 'rgba(204, 255, 0, 0.35)'}; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                            <div style="max-width: 680px;">
                                <div style="display: inline-flex; align-items: center; gap: 8px; font-size: 0.72rem; font-weight: 900; letter-spacing: 0.6px; text-transform: uppercase; padding: 4px 10px; border-radius: 999px; background: ${isPaused ? 'rgba(239,68,68,0.22)' : 'rgba(204,255,0,0.16)'}; color: ${isPaused ? '#fca5a5' : '#CCFF00'}; margin-bottom: 8px;">
                                    <i class="fas ${isPaused ? 'fa-circle-pause' : 'fa-shield-halved'}"></i>
                                    ${isPaused ? 'PAUSA GLOBAL ACTIVA (NADA SALE A JUGADORES)' : 'CONTROL TOTAL OPCIÓN A · VALIDACIÓN FINAL DE ÁLEX'}
                                </div>
                                <h3 style="margin: 0 0 4px 0; font-size: 1.18rem; font-weight: 900; color: #ffffff;">
                                    🛡️ Cerrojo Maestro de Notificaciones Push
                                </h3>
                                <p style="margin: 0; font-size: 0.84rem; color: #cbd5e1; line-height: 1.45;">
                                    ${isApprovalOn
                                        ? 'Ninguna IA, noticia diaria de las 11:00h, comunicado ni creación/borrado de eventos llega al móvil de los jugadores sin tu clic final.'
                                        : '⚠️ ATENCIÓN: La validación obligatoria está desactivada. Actívala para retener todo en esta bandeja.'}
                                </p>
                            </div>
                            <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center;">
                                <div style="background: rgba(255,255,255,0.08); border: 1px solid ${overDailyLimit ? '#fca5a5' : 'rgba(255,255,255,0.16)'}; border-radius: 12px; padding: 8px 14px; text-align: center;">
                                    <div style="font-size: 0.65rem; font-weight: 800; color: #94a3b8; text-transform: uppercase;">Enviados hoy</div>
                                    <div style="font-size: 1.1rem; font-weight: 950; color: ${overDailyLimit ? '#fca5a5' : '#CCFF00'};">${this.sentTodayCount} / ${gate.maxBroadcastsPerDay || 2}</div>
                                </div>
                                <button onclick="window.AdminNotificationsManagerCtrl.toggleApprovalRequired()"
                                        style="background: ${isApprovalOn ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}; color: ${isApprovalOn ? '#6ee7b7' : '#fcd34d'}; border: 1px solid ${isApprovalOn ? '#10b981' : '#f59e0b'}; padding: 10px 14px; border-radius: 12px; font-weight: 900; font-size: 0.8rem; cursor: pointer;">
                                    ${isApprovalOn ? '🔒 Validación Obligatoria: ON' : '🔓 Validación Obligatoria: OFF'}
                                </button>
                                <button onclick="window.AdminNotificationsManagerCtrl.toggleGlobalPause()"
                                        style="background: ${isPaused ? '#16a34a' : '#dc2626'}; color: #ffffff; border: none; padding: 10px 16px; border-radius: 12px; font-weight: 900; font-size: 0.82rem; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.25);">
                                    ${isPaused ? '▶️ Reanudar Push' : '⏸️ PAUSA GLOBAL PUSH'}
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Bandeja de Pendientes -->
                    <div style="background: #fffbeb; border: 2px solid ${queue.length > 0 ? '#f59e0b' : '#e2e8f0'}; border-radius: 20px; padding: 1.4rem 1.6rem;">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: ${queue.length > 0 ? '1rem' : '0'};">
                            <div>
                                <h3 style="margin: 0; font-size: 1.12rem; font-weight: 950; color: #0f172a; display: flex; align-items: center; gap: 8px;">
                                    📥 Bandeja «Pendientes de mi validación»
                                    <span style="background: ${queue.length > 0 ? '#f59e0b' : '#cbd5e1'}; color: #0f172a; font-size: 0.78rem; font-weight: 950; padding: 2px 10px; border-radius: 999px;">${queue.length}</span>
                                </h3>
                                <div style="font-size: 0.82rem; color: #64748b; margin-top: 2px;">
                                    Edita el texto, pruébalo solo en tu móvil o descártalo. Solo sale a jugadores cuando tú pulsas <strong>Aprobar y enviar</strong>.
                                </div>
                            </div>
                            ${queue.length > 1 ? `
                                <button onclick="window.AdminNotificationsManagerCtrl.rejectAllPending()"
                                        style="background: #ffffff; color: #dc2626; border: 1px solid #fca5a5; padding: 8px 14px; border-radius: 10px; font-weight: 850; font-size: 0.78rem; cursor: pointer;">
                                    🧹 Descartar toda la bandeja
                                </button>
                            ` : ''}
                        </div>

                        ${queue.length === 0 ? `
                            <div style="margin-top: 0.85rem; padding: 1.1rem; background: #ffffff; border: 1px dashed #cbd5e1; border-radius: 14px; color: #64748b; font-size: 0.85rem; font-weight: 600; text-align: center;">
                                ✅ Bandeja limpia. No hay ningún aviso pendiente de aprobación.
                            </div>
                        ` : `
                            <div style="display: flex; flex-direction: column; gap: 1rem;">
                                ${queue.map(q => {
                                    const isBusy = this.processingQueueId === q.id;
                                    return `
                                        <div style="background: #ffffff; border: 1px solid #fde68a; border-radius: 16px; padding: 1.25rem; box-shadow: 0 4px 14px rgba(0,0,0,0.04);">
                                            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px;">
                                                <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                                    <span style="background: #fef3c7; color: #b45309; border: 1px solid #fcd34d; font-size: 0.72rem; font-weight: 900; padding: 3px 10px; border-radius: 8px;">
                                                        ${escapeHtml(q.sourceLabel || q.source || 'Pendiente')}
                                                    </span>
                                                    <span style="font-size: 0.76rem; color: #64748b; font-weight: 700;">
                                                        <i class="far fa-clock"></i> ${formatDate(q.createdAt)}
                                                    </span>
                                                    <span style="font-size: 0.72rem; background: #f1f5f9; color: #475569; padding: 2px 8px; border-radius: 6px; font-weight: 800;">
                                                        Canal: ${escapeHtml(q.topic || 'all_players')}
                                                    </span>
                                                </div>
                                                <span style="font-size: 0.72rem; font-weight: 900; color: #c2410c;">
                                                    🔒 0 jugadores notificados aún
                                                </span>
                                            </div>

                                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                                                <div style="display: flex; flex-direction: column; gap: 8px;">
                                                    <div>
                                                        <label style="display: block; font-size: 0.68rem; font-weight: 900; color: #475569; margin-bottom: 4px;">TÍTULO EN EL MÓVIL (EDITABLE)</label>
                                                        <input id="pq-title-${escapeHtml(q.id)}" type="text" value="${escapeHtml(q.title || '')}"
                                                               oninput="window.AdminNotificationsManagerCtrl.updatePendingField('${escapeHtml(q.id)}', 'title', this.value)"
                                                               style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 10px; font-weight: 800; font-size: 0.88rem; color: #0f172a; background: #ffffff;">
                                                    </div>
                                                    <div>
                                                        <label style="display: block; font-size: 0.68rem; font-weight: 900; color: #475569; margin-bottom: 4px;">MENSAJE EN EL MÓVIL (EDITABLE)</label>
                                                        <textarea id="pq-body-${escapeHtml(q.id)}" rows="3"
                                                                  oninput="window.AdminNotificationsManagerCtrl.updatePendingField('${escapeHtml(q.id)}', 'body', this.value)"
                                                                  style="width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 10px; font-weight: 600; font-size: 0.84rem; color: #334155; background: #ffffff; resize: vertical;">${escapeHtml(q.body || '')}</textarea>
                                                    </div>
                                                </div>

                                                <!-- Vista previa estilo notificación móvil -->
                                                <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 16px; padding: 12px; display: flex; flex-direction: column; justify-content: center;">
                                                    <div style="font-size: 0.65rem; font-weight: 900; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
                                                        📱 Vista previa real en pantalla bloqueada
                                                    </div>
                                                    <div style="background: #ffffff; border-radius: 16px; padding: 12px 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.08); display: flex; align-items: flex-start; gap: 10px;">
                                                        <img src="img/logo_somospadel.png" alt="SomosPadel" style="width: 34px; height: 34px; border-radius: 50%; object-fit: cover; flex-shrink: 0; background: #CCFF00;">
                                                        <div style="min-width: 0; flex: 1;">
                                                            <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: #64748b; font-weight: 700;">
                                                                <span>Somospadel</span>
                                                                <span>ahora</span>
                                                            </div>
                                                            <div id="pq-preview-title-${escapeHtml(q.id)}" style="font-weight: 900; font-size: 0.86rem; color: #0f172a; margin-top: 2px; word-break: break-word;">${escapeHtml(q.title || '')}</div>
                                                            <div id="pq-preview-body-${escapeHtml(q.id)}" style="font-size: 0.78rem; color: #475569; margin-top: 2px; line-height: 1.35; white-space: pre-line; word-break: break-word;">${escapeHtml(q.body || '')}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; border-top: 1px solid #f1f5f9; padding-top: 10px;">
                                                <button type="button" ${isBusy ? 'disabled' : ''}
                                                        onclick="window.AdminNotificationsManagerCtrl.rejectPending('${escapeHtml(q.id)}')"
                                                        style="background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; padding: 9px 14px; border-radius: 10px; font-weight: 850; font-size: 0.8rem; cursor: pointer;">
                                                    🗑️ Descartar
                                                </button>
                                                <button type="button" ${isBusy ? 'disabled' : ''}
                                                        onclick="window.AdminNotificationsManagerCtrl.testPendingInMyPhone('${escapeHtml(q.id)}')"
                                                        style="background: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 9px 14px; border-radius: 10px; font-weight: 850; font-size: 0.8rem; cursor: pointer;">
                                                    📱 Probar solo en MI móvil
                                                </button>
                                                <button type="button" ${isBusy || isPaused ? 'disabled' : ''}
                                                        onclick="window.AdminNotificationsManagerCtrl.approveAndSendPending('${escapeHtml(q.id)}')"
                                                        style="background: ${isPaused ? '#94a3b8' : '#16a34a'}; color: #ffffff; border: none; padding: 9px 18px; border-radius: 10px; font-weight: 900; font-size: 0.82rem; cursor: ${isPaused ? 'not-allowed' : 'pointer'}; box-shadow: 0 3px 10px rgba(22, 163, 74, 0.25);">
                                                    ${isBusy ? '<i class="fas fa-spinner fa-spin"></i> Enviando...' : '✅ Aprobar y enviar a jugadores'}
                                                </button>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                </div>
            `;
        }

        renderListOnly() {
            if (typeof document === 'undefined') return;
            const listEl = document.getElementById('notifications-list-container');
            if (listEl) {
                listEl.innerHTML = this.renderListHTML();
            }
            const counterEl = document.getElementById('notif-counter-label');
            if (counterEl) {
                counterEl.innerHTML = `Mostrando <span style="color: #0f172a; font-weight: 900;">${this.filteredItems.length}</span> de ${this.items.length} notificaciones`;
            }
        }

        renderListHTML() {
            if (this.isLoading) {
                return `
                    <div style="text-align: center; padding: 4rem 1rem; color: #64748b;">
                        <i class="fas fa-circle-notch fa-spin" style="font-size: 2rem; color: #ef4444; margin-bottom: 10px;"></i>
                        <p style="font-weight: 700; margin: 0;">Actualizando listado de notificaciones...</p>
                    </div>
                `;
            }

            if (this.filteredItems.length === 0) {
                return `
                    <div style="text-align: center; padding: 4rem 2rem; background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 20px;">
                        <div style="font-size: 3rem; color: #94a3b8; margin-bottom: 1rem;">
                            <i class="fas fa-bell-slash"></i>
                        </div>
                        <h3 style="font-size: 1.25rem; font-weight: 900; color: #0f172a; margin: 0 0 6px 0;">No se encontraron notificaciones</h3>
                        <p style="color: #64748b; font-size: 0.9rem; max-width: 450px; margin: 0 auto;">
                            ${this.searchQuery || this.selectedCategory !== 'all' 
                                ? 'No hay avisos que coincidan con los filtros aplicados. Prueba a borrar la búsqueda.' 
                                : 'Actualmente no hay notificaciones globales activas en las bandejas del club.'}
                        </p>
                    </div>
                `;
            }

            return `
                <div style="display: flex; flex-direction: column; gap: 1.25rem;">
                    ${this.filteredItems.map(item => this.renderItemCard(item)).join('')}
                </div>
            `;
        }

        renderItemCard(item) {
            const isBroadcast = item.type === 'broadcast';
            const isSystem = item.type === 'system';
            const isCancelled = item.type === 'event_cancelled' || item.isCancelled;

            let typeBadgeStyle = 'background: rgba(147, 51, 234, 0.1); color: #7e22ce; border: 1px solid rgba(147, 51, 234, 0.2);';
            let typeLabel = '<i class="fas fa-bell"></i> Notificación';

            if (isCancelled) {
                typeBadgeStyle = 'background: rgba(239, 68, 68, 0.15); color: #dc2626; border: 1px solid rgba(239, 68, 68, 0.3);';
                typeLabel = '<i class="fas fa-calendar-xmark"></i> Convocatoria Cancelada';
            } else if (isBroadcast) {
                typeBadgeStyle = 'background: rgba(239, 68, 68, 0.12); color: #dc2626; border: 1px solid rgba(239, 68, 68, 0.25);';
                typeLabel = '<i class="fas fa-bullhorn"></i> Comunicado Oficial';
            } else if (isSystem) {
                typeBadgeStyle = 'background: rgba(14, 165, 233, 0.12); color: #0284c7; border: 1px solid rgba(14, 165, 233, 0.25);';
                typeLabel = '<i class="fas fa-gears"></i> Aviso del Sistema';
            }

            const isCurrentDeleting = this.deletingId === item.id;

            return `
                <div class="notif-item-card" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 1.5rem; box-shadow: 0 4px 16px rgba(0,0,0,0.03); transition: transform 0.15s ease, box-shadow 0.15s ease;">
                    
                    <!-- Fila Superior: Badge tipo + Fecha + Metadatos -->
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.85rem;">
                        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                            <span style="${typeBadgeStyle} font-size: 0.72rem; font-weight: 900; text-transform: uppercase; padding: 4px 10px; border-radius: 8px; display: inline-flex; align-items: center; gap: 6px;">
                                ${typeLabel}
                            </span>
                            <span style="font-size: 0.78rem; font-weight: 700; color: #64748b; display: inline-flex; align-items: center; gap: 5px;">
                                <i class="far fa-clock"></i> ${formatDate(item.createdAt)}
                            </span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 12px; font-size: 0.78rem; color: #64748b; font-weight: 700;">
                            <span title="Emisor del mensaje">
                                <i class="fas fa-user-shield" style="color: #0f172a;"></i> ${escapeHtml(item.authorName || 'SuperAdmin')}
                            </span>
                            <span>•</span>
                            <span title="Alcance del mensaje">
                                <i class="fas fa-users" style="color: #0f172a;"></i> Alcance: <strong style="color: #0f172a;">${escapeHtml(item.targetCount || 'Todos')}</strong>
                            </span>
                        </div>
                    </div>

                    <!-- Fila Central: Título, Cuerpo y Detalles de Fecha del Evento -->
                    <div style="margin-bottom: 1.25rem;">
                        <h3 style="margin: 0 0 6px 0; font-size: 1.2rem; font-weight: 900; color: #0f172a; line-height: 1.35;">
                            ${escapeHtml(item.title)}
                        </h3>
                        <p style="margin: 0; font-size: 0.92rem; color: #475569; line-height: 1.55; white-space: pre-line;">
                            ${escapeHtml(item.body || 'Sin descripción adicional')}
                        </p>
                        ${(item.data?.eventDate || item.data?.date) ? `
                            <div style="font-size: 0.8rem; font-weight: 700; color: #dc2626; margin-top: 8px; display: inline-flex; align-items: center; gap: 6px; background: rgba(239, 68, 68, 0.08); padding: 4px 10px; border-radius: 8px; border: 1px solid rgba(239, 68, 68, 0.15);">
                                <i class="far fa-calendar-days"></i> Fecha prevista: <strong>${escapeHtml(item.data.eventDate || item.data.date)}</strong> ${item.data.eventTime ? '(' + escapeHtml(item.data.eventTime) + ')' : ''}
                            </div>
                        ` : ''}
                    </div>

                    <!-- Fila Inferior: Acciones Destructivas & Meta IDs -->
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; border-top: 1px solid #f1f5f9; padding-top: 1rem;">
                        <div style="font-size: 0.72rem; font-family: monospace; color: #94a3b8; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                            <span>ID: <strong style="color: #64748b;">${escapeHtml(item.id)}</strong></span>
                            ${item.data?.broadcastId ? `<span>• BroadcastID: <strong style="color: #64748b;">${escapeHtml(item.data.broadcastId)}</strong></span>` : ''}
                            ${item.data?.eventId ? `<span>• EventID: <strong style="color: #64748b;">${escapeHtml(item.data.eventId)}</strong></span>` : ''}
                        </div>

                        <!-- Botón destructivo destacado -->
                        <button id="btn-purge-${escapeHtml(item.id)}"
                                onclick="window.AdminNotificationsManagerCtrl.confirmDelete('${escapeHtml(item.id)}')"
                                ${isCurrentDeleting ? 'disabled' : ''}
                                style="background: #fee2e2; color: #b91c1c; border: 1px solid #f87171; border-radius: 10px; padding: 10px 18px; font-weight: 900; font-size: 0.82rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: all 0.15s ease; box-shadow: 0 2px 8px rgba(239, 68, 68, 0.15);"
                                onmouseover="if (!this.disabled) { this.style.background='#ef4444'; this.style.color='#ffffff'; }"
                                onmouseout="if (!this.disabled) { this.style.background='#fee2e2'; this.style.color='#b91c1c'; }">
                            ${isCurrentDeleting 
                                ? '<i class="fas fa-spinner fa-spin"></i> Purgando de todas las cuentas...' 
                                : '<i class="fas fa-trash-alt"></i> ELIMINAR DE TODAS LAS CUENTAS'}
                        </button>
                    </div>

                </div>
            `;
        }
    }

    const controller = new AdminNotificationsManagerController();
    window.AdminNotificationsManagerCtrl = controller;
    window.testDailyNewsPush = () => controller.testDailyNewsPush();
    window.triggerDailyNewsPush = () => controller.triggerDailyNewsPush();
    window.purgeAllNotifications = () => controller.purgeAllNotifications();
    window.testDevicePushNow = () => controller.testDevicePushNow();
    window.enablePushOnDevice = () => controller.enablePushOnDevice();
    window.clearPurgedRegistry = () => controller.clearPurgedRegistry();
    window.AdminViews.notifications_manager = async function () {
        await controller.init();
    };

    console.log("🔔 [AdminNotificationsManager] Módulo Gestor Global de Notificaciones cargado con éxito.");
})();
