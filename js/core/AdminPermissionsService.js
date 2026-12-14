/**
 * AdminPermissionsService.js
 * Sistema PRO de Control de Acceso Basado en Roles (RBAC) + Excepciones por Persona
 * + Modo "Simular vista como rol / persona" para Super Admin.
 *
 * Persistencia:
 *  - Matriz de roles: Firestore `system_config/admin_roles` (+ caché en localStorage)
 *  - Excepciones individuales: campo `admin_permissions: { grant: [], revoke: [] }` en `players/{id}`
 */
(function () {
    'use strict';

    const CACHE_KEY = 'sp_admin_roles_matrix_v1';
    const SIM_KEY = 'sp_admin_simulation_v1';

    // ========================================================
    // 1. CATÁLOGO DE SECCIONES Y PERMISOS (9 MÓDULOS CLAROS)
    // ========================================================
    const SECTION_GROUPS = [
        {
            id: 'motor',
            label: 'Inicio & Negocio',
            shortLabel: 'Inicio',
            icon: 'fas fa-gauge-high',
            color: '#65a30d',
            items: [
                { key: 'dashboard_home', label: 'Inicio (Motor Admin)', desc: 'Resumen ejecutivo y KPIs principales', icon: 'fas fa-gauge-high' },
                { key: 'organizacion_erp', label: 'Organización SomosPadel (ERP)', desc: 'Panel empresarial, finanzas y eventos ERP', icon: 'fas fa-chart-line' },
                { key: 'saas_tenants', label: 'Somos Pádel Tech (SaaS & Clientes)', desc: 'Gestión multiempresa, planes, cuotas y demos marca blanca', icon: 'fas fa-cubes', superAdminOnly: true },
                { key: 'community_somos_20', label: 'Community Somos 2.0 (IA)', desc: 'Empresa autónoma multi-agente de Marca Personal e Instagram', icon: 'fas fa-robot', superAdminOnly: true }
            ]
        },
        {
            id: 'tienda',
            label: 'Tienda E-Commerce',
            shortLabel: 'Tienda',
            icon: 'fas fa-store',
            color: '#10b981',
            items: [
                { key: 'tienda_admin', label: 'Gestor de Tienda (E-Commerce)', desc: 'Catálogo, stock, pedidos y escaparate público', icon: 'fas fa-store' }
            ]
        },
        {
            id: 'americanas',
            label: 'Americanas & Playtomic',
            shortLabel: 'Americanas',
            icon: 'fas fa-calendar-check',
            color: '#0284c7',
            items: [
                { key: 'americanas_mgmt', label: 'Gestor de Americanas', desc: 'Ver, editar y operar americanas activas', icon: 'fas fa-calendar-check' },
                { key: 'playtomic', label: 'Playtomic (En Vivo)', desc: 'Sincronización y partidos Playtomic', icon: 'fas fa-bolt' },
                { key: 'americanas_create', label: 'Crear Americana', desc: 'Dar de alta nuevas americanas', icon: 'fas fa-plus-circle' },
                { key: 'matches', label: 'Resultados & Marcadores', desc: 'Introducir resultados y marcadores de americanas', icon: 'fas fa-trophy' },
                { key: 'simulator_empty', label: 'Simulador de Rotaciones', desc: 'Probar cruces y rotaciones de americanas', icon: 'fas fa-dice' }
            ]
        },
        {
            id: 'entrenos',
            label: 'Entrenos',
            shortLabel: 'Entrenos',
            icon: 'fas fa-graduation-cap',
            color: '#7c3aed',
            items: [
                { key: 'entrenos_mgmt', label: 'Gestor de Entrenos', desc: 'Gestionar entrenos de equipos y grupos', icon: 'fas fa-graduation-cap' },
                { key: 'entrenos_create', label: 'Crear Entreno', desc: 'Programar nuevos entrenos', icon: 'fas fa-plus' },
                { key: 'entrenos_results', label: 'Resultados Entrenos', desc: 'Marcadores y actas de entrenos', icon: 'fas fa-clipboard-check' },
                { key: 'entrenos_simulator', label: 'Simulador Entrenos', desc: 'Simular cruces de entrenos', icon: 'fas fa-shuffle' }
            ]
        },
        {
            id: 'open_matches',
            label: 'Partidas Abiertas',
            shortLabel: 'Partidas',
            icon: 'fas fa-table-tennis-paddle-ball',
            color: '#0d9488',
            items: [
                { key: 'open_matches_mgmt', label: 'Gestor Partidas Abiertas', desc: 'Control y seguimiento de partidas abiertas', icon: 'fas fa-table-tennis-paddle-ball' },
                { key: 'open_matches_create', label: 'Crear Partida Abierta', desc: 'Publicar nuevas partidas abiertas', icon: 'fas fa-plus-square' },
                { key: 'open_matches_results', label: 'Resultados Open', desc: 'Resultados de partidas abiertas', icon: 'fas fa-award' }
            ]
        },
        {
            id: 'tournaments',
            label: 'Torneos Oficiales',
            shortLabel: 'Torneos',
            icon: 'fas fa-medal',
            color: '#eab308',
            items: [
                { key: 'tournaments_mgmt', label: 'Gestor de Torneos Oficiales', desc: 'Cuadros, categorías y gestión de torneos', icon: 'fas fa-medal' }
            ]
        },
        {
            id: 'players',
            label: 'Jugadores & Club',
            shortLabel: 'Jugadores',
            icon: 'fas fa-users',
            color: '#059669',
            items: [
                { key: 'users', label: 'Base de Datos (Jugadores)', desc: 'Altas, validación, niveles ELO y fichas', icon: 'fas fa-users-gear' },
                { key: 'sos_substitutes', label: 'Suplentes SOS', desc: 'Gestión de bajas de última hora y suplentes', icon: 'fas fa-handshake-angle' },
                { key: 'team_seasons', label: 'Temporadas & Plantillas', desc: 'Equipos, plantillas e histórico de temporadas', icon: 'fas fa-layer-group' }
            ]
        },
        {
            id: 'marketing',
            label: 'Marketing, Analytics & Blog',
            shortLabel: 'Marketing',
            icon: 'fas fa-bullhorn',
            color: '#d97706',
            items: [
                { key: 'marketing', label: 'Marketing & Coopatrocinios', desc: 'Campañas, patrocinadores y banners', icon: 'fas fa-bullhorn' },
                { key: 'promo_copilot', label: 'Marketing & Copiloto Alex', desc: 'Generador de flyers, stories y promos', icon: 'fas fa-wand-magic-sparkles' },
                { key: 'analytics', label: 'Smart Analytics', desc: 'Métricas de retención, ingresos y uso', icon: 'fas fa-chart-line' },
                { key: 'blog_posts', label: 'Gestor de Blog', desc: 'Publicaciones y crónicas automáticas', icon: 'fas fa-newspaper' }
            ]
        },
        {
            id: 'system',
            label: 'Sistema & Mantenimiento',
            shortLabel: 'Sistema',
            icon: 'fas fa-sliders',
            color: '#dc2626',
            items: [
                { key: 'roles_permissions', label: 'Roles & Permisos (RBAC)', desc: 'Configurar accesos por rol y por persona', icon: 'fas fa-user-shield', superAdminOnly: true },
                { key: 'logic_lab', label: 'Auditoría & Seguridad Lógica', desc: 'Verificación de motores y algoritmos', icon: 'fas fa-shield-halved' },
                { key: 'seasonal_theme', label: 'Decorado Estacional', desc: 'Activar temas Navidad, Verano o Auto', icon: 'fas fa-snowflake' },
                { key: 'elo_recalc', label: 'Recálculo Niveles ELO', desc: 'Recálculo cronológico maestro de ELO', icon: 'fas fa-calculator' },
                { key: 'summapadel_bot', label: 'Robot Summapadel', desc: 'Sincronización automática de Summapadel', icon: 'fas fa-spider' },
                { key: 'system_telemetry', label: 'Telemetría & Caché', desc: 'Rendimiento, logs y limpieza de caché', icon: 'fas fa-chart-pie' },
                { key: 'network_pulse', label: 'OP Center', desc: 'Monitorización en tiempo real de red', icon: 'fas fa-heartbeat' },
                { key: 'database_health', label: 'Diagnóstico BD', desc: 'Salud e integridad de Firestore', icon: 'fas fa-stethoscope' },
                { key: 'fix_players', label: 'Reparar Jugadores', desc: 'Herramientas de corrección de perfiles', icon: 'fas fa-wrench' },
                { key: 'notifications_manager', label: 'Purgar Alertas', desc: 'Limpieza global de notificaciones', icon: 'fas fa-bell-slash' },
                { key: 'emergency_console', label: 'Consola de Emergencia', desc: 'Acceso a herramientas críticas de rescate', icon: 'fas fa-triangle-exclamation' }
            ]
        }
    ];

    const ALL_PERMISSION_KEYS = SECTION_GROUPS.flatMap(g => g.items.map(i => i.key));
    const SUPER_ADMIN_ONLY_KEYS = new Set(
        SECTION_GROUPS.flatMap(g => g.items.filter(i => i.superAdminOnly).map(i => i.key))
    );

    // Alias de vistas de router -> clave de permiso canónica
    const VIEW_TO_PERM_ALIAS = {
        home: 'dashboard_home',
        events: 'americanas_mgmt',
        season_campaign: 'team_seasons'
    };

    // ========================================================
    // 2. DEFINICIÓN DE ROLES PRECONFIGURADOS
    // ========================================================
    const ROLE_DEFINITIONS = {
        super_admin: {
            id: 'super_admin',
            label: 'Super Admin',
            shortLabel: 'SUPER ADMIN 👑',
            icon: '👑',
            color: '#b45309',
            bg: '#fef3c7',
            border: '#f59e0b',
            isStaff: true,
            locked: true,
            description: 'Control total del sistema, gestión de roles, permisos y modo simulación.'
        },
        admin: {
            id: 'admin',
            label: 'Administrador',
            shortLabel: 'ADMIN 🛡️',
            icon: '🛡️',
            color: '#0369a1',
            bg: '#e0f2fe',
            border: '#38bdf8',
            isStaff: true,
            description: 'Gestión operativa completa del club, competiciones, jugadores y marketing.'
        },
        organizer: {
            id: 'organizer',
            label: 'Organizador Club',
            shortLabel: 'ORGANIZADOR 🏛️',
            icon: '🏛️',
            color: '#0284c7',
            bg: '#f0f9ff',
            border: '#0ea5e9',
            isStaff: true,
            description: 'Gestión de americanas, Playtomic, marcadores y suplentes del club.'
        },
        captain: {
            id: 'captain',
            label: 'Capitán',
            shortLabel: 'CAPITÁN 🧢',
            icon: '🧢',
            color: '#047857',
            bg: '#d1fae5',
            border: '#10b981',
            isStaff: true,
            description: 'Gestión de entrenos, plantillas de equipos, partidas abiertas y suplentes SOS.'
        },
        marketing_tienda: {
            id: 'marketing_tienda',
            label: 'Marketing & Tienda',
            shortLabel: 'MARKETING & TIENDA 🛍️',
            icon: '🛍️',
            color: '#b45309',
            bg: '#ffedd5',
            border: '#f97316',
            isStaff: true,
            description: 'Gestión de tienda e-commerce, patrocinadores, Copiloto Alex, blog y analytics.'
        },
        staff_arbitro: {
            id: 'staff_arbitro',
            label: 'Staff / Árbitro',
            shortLabel: 'STAFF / ÁRBITRO 🎾',
            icon: '🎾',
            color: '#6d28d9',
            bg: '#ede9fe',
            border: '#8b5cf6',
            isStaff: true,
            description: 'Operativa en pista: ver eventos, introducir resultados y gestionar suplentes.'
        },
        player_somospadel: {
            id: 'player_somospadel',
            label: 'Jugador Equipo',
            shortLabel: 'JUGADOR EQUIPO 🎾',
            icon: '🎾',
            color: '#475569',
            bg: '#f1f5f9',
            border: '#cbd5e1',
            isStaff: false,
            description: 'Sin acceso al panel admin salvo secciones delegadas individualmente.'
        },
        player: {
            id: 'player',
            label: 'Jugador',
            shortLabel: 'JUGADOR 👤',
            icon: '👤',
            color: '#64748b',
            bg: '#f8fafc',
            border: '#cbd5e1',
            isStaff: false,
            description: 'Sin acceso al panel admin salvo secciones delegadas individualmente.'
        }
    };

    const EDITABLE_ROLES = ['admin', 'organizer', 'captain', 'marketing_tienda', 'staff_arbitro'];

    // Matriz de permisos por defecto para cada rol
    const DEFAULT_ROLE_MATRIX = {
        super_admin: [...ALL_PERMISSION_KEYS],
        admin: ALL_PERMISSION_KEYS.filter(k => !SUPER_ADMIN_ONLY_KEYS.has(k) && k !== 'emergency_console'),
        organizer: [
            'americanas_mgmt',
            'playtomic',
            'americanas_create',
            'matches',
            'simulator_empty',
            'sos_substitutes'
        ],
        captain: [
            'dashboard_home',
            'entrenos_mgmt',
            'entrenos_create',
            'entrenos_results',
            'entrenos_simulator',
            'open_matches_mgmt',
            'open_matches_create',
            'open_matches_results',
            'sos_substitutes',
            'team_seasons'
        ],
        marketing_tienda: [
            'dashboard_home',
            'tienda_admin',
            'marketing',
            'promo_copilot',
            'analytics',
            'blog_posts',
            'seasonal_theme'
        ],
        staff_arbitro: [
            'americanas_mgmt',
            'playtomic',
            'matches',
            'entrenos_mgmt',
            'entrenos_results',
            'open_matches_mgmt',
            'open_matches_results',
            'sos_substitutes'
        ],
        player_somospadel: [],
        player: []
    };

    // ========================================================
    // 3. SERVICIO PRINCIPAL
    // ========================================================
    class AdminPermissionsService {
        constructor() {
            this.roleMatrix = this._loadCachedMatrix();
            this.matrixLoadedFromDB = false;
            this.simulation = this._loadSimulation();
        }

        _cloneDefaultMatrix() {
            const out = {};
            Object.keys(DEFAULT_ROLE_MATRIX).forEach(r => {
                out[r] = [...DEFAULT_ROLE_MATRIX[r]];
            });
            return out;
        }

        _loadCachedMatrix() {
            const base = this._cloneDefaultMatrix();
            try {
                const raw = localStorage.getItem(CACHE_KEY);
                if (!raw) return base;
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    EDITABLE_ROLES.forEach(r => {
                        if (Array.isArray(parsed[r])) {
                            base[r] = parsed[r].filter(k => ALL_PERMISSION_KEYS.includes(k));
                        }
                    });
                }
            } catch (e) {
                console.warn('⚠️ [AdminPermissions] Cache inválido, usando matriz por defecto.');
            }
            base.super_admin = [...ALL_PERMISSION_KEYS];
            return base;
        }

        _loadSimulation() {
            try {
                const raw = sessionStorage.getItem(SIM_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch (e) {
                return null;
            }
        }

        normalizeRole(role) {
            if (!role) return 'player';
            const r = String(role).toLowerCase().trim();
            if (r === 'super_admin' || r === 'superadmin') return 'super_admin';
            if (r === 'admin' || r === 'admin_player') return 'admin';
            if (['organizer', 'organizador', 'organizadores', 'organizers', 'organizador_bcn', 'organizer_bcn'].includes(r)) return 'organizer';
            if (['captain', 'capitan', 'capitanes'].includes(r)) return 'captain';
            if (['marketing_tienda', 'marketing', 'tienda', 'marketing_shop'].includes(r)) return 'marketing_tienda';
            if (['staff_arbitro', 'staff', 'arbitro', 'referee'].includes(r)) return 'staff_arbitro';
            if (r === 'player_somospadel') return 'player_somospadel';
            return 'player';
        }

        getRoleDefinition(role) {
            const norm = this.normalizeRole(role);
            return ROLE_DEFINITIONS[norm] || ROLE_DEFINITIONS.player;
        }

        isRealSuperAdmin(user = null) {
            const realUser = user || (window.AdminAuth && window.AdminAuth.user) || null;
            if (!realUser) return false;
            return this.normalizeRole(realUser.role) === 'super_admin';
        }

        isSimulating() {
            return Boolean(this.simulation && this.isRealSuperAdmin());
        }

        getEffectiveUser(explicitUser = null) {
            if (explicitUser) return explicitUser;
            if (this.isSimulating()) {
                if (this.simulation.type === 'user' && this.simulation.user) {
                    return this.simulation.user;
                }
                return {
                    id: '__sim_role__',
                    name: this.getRoleDefinition(this.simulation.role).label,
                    role: this.simulation.role,
                    admin_permissions: { grant: [], revoke: [] }
                };
            }
            return (window.AdminAuth && window.AdminAuth.user) || null;
        }

        normalizePermKey(viewOrPerm) {
            if (!viewOrPerm) return '';
            const clean = String(viewOrPerm).split('?')[0].trim();
            return VIEW_TO_PERM_ALIAS[clean] || clean;
        }

        getUserOverrides(user) {
            const raw = user && user.admin_permissions;
            if (!raw || typeof raw !== 'object') {
                return { mode: 'role', allowed: [], grant: [], revoke: [] };
            }
            const mode = raw.mode === 'custom' ? 'custom' : 'role';
            const allowed = Array.isArray(raw.allowed)
                ? raw.allowed.filter(k => ALL_PERMISSION_KEYS.includes(k) && !SUPER_ADMIN_ONLY_KEYS.has(k))
                : [];
            const grant = Array.isArray(raw.grant)
                ? raw.grant.filter(k => ALL_PERMISSION_KEYS.includes(k) && !SUPER_ADMIN_ONLY_KEYS.has(k))
                : [];
            const revoke = Array.isArray(raw.revoke)
                ? raw.revoke.filter(k => ALL_PERMISSION_KEYS.includes(k))
                : [];
            return { mode, allowed, grant, revoke };
        }

        getRolePermissions(role) {
            const norm = this.normalizeRole(role);
            if (norm === 'super_admin') return [...ALL_PERMISSION_KEYS];
            return Array.isArray(this.roleMatrix[norm]) ? [...this.roleMatrix[norm]] : [];
        }

        getEffectivePermissions(explicitUser = null) {
            const user = this.getEffectiveUser(explicitUser);
            if (!user) return [];
            const normRole = this.normalizeRole(user.role);
            if (normRole === 'super_admin') {
                return [...ALL_PERMISSION_KEYS];
            }

            const { mode, allowed, grant, revoke } = this.getUserOverrides(user);

            // 🔒 MODO LISTA BLANCA: el usuario ve ÚNICAMENTE los módulos elegidos por el Super Admin
            if (mode === 'custom') {
                return Array.from(new Set(allowed)).filter(k => !SUPER_ADMIN_ONLY_KEYS.has(k));
            }

            const permSet = new Set(this.getRolePermissions(normRole));
            grant.forEach(k => {
                if (!SUPER_ADMIN_ONLY_KEYS.has(k)) permSet.add(k);
            });
            revoke.forEach(k => permSet.delete(k));

            return Array.from(permSet);
        }

        canAccessAdmin(user) {
            if (!user) return false;
            const normRole = this.normalizeRole(user.role);
            if (normRole === 'super_admin') return true;

            const ov = this.getUserOverrides(user);
            // Si está en modo personalizado, solo entra si tiene al menos 1 módulo autorizado
            if (ov.mode === 'custom') {
                return ov.allowed.length > 0;
            }

            const perms = this.getEffectivePermissions(user);
            if (perms.length > 0) return true;
            const def = this.getRoleDefinition(normRole);
            return Boolean(def && def.isStaff);
        }

        canAccessView(viewOrPerm, explicitUser = null) {
            const key = this.normalizePermKey(viewOrPerm);
            if (!key) return false;
            const user = this.getEffectiveUser(explicitUser);
            if (!user) return false;

            const normRole = this.normalizeRole(user.role);
            if (normRole === 'super_admin') return true;
            if (SUPER_ADMIN_ONLY_KEYS.has(key)) return false;

            const effective = this.getEffectivePermissions(user);
            return effective.includes(key);
        }

        getFirstAllowedView(explicitUser = null) {
            const user = this.getEffectiveUser(explicitUser);
            if (!user) return 'dashboard_home';
            if (this.normalizeRole(user.role) === 'super_admin') return 'dashboard_home';

            const effective = this.getEffectivePermissions(user);
            // Priorizar vistas reales navegables en el router (excluir acciones/enlaces externos)
            const nonRouterKeys = new Set(['organizacion_erp', 'promo_copilot', 'seasonal_theme', 'elo_recalc', 'summapadel_bot', 'emergency_console']);
            const preferredOrder = [
                'dashboard_home',
                'americanas_mgmt',
                'entrenos_mgmt',
                'open_matches_mgmt',
                'tienda_admin',
                'marketing',
                'users',
                'sos_substitutes',
                'team_seasons',
                'tournaments_mgmt',
                'matches',
                'analytics',
                'blog_posts',
                'playtomic'
            ];

            for (const candidate of preferredOrder) {
                if (effective.includes(candidate) && !nonRouterKeys.has(candidate)) {
                    return candidate;
                }
            }
            for (const perm of effective) {
                if (!nonRouterKeys.has(perm)) return perm;
            }
            return null;
        }

        // ========================================================
        // 4. SINCRONIZACIÓN CON FIRESTORE
        // ========================================================
        async loadRoleMatrixFromDB(force = false) {
            if (this.matrixLoadedFromDB && !force) return this.roleMatrix;
            if (!window.db) return this.roleMatrix;

            try {
                const doc = await window.db.collection('system_config').doc('admin_roles').get();
                if (doc.exists) {
                    const data = doc.data() || {};
                    const rolesObj = data.roles || data;
                    const updated = this._cloneDefaultMatrix();
                    EDITABLE_ROLES.forEach(r => {
                        if (Array.isArray(rolesObj[r])) {
                            updated[r] = rolesObj[r].filter(k => ALL_PERMISSION_KEYS.includes(k));
                        }
                    });
                    updated.super_admin = [...ALL_PERMISSION_KEYS];
                    this.roleMatrix = updated;
                    localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
                }
                this.matrixLoadedFromDB = true;
            } catch (err) {
                console.warn('⚠️ [AdminPermissions] No se pudo leer system_config/admin_roles:', err.message);
            }
            return this.roleMatrix;
        }

        async saveRoleMatrixToDB(newMatrix) {
            if (!this.isRealSuperAdmin()) {
                throw new Error('Solo un Super Admin puede modificar la matriz de roles.');
            }
            const sanitized = this._cloneDefaultMatrix();
            EDITABLE_ROLES.forEach(r => {
                if (Array.isArray(newMatrix[r])) {
                    sanitized[r] = Array.from(new Set(newMatrix[r])).filter(k => ALL_PERMISSION_KEYS.includes(k) && !SUPER_ADMIN_ONLY_KEYS.has(k));
                }
            });
            sanitized.super_admin = [...ALL_PERMISSION_KEYS];

            if (window.db) {
                await window.db.collection('system_config').doc('admin_roles').set({
                    roles: sanitized,
                    updatedAt: new Date().toISOString(),
                    updatedBy: (window.AdminAuth && window.AdminAuth.user && window.AdminAuth.user.name) || 'Super Admin'
                }, { merge: true });
            }

            this.roleMatrix = sanitized;
            this.matrixLoadedFromDB = true;
            localStorage.setItem(CACHE_KEY, JSON.stringify(sanitized));
            this.applyDOMRestrictions();
            return sanitized;
        }

        async savePlayerPermissions(playerId, { role, mode = 'custom', allowed = [], grant = [], revoke = [] }) {
            if (!this.isRealSuperAdmin()) {
                throw new Error('Solo un Super Admin puede editar permisos individuales.');
            }
            if (!playerId) throw new Error('ID de jugador requerido.');

            const cleanMode = mode === 'custom' ? 'custom' : 'role';
            const cleanAllowed = Array.from(new Set(allowed)).filter(k => ALL_PERMISSION_KEYS.includes(k) && !SUPER_ADMIN_ONLY_KEYS.has(k));
            const cleanGrant = Array.from(new Set(grant)).filter(k => ALL_PERMISSION_KEYS.includes(k) && !SUPER_ADMIN_ONLY_KEYS.has(k));
            const cleanRevoke = Array.from(new Set(revoke)).filter(k => ALL_PERMISSION_KEYS.includes(k));
            const payload = {
                admin_permissions: {
                    mode: cleanMode,
                    allowed: cleanMode === 'custom' ? cleanAllowed : [],
                    grant: cleanMode === 'role' ? cleanGrant : [],
                    revoke: cleanMode === 'role' ? cleanRevoke : [],
                    updatedAt: new Date().toISOString(),
                    updatedBy: (window.AdminAuth && window.AdminAuth.user && window.AdminAuth.user.name) || 'Super Admin'
                }
            };
            if (role) {
                payload.role = this.normalizeRole(role);
            }

            if (window.db) {
                await window.db.collection('players').doc(playerId).set(payload, { merge: true });
            } else if (window.FirebaseDB && window.FirebaseDB.players && window.FirebaseDB.players.update) {
                await window.FirebaseDB.players.update(playerId, payload);
            }

            // Actualizar caché en memoria si existe
            if (Array.isArray(window.allUsersCache)) {
                const idx = window.allUsersCache.findIndex(u => u.id === playerId);
                if (idx !== -1) {
                    window.allUsersCache[idx] = { ...window.allUsersCache[idx], ...payload };
                }
            }
            return payload;
        }

        async refreshCurrentUserFromDB() {
            const current = window.AdminAuth && window.AdminAuth.user;
            if (!current || !window.db) return current;
            // Si fue login por PIN genérico sin ID de jugador real, no sobrescribir
            if (!current.id || current.id.startsWith('__')) return current;

            try {
                const doc = await window.db.collection('players').doc(current.id).get();
                if (doc.exists) {
                    const fresh = { id: doc.id, ...doc.data() };
                    const merged = {
                        ...current,
                        role: fresh.role || current.role,
                        status: fresh.status || current.status,
                        name: fresh.name || current.name,
                        admin_permissions: fresh.admin_permissions || null
                    };
                    window.AdminAuth.user = merged;
                    localStorage.setItem('adminUser', JSON.stringify(merged));
                    return merged;
                }
            } catch (e) {
                console.warn('⚠️ [AdminPermissions] No se pudo refrescar perfil de usuario:', e.message);
            }
            return current;
        }

        // ========================================================
        // 5. MODO SIMULACIÓN ("VER COMO ROL / PERSONA")
        // ========================================================
        startSimulation({ type = 'role', role = 'organizer', user = null }) {
            if (!this.isRealSuperAdmin()) {
                console.warn('🔒 Solo el Super Admin puede usar el modo simulación.');
                return false;
            }
            if (type === 'user' && user) {
                this.simulation = {
                    type: 'user',
                    role: this.normalizeRole(user.role),
                    user: {
                        id: user.id,
                        name: user.name || 'Jugador',
                        phone: user.phone || '',
                        role: this.normalizeRole(user.role),
                        admin_permissions: user.admin_permissions || { mode: 'role', allowed: [], grant: [], revoke: [] }
                    }
                };
            } else {
                const norm = this.normalizeRole(role);
                this.simulation = { type: 'role', role: norm, user: null };
            }

            sessionStorage.setItem(SIM_KEY, JSON.stringify(this.simulation));
            this.applyDOMRestrictions();

            // Redirigir si la vista actual no está permitida en el perfil simulado
            const curView = window._currentAdminView || 'dashboard_home';
            if (!this.canAccessView(curView)) {
                const first = this.getFirstAllowedView();
                if (first && window.loadAdminView) {
                    window.loadAdminView(first);
                } else if (window.loadAdminView) {
                    this.renderNoAccessState();
                }
            } else if (typeof window.updateMobileSubnav === 'function') {
                window.updateMobileSubnav(curView);
            }
            return true;
        }

        stopSimulation() {
            this.simulation = null;
            sessionStorage.removeItem(SIM_KEY);
            this.applyDOMRestrictions();
            if (typeof window.updateMobileSubnav === 'function') {
                window.updateMobileSubnav(window._currentAdminView || 'dashboard_home');
            }
            // Si estamos en la pantalla de sin acceso, volver a roles_permissions
            if (window.loadAdminView && (!window._currentAdminView || !document.querySelector('#content-area .roles-rbac-root'))) {
                window.loadAdminView('roles_permissions');
            }
        }

        _renderSimulationBanner() {
            const existing = document.getElementById('admin-impersonation-banner');
            if (!this.isSimulating()) {
                if (existing) existing.remove();
                document.body.classList.remove('has-simulation-banner');
                return;
            }

            const effUser = this.getEffectiveUser();
            const roleDef = this.getRoleDefinition(effUser.role);
            const permCount = this.getEffectivePermissions().length;
            const targetLabel = this.simulation.type === 'user'
                ? `${effUser.name} (${roleDef.label})`
                : `Rol: ${roleDef.label}`;

            let banner = existing;
            if (!banner) {
                banner = document.createElement('div');
                banner.id = 'admin-impersonation-banner';
                document.body.prepend(banner);
            }

            document.body.classList.add('has-simulation-banner');
            banner.style.cssText = [
                'position: fixed',
                'bottom: 16px',
                'right: 16px',
                'z-index: 999998',
                'background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
                'color: #ffffff',
                'border: 2px solid #ccff00',
                'border-radius: 14px',
                'padding: 10px 16px',
                'display: flex',
                'align-items: center',
                'gap: 12px',
                'box-shadow: 0 14px 35px rgba(15, 23, 42, 0.45)',
                'font-family: Inter, sans-serif',
                'max-width: calc(100vw - 32px)',
                'flex-wrap: wrap'
            ].join(';');

            banner.innerHTML = `
                <div style="display:flex; align-items:center; gap:9px;">
                    <span style="width:10px; height:10px; border-radius:50%; background:#ccff00; box-shadow:0 0 10px #ccff00; display:inline-block;"></span>
                    <div style="line-height:1.25;">
                        <div style="font-size:0.65rem; font-weight:800; letter-spacing:0.8px; color:#ccff00 !important; text-transform:uppercase;">
                            👁️ MODO SIMULACIÓN ACTIVO
                        </div>
                        <div style="font-size:0.82rem; font-weight:700; color:#ffffff !important;">
                            Viendo como <strong>${this._escapeHtml(targetLabel)}</strong> · ${permCount} secciones
                        </div>
                    </div>
                </div>
                <button type="button" onclick="window.AdminPermissions.stopSimulation()" style="background:#ccff00; color:#0f172a !important; border:none; border-radius:9px; padding:7px 12px; font-weight:900; font-size:0.75rem; cursor:pointer; display:inline-flex; align-items:center; gap:6px; margin-left:auto;">
                    <i class="fas fa-arrow-rotate-left"></i> SALIR
                </button>
            `;
        }

        renderNoAccessState(attemptedView = '') {
            const content = document.getElementById('content-area');
            if (!content) return;
            const effUser = this.getEffectiveUser();
            const roleDef = this.getRoleDefinition(effUser && effUser.role);
            content.innerHTML = `
                <div class="glass-card-enterprise" style="max-width:560px; margin:3rem auto; text-align:center; padding:2.5rem 2rem; border:1px solid #e2e8f0; border-radius:20px; background:#ffffff;">
                    <div style="width:68px; height:68px; margin:0 auto 1rem; border-radius:18px; background:#fef2f2; color:#dc2626 !important; display:flex; align-items:center; justify-content:center; font-size:1.8rem; border:1px solid #fecaca;">
                        <i class="fas fa-lock"></i>
                    </div>
                    <h2 style="margin:0 0 0.5rem; font-size:1.35rem; font-weight:900; color:#0f172a !important;">Sección Restringida</h2>
                    <p style="margin:0 0 1.25rem; color:#475569 !important; font-size:0.9rem;">
                        Tu perfil actual (<strong>${this._escapeHtml(roleDef.label)}</strong>) no tiene permiso para acceder${attemptedView ? ` a <code>${this._escapeHtml(attemptedView)}</code>` : ' a ninguna sección del panel'}.
                    </p>
                    ${this.isSimulating() ? `
                        <button type="button" onclick="window.AdminPermissions.stopSimulation()" style="background:#0f172a; color:#ccff00 !important; border:none; border-radius:12px; padding:11px 20px; font-weight:800; cursor:pointer;">
                            <i class="fas fa-arrow-rotate-left"></i> Volver a mi vista Super Admin
                        </button>
                    ` : `
                        <a href="index.html" style="display:inline-flex; align-items:center; gap:8px; background:#0f172a; color:#ffffff !important; text-decoration:none; border-radius:12px; padding:11px 20px; font-weight:800;">
                            <i class="fas fa-home"></i> Volver a la App
                        </a>
                    `}
                </div>
            `;
        }

        // ========================================================
        // 6. APLICACIÓN DE RESTRICCIONES EN EL DOM
        // ========================================================
        applyDOMRestrictions() {
            const effUser = this.getEffectiveUser();
            if (!effUser) return;

            const sidebar = document.getElementById('admin-sidebar');
            if (sidebar) {
                // 1) Evaluar cada ítem interactivo que tenga data-perm o data-view
                const controlledItems = sidebar.querySelectorAll('[data-perm], [data-view]');
                controlledItems.forEach(el => {
                    if (el.classList.contains('nav-item-logout') || el.classList.contains('nav-item-back')) {
                        el.style.removeProperty('display');
                        return;
                    }
                    const permKey = el.getAttribute('data-perm') || el.getAttribute('data-view');
                    if (!permKey) return;
                    const allowed = this.canAccessView(permKey, effUser);
                    if (allowed) {
                        el.style.removeProperty('display');
                        el.removeAttribute('data-perm-hidden');
                    } else {
                        el.style.setProperty('display', 'none', 'important');
                        el.setAttribute('data-perm-hidden', '1');
                    }
                });

                // 2) Evaluar submenús (.submenu-wrapper): ocultar si ningún hijo es visible
                const wrappers = sidebar.querySelectorAll('.submenu-wrapper');
                wrappers.forEach(wrapper => {
                    const children = wrapper.querySelectorAll('.submenu-content [data-perm], .submenu-content [data-view]');
                    if (children.length === 0) return;
                    const anyVisible = Array.from(children).some(ch => ch.getAttribute('data-perm-hidden') !== '1');
                    if (anyVisible) {
                        wrapper.style.removeProperty('display');
                        wrapper.removeAttribute('data-perm-hidden');
                    } else {
                        wrapper.style.setProperty('display', 'none', 'important');
                        wrapper.setAttribute('data-perm-hidden', '1');
                    }
                });

                // 3) Evaluar secciones completas (.sidebar-section): ocultar si todo dentro está oculto
                const sections = sidebar.querySelectorAll('.sidebar-section');
                sections.forEach(sec => {
                    if (sec.classList.contains('section-footer')) {
                        sec.style.removeProperty('display');
                        return;
                    }
                    const items = sec.querySelectorAll('[data-perm], [data-view]');
                    if (items.length === 0) return;
                    const anyVisible = Array.from(items).some(it => it.getAttribute('data-perm-hidden') !== '1');
                    if (anyVisible) {
                        sec.style.removeProperty('display');
                    } else {
                        sec.style.setProperty('display', 'none', 'important');
                    }
                });
            }

            // 4) Botón consola de emergencia
            const emergencyBtn = document.getElementById('emergency-console-trigger-btn');
            if (emergencyBtn) {
                const canEmergency = this.canAccessView('emergency_console', effUser);
                emergencyBtn.style.setProperty('display', canEmergency ? 'block' : 'none', 'important');
            }

            // 5) Insignia de rol en el perfil del sidebar / topbar
            const roleDef = this.getRoleDefinition(effUser.role);
            const roleEl = document.querySelector('.admin-profile-pro .role');
            if (roleEl) {
                roleEl.innerHTML = this.isSimulating()
                    ? `👁️ SIM: ${this._escapeHtml(roleDef.shortLabel)}`
                    : this._escapeHtml(roleDef.shortLabel);
                roleEl.style.color = roleDef.color;
                roleEl.style.fontWeight = '900';
            }

            const nameEl = document.getElementById('admin-name');
            if (nameEl && effUser.name) {
                nameEl.textContent = this.isSimulating() ? `${effUser.name} (Sim)` : effUser.name;
            }

            // 6) Banner de simulación si está activo
            this._renderSimulationBanner();
        }

        _escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }
    }

    // Exponer constantes y singleton global
    window.ADMIN_PERMISSION_GROUPS = SECTION_GROUPS;
    window.ADMIN_ALL_PERMISSIONS = ALL_PERMISSION_KEYS;
    window.ADMIN_ROLE_DEFINITIONS = ROLE_DEFINITIONS;
    window.ADMIN_EDITABLE_ROLES = EDITABLE_ROLES;
    window.ADMIN_DEFAULT_ROLE_MATRIX = DEFAULT_ROLE_MATRIX;
    window.AdminPermissions = new AdminPermissionsService();

    console.log('🛡️ [AdminPermissionsService] Motor RBAC + Simulación inicializado.');
})();
