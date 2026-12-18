/**
 * admin.js
 * Core Admin Logic: Authentication, Navigation, and Bootstrapping.
 * Stripped of specific view logic (delegated to modules).
 */

console.log("🚀 Admin JS Loading...");

// --- GLOBAL HELPERS ---
/**
 * Calcula la hora exacta de un partido basándose en:
 * - startTime: hora de inicio del evento (ej: "10:00")
 * - roundNum: número de ronda (1-6)
 * - matchDuration: duración de cada partido en minutos (default: 20)
 * 
 * Cada ronda empieza cuando termina la anterior (20 min por defecto)
 */
window.calculateMatchTime = (startTime, roundNum, matchDuration = 20) => {
    if (!startTime) return "00:00";
    try {
        const [h, m] = startTime.split(':').map(Number);
        const date = new Date();
        date.setHours(h, m, 0, 0);
        // Ronda 1 = hora inicio, Ronda 2 = +20min, Ronda 3 = +40min, etc.
        const totalMinutesOffset = (roundNum - 1) * matchDuration;
        date.setMinutes(date.getMinutes() + totalMinutesOffset);
        return date.getHours().toString().padStart(2, '0') + ":" +
            date.getMinutes().toString().padStart(2, '0');
    } catch (e) { return startTime; }
};

// --- AUTHENTICATION ---
window.AdminAuth = {
    token: localStorage.getItem('adminToken'),
    user: (() => {
        try {
            const s = localStorage.getItem('adminUser') || localStorage.getItem('currentUser');
            return JSON.parse(s || 'null');
        } catch (e) { return null; }
    })(),

    hasAdminRole(roleOrUser) {
        if (!roleOrUser) return false;
        if (window.AdminPermissions) {
            if (typeof roleOrUser === 'object') {
                return window.AdminPermissions.canAccessAdmin(roleOrUser);
            }
            return window.AdminPermissions.canAccessAdmin({ role: roleOrUser });
        }
        const r = (typeof roleOrUser === 'object' ? roleOrUser.role : roleOrUser || '').toString().toLowerCase().trim();
        return ['super_admin', 'superadmin', 'admin', 'admin_player', 'captain', 'capitan', 'capitanes', 'organizador', 'organizadores', 'organizer', 'organizers', 'marketing_tienda', 'staff_arbitro'].includes(r);
    },

    applyRoleRestrictions() {
        if (!this.user) return;
        if (window.AdminPermissions && typeof window.AdminPermissions.applyDOMRestrictions === 'function') {
            window.AdminPermissions.applyDOMRestrictions();
            return;
        }
        // Fallback mínimo si AdminPermissionsService no cargó
        const role = (this.user.role || '').toString().toLowerCase().trim();
        const isSuperAdmin = ['super_admin', 'superadmin'].includes(role);
        const emergencyBtn = document.getElementById('emergency-console-trigger-btn');
        if (emergencyBtn) {
            emergencyBtn.style.setProperty('display', isSuperAdmin ? 'block' : 'none', 'important');
        }
    },

    async _waitForAuthReady(authInstance, timeoutMs = 2500) {
        if (!authInstance) return null;
        if (authInstance.currentUser) return authInstance.currentUser;
        try {
            if (typeof authInstance.authStateReady === 'function') {
                await Promise.race([
                    authInstance.authStateReady(),
                    new Promise(resolve => setTimeout(resolve, timeoutMs))
                ]);
                if (authInstance.currentUser) return authInstance.currentUser;
            }
        } catch (_) {}

        return await new Promise((resolve) => {
            let done = false;
            const finish = (u) => {
                if (!done) {
                    done = true;
                    resolve(u || authInstance.currentUser || null);
                }
            };
            let unsub = null;
            try {
                unsub = authInstance.onAuthStateChanged((u) => {
                    try { if (typeof unsub === 'function') unsub(); } catch (_) {}
                    finish(u);
                });
            } catch (_) {
                finish(authInstance.currentUser || null);
                return;
            }
            setTimeout(() => {
                try { if (typeof unsub === 'function') unsub(); } catch (_) {}
                finish(authInstance.currentUser || null);
            }, timeoutMs);
        });
    },

    async _signInWithAdminPinServer(pinCode) {
        const cleanPin = String(pinCode || '').trim();
        if (!cleanPin || !window.firebase || typeof firebase.functions !== 'function') return null;
        const authInstance = window.auth || (typeof firebase.auth === 'function' ? firebase.auth() : null);
        if (!authInstance) return null;

        try {
            const fn = firebase.functions().httpsCallable('authenticateAdminPin');
            const res = await fn({ pin: cleanPin });
            const payload = res && res.data ? res.data : {};
            if (payload.success && payload.customToken) {
                await authInstance.signInWithCustomToken(payload.customToken);
                return payload.user || null;
            }
        } catch (err) {
            const msg = String(err?.message || '').toLowerCase();
            const code = String(err?.code || '').toLowerCase();
            if (code.includes('permission-denied') || code.includes('invalid-argument') || msg.includes('incorrect')) {
                throw err;
            }
            console.warn("⚠️ [AdminAuth] authenticateAdminPin no disponible en servidor aún:", err?.message || err);
        }
        return null;
    },

    async ensureFirebaseAdminSession(explicitUser = null) {
        const adminData = explicitUser || this.user;
        if (!adminData) return false;

        if (window.location.protocol === 'file:') {
            console.warn("⚠️ [AdminAuth] Ejecución en protocolo 'file:'. Firebase Auth requiere HTTP/HTTPS.");
            return false;
        }

        const authInstance = window.auth || (window.firebase && typeof firebase.auth === 'function' ? firebase.auth() : null);
        if (!authInstance) {
            console.warn("⚠️ [AdminAuth] Firebase Auth SDK no está listo.");
            return false;
        }

        try {
            // Esperar a que Firebase Auth hidrate la sesión persistida antes de actuar
            // para NO pisar una sesión real de admin-login.html mientras carga.
            let currentFirebaseUser = await this._waitForAuthReady(authInstance);

            // Si ya hay una sesión real (no anónima), respetarla intacta sin sobreescribir el perfil en Firestore
            if (currentFirebaseUser && !currentFirebaseUser.isAnonymous) {
                return true;
            }

            // Si no hay sesión real (null o anónima), intentar autenticar vía PIN en Cloud Function
            const rememberedPin = this._sessionPin || localStorage.getItem('admin_remember_pin');
            if (rememberedPin) {
                const serverUser = await this._signInWithAdminPinServer(rememberedPin).catch(() => null);
                if (serverUser && authInstance.currentUser && !authInstance.currentUser.isAnonymous) {
                    return true;
                }
            }

            console.warn("⚠️ [AdminAuth] No hay sesión Firebase Auth verificada (non-anonymous). Las escrituras en Firestore requerirán autenticación de Staff.");
            return false;
        } catch (authErr) {
            console.error("🛑 [AdminAuth] Error asegurando sesión Firebase:", authErr.message);
            return false;
        }
    },

    async ensureStaffWriteSession() {
        const ok = await this.ensureFirebaseAdminSession();
        if (ok) return true;

        const authInstance = window.auth || (window.firebase && typeof firebase.auth === 'function' ? firebase.auth() : null);
        if (authInstance && authInstance.currentUser && !authInstance.currentUser.isAnonymous) {
            return true;
        }

        // Si el admin entró por PIN legado sin Custom Token, pedir credenciales reales de Staff
        // en un modal rápido sin perder los datos que ya rellenó en el formulario.
        if (!window.firebase || typeof firebase.functions !== 'function' || !authInstance) {
            return false;
        }

        return await new Promise((resolve) => {
            const existing = document.getElementById('admin-staff-reauth-overlay');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'admin-staff-reauth-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'staff-reauth-title');
            overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.85);backdrop-filter:blur(8px);z-index:2000000;display:flex;align-items:center;justify-content:center;padding:16px;';
            overlay.innerHTML = `
                <div style="background:#0f172a;border:2px solid #ccff00;border-radius:20px;max-width:430px;width:100%;padding:24px;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,0.65);font-family:Inter,sans-serif;">
                    <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                        <span style="width:36px;height:36px;border-radius:10px;background:rgba(204,255,0,0.14);color:#ccff00;display:inline-flex;align-items:center;justify-content:center;font-size:1.1rem;"><i class="fas fa-shield-halved" aria-hidden="true"></i></span>
                        <div>
                            <h3 id="staff-reauth-title" style="margin:0;font-size:1.05rem;font-weight:900;color:#ffffff;">Verificación de Sesión Staff</h3>
                            <div style="font-size:0.75rem;color:#94a3b8;">Necesaria para guardar cambios en la base de datos</div>
                        </div>
                    </div>
                    <p style="font-size:0.8rem;color:#cbd5e1;line-height:1.45;margin:0 0 14px;">
                        Entraste con PIN rápido y Firebase requiere verificar tu cuenta de usuario (móvil y clave con la que entras en la app, con rol Admin/SuperAdmin). Tus datos del formulario se mantendrán intactos.
                    </p>
                    <form id="staff-reauth-form" style="display:flex;flex-direction:column;gap:10px;">
                        <label for="staff-reauth-phone" style="font-size:0.74rem;font-weight:800;color:#cbd5e1 !important;margin:0;">TELÉFONO O EMAIL DE TU CUENTA ADMIN</label>
                        <input id="staff-reauth-phone" type="text" placeholder="Ej: 600123456" autocomplete="username" required
                            style="padding:10px 12px;border-radius:10px;border:1.5px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.95rem;min-height:44px;">
                        <label for="staff-reauth-pass" style="font-size:0.74rem;font-weight:800;color:#cbd5e1 !important;margin:2px 0 0;">CONTRASEÑA DE TU CUENTA</label>
                        <div style="position:relative;display:flex;align-items:center;">
                            <input id="staff-reauth-pass" type="password" placeholder="Tu contraseña de la app" autocomplete="current-password" required
                                style="padding:10px 46px 10px 12px;border-radius:10px;border:1.5px solid #cbd5e1;background:#ffffff;color:#0f172a;font-size:0.95rem;width:100%;min-height:44px;">
                            <button type="button" id="staff-reauth-pwd-toggle" aria-label="Mostrar contraseña" aria-pressed="false"
                                style="position:absolute;right:4px;top:50%;transform:translateY(-50%);width:38px;height:38px;border:none;background:transparent;color:#475569;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;">
                                <i class="fas fa-eye" aria-hidden="true"></i>
                            </button>
                        </div>
                        <div id="staff-reauth-err" role="alert" aria-live="assertive" style="display:none;color:#fecaca;background:rgba(220,38,38,0.22);border:1px solid #ef4444;border-radius:10px;padding:8px 10px;font-size:0.8rem;font-weight:700;line-height:1.4;"></div>
                        <div style="display:flex;gap:8px;margin-top:6px;">
                            <button type="button" id="staff-reauth-cancel" style="flex:1;min-height:44px;padding:10px;border-radius:10px;border:1px solid #475569;background:transparent;color:#cbd5e1;font-weight:700;cursor:pointer;">Cancelar</button>
                            <button type="submit" id="staff-reauth-submit" style="flex:2;min-height:44px;padding:10px;border-radius:10px;border:none;background:#ccff00;color:#0f172a;font-weight:900;cursor:pointer;">Verificar y Guardar</button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(overlay);

            const close = (result) => {
                document.removeEventListener('keydown', onEsc);
                try { overlay.remove(); } catch (_) {}
                resolve(result);
            };

            const onEsc = (ev) => {
                if (ev.key === 'Escape') {
                    ev.preventDefault();
                    close(false);
                }
            };
            document.addEventListener('keydown', onEsc);

            const cancelBtn = overlay.querySelector('#staff-reauth-cancel');
            if (cancelBtn) cancelBtn.onclick = () => close(false);

            const pwdToggle = overlay.querySelector('#staff-reauth-pwd-toggle');
            const pwdInputEl = overlay.querySelector('#staff-reauth-pass');
            if (pwdToggle && pwdInputEl) {
                pwdToggle.onclick = () => {
                    const show = pwdInputEl.type === 'password';
                    pwdInputEl.type = show ? 'text' : 'password';
                    pwdToggle.setAttribute('aria-pressed', show ? 'true' : 'false');
                    pwdToggle.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
                    const ic = pwdToggle.querySelector('i');
                    if (ic) {
                        ic.classList.toggle('fa-eye', !show);
                        ic.classList.toggle('fa-eye-slash', show);
                    }
                };
            }

            const form = overlay.querySelector('#staff-reauth-form');
            const errBox = overlay.querySelector('#staff-reauth-err');
            const submitBtn = overlay.querySelector('#staff-reauth-submit');

            const toCanonicalAuthEmail = (raw) => {
                const s = String(raw || '').trim();
                if (s.includes('@')) return s.toLowerCase();
                let digits = s.replace(/\D/g, '');
                if (digits.length === 11 && digits.startsWith('34')) digits = digits.substring(2);
                else if (digits.length > 11 && digits.startsWith('0034')) digits = digits.substring(4);
                return (digits || s.toLowerCase().replace(/\s+/g, '')) + '@somospadel.com';
            };

            const normalizePhoneArg = (raw) => {
                const s = String(raw || '').trim();
                if (s.includes('@')) return s.toLowerCase();
                let digits = s.replace(/\D/g, '');
                if (digits.length === 11 && digits.startsWith('34')) digits = digits.substring(2);
                else if (digits.length > 11 && digits.startsWith('0034')) digits = digits.substring(4);
                return digits || s;
            };

            form.onsubmit = async (ev) => {
                ev.preventDefault();
                const rawId = overlay.querySelector('#staff-reauth-phone').value.trim();
                const pwd = overlay.querySelector('#staff-reauth-pass').value.trim();
                const cleanId = normalizePhoneArg(rawId);

                errBox.style.display = 'none';
                submitBtn.disabled = true;
                submitBtn.textContent = 'Verificando...';

                let authenticatedUser = null;
                try {
                    // 1. Intentar Cloud Function authenticatePlayer (si está desplegada y tiene credencial scrypt/legacy)
                    let fnErrCaptured = null;
                    try {
                        if (window.firebase && typeof firebase.functions === 'function') {
                            const authFn = firebase.functions().httpsCallable('authenticatePlayer');
                            const res = await authFn({ identifier: cleanId, password: pwd, requireStaff: true });
                            const payload = res && res.data ? res.data : {};
                            if (payload.success && payload.customToken) {
                                await authInstance.signInWithCustomToken(payload.customToken);
                                authenticatedUser = payload.user || { id: authInstance.currentUser?.uid, role: 'admin', status: 'active' };
                            }
                        }
                    } catch (fnErr) {
                        fnErrCaptured = fnErr;
                        const fnCode = String(fnErr?.code || '').toLowerCase();
                        const fnMsg = String(fnErr?.message || '').toLowerCase();
                        // Solo abortar sin fallback si es bloqueo explícito o falta de permisos de rol
                        if (fnCode.includes('resource-exhausted') || fnMsg.includes('bloqueada') || fnMsg.includes('pendiente') || fnMsg.includes('demasiados intentos') || fnMsg.includes('no tiene permisos de administración')) {
                            throw fnErr;
                        }
                    }

                    // 2. Fallback directo a Firebase Auth (funciona siempre aunque Cloud Functions no esté desplegado o la clave esté solo en Firebase Auth)
                    if (!authenticatedUser) {
                        const authEmail = toCanonicalAuthEmail(rawId);
                        let cred = null;
                        try {
                            cred = await authInstance.signInWithEmailAndPassword(authEmail, pwd);
                        } catch (authErr) {
                            const code = String(authErr?.code || '');
                            if ((code === 'auth/wrong-password' || code === 'auth/invalid-credential') && pwd.toUpperCase() !== pwd) {
                                try {
                                    cred = await authInstance.signInWithEmailAndPassword(authEmail, pwd.toUpperCase());
                                } catch (_) {
                                    throw authErr;
                                }
                            } else {
                                throw authErr;
                            }
                        }

                        if (cred && cred.user) {
                            const dbInst = window.db || (window.firebase && typeof firebase.firestore === 'function' ? firebase.firestore() : null);
                            let profile = null;
                            if (dbInst) {
                                try {
                                    let doc = await dbInst.collection('players').doc(cred.user.uid).get();
                                    if (!doc.exists) {
                                        const snap = await dbInst.collection('players').where('uid', '==', cred.user.uid).limit(1).get();
                                        if (!snap.empty) doc = snap.docs[0];
                                    }
                                    if (doc && doc.exists) {
                                        profile = { id: doc.id, uid: cred.user.uid, ...doc.data() };
                                    }
                                } catch (_) {}
                            }
                            if (!profile && window.FirebaseDB?.players?.getByPhone) {
                                profile = await window.FirebaseDB.players.getByPhone(cleanId).catch(() => null);
                            }
                            if (!profile) {
                                await authInstance.signOut().catch(() => {});
                                throw fnErrCaptured || new Error('Cuenta autenticada pero no se encontró ficha de jugador vinculada.');
                            }
                            if (!this.hasAdminRole(profile)) {
                                await authInstance.signOut().catch(() => {});
                                throw new Error('Esta cuenta de jugador no tiene rol de Administrador ni Staff.');
                            }
                            authenticatedUser = profile;
                        }
                    }

                    if (!authenticatedUser) {
                        throw fnErrCaptured || new Error('No se pudo verificar la sesión.');
                    }

                    const cleanU = { ...authenticatedUser };
                    delete cleanU.password;
                    delete cleanU.password_hash;
                    this.user = cleanU;
                    localStorage.setItem('adminUser', JSON.stringify(cleanU));
                    localStorage.setItem('currentUser', JSON.stringify(cleanU));
                    this.updateProfileUI();
                    this.applyRoleRestrictions();
                    close(true);
                } catch (e) {
                    const code = String(e?.code || '').toLowerCase();
                    const rawMsg = String(e?.message || '');
                    let friendlyMsg = rawMsg || 'Error al verificar credenciales.';
                    if (code.includes('wrong-password') || code.includes('invalid-credential') || rawMsg.toLowerCase().includes('credenciales incorrectas')) {
                        friendlyMsg = 'Teléfono o contraseña incorrectos. Comprueba la clave con el icono del ojo.';
                    } else if (code.includes('user-not-found')) {
                        friendlyMsg = 'No existe cuenta en Firebase Auth para ese teléfono/email.';
                    } else if (code.includes('invalid-email')) {
                        friendlyMsg = 'Introduce un teléfono de 9 dígitos o un email válido.';
                    } else if (rawMsg === 'internal' || code.includes('internal')) {
                        friendlyMsg = 'Servicio de autenticación temporalmente no disponible (internal). Verifica tu teléfono/contraseña de Firebase Auth.';
                    }
                    errBox.textContent = friendlyMsg;
                    errBox.style.display = 'block';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Verificar y Guardar';
                }
            };

            setTimeout(() => {
                const inp = overlay.querySelector('#staff-reauth-phone');
                if (inp) inp.focus();
            }, 50);
        });
    },

    async init() {
        console.log("🛠️ AdminAuth Init (Turbo 0ms)");
        const modal = document.getElementById('admin-auth-modal');

        if (window.AdminTurboUI) {
            window.AdminTurboUI.init();
        }

        const isAdmin = this.user && this.hasAdminRole(this.user);

        if (isAdmin) {
            console.log("💎 Active Session (Optimistic Boot):", this.user.name);
            if (modal) {
                modal.style.display = 'none';
                modal.classList.add('hidden');
            }

            this.updateProfileUI();
            this.applyRoleRestrictions();

            const hashView = window.location.hash ? window.location.hash.replace('#', '').split('?')[0].trim() : null;
            const savedView = sessionStorage.getItem('admin_last_view');
            const fallbackView = window.AdminPermissions ? window.AdminPermissions.getFirstAllowedView() : 'dashboard_home';
            let targetInitialView = hashView || savedView || fallbackView || 'dashboard_home';
            if (window.AdminPermissions && !window.AdminPermissions.canAccessView(targetInitialView)) {
                targetInitialView = fallbackView;
            }

            if (!window._currentAdminView && window.loadAdminView) {
                if (targetInitialView) {
                    window.loadAdminView(targetInitialView);
                } else if (window.AdminPermissions) {
                    window.AdminPermissions.renderNoAccessState();
                }
            }

            Promise.allSettled([
                window.AdminPermissions ? window.AdminPermissions.loadRoleMatrixFromDB() : Promise.resolve(),
                this.ensureFirebaseAdminSession(),
                window.AdminPermissions ? window.AdminPermissions.refreshCurrentUserFromDB() : Promise.resolve()
            ]).then(() => {
                this.applyRoleRestrictions();
                if (typeof window.updateMobileSubnav === 'function') {
                    window.updateMobileSubnav(window._currentAdminView);
                }
                if (window.AdminTurboUI) {
                    window.AdminTurboUI.updateMobileBottomNav(window._currentAdminView);
                }
                if (window.AdminPermissions && window._currentAdminView && !window.AdminPermissions.canAccessView(window._currentAdminView)) {
                    const nextAllowed = window.AdminPermissions.getFirstAllowedView();
                    if (nextAllowed && window.loadAdminView) {
                        window.loadAdminView(nextAllowed);
                    } else {
                        window.AdminPermissions.renderNoAccessState(window._currentAdminView);
                    }
                }
            });

            const scheduleBackgroundAgents = () => {
                const startBg = () => {
                    if (window.BatSignalAgent) {
                        window.BatSignalAgent.init();
                    }
                    if (window.AutoBlogEngine && typeof window.AutoBlogEngine.checkAndGeneratePassive === 'function') {
                        window.AutoBlogEngine.checkAndGeneratePassive();
                    }
                };

                if (window.LazyLoader) {
                    window.LazyLoader.load('bg_agents').then(startBg).catch(() => startBg());
                    window.LazyLoader.prefetch(['admin_americanas', 'admin_entrenos', 'chronicle'], 2800);
                } else {
                    startBg();
                }
            };

            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(scheduleBackgroundAgents, { timeout: 6000 });
            } else {
                setTimeout(scheduleBackgroundAgents, 3200);
            }
        } else {
            console.log("🔒 No active session. Waiting for access code...");
            if (window.AdminPermissions) {
                await window.AdminPermissions.loadRoleMatrixFromDB();
            }
            if (localStorage.getItem('admin_remember_pin')) {
                await this.login(localStorage.getItem('admin_remember_pin'), true);
            }
        }
    },

    async login(codeOrPin, isAuto = false) {
        const cleanCode = String(codeOrPin || '').trim();
        const ACCESS_CODES = {
            'NOA21': { role: 'super_admin', name: 'Super Admin' },
            'noa21': { role: 'super_admin', name: 'Super Admin' },
            '202020': { role: 'captain', name: 'Capitán' },
            '210021': { role: 'organizador_bcn', name: 'Organizador SomosPadel BCN' },
            '501501': { role: 'admin', name: 'Admin' },
            '808808': { role: 'organizer', name: 'Organizador Club' }
        };

        try {
            if (!isAuto) await new Promise(r => setTimeout(r, 300));

            if (ACCESS_CODES[cleanCode]) {
                this._sessionPin = cleanCode;
                const sessionData = ACCESS_CODES[cleanCode];
                let user = { ...sessionData, status: 'active', lastLogin: new Date().toISOString() };

                const rememberEl = document.getElementById('remember-me');
                if (rememberEl && rememberEl.checked) {
                    localStorage.setItem('admin_remember_pin', cleanCode);
                }

                // Intentar autenticar sesión real (no anónima) vía Cloud Function
                const serverUser = await this._signInWithAdminPinServer(cleanCode).catch(() => null);
                if (serverUser) {
                    user = { ...user, ...serverUser };
                } else {
                    await this.ensureFirebaseAdminSession(user);
                }

                this.setUser(user);
                if (!isAuto && window.PremiumModal) {
                    window.PremiumModal.alert({ title: "✅ ACCESO CONCEDIDO", message: `Bienvenido, ${user.name}.`, type: 'success' });
                }
            } else {
                throw new Error("CLAVE DE ACCESO INCORRECTA");
            }
        } catch (e) {
            const errEl = document.getElementById('admin-login-error');
            if (errEl) errEl.textContent = e.message;
            if (window.PremiumModal) {
                window.PremiumModal.alert({ title: "❌ ERROR", message: e.message, type: 'error' });
            } else if (!errEl) {
                alert(e.message);
            }
        }
    },

    setUser(user) {
        const cleanUser = { ...(user || {}) };
        delete cleanUser.password;
        delete cleanUser.password_hash;
        this.user = cleanUser;
        localStorage.setItem('adminUser', JSON.stringify(cleanUser));
        localStorage.setItem('currentUser', JSON.stringify(cleanUser));
        const modal = document.getElementById('admin-auth-modal');
        if (modal) modal.style.display = 'none';
        this.updateProfileUI();
        this.applyRoleRestrictions();
        const role = (cleanUser.role || '').toString().toLowerCase().trim();
        if (role === 'organizador_bcn' || role === 'organizer_bcn') {
            localStorage.setItem('sp_organizacion_auth', JSON.stringify(cleanUser));
            window.location.href = 'organizacion.html';
            return;
        }
        const hashView = window.location.hash ? window.location.hash.replace('#', '').split('?')[0].trim() : null;
        const fallbackView = window.AdminPermissions ? window.AdminPermissions.getFirstAllowedView(cleanUser) : 'dashboard_home';
        let targetView = hashView || sessionStorage.getItem('admin_last_view') || fallbackView || 'dashboard_home';
        if (window.AdminPermissions && !window.AdminPermissions.canAccessView(targetView)) {
            targetView = fallbackView;
        }
        if (targetView) {
            window.loadAdminView(targetView);
        } else if (window.AdminPermissions) {
            window.AdminPermissions.renderNoAccessState();
        }
    },

    async logout() {
        try {
            const authInstance = window.auth || (window.firebase && typeof firebase.auth === 'function' ? firebase.auth() : null);
            if (authInstance) await authInstance.signOut();
        } catch (_) {}
        localStorage.removeItem('adminUser');
        localStorage.removeItem('sp_organizacion_auth');
        localStorage.removeItem('admin_remember_pin');
        location.reload();
    },

    updateProfileUI() {
        if (!this.user) return;
        const nameEl = document.getElementById('admin-name');
        const avEl = document.getElementById('admin-avatar');
        if (nameEl) nameEl.textContent = this.user.name;
        if (avEl) avEl.textContent = this.user.name.charAt(0);

        // Add Force Refresh button to top bar if not exists (Oculto en móvil por CSS)
        const topActions = document.querySelector('.top-actions');
        if (topActions && !document.getElementById('force-refresh-btn')) {
            const btn = document.createElement('button');
            btn.id = 'force-refresh-btn';
            btn.className = 'btn-micro force-refresh-btn';
            btn.style.cssText = 'background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: #888; padding: 5px 10px; border-radius: 6px; font-size: 0.65rem;';
            btn.innerHTML = '<i class="fas fa-sync-alt"></i> FORCE REFRESH';
            btn.onclick = async () => {
                if (confirm("¿Forzar recarga completa? Se limpiará la caché.")) {
                    try {
                        if (window.CacheService && typeof window.CacheService.clearAll === 'function') {
                            await window.CacheService.clearAll();
                        }
                        if (typeof window.clearDatabaseCache === 'function') {
                            window.clearDatabaseCache();
                        }
                    } catch (_) {}
                    if ('serviceWorker' in navigator) {
                        try {
                            const regs = await navigator.serviceWorker.getRegistrations();
                            for (let reg of regs) await reg.unregister();
                        } catch (_) {}
                    }
                    window.location.href = window.location.pathname + '?v=' + Date.now() + (window.location.hash || '');
                }
            };
            topActions.prepend(btn);
        }
    }
};

// --- LAZY LOADING REGISTRY FOR ADMIN ---
if (window.LazyLoader && typeof window.LazyLoader.registerGroups === 'function') {
    window.LazyLoader.registerGroups({
        xlsx: {
            scripts: ['https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js?v=999']
        },
        chronicle: {
            scripts: [
                'js/modules/ai/TournamentChronicleService.js?v=2.0_AUTO_BLOG',
                'js/modules/ai/TournamentChronicleModal.js?v=WHITE_CHRONICLE_V3'
            ]
        },
        matches_results: {
            scripts: [
                'js/modules/admin-matches.js?v=20260926_EMERGENCY_V7',
                'js/modules/admin-results.js?v=20260926_EMERGENCY_V7'
            ]
        },
        simulator: {
            scripts: [
                'js/modules/logic/TwisterSimulation.js?v=1',
                'js/admin-simulator.js?v=5000',
                'js/modules/admin-simulator-view.js?v=5000'
            ]
        },
        analytics: {
            scripts: [
                'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
                'https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns/dist/chartjs-adapter-date-fns.bundle.min.js',
                'js/modules/admin-analytics.js?v=ENTERPRISE_SMART_ANALYTICS_v95'
            ]
        },
        open_matches: {
            scripts: ['js/modules/admin-open-matches.js?v=3']
        },
        health_telemetry: {
            scripts: [
                'js/modules/admin-database-health.js',
                'js/modules/admin-fix-players.js',
                'js/modules/admin-telemetry.js?v=1001'
            ]
        },
        blog: {
            scripts: [
                'js/modules/auto-blog-engine.js?v=1003_GEMINI_CASCADE',
                'js/modules/admin-blog.js?v=1002'
            ]
        },
        tournaments: {
            scripts: [
                'js/modules/tournaments/TournamentView.js?v=13',
                'js/modules/tournaments/TournamentController.js?v=13',
                'js/modules/admin/AdminTournaments.js?v=1'
            ]
        },
        team_seasons: {
            scripts: [
                'js/modules/teams/teams_data_2026.js?v=1',
                'js/modules/teams/teams_data.js?v=14',
                'js/modules/teams/TeamSeasonService.js?v=1.7',
                'js/modules/teams/SeasonCampaignService.js?v=2.3',
                'js/modules/admin-season-campaign.js?v=2.1',
                'js/modules/admin-team-seasons.js?v=1.5'
            ]
        },
        sos: {
            scripts: [
                'js/modules/common/SosSubstitutesService.js?v=2.2',
                'js/modules/admin/AdminSosSubstitutes.js?v=2.2'
            ]
        },
        logic_lab: {
            scripts: [
                'js/modules/admin/TournamentLogicAuditService.js?v=20260927_V3',
                'js/modules/admin/AdminTournamentLogicLab.js?v=20260927_V3'
            ]
        },
        tienda: {
            scripts: [
                'js/modules/tienda/TiendaService.js?v=20261214_LIT_COUPON_V11',
                'js/modules/admin-tienda.js?v=20261212_LOGO_UPLOAD'
            ]
        },
        marketing: {
            scripts: ['js/modules/admin-marketing.js?v=20261011_V1']
        },
        saas: {
            scripts: ['js/modules/admin-saas-tenants.js?v=20261214_SAAS_V1']
        },
        network_pulse: {
            scripts: [
                'js/modules/core/NetworkPulseService.js',
                'js/modules/admin/NetworkPulseView.js'
            ]
        },
        notifications_mgr: {
            scripts: ['js/modules/admin-notifications-manager.js?v=20261216_PUSH_GATE_V1']
        },
        playtomic: {
            scripts: ['js/modules/admin-playtomic.js?v=20261103_V2']
        },
        decorative: {
            scripts: ['js/modules/seasonal-engine.js?v=20261206_V7']
        },
        community_20: {
            scripts: [
                'js/core/CommunitySomos20Engine.js?v=20261218_C20_V16_GEMINI_PUSH_GATE_V1_OFFICE_V29_VARIETY_CLEARALL_WA_REAL_SEARCH',
                'js/modules/community-pixel-office.js?v=20261216_C20_V24_PADEL_MATCH',
                'js/core/WhatsAppBotsEngine.js?v=20261218_WA_AI_V2_REAL_SEARCH',
                'js/modules/admin-whatsapp-bots.js?v=20261218_WA_AI_V2_REAL_SEARCH',
                'js/modules/admin-community-somos20.js?v=20261218_C20_V16_GEMINI_PUSH_GATE_V1_OFFICE_V29_VARIETY_CLEARALL_WA_REAL_SEARCH'
            ]
        },
        roles_rbac: {
            scripts: ['js/modules/admin-roles-permissions.js?v=20261211_RBAC_V4']
        },
        tournament_core: {
            scripts: [
                'js/tournament-engine/DecisionLogger.js?v=2026.5',
                'js/tournament-engine/TournamentConstraints.js?v=2026.5',
                'js/tournament-engine/FeasibilityValidator.js?v=2026.5.2',
                'js/tournament-engine/TournamentSolver.js?v=2026.5.2',
                'js/tournament-engine/modes/BaseTournamentMode.js?v=2026.5.2',
                'js/tournament-engine/modes/AmericanaClasicaMode.js?v=2026.5.2',
                'js/tournament-engine/modes/AmericanaMexicanaMode.js?v=2026.5.2',
                'js/tournament-engine/modes/AmericanaMixtaMode.js?v=2026.5.2',
                'js/tournament-engine/modes/AmericanaTwisterMode.js?v=2026.5.2',
                'js/tournament-engine/modes/ReyDeLaPistaMode.js?v=2026.5.2',
                'js/tournament-engine/modes/PozoAmericanoMode.js?v=2026.5.2',
                'js/tournament-engine/modes/EntrenoRotacionesMode.js?v=2026.5.2',
                'js/tournament-engine/modes/EntrenoNivelesMode.js?v=2026.5.2',
                'js/tournament-engine/modes/EntrenoLibreMode.js?v=2026.5.2',
                'js/tournament-engine/TwisterInvariantGuard.js?v=2026.5.2',
                'js/tournament-engine/TournamentEngine.js?v=2026.5.2',
                'js/fixed-pairs-logic.js?v=2026.5.3',
                'js/rotating-pozo-logic.js?v=2026.5.3',
                'js/PreFlightRoundVerifier.js?v=2026.5.4_FIXED_PAIRS',
                'js/MatchMakingService.js?v=2026.5.3',
                'js/modules/logic/RoundAutoRegenerationService.js?v=2026.5.3',
                'js/modules/ui/RoundAutoRegenNotice.js?v=2026.5.3',
                'js/modules/logic/LevelAdjustmentService.js',
                'js/modules/americanas/AmericanaLogic.js',
                'js/modules/americanas/AmericanaService.js?v=20261215_WAITLIST_FIX'
            ]
        },
        weather_ui: {
            scripts: [
                'js/modules/common/WeatherService.js',
                'js/modules/common/EventWeatherModal.js?v=1.0'
            ]
        },
        admin_americanas: {
            scripts: [
                'js/modules/admin/ManualRoundModal.js?v=1.0',
                'js/modules/admin-pairs-ui.js?v=FIXED_PAIRS_SELECTION_v1',
                'js/modules/admin-americanas.js?v=20261216_FIRESTORE_FIX'
            ]
        },
        admin_entrenos: {
            scripts: ['js/modules/admin-entrenos.js?v=20261216_TURBO_V1']
        },
        admin_users: {
            scripts: [
                'js/modules/common/OcrService.js',
                'js/modules/players/PlayerHistoryService.js?v=2026.2_REAL_FUT',
                'js/modules/players/PadelFutCard.js?v=FUT_PRO_2026_V10_SIDE_SYNC',
                'js/modules/logic/LevelReliabilityService.js',
                'js/utils/RoleMigrationUtil.js?v=ROLES_V2',
                'js/modules/admin-users.js?v=20261218_A11Y_FIX_V2'
            ]
        },
        bg_agents: {
            scripts: [
                'js/modules/logic/SmartAlertsService.js',
                'js/modules/admin/NeuralAgent_v6.js',
                'js/modules/admin/BatSignalAgent.js'
            ]
        }
    });
}

const ADMIN_VIEW_LAZY_GROUPS = {
    community_somos_20: ['community_20'],
    roles_permissions: ['roles_rbac'],
    americanas_mgmt: ['tournament_core', 'weather_ui', 'admin_americanas'],
    events: ['tournament_core', 'weather_ui', 'admin_americanas'],
    americanas_create: ['tournament_core', 'weather_ui', 'admin_americanas'],
    entrenos_mgmt: ['tournament_core', 'weather_ui', 'admin_entrenos'],
    entrenos_create: ['tournament_core', 'weather_ui', 'admin_entrenos'],
    matches: ['tournament_core', 'matches_results'],
    entrenos_results: ['tournament_core', 'matches_results'],
    simulator: ['tournament_core', 'simulator'],
    simulator_empty: ['tournament_core', 'simulator'],
    entrenos_simulator: ['tournament_core', 'simulator'],
    users: ['admin_users', 'xlsx'],
    team_seasons: ['team_seasons'],
    season_campaign: ['team_seasons'],
    tienda_admin: ['tienda'],
    partners_cupones: ['tienda'],
    marketing: ['marketing'],
    sos_substitutes: ['tournament_core', 'sos'],
    logic_lab: ['tournament_core', 'logic_lab'],
    playtomic: ['tournament_core', 'playtomic'],
    network_pulse: ['network_pulse'],
    open_matches_mgmt: ['tournament_core', 'open_matches'],
    open_matches_create: ['tournament_core', 'open_matches'],
    open_matches_results: ['tournament_core', 'open_matches'],
    analytics: ['analytics', 'xlsx'],
    blog_posts: ['blog'],
    database_health: ['health_telemetry', 'xlsx'],
    system_telemetry: ['health_telemetry', 'xlsx'],
    tournaments_mgmt: ['tournaments'],
    saas_tenants: ['saas'],
    notifications_manager: ['notifications_mgr']
};

// ========================================================
// TURBO UI: BARRA PROGRESO, COLLAPSE PC, FILTRO LATERAL,
// COMMAND PALETTE (Ctrl+K) Y BOTTOM NAV MÓVIL
// ========================================================
window.AdminTurboUI = (function () {
    const COLLAPSE_KEY = 'sp_admin_sidebar_collapsed';
    const PINNED_KEY = 'sp_admin_pinned_views';
    const RECENT_KEY = 'sp_admin_recent_views';
    const DENSITY_KEY = 'sp_admin_compact_density';
    const INDEX_TTL_MS = 90000;

    let initialized = false;
    let paletteIndex = 0;
    let filteredCmds = [];
    let historyStack = [];
    let lastElapsedMs = 0;
    let tableObserver = null;
    let tableWrapRaf = null;
    const quickIndex = {
        loadedAt: 0,
        loadingPromise: null,
        players: [],
        americanas: [],
        entrenos: []
    };

    const VIEW_CATALOG = [
        { view: 'dashboard_home', title: 'Inicio · Motor Admin', sub: 'KPIs en vivo y resumen del club', icon: 'fa-gauge-high', tag: 'Inicio' },
        { view: 'community_somos_20', title: 'Community Somos 2.0 (IA & WhatsApp Bots)', sub: 'Oficina 3D · WhatsApp AI (+34 694 58 48 26) · 42 Agentes', icon: 'fa-robot', tag: 'IA 2.0' },
        { view: 'americanas_mgmt', title: 'Gestor de Americanas', sub: 'Inscritos, rondas, parejas y pistas', icon: 'fa-calendar-check', tag: 'Competición' },
        { view: 'americanas_create', title: '+ Crear Americana', sub: 'Nueva americana o superamericana', icon: 'fa-plus-circle', tag: 'Crear' },
        { view: 'playtomic', title: 'Playtomic Sync (En Vivo)', sub: 'Sincronización de pistas y reservas', icon: 'fa-bolt', tag: 'Live' },
        { view: 'matches', title: 'Resultados & Marcadores', sub: 'Actas, puntos ELO y ganadores', icon: 'fa-trophy', tag: 'Marcadores' },
        { view: 'entrenos_mgmt', title: 'Gestor de Entrenos', sub: 'Clases, grupos y pistas de entreno', icon: 'fa-graduation-cap', tag: 'Entrenos' },
        { view: 'entrenos_create', title: '+ Crear Entreno', sub: 'Programar nueva sesión de entreno', icon: 'fa-plus', tag: 'Crear' },
        { view: 'entrenos_results', title: 'Resultados Entrenos', sub: 'Marcadores de sesiones de entreno', icon: 'fa-clipboard-check', tag: 'Entrenos' },
        { view: 'open_matches_mgmt', title: 'Partidas Abiertas', sub: 'Partidas buscando el 4º jugador', icon: 'fa-table-tennis-paddle-ball', tag: 'Open' },
        { view: 'tournaments_mgmt', title: 'Torneos Oficiales', sub: 'Cuadros, categorías y fases', icon: 'fa-medal', tag: 'Torneos' },
        { view: 'users', title: 'Base de Datos (Jugadores)', sub: 'Altas, niveles ELO, fichas y filtros', icon: 'fa-users-gear', tag: 'Jugadores' },
        { view: 'sos_substitutes', title: 'Suplentes SOS', sub: 'Cubrir bajas de última hora en pista', icon: 'fa-handshake-angle', tag: 'SOS' },
        { view: 'team_seasons', title: 'Temporadas & Plantillas', sub: 'Equipos interclubes y temporadas', icon: 'fa-layer-group', tag: 'Equipos' },
        { view: 'tienda_admin', title: 'Tienda (E-Commerce)', sub: 'Productos, pedidos y stock de club', icon: 'fa-store', tag: 'Tienda' },
        { view: 'partners_cupones', title: 'Partners & Cupones', sub: 'Patrocinadores y códigos de descuento', icon: 'fa-handshake', tag: 'Partners' },
        { view: 'marketing', title: 'Marketing & Coopatrocinios', sub: 'Campañas y promociones globales', icon: 'fa-bullhorn', tag: 'Marketing' },
        { view: 'analytics', title: 'Smart Analytics', sub: 'Gráficas de ocupación, ingresos y uso', icon: 'fa-chart-line', tag: 'Datos' },
        { view: 'blog_posts', title: 'Gestor de Blog', sub: 'Portada y crónicas automáticas', icon: 'fa-newspaper', tag: 'Contenido' },
        { view: 'saas_tenants', title: 'SaaS Multiempresa', sub: 'Tenants marca blanca y planes', icon: 'fa-cubes', tag: 'Tech' },
        { view: 'roles_permissions', title: 'Roles & Permisos (RBAC)', sub: 'Matriz de acceso y modo simulación', icon: 'fa-user-shield', tag: 'Seguridad' },
        { view: 'logic_lab', title: 'Auditoría & Seguridad Lógica', sub: 'Verificación de motores y algoritmos', icon: 'fa-shield-halved', tag: 'Lab' },
        { view: 'system_telemetry', title: 'Telemetría & Caché', sub: 'Diagnóstico de velocidad y limpieza', icon: 'fa-chart-pie', tag: 'Sistema' },
        { view: 'database_health', title: 'Diagnóstico BD', sub: 'Integridad de colecciones Firestore', icon: 'fa-stethoscope', tag: 'Sistema' },
        { view: 'notifications_manager', title: 'Control Push & Alertas', sub: 'Validación final y bandeja Push', icon: 'fa-bell', tag: 'Push' },
        { href: 'organizacion.html', perm: 'organizacion_erp', title: 'Organización SomosPadel (ERP)', sub: 'Abrir control financiero y eventos ERP', icon: 'fa-chart-line', tag: 'ERP' },
        { href: 'promo-studio.html?mode=copilot', perm: 'promo_copilot', target: '_blank', title: 'Marketing & Copiloto Alex', sub: 'Generador visual en nueva pestaña', icon: 'fa-wand-magic-sparkles', tag: 'Studio' },
        { action: 'seasonal', perm: 'seasonal_theme', title: 'Decorado Estacional', sub: 'Navidad, Verano o Automático', icon: 'fa-snowflake', tag: 'Tema' }
    ];

    function norm(str) {
        return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function progressStart() {
        const bar = document.getElementById('admin-top-progress');
        if (!bar) return;
        bar.classList.add('is-active');
        bar.style.transform = 'scaleX(0.32)';
    }

    function progressSet(frac) {
        const bar = document.getElementById('admin-top-progress');
        if (!bar) return;
        bar.classList.add('is-active');
        bar.style.transform = `scaleX(${Math.max(0.05, Math.min(0.95, frac))})`;
    }

    function progressDone() {
        const bar = document.getElementById('admin-top-progress');
        if (!bar) return;
        bar.style.transform = 'scaleX(1)';
        setTimeout(() => {
            bar.classList.remove('is-active');
            setTimeout(() => {
                if (!bar.classList.contains('is-active')) {
                    bar.style.transform = 'scaleX(0)';
                }
            }, 180);
        }, 160);
    }

    function applyDesktopSidebarState(collapsed) {
        if (!document.body) return;
        if (collapsed) {
            document.body.classList.add('admin-sidebar-collapsed');
        } else {
            document.body.classList.remove('admin-sidebar-collapsed');
        }
    }

    function toggleDesktopSidebar() {
        if (!document.body) return;
        const next = !document.body.classList.contains('admin-sidebar-collapsed');
        applyDesktopSidebarState(next);
        try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch (_) {}
    }

    function filterSidebarNav(rawQuery) {
        const sidebar = document.getElementById('admin-sidebar');
        if (!sidebar) return;
        const q = norm(rawQuery).trim();
        const clearBtn = document.getElementById('admin-sidebar-search-clear');
        if (clearBtn) {
            if (q) clearBtn.classList.add('visible');
            else clearBtn.classList.remove('visible');
        }

        const wrappers = sidebar.querySelectorAll('.submenu-wrapper');
        const singleItems = sidebar.querySelectorAll('.sidebar-section > .nav-item-pro:not(.submenu-trigger)');
        const sections = sidebar.querySelectorAll('.sidebar-section');

        if (!q) {
            sidebar.querySelectorAll('.admin-filter-hidden').forEach(el => el.classList.remove('admin-filter-hidden'));
            wrappers.forEach(w => {
                if (!w.querySelector('.submenu-item.active')) w.classList.remove('expanded');
            });
            return;
        }

        singleItems.forEach(el => {
            if (el.getAttribute('data-perm-hidden') === '1') return;
            const txt = norm(el.textContent + ' ' + (el.getAttribute('data-view') || ''));
            if (txt.includes(q)) el.classList.remove('admin-filter-hidden');
            else el.classList.add('admin-filter-hidden');
        });

        wrappers.forEach(wrap => {
            if (wrap.getAttribute('data-perm-hidden') === '1') return;
            const trigger = wrap.querySelector('.submenu-trigger');
            const triggerTxt = norm(trigger ? trigger.textContent : '');
            const children = Array.from(wrap.querySelectorAll('.submenu-item'));
            let matchedChildren = 0;

            children.forEach(ch => {
                if (ch.getAttribute('data-perm-hidden') === '1') return;
                const cTxt = norm(ch.textContent + ' ' + (ch.getAttribute('data-view') || '') + ' ' + triggerTxt);
                if (cTxt.includes(q)) {
                    ch.classList.remove('admin-filter-hidden');
                    matchedChildren++;
                } else {
                    ch.classList.add('admin-filter-hidden');
                }
            });

            if (matchedChildren > 0 || triggerTxt.includes(q)) {
                wrap.classList.remove('admin-filter-hidden');
                wrap.classList.add('expanded');
                if (triggerTxt.includes(q) && matchedChildren === 0) {
                    children.forEach(ch => {
                        if (ch.getAttribute('data-perm-hidden') !== '1') ch.classList.remove('admin-filter-hidden');
                    });
                }
            } else {
                wrap.classList.add('admin-filter-hidden');
            }
        });

        sections.forEach(sec => {
            if (sec.classList.contains('section-footer')) return;
            const visibleChild = Array.from(sec.querySelectorAll('.nav-item-pro, .submenu-wrapper'))
                .some(el => el.getAttribute('data-perm-hidden') !== '1' && !el.classList.contains('admin-filter-hidden'));
            if (visibleChild) sec.classList.remove('admin-filter-hidden');
            else sec.classList.add('admin-filter-hidden');
        });
    }

    function clearSidebarFilter() {
        const input = document.getElementById('admin-sidebar-filter');
        if (input) input.value = '';
        filterSidebarNav('');
    }

    function getCommandCatalog() {
        const permSvc = window.AdminPermissions;
        const user = window.AdminAuth && window.AdminAuth.user;
        return VIEW_CATALOG.filter(item => {
            const permKey = item.perm || item.view;
            if (!permKey) return true;
            if (permSvc && typeof permSvc.canAccessView === 'function') {
                return permSvc.canAccessView(permKey, user);
            }
            const role = String((user && user.role) || '').toLowerCase();
            if (permKey === 'community_somos_20' || permKey === 'saas_tenants' || permKey === 'roles_permissions') {
                return role === 'super_admin' || role === 'superadmin';
            }
            return true;
        });
    }

    function ensureCommandPaletteEl() {
        let modal = document.getElementById('admin-cmd-palette');
        if (modal) return modal;
        modal = document.createElement('div');
        modal.id = 'admin-cmd-palette';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
            <div class="admin-cmd-box">
                <div class="admin-cmd-head">
                    <i class="fas fa-magnifying-glass" style="color:#ccff00;"></i>
                    <input id="admin-cmd-input" class="admin-cmd-input" type="text" placeholder="Ir a cualquier sección o herramienta (ej: entrenos, playtomic, community, socios)..." autocomplete="off">
                    <button type="button" class="admin-cmd-close" onclick="window.AdminTurboUI.closeCommandPalette()">ESC</button>
                </div>
                <div id="admin-cmd-list" class="admin-cmd-list"></div>
            </div>
        `;
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeCommandPalette();
        });
        document.body.appendChild(modal);

        const inp = document.getElementById('admin-cmd-input');
        if (inp) {
            inp.addEventListener('input', () => {
                paletteIndex = 0;
                renderCommandResults(inp.value);
            });
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (filteredCmds.length) {
                        paletteIndex = (paletteIndex + 1) % filteredCmds.length;
                        renderCommandResults(inp.value, true);
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (filteredCmds.length) {
                        paletteIndex = (paletteIndex - 1 + filteredCmds.length) % filteredCmds.length;
                        renderCommandResults(inp.value, true);
                    }
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filteredCmds[paletteIndex]) executeCommandItem(filteredCmds[paletteIndex]);
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    closeCommandPalette();
                }
            });
        }
        return modal;
    }

    function executeCommandItem(item) {
        if (!item) return;
        closeCommandPalette();
        if (item.action === 'seasonal') {
            openSeasonalThemeModal();
            return;
        }
        if (item.searchQuery !== undefined) {
            window._adminQuickSearchQuery = item.searchQuery;
        }
        if (item.href) {
            if (item.target === '_blank') window.open(item.href, '_blank');
            else window.location.href = item.href;
            return;
        }
        if (item.view && typeof window.loadAdminView === 'function') {
            window.loadAdminView(item.view);
        }
    }

    function ensureQuickIndexLoaded() {
        const now = Date.now();
        if (quickIndex.loadedAt && (now - quickIndex.loadedAt) < INDEX_TTL_MS) {
            return Promise.resolve(quickIndex);
        }
        if (quickIndex.loadingPromise) return quickIndex.loadingPromise;
        if (!window.db || typeof window.db.collection !== 'function') {
            return Promise.resolve(quickIndex);
        }

        const safeGet = (col, lim) => {
            try {
                const ref = window.db.collection(col);
                if (ref && typeof ref.limit === 'function') return ref.limit(lim).get();
                return ref.get();
            } catch (_) {
                return Promise.resolve({ docs: [] });
            }
        };

        quickIndex.loadingPromise = Promise.allSettled([
            safeGet('players', 300),
            safeGet('americanas', 120),
            safeGet('entrenos', 120)
        ]).then(([plRes, amRes, enRes]) => {
            if (plRes.status === 'fulfilled' && plRes.value && Array.isArray(plRes.value.docs)) {
                quickIndex.players = plRes.value.docs.map(d => {
                    const v = d.data ? d.data() : {};
                    return { id: d.id, name: String(v.name || '').trim(), level: v.level || '', phone: String(v.phone || '').trim() };
                }).filter(p => p.name);
            }
            if (amRes.status === 'fulfilled' && amRes.value && Array.isArray(amRes.value.docs)) {
                quickIndex.americanas = amRes.value.docs.map(d => {
                    const v = d.data ? d.data() : {};
                    return { id: d.id, name: String(v.name || '').trim(), club: v.club || '', date: v.date || '', status: v.status || '' };
                }).filter(a => a.name);
            }
            if (enRes.status === 'fulfilled' && enRes.value && Array.isArray(enRes.value.docs)) {
                quickIndex.entrenos = enRes.value.docs.map(d => {
                    const v = d.data ? d.data() : {};
                    return { id: d.id, name: String(v.name || '').trim(), club: v.club || '', date: v.date || '', status: v.status || '' };
                }).filter(e => e.name);
            }
            quickIndex.loadedAt = Date.now();
            quickIndex.loadingPromise = null;
            return quickIndex;
        }).catch(() => {
            quickIndex.loadingPromise = null;
            return quickIndex;
        });

        return quickIndex.loadingPromise;
    }

    function openWhatsAppPhone(rawPhone) {
        let digits = String(rawPhone || '').replace(/[^\d]/g, '');
        if (digits.length === 9 && /^[6789]/.test(digits)) digits = '34' + digits;
        if (!digits) return;
        if (typeof window.open === 'function') {
            window.open(`https://wa.me/${digits}`, '_blank');
        }
    }

    function canSeeLiveCategory(viewKey) {
        const permSvc = window.AdminPermissions;
        const user = window.AdminAuth && window.AdminAuth.user;
        if (permSvc && typeof permSvc.canAccessView === 'function') {
            return permSvc.canAccessView(viewKey, user);
        }
        return true;
    }

    function renderCommandResults(rawQuery = '', keepIndex = false) {
        const listEl = document.getElementById('admin-cmd-list');
        if (!listEl) return;
        const q = norm(rawQuery).trim();
        const catalog = getCommandCatalog();
        const sectionHits = q
            ? catalog.filter(it => norm(`${it.title} ${it.sub} ${it.tag} ${it.view || ''}`).includes(q)).slice(0, 7)
            : catalog.slice(0, 12);

        const playerHits = [];
        const eventHits = [];

        if (q.length >= 2) {
            if (canSeeLiveCategory('users')) {
                quickIndex.players
                    .filter(p => norm(`${p.name} ${p.phone} ${p.level}`).includes(q))
                    .slice(0, 5)
                    .forEach(p => {
                        playerHits.push({
                            kind: 'player',
                            view: 'users',
                            searchQuery: p.name,
                            phone: p.phone,
                            title: p.name,
                            sub: `Nivel ${p.level || 'sin asignar'}${p.phone ? ' · ' + p.phone : ''}`,
                            icon: 'fa-user',
                            tag: 'Jugador'
                        });
                    });
            }
            if (canSeeLiveCategory('americanas_mgmt')) {
                quickIndex.americanas
                    .filter(a => norm(`${a.name} ${a.club} ${a.date}`).includes(q))
                    .slice(0, 4)
                    .forEach(a => {
                        eventHits.push({
                            kind: 'event',
                            view: 'americanas_mgmt',
                            searchQuery: a.name,
                            title: a.name,
                            sub: `${a.club || 'Club BCN'} · ${a.date || 'Fecha'} (${a.status || 'open'})`,
                            icon: 'fa-calendar-check',
                            tag: 'Americana'
                        });
                    });
            }
            if (canSeeLiveCategory('entrenos_mgmt')) {
                quickIndex.entrenos
                    .filter(e => norm(`${e.name} ${e.club} ${e.date}`).includes(q))
                    .slice(0, 4)
                    .forEach(e => {
                        eventHits.push({
                            kind: 'event',
                            view: 'entrenos_mgmt',
                            searchQuery: e.name,
                            title: e.name,
                            sub: `${e.club || 'Club BCN'} · ${e.date || 'Fecha'} (${e.status || 'open'})`,
                            icon: 'fa-graduation-cap',
                            tag: 'Entreno'
                        });
                    });
            }
        }

        filteredCmds = [...sectionHits, ...playerHits, ...eventHits];
        if (!keepIndex || paletteIndex >= filteredCmds.length) paletteIndex = 0;

        if (filteredCmds.length === 0) {
            listEl.innerHTML = `<div style="padding:1.5rem; text-align:center; color:#94a3b8; font-size:0.84rem;">No hay secciones ni registros que coincidan con "${String(rawQuery || '').replace(/</g, '&lt;')}".</div>`;
            return;
        }

        const renderRow = (it, idx) => `
            <div role="button" tabindex="0" class="admin-cmd-item ${idx === paletteIndex ? 'is-active' : ''}" data-cmd-idx="${idx}">
                <span class="admin-cmd-icon"><i class="fas ${it.icon || 'fa-bolt'}"></i></span>
                <span class="admin-cmd-meta">
                    <div class="admin-cmd-title">${String(it.title).replace(/</g, '&lt;')}</div>
                    <div class="admin-cmd-sub">${String(it.sub).replace(/</g, '&lt;')}</div>
                </span>
                ${it.kind === 'player' && it.phone ? `<button type="button" class="admin-cmd-wa-btn" data-wa-phone="${String(it.phone).replace(/"/g, '')}">💬 WA</button>` : ''}
                <span class="admin-cmd-tag">${it.tag}</span>
            </div>
        `;

        let html = '';
        let cursor = 0;
        if (sectionHits.length) {
            if (playerHits.length || eventHits.length) html += `<div class="admin-cmd-group-label">⚡ Secciones y Herramientas</div>`;
            html += sectionHits.map(it => renderRow(it, cursor++)).join('');
        }
        if (playerHits.length) {
            html += `<div class="admin-cmd-group-label">👤 Jugadores Reales (Firestore)</div>`;
            html += playerHits.map(it => renderRow(it, cursor++)).join('');
        }
        if (eventHits.length) {
            html += `<div class="admin-cmd-group-label">🎾 Americanas & Entrenos</div>`;
            html += eventHits.map(it => renderRow(it, cursor++)).join('');
        }
        listEl.innerHTML = html;

        Array.from(listEl.querySelectorAll('.admin-cmd-item')).forEach(btn => {
            btn.onclick = (e) => {
                if (e && e.target && typeof e.target.closest === 'function' && e.target.closest('.admin-cmd-wa-btn')) {
                    return;
                }
                const idx = Number(btn.getAttribute('data-cmd-idx'));
                executeCommandItem(filteredCmds[idx]);
            };
        });
        Array.from(listEl.querySelectorAll('.admin-cmd-wa-btn')).forEach(waBtn => {
            waBtn.onclick = (e) => {
                if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
                openWhatsAppPhone(waBtn.getAttribute('data-wa-phone'));
            };
        });
    }

    function openCommandPalette() {
        const modal = ensureCommandPaletteEl();
        modal.classList.add('is-open');
        const inp = document.getElementById('admin-cmd-input');
        paletteIndex = 0;
        renderCommandResults(inp ? inp.value : '');
        ensureQuickIndexLoaded().then(() => {
            if (modal.classList.contains('is-open')) {
                renderCommandResults(inp ? inp.value : '', true);
            }
        });
        if (inp) {
            setTimeout(() => { try { inp.focus(); inp.select(); } catch (_) {} }, 20);
        }
    }

    function loadListStorage(key) {
        try {
            const parsed = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
        } catch (_) {
            return [];
        }
    }

    function saveListStorage(key, arr) {
        try { localStorage.setItem(key, JSON.stringify(arr)); } catch (_) {}
    }

    function getMetaForView(viewName) {
        const hit = VIEW_CATALOG.find(v => v.view === viewName);
        if (hit) {
            return { view: hit.view, label: hit.title.split('·')[0].trim(), icon: hit.icon || 'fa-bolt' };
        }
        return { view: viewName, label: String(viewName || 'Inicio').replace(/_/g, ' '), icon: 'fa-bolt' };
    }

    function renderContextStrip() {
        const strip = document.getElementById('admin-context-strip');
        if (!strip) return;
        const cur = window._currentAdminView || 'dashboard_home';
        const pinned = loadListStorage(PINNED_KEY);
        const recent = loadListStorage(RECENT_KEY).filter(v => !pinned.includes(v)).slice(0, 4);
        const isPinned = pinned.includes(cur);
        const isCompact = Boolean(document.body && document.body.classList.contains('admin-compact-mode'));
        const canBack = historyStack.length >= 2;

        const chipHtml = (v, pinnedFlag) => {
            if (!canSeeLiveCategory(v)) return '';
            const m = getMetaForView(v);
            const isCur = v === cur;
            return `<button type="button" class="admin-ctx-chip ${pinnedFlag ? 'is-pinned' : ''} ${isCur ? 'is-current' : ''}" onclick="window.loadAdminView && window.loadAdminView('${v}')"><i class="fas ${m.icon}"></i><span>${m.label}</span></button>`;
        };

        strip.innerHTML = `
            <button type="button" class="admin-ctx-btn" ${canBack ? '' : 'disabled'} onclick="window.AdminTurboUI.goBackView()" title="Volver a la sección anterior">
                <i class="fas fa-arrow-left"></i>
            </button>
            <button type="button" class="admin-ctx-btn ${isPinned ? 'is-pinned-active' : ''}" onclick="window.AdminTurboUI.togglePinCurrentView()" title="Fijar o quitar de favoritos">
                <i class="fas fa-star"></i> <span>${isPinned ? 'Fijado' : 'Fijar'}</span>
            </button>
            <span class="admin-ctx-divider"></span>
            ${pinned.map(v => chipHtml(v, true)).join('')}
            ${recent.map(v => chipHtml(v, false)).join('')}
            <div class="admin-ctx-right">
                <span id="admin-perf-badge" title="Último tiempo de carga de vista">⚡ ${lastElapsedMs || 1}ms</span>
                <button id="admin-density-btn" type="button" class="admin-ctx-btn" onclick="window.AdminTurboUI.toggleCompactDensity()" title="Alternar densidad visual">
                    <i class="fas ${isCompact ? 'fa-expand' : 'fa-compress'}"></i> <span>${isCompact ? 'Normal' : 'Compacto'}</span>
                </button>
            </div>
        `;
    }

    function recordViewVisit(viewName, elapsedMs = 1) {
        if (!viewName) return;
        lastElapsedMs = Math.max(1, Number(elapsedMs) || 1);
        if (historyStack[historyStack.length - 1] !== viewName) {
            historyStack.push(viewName);
            if (historyStack.length > 20) historyStack = historyStack.slice(-20);
        }
        const recent = [viewName, ...loadListStorage(RECENT_KEY).filter(v => v !== viewName)].slice(0, 6);
        saveListStorage(RECENT_KEY, recent);
        renderContextStrip();
    }

    function goBackView() {
        if (historyStack.length < 2) return null;
        historyStack.pop();
        const prev = historyStack.pop();
        if (prev && typeof window.loadAdminView === 'function') {
            window.loadAdminView(prev);
        }
        return prev;
    }

    function togglePinCurrentView() {
        const cur = window._currentAdminView || 'dashboard_home';
        const pinned = loadListStorage(PINNED_KEY);
        const idx = pinned.indexOf(cur);
        if (idx >= 0) pinned.splice(idx, 1);
        else pinned.unshift(cur);
        saveListStorage(PINNED_KEY, pinned.slice(0, 6));
        renderContextStrip();
        return pinned.includes(cur);
    }

    function toggleCompactDensity() {
        if (!document.body) return false;
        const next = !document.body.classList.contains('admin-compact-mode');
        if (next) document.body.classList.add('admin-compact-mode');
        else document.body.classList.remove('admin-compact-mode');
        try { localStorage.setItem(DENSITY_KEY, next ? '1' : '0'); } catch (_) {}
        renderContextStrip();
        return next;
    }

    function populateQuickCreateMenu() {
        const menu = document.getElementById('admin-quick-create-menu');
        if (!menu) return;
        const items = [
            { view: 'americanas_create', icon: 'fa-plus-circle', label: '➕ Nueva Americana' },
            { view: 'entrenos_create', icon: 'fa-graduation-cap', label: '🎓 Nuevo Entreno' },
            { action: 'new_player', perm: 'users', icon: 'fa-user-plus', label: '👤 Nuevo Jugador' },
            { view: 'playtomic', icon: 'fa-bolt', label: '🎾 Sync Playtomic' },
            { view: 'community_somos_20', icon: 'fa-robot', label: '🤖 Community 2.0 IA' }
        ].filter(it => canSeeLiveCategory(it.perm || it.view));

        menu.innerHTML = items.map(it => {
            const onClick = it.action === 'new_player'
                ? 'window.AdminTurboUI.openNewPlayerModal()'
                : `window.AdminTurboUI.closeQuickCreateMenu(); window.loadAdminView && window.loadAdminView('${it.view}')`;
            return `<button type="button" class="admin-qc-item" onclick="${onClick}"><i class="fas ${it.icon}" style="color:#ccff00;"></i><span>${it.label}</span></button>`;
        }).join('');
    }

    function toggleQuickCreateMenu(forceState) {
        const menu = document.getElementById('admin-quick-create-menu');
        if (!menu) return false;
        const next = typeof forceState === 'boolean' ? forceState : !menu.classList.contains('is-open');
        if (next) {
            populateQuickCreateMenu();
            menu.classList.add('is-open');
        } else {
            menu.classList.remove('is-open');
        }
        return next;
    }

    function closeQuickCreateMenu() {
        toggleQuickCreateMenu(false);
    }

    async function openNewPlayerModal() {
        closeQuickCreateMenu();
        if (typeof window.openCreateUserModal !== 'function' || typeof window.bindAdminUserFormHandler !== 'function') {
            if (window.LazyLoader && typeof window.LazyLoader.load === 'function') {
                try {
                    await window.LazyLoader.load(['admin_users']);
                } catch (e) {
                    console.warn('⚠️ [AdminTurboUI] No se pudo precargar admin_users:', e);
                }
            }
        }
        if (typeof window.bindAdminUserFormHandler === 'function') {
            window.bindAdminUserFormHandler();
        }
        if (typeof window.openCreateUserModal === 'function') {
            window.openCreateUserModal();
            return true;
        }
        const modal = document.getElementById('admin-user-modal');
        const form = document.getElementById('admin-user-form');
        if (modal && form) {
            if (typeof form.reset === 'function') form.reset();
            if (form.elements['id']) form.elements['id'].value = '';
            const titleEl = document.getElementById('modal-title');
            if (titleEl) titleEl.textContent = 'Registrar Nuevo Jugador';
            if (modal.classList) modal.classList.remove('hidden');
            modal.style.display = 'flex';
            return true;
        }
        if (typeof window.loadAdminView === 'function') {
            window.loadAdminView('users');
        }
        return false;
    }

    function wrapOverflowTables(rootEl) {
        const root = rootEl || document.getElementById('content-area');
        if (!root || typeof root.querySelectorAll !== 'function') return 0;
        const tables = Array.from(root.querySelectorAll('table') || []);
        let wrapped = 0;
        tables.forEach(tbl => {
            if (!tbl || !tbl.parentNode) return;
            if (typeof tbl.closest === 'function' && tbl.closest('.admin-auto-table-scroll, .table-responsive')) {
                return;
            }
            const wrapper = document.createElement('div');
            wrapper.className = 'admin-auto-table-scroll';
            tbl.parentNode.insertBefore(wrapper, tbl);
            wrapper.appendChild(tbl);
            wrapped++;
        });
        return wrapped;
    }

    function bindTableObserver() {
        if (tableObserver || typeof MutationObserver !== 'function') return;
        const content = document.getElementById('content-area');
        if (!content) return;
        tableObserver = new MutationObserver(() => {
            if (tableWrapRaf) return;
            const run = () => {
                tableWrapRaf = null;
                wrapOverflowTables(content);
            };
            if (typeof window.requestAnimationFrame === 'function') tableWrapRaf = window.requestAnimationFrame(run);
            else tableWrapRaf = setTimeout(run, 16);
        });
        tableObserver.observe(content, { childList: true, subtree: true });
    }

    function bindMobileSwipeGestures() {
        if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
        let sx = 0;
        let sy = 0;
        document.addEventListener('touchstart', (e) => {
            const t = e && e.touches && e.touches[0];
            if (!t) return;
            sx = t.clientX;
            sy = t.clientY;
        }, { passive: true });
        document.addEventListener('touchend', (e) => {
            if (window.innerWidth > 1024) return;
            const t = e && e.changedTouches && e.changedTouches[0];
            if (!t) return;
            const dx = t.clientX - sx;
            const dy = t.clientY - sy;
            if (sx <= 28 && dx > 65 && Math.abs(dy) < 50) {
                if (typeof window.toggleAdminSidebar === 'function') window.toggleAdminSidebar(true);
            } else if (dx < -65 && Math.abs(dy) < 55) {
                const sb = document.getElementById('admin-sidebar');
                if (sb && sb.classList && (sb.classList.contains('open') || sb.classList.contains('active'))) {
                    if (typeof window.toggleAdminSidebar === 'function') window.toggleAdminSidebar(false);
                }
            }
        }, { passive: true });
    }

    function closeCommandPalette() {
        const modal = document.getElementById('admin-cmd-palette');
        if (modal) modal.classList.remove('is-open');
    }

    function updateMobileBottomNav(activeView) {
        const nav = document.getElementById('admin-mobile-bottom-nav');
        if (!nav) return;
        const permSvc = window.AdminPermissions;
        const can = (v) => !permSvc || typeof permSvc.canAccessView !== 'function' || permSvc.canAccessView(v);

        let slot4 = { view: 'users', label: 'Socios', icon: 'fa-users' };
        if (can('community_somos_20')) {
            slot4 = { view: 'community_somos_20', label: 'IA 2.0', icon: 'fa-robot' };
        } else if (!can('users') && can('matches')) {
            slot4 = { view: 'matches', label: 'Marcadores', icon: 'fa-trophy' };
        }

        const slot3 = can('entrenos_mgmt')
            ? { view: 'entrenos_mgmt', label: 'Entrenos', icon: 'fa-graduation-cap' }
            : (can('playtomic') ? { view: 'playtomic', label: 'Playtomic', icon: 'fa-bolt' } : { view: 'matches', label: 'Marcadores', icon: 'fa-trophy' });

        const slots = [
            can('dashboard_home') ? { view: 'dashboard_home', label: 'Inicio', icon: 'fa-gauge-high' } : { action: 'search', label: 'Buscar', icon: 'fa-magnifying-glass' },
            can('americanas_mgmt') ? { view: 'americanas_mgmt', label: 'Americanas', icon: 'fa-calendar-check' } : { view: 'open_matches_mgmt', label: 'Partidas', icon: 'fa-table-tennis-paddle-ball' },
            slot3,
            slot4,
            { action: 'menu', label: 'Menú', icon: 'fa-bars' }
        ];

        const cur = activeView || window._currentAdminView || 'dashboard_home';
        nav.innerHTML = slots.map(s => {
            const isAct = s.view && (s.view === cur || (s.view === 'dashboard_home' && cur === 'home'));
            const onclick = s.action === 'menu'
                ? 'window.toggleAdminSidebar && window.toggleAdminSidebar(true)'
                : (s.action === 'search'
                    ? 'window.AdminTurboUI && window.AdminTurboUI.openCommandPalette()'
                    : `window.loadAdminView && window.loadAdminView('${s.view}')`);
            return `
                <button type="button" class="admin-bnav-btn ${isAct ? 'active' : ''}" data-bnav-view="${s.view || ''}" onclick="${onclick}">
                    <i class="fas ${s.icon}"></i>
                    <span>${s.label}</span>
                </button>
            `;
        }).join('');
    }

    async function openSeasonalThemeModal() {
        try {
            if (window.LazyLoader && typeof window.LazyLoader.load === 'function') {
                await window.LazyLoader.load('decorative');
            }
            if (window.SeasonalEngine && typeof window.SeasonalEngine.openAdminModal === 'function') {
                window.SeasonalEngine.openAdminModal();
            }
        } catch (e) {
            console.warn('No se pudo abrir Decorado Estacional:', e);
        }
    }

    function init() {
        if (initialized) return;
        initialized = true;
        try {
            if (localStorage.getItem(COLLAPSE_KEY) === '1') {
                applyDesktopSidebarState(true);
            }
            if (localStorage.getItem(DENSITY_KEY) === '1' && document.body) {
                document.body.classList.add('admin-compact-mode');
            }
        } catch (_) {}

        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            document.addEventListener('keydown', (e) => {
                const keyLow = String(e.key || '').toLowerCase();
                if ((e.ctrlKey || e.metaKey) && keyLow === 'k') {
                    e.preventDefault();
                    const modal = document.getElementById('admin-cmd-palette');
                    if (modal && modal.classList.contains('is-open')) closeCommandPalette();
                    else openCommandPalette();
                } else if (e.altKey && keyLow === 'n') {
                    e.preventDefault();
                    toggleQuickCreateMenu();
                } else if (e.key === 'Escape') {
                    closeCommandPalette();
                    closeQuickCreateMenu();
                }
            });
            document.addEventListener('click', (e) => {
                const wrap = document.getElementById('admin-quick-create-wrap');
                if (wrap && e.target && typeof wrap.contains === 'function' && !wrap.contains(e.target)) {
                    closeQuickCreateMenu();
                }
            });
        }

        if (window.LazyLoader && typeof window.LazyLoader.bindIntentPrefetch === 'function') {
            window.LazyLoader.bindIntentPrefetch((viewName) => ADMIN_VIEW_LAZY_GROUPS[viewName] || []);
        }

        bindTableObserver();
        bindMobileSwipeGestures();
        renderContextStrip();
        updateMobileBottomNav(window._currentAdminView || 'dashboard_home');
    }

    return {
        init,
        progressStart,
        progressSet,
        progressDone,
        toggleDesktopSidebar,
        filterSidebarNav,
        clearSidebarFilter,
        getCommandCatalog,
        openCommandPalette,
        closeCommandPalette,
        renderCommandResults,
        updateMobileBottomNav,
        openSeasonalThemeModal,
        ensureQuickIndexLoaded,
        recordViewVisit,
        goBackView,
        togglePinCurrentView,
        toggleCompactDensity,
        toggleQuickCreateMenu,
        closeQuickCreateMenu,
        openNewPlayerModal,
        wrapOverflowTables
    };
})();

// --- NAVIGATION ROUTER ---
window._currentAdminNavId = 0;
window._currentAdminView = null;

window.loadAdminView = async function (rawViewName) {
    const permSvc = window.AdminPermissions;
    const defaultView = permSvc ? (permSvc.getFirstAllowedView() || 'dashboard_home') : 'dashboard_home';

    let viewName = String(rawViewName || defaultView).split('?')[0].trim();
    if (viewName === 'home') viewName = 'dashboard_home';

    // 🔒 GUARDIA RBAC CENTRALIZADA (Roles + Excepciones por Persona + Modo Simulación)
    if (permSvc && window.AdminAuth?.user && !permSvc.canAccessView(viewName)) {
        console.warn(`🔒 [RBAC] Acceso restringido a "${viewName}". Buscando vista permitida...`);
        const firstAllowed = permSvc.getFirstAllowedView();
        if (!firstAllowed) {
            window._currentAdminView = null;
            permSvc.applyDOMRestrictions();
            permSvc.renderNoAccessState(viewName);
            return;
        }
        viewName = firstAllowed;
    }

    window._currentAdminView = viewName;
    const navId = ++window._currentAdminNavId;
    const navStart = (typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now();
    console.log(`🧭 [Navigation #${navId}] Navigate to:`, viewName);

    sessionStorage.setItem('admin_last_view', viewName);
    try {
        if (window.location.hash !== '#' + viewName) {
            history.replaceState(null, '', '#' + viewName);
        }
    } catch (e) {}

    // Sidebar Active State
    document.querySelectorAll('.nav-item-pro, .submenu-item').forEach(el => el.classList.remove('active'));
    document.querySelector(`.nav-item-pro[data-view="${viewName}"], .submenu-item[data-view="${viewName}"]`)?.classList.add('active');
    if (viewName === 'dashboard_home') {
        document.querySelector('.btn-inicio-motor')?.classList.add('active');
    }

    // Close Mobile Drawer
    if (typeof window.toggleAdminSidebar === 'function') {
        window.toggleAdminSidebar(false);
    } else {
        document.getElementById('admin-sidebar')?.classList.remove('open');
        document.getElementById('admin-sidebar')?.classList.remove('active');
        document.getElementById('sidebar-overlay')?.classList.remove('active');
    }

    // Sincronizar barra superior de navegación rápida móvil (Quick Nav / Subsecciones)
    if (typeof window.updateMobileSubnav === 'function') {
        window.updateMobileSubnav(viewName);
    }

    // Re-apply role restrictions to keep sidebar locked
    if (window.AdminAuth && typeof window.AdminAuth.applyRoleRestrictions === 'function') {
        window.AdminAuth.applyRoleRestrictions();
    }

    // Limpieza automática de listeners/Canvas de vistas previas para cero fugas de RAM/red
    if (viewName !== 'dashboard_home' && Array.isArray(window._motorUnsubscribers) && window._motorUnsubscribers.length > 0) {
        window._motorUnsubscribers.forEach(unsub => {
            try { if (typeof unsub === 'function') unsub(); } catch (_) {}
        });
        window._motorUnsubscribers = [];
    }
    if (viewName !== 'community_somos_20' && window.CommunityPixelOffice && typeof window.CommunityPixelOffice.unmount === 'function') {
        try { window.CommunityPixelOffice.unmount(); } catch (_) {}
    }
    if (window.AdminCommunity && typeof window.AdminCommunity.destroy === 'function') {
        window.AdminCommunity.destroy();
    }

    if (typeof window.autoExpandActiveSubmenu === 'function') {
        window.autoExpandActiveSubmenu();
    }
    if (window.AdminTurboUI) {
        window.AdminTurboUI.updateMobileBottomNav(viewName);
        window.AdminTurboUI.progressStart();
    }
    const workspace = document.querySelector('.workspace-area');
    if (workspace && typeof workspace.scrollTo === 'function') {
        try { workspace.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { workspace.scrollTop = 0; }
    }

    const content = document.getElementById('content-area');
    if (content) {
        if (window.LazyLoader) {
            window.LazyLoader.renderSkeleton(content, 'admin');
        } else {
            content.innerHTML = '<div class="loader"></div>';
        }
    }

    // ROUTING TABLE
    try {
        const requiredGroups = ADMIN_VIEW_LAZY_GROUPS[viewName];
        if (requiredGroups && window.LazyLoader) {
            if (window.AdminTurboUI) window.AdminTurboUI.progressSet(0.65);
            await window.LazyLoader.load(requiredGroups);
            if (navId !== window._currentAdminNavId) return;
        }
        if (window.AmericanaServiceClass && !window.AmericanaService) {
            try { window.AmericanaService = new window.AmericanaServiceClass(); } catch (_) {}
        }
        if ((viewName === 'dashboard_home' || viewName === 'home') && window.AdminViews && window.AdminViews.dashboard_home) {
            await window.AdminViews.dashboard_home();
        }
        else if (viewName === 'users' && window.AdminViews.users) {
            await window.AdminViews.users();
        }
        else if (viewName === 'team_seasons' || viewName === 'season_campaign') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'TEMPORADAS & PLANTILLAS DE EQUIPOS';
            if (window.AdminTeamSeasons && typeof window.AdminTeamSeasons.init === 'function') {
                await window.AdminTeamSeasons.init();
            } else if (window.AdminViews && window.AdminViews.team_seasons) {
                await window.AdminViews.team_seasons();
            } else {
                throw new Error("Team Seasons Admin Module not loaded");
            }
        }
        else if (viewName === 'tienda_admin') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'TIENDA SOMOSPADEL (E-COMMERCE)';
            if (window.AdminTienda) await window.AdminTienda.init();
            else if (window.AdminViews && window.AdminViews.tienda_admin) await window.AdminViews.tienda_admin();
            else throw new Error("AdminTienda Module not loaded");
        }
        else if (viewName === 'partners_cupones') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'PARTNERS, PATROCINADORES & CUPONES';
            if (window.AdminTienda && typeof window.AdminTienda.initPartnersCouponsView === 'function') {
                await window.AdminTienda.initPartnersCouponsView();
            } else {
                throw new Error("AdminTienda Partners & Cupones Module not loaded");
            }
        }
        else if (viewName === 'marketing') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'MARKETING & COOPATROCINIOS (SUPERADMIN)';
            if (window.AdminMarketing) await window.AdminMarketing.init();
            else if (window.AdminViews && window.AdminViews.marketing) await window.AdminViews.marketing();
            else throw new Error("AdminMarketing Module not loaded");
        }
        else if (viewName === 'sos_substitutes') {
            if (window.AdminSosSubstitutes) await window.AdminSosSubstitutes.render();
            else throw new Error("AdminSosSubstitutes Module not loaded");
        }
        else if (viewName === 'logic_lab') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'AUDITORÍA DE LÓGICA (LAB)';
            if (window.AdminTournamentLogicLab) await window.AdminTournamentLogicLab.render();
            else if (window.AdminViews && typeof window.AdminViews.logic_lab === 'function') await window.AdminViews.logic_lab();
            else throw new Error("AdminTournamentLogicLab Module not loaded");
        }
        else if ((viewName === 'americanas_mgmt' || viewName === 'events') && window.AdminViews.americanas_mgmt) {
            await window.AdminViews.americanas_mgmt();
        }
        else if (viewName === 'americanas_create' && window.AdminViews && window.AdminViews.americanas_create) {
            await window.AdminViews.americanas_create();
        }
        else if (viewName === 'playtomic') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'PLAYTOMIC SOMOSPADEL (EN VIVO)';
            if (window.AdminViews && window.AdminViews.playtomic) {
                await window.AdminViews.playtomic();
            } else if (window.AdminPlaytomic && typeof window.AdminPlaytomic.render === 'function') {
                await window.AdminPlaytomic.render();
            } else {
                throw new Error('AdminPlaytomic Module not loaded');
            }
        }

        else if (viewName === 'network_pulse') {
            if (window.NetworkPulseView) window.NetworkPulseView.render();
            else console.error("NetworkPulseView not loaded");
        }
        else if (viewName === 'entrenos_mgmt' && window.AdminViews && window.AdminViews.entrenos_mgmt) {
            await window.AdminViews.entrenos_mgmt();
        }
        else if (viewName === 'entrenos_create' && window.AdminViews && window.AdminViews.entrenos_create) {
            await window.AdminViews.entrenos_create();
        }
        else if (viewName === 'open_matches_mgmt' && window.AdminViews && window.AdminViews.open_matches_mgmt) {
            await window.AdminViews.open_matches_mgmt();
        }
        else if (viewName === 'open_matches_create' && window.AdminViews && window.AdminViews.open_matches_create) {
            await window.AdminViews.open_matches_create();
        }
        else if (viewName === 'open_matches_results' && window.AdminViews && window.AdminViews.open_matches_results) {
            await window.AdminViews.open_matches_results();
        }
        else if (viewName === 'matches') {
            if (window.loadResultsView) await window.loadResultsView('americana');
            else throw new Error("Results Module not loaded");
        }
        else if (viewName === 'entrenos_results') {
            if (window.loadResultsView) await window.loadResultsView('entreno');
            else throw new Error("Results Module not loaded");
        }
        else if (viewName === 'analytics') {
            if (window.AdminViews.analytics) await window.AdminViews.analytics();
            else throw new Error("Analytics Module not loaded");
        }
        else if (viewName === 'blog_posts') {
            if (window.AdminViews.blog_posts) await window.AdminViews.blog_posts();
            else throw new Error("Blog Module not loaded");
        }
        else if (viewName === 'database_health') {
            if (window.AdminViews.database_health) await window.AdminViews.database_health();
            else throw new Error("Health Module not loaded");
        }
        else if (viewName === 'system_telemetry') {
            if (window.AdminViews && window.AdminViews.system_telemetry) {
                await window.AdminViews.system_telemetry();
            } else if (window.toggleDiagnosticPanel) {
                window.toggleDiagnosticPanel();
            } else {
                throw new Error("Telemetry Module not loaded");
            }
        }
        else if (viewName === 'tournaments_mgmt') {
            if (window.AdminTournaments) window.AdminTournaments.init();
            else throw new Error("Tournaments Module not loaded");
        }
        else if (viewName === 'community_somos_20') {
            if (window.AdminViews && window.AdminViews.community_somos_20) {
                await window.AdminViews.community_somos_20();
            } else {
                throw new Error("Community Somos 2.0 Module not loaded");
            }
        }
        else if (viewName === 'roles_permissions') {
            if (window.AdminViews && window.AdminViews.roles_permissions) {
                await window.AdminViews.roles_permissions();
            } else {
                throw new Error("Roles & Permissions Module not loaded");
            }
        }
        else if (viewName === 'saas_tenants') {
            const titleEl = document.getElementById('page-title');
            if (titleEl) titleEl.textContent = 'SOMOS PÁDEL TECH · GESTIÓN SAAS MULTIEMPRESA';
            if (window.AdminSaasTenants && typeof window.AdminSaasTenants.init === 'function') {
                await window.AdminSaasTenants.init();
            } else {
                throw new Error("AdminSaasTenants Module not loaded");
            }
        }
        else if (viewName === 'notifications_manager') {
            if (window.AdminViews && window.AdminViews.notifications_manager) {
                await window.AdminViews.notifications_manager();
            } else {
                throw new Error("Notifications Manager Module not loaded");
            }
        }
        else {
            // Fallback for Simulator or others not yet refactored logic
            if (window.AdminViews && window.AdminViews[viewName]) {
                await window.AdminViews[viewName]();
            } else {
                content.innerHTML = `<div style="padding:2rem; text-align:center;">🚧 Módulo ${viewName} en construcción o no encontrado.</div>`;
            }
        }

        if (content && navId === window._currentAdminNavId) {
            content.classList.remove('c20-view-enter');
            void content.offsetWidth;
            content.classList.add('c20-view-enter');
        }
    } catch (e) {
        if (navId !== window._currentAdminNavId) {
            console.warn(`⚠️ [Navigation #${navId}] Ignored error from previous view "${viewName}" because active view is #${window._currentAdminNavId}`);
            return;
        }
        console.error("View Load Error:", e);
        if (content) content.innerHTML = `<div class="error-box">Error UI: ${e.message}</div>`;
    } finally {
        if (navId === window._currentAdminNavId && window.AdminTurboUI) {
            const navNow = (typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now();
            const elapsed = Math.max(1, Math.round(navNow - navStart));
            window.AdminTurboUI.wrapOverflowTables(content);
            window.AdminTurboUI.recordViewVisit(viewName, elapsed);
            window.AdminTurboUI.progressDone();
        }
    }
};


// --- INITIALIZATION ---
// Sync with AppInit Controller
document.addEventListener('AppReady', () => {
    console.log("💎 [Admin] AppReady signal received. Launching Auth...");
    window.AdminAuth.init();
});
