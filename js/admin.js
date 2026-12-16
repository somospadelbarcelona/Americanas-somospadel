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

    async ensureFirebaseAdminSession(explicitUser = null) {
        const adminData = explicitUser || this.user;
        if (!adminData) return false;

        // Comprobación de protocolo: si es file://, avisar que se requiere servidor HTTP
        if (window.location.protocol === 'file:') {
            console.warn("⚠️ [AdminAuth] Ejecución en protocolo 'file:'. Firebase Auth requiere un servidor local (http://localhost:8000) para emitir tokens de seguridad.");
            return false;
        }

        const authInstance = window.auth || (window.firebase && typeof firebase.auth === 'function' ? firebase.auth() : null);
        if (!authInstance) {
            console.warn("⚠️ [AdminAuth] Firebase Auth SDK no está listo.");
            return false;
        }

        try {
            let currentFirebaseUser = authInstance.currentUser;
            if (!currentFirebaseUser) {
                console.log("🔐 [AdminAuth] Conectando infraestructura Firebase Auth (anónimo)...");
                const creds = await authInstance.signInAnonymously();
                currentFirebaseUser = creds.user;
            }

            if (currentFirebaseUser && window.db) {
                const uid = currentFirebaseUser.uid;
                const adminRole = adminData.role || 'super_admin';
                const adminName = adminData.name || 'Admin';
                const sessionPayload = {
                    id: uid,
                    uid: uid,
                    name: `[Session] ${adminName}`,
                    role: adminRole,
                    status: 'active',
                    isSessionAdmin: true,
                    createdAt: new Date().toISOString()
                };

                try {
                    if (typeof window.safeFirestoreWrite === 'function') {
                        await window.safeFirestoreWrite(
                            (targetDb) => targetDb.collection('players').doc(uid).set(sessionPayload, { merge: true }),
                            'AdminAuth.session'
                        );
                    } else {
                        await window.db.collection('players').doc(uid).set(sessionPayload, { merge: true });
                    }
                    console.log(`🛡️ [AdminAuth] Privilegios elevados en Firestore para sesión UID ${uid} con rol ${adminRole}`);
                    return true;
                } catch (elevErr) {
                    console.warn("⚠️ [AdminAuth] Registro de sesión en Firestore:", elevErr.message);
                }
            }
            return Boolean(currentFirebaseUser);
        } catch (authErr) {
            console.error("🛑 [AdminAuth] Error asegurando sesión Firebase:", authErr.message);
            return false;
        }
    },

    async init() {
        console.log("🛠️ AdminAuth Init");
        const modal = document.getElementById('admin-auth-modal');

        // Cargar matriz de roles desde Firestore antes de evaluar permisos
        if (window.AdminPermissions) {
            await window.AdminPermissions.loadRoleMatrixFromDB();
        }

        const isAdmin = this.user && this.hasAdminRole(this.user);

        if (isAdmin) {
            console.log("💎 Active Session:", this.user.name);
            if (modal) {
                modal.style.display = 'none';
                modal.classList.add('hidden');
            }

            // 🔐 FIX: Siempre asegurar sesión Firebase Auth y elevación en Firestore
            await this.ensureFirebaseAdminSession();

            // 🔄 Sincronizar permisos individuales frescos del usuario desde Firestore
            if (window.AdminPermissions) {
                await window.AdminPermissions.refreshCurrentUserFromDB();
            }

            this.updateProfileUI();
            this.applyRoleRestrictions();

            // Cargar la vista inicial permitida por RBAC
            const hashView = window.location.hash ? window.location.hash.replace('#', '').split('?')[0].trim() : null;
            const savedView = sessionStorage.getItem('admin_last_view');
            const fallbackView = window.AdminPermissions ? window.AdminPermissions.getFirstAllowedView() : 'dashboard_home';
            let targetInitialView = hashView || savedView || fallbackView || 'dashboard_home';
            if (window.AdminPermissions && !window.AdminPermissions.canAccessView(targetInitialView)) {
                targetInitialView = fallbackView;
            }

            // Cargar la vista inicial de inmediato sin retrasos innecesarios
            if (!window._currentAdminView && window.loadAdminView) {
                if (targetInitialView) {
                    window.loadAdminView(targetInitialView);
                } else if (window.AdminPermissions) {
                    window.AdminPermissions.renderNoAccessState();
                }
            }

            // Escalonar agentes de fondo para no saturar CPU ni red durante el renderizado inicial
            const scheduleBackgroundAgents = () => {
                // --- BATSEÑAL 2.0 (Proactive Agent) ---
                if (window.BatSignalAgent) {
                    window.BatSignalAgent.init();
                }

                // --- AUTOBLOG CRON PASIVO ---
                if (window.AutoBlogEngine && typeof window.AutoBlogEngine.checkAndGeneratePassive === 'function') {
                    window.AutoBlogEngine.checkAndGeneratePassive();
                }

                if (window.LazyLoader) {
                    window.LazyLoader.prefetch(['decorative', 'chronicle', 'matches_results'], 3000);
                }
            };

            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(scheduleBackgroundAgents, { timeout: 8000 });
            } else {
                setTimeout(scheduleBackgroundAgents, 5000);
            }
        } else {
            console.log("🔒 No active session. Waiting for PIN...");
            if (localStorage.getItem('admin_remember_pin')) {
                await this.login(localStorage.getItem('admin_remember_pin'), true);
            }
        }
    },

    async login(pin, isAuto = false) {
        const ACCESS_CODES = {
            '210021': { role: 'organizador_bcn', name: 'Organizador SomosPadel BCN' },
            '212121': { role: 'super_admin', name: 'Super Admin' },
            '501501': { role: 'admin', name: 'Admin' },
            '262524': { role: 'captain', name: 'Capitán' },
            '808808': { role: 'organizer', name: 'Organizador Club' }
        };

        try {
            if (!isAuto) await new Promise(r => setTimeout(r, 600));

            if (ACCESS_CODES[pin]) {
                const sessionData = ACCESS_CODES[pin];
                const user = { ...sessionData, status: 'active', lastLogin: new Date().toISOString() };

                // Asegurar sesión Firebase Auth y elevación en Firestore
                await this.ensureFirebaseAdminSession(user);

                this.setUser(user);
                if (!isAuto && window.PremiumModal) {
                    window.PremiumModal.alert({ title: "✅ ACCESO CONCEDIDO", message: `Bienvenido, ${user.name}.`, type: 'success' });
                }
            } else {
                throw new Error("CÓDIGO DE ACCESO INCORRECTO");
            }
        } catch (e) {
            if (window.PremiumModal) {
                window.PremiumModal.alert({ title: "❌ ERROR", message: e.message, type: 'error' });
            } else {
                alert(e.message);
            }
        }
    },

    setUser(user) {
        this.user = user;
        localStorage.setItem('adminUser', JSON.stringify(user));
        document.getElementById('admin-auth-modal').style.display = 'none';
        this.updateProfileUI();
        this.applyRoleRestrictions();
        const role = (user.role || '').toString().toLowerCase().trim();
        if (role === 'organizador_bcn' || role === 'organizer_bcn') {
            localStorage.setItem('sp_organizacion_auth', JSON.stringify(user));
            window.location.href = 'organizacion.html';
            return;
        }
        const hashView = window.location.hash ? window.location.hash.replace('#', '').split('?')[0].trim() : null;
        const fallbackView = window.AdminPermissions ? window.AdminPermissions.getFirstAllowedView(user) : 'dashboard_home';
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

    logout() {
        localStorage.removeItem('adminUser');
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
        }
    });
}

const ADMIN_VIEW_LAZY_GROUPS = {
    users: ['xlsx'],
    team_seasons: ['team_seasons'],
    season_campaign: ['team_seasons'],
    tienda_admin: ['tienda'],
    partners_cupones: ['tienda'],
    marketing: ['marketing'],
    sos_substitutes: ['sos'],
    logic_lab: ['logic_lab'],
    playtomic: ['playtomic'],
    network_pulse: ['network_pulse'],
    open_matches_mgmt: ['open_matches'],
    open_matches_create: ['open_matches'],
    open_matches_results: ['open_matches'],
    matches: ['matches_results'],
    entrenos_results: ['matches_results'],
    analytics: ['analytics', 'xlsx'],
    blog_posts: ['blog'],
    database_health: ['health_telemetry', 'xlsx'],
    system_telemetry: ['health_telemetry', 'xlsx'],
    tournaments_mgmt: ['tournaments'],
    saas_tenants: ['saas'],
    notifications_manager: ['notifications_mgr'],
    simulator: ['simulator']
};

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

    // Cleanup listeners de la vista anterior antes de navegar
    if (window.AdminCommunity && typeof window.AdminCommunity.destroy === 'function') {
        window.AdminCommunity.destroy();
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
            await window.LazyLoader.load(requiredGroups);
            if (navId !== window._currentAdminNavId) return;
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
    } catch (e) {
        if (navId !== window._currentAdminNavId) {
            console.warn(`⚠️ [Navigation #${navId}] Ignored error from previous view "${viewName}" because active view is #${window._currentAdminNavId}`);
            return;
        }
        console.error("View Load Error:", e);
        if (content) content.innerHTML = `<div class="error-box">Error UI: ${e.message}</div>`;
    }
};


// --- INITIALIZATION ---
// Sync with AppInit Controller
document.addEventListener('AppReady', () => {
    console.log("💎 [Admin] AppReady signal received. Launching Auth...");
    window.AdminAuth.init();
});
