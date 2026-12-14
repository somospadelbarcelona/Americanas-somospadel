/**
 * TenantService.js
 * Motor Multiempresa White-Label (Modelo B - SaaS Somos Pádel Tech)
 *
 * Responsabilidades:
 * 1. Catálogo oficial de planes SaaS (CORE, PRO, PRO+ Club 1 Sede, ENTERPRISE) con cuotas y feature flags.
 * 2. Resolución transparente del tenant actual por ?tenant=<slug>, hostname o preset demo,
 *    manteniendo 100% compatibilidad retroactiva con Somos Pádel BCN (legacy root collections).
 * 3. Aplicación dinámica de branding (logo, paleta CSS, título, favicon y manifest PWA).
 * 4. Resolución de rutas de colecciones Firestore (subcolecciones por organización vs. raíz legacy).
 */
(function (root) {
    'use strict';

    const DEFAULT_ORG_ID = 'somospadel-bcn';
    const DEMO_STORAGE_KEY = 'sp_saas_demo_tenants_v1';
    const ACTIVE_DEMO_SESSION_KEY = 'sp_saas_active_demo_slug';

    const SAAS_PLANS = {
        core: {
            id: 'core',
            name: 'PACK 01 · CORE',
            label: 'App Equipos & Entrenos',
            monthlyFee: 99,
            setupFee: 390,
            maxPlayers: 80,
            maxAdmins: 2,
            customDomain: false,
            subdomainIncluded: true,
            features: [
                'pwa', 'teams', 'convocatorias', 'entrenos', 'elo',
                'chat', 'push', 'admin_panel'
            ]
        },
        pro: {
            id: 'pro',
            name: 'PACK 02 · PRO',
            label: 'App Comunidad Pro',
            monthlyFee: 199,
            setupFee: 790,
            maxPlayers: 300,
            maxAdmins: 5,
            customDomain: true,
            subdomainIncluded: true,
            features: [
                'pwa', 'teams', 'convocatorias', 'entrenos', 'elo',
                'chat', 'push', 'admin_panel', 'offline_cache',
                'americanas_pareja_fija', 'americanas_twister',
                'control_tower', 'tv_mode', 'exports_csv_pdf',
                'journal_xp', 'referrals', 'tienda_sponsors'
            ]
        },
        pro_club: {
            id: 'pro_club',
            name: 'PACK 02+ · CLUB 1 SEDE',
            label: 'PRO + Add-on Club 1 Sede',
            monthlyFee: 299,
            setupFee: 1190,
            maxPlayers: 600,
            maxAdmins: 10,
            customDomain: true,
            subdomainIncluded: true,
            features: [
                'pwa', 'teams', 'convocatorias', 'entrenos', 'elo',
                'chat', 'push', 'admin_panel', 'offline_cache',
                'americanas_pareja_fija', 'americanas_twister',
                'control_tower', 'tv_mode', 'exports_csv_pdf',
                'journal_xp', 'referrals', 'tienda_sponsors',
                'multiequipo', 'promo_studio', 'rbac_basic'
            ]
        },
        enterprise: {
            id: 'enterprise',
            name: 'PACK 03 · ENTERPRISE',
            label: 'Club / Liga Multiequipo',
            monthlyFee: 499,
            setupFee: 1990,
            maxPlayers: 1000,
            maxAdmins: 999,
            customDomain: true,
            subdomainIncluded: true,
            features: [
                'pwa', 'teams', 'convocatorias', 'entrenos', 'elo',
                'chat', 'push', 'admin_panel', 'offline_cache',
                'americanas_pareja_fija', 'americanas_twister',
                'control_tower', 'tv_mode', 'exports_csv_pdf',
                'journal_xp', 'referrals', 'tienda_sponsors',
                'multiequipo', 'promo_studio', 'rbac_basic',
                'multi_sede', 'playtomic_connector', 'erp_club',
                'rbac_advanced', 'custom_integrations', 'priority_sla'
            ]
        }
    };

    const DEMO_PRESETS = {
        'club-demo-bcn': {
            orgId: 'club-demo-bcn',
            slug: 'club-demo-bcn',
            name: 'Club Pàdel Vallès Demo',
            city: 'Sabadell · Barcelona',
            plan: 'pro',
            maxPlayers: 300,
            activePlayersCount: 142,
            customDomain: 'app.clubpadelvalles.example',
            subdomain: 'club-demo-bcn.somospadel.tech',
            status: 'active',
            isDefaultLegacy: false,
            branding: {
                appName: 'Pàdel Vallès Pro',
                shortName: 'PàdelVallès',
                primaryColor: '#00E5FF',
                secondaryColor: '#0F172A',
                accentColor: '#CCFF00',
                logoUrl: 'img/logo_somospadel.png'
            }
        }
    };

    class TenantService {
        constructor() {
            this.currentTenant = this._buildDefaultTenant();
            this._initialized = false;
            this._initPromise = null;
        }

        _buildDefaultTenant() {
            return {
                orgId: DEFAULT_ORG_ID,
                slug: DEFAULT_ORG_ID,
                name: 'Somos Pádel Barcelona',
                city: 'Barcelona · Cataluña',
                plan: 'enterprise',
                maxPlayers: 1000,
                activePlayersCount: 0,
                customDomain: 'somospadel.eu',
                subdomain: 'somospadel.eu',
                status: 'active',
                isDefaultLegacy: true,
                branding: {
                    appName: 'App Somospadel BCN',
                    shortName: 'Somospadel',
                    primaryColor: '#CCFF00',
                    secondaryColor: '#0A0E17',
                    accentColor: '#00E5FF',
                    logoUrl: 'img/logo_somospadel.png'
                }
            };
        }

        _getFirestore() {
            try {
                if (root.db) return root.db;
                if (typeof firebase !== 'undefined' && firebase.firestore) return firebase.firestore();
            } catch (e) {}
            return null;
        }

        _readLocalDemoTenants() {
            try {
                const raw = localStorage.getItem(DEMO_STORAGE_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        _findLocalTenantBySlug(slug) {
            const clean = String(slug || '').trim().toLowerCase();
            if (!clean) return null;
            const localList = this._readLocalDemoTenants();
            const found = localList.find(t => String(t.slug || t.orgId || '').toLowerCase() === clean);
            if (found) return found;
            return DEMO_PRESETS[clean] || null;
        }

        saveLocalDemoTenant(tenantData) {
            if (!tenantData || !tenantData.slug) return null;
            const list = this._readLocalDemoTenants();
            const cleanSlug = String(tenantData.slug).trim().toLowerCase();
            const normalized = this._normalizeTenantDoc(cleanSlug, tenantData);
            const idx = list.findIndex(t => String(t.slug || t.orgId).toLowerCase() === cleanSlug);
            if (idx >= 0) {
                list[idx] = { ...list[idx], ...normalized };
            } else {
                list.unshift(normalized);
            }
            try {
                localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list));
            } catch (e) {}
            return normalized;
        }

        _normalizeTenantDoc(docId, data) {
            const planCfg = this.getPlan(data.plan || 'pro');
            const branding = data.branding || {};
            return {
                orgId: docId,
                slug: String(data.slug || docId).trim().toLowerCase(),
                name: data.name || 'Club Padel',
                city: data.city || '',
                plan: planCfg.id,
                maxPlayers: Number(data.maxPlayers) || planCfg.maxPlayers,
                activePlayersCount: Number(data.activePlayersCount) || 0,
                customDomain: data.customDomain || '',
                subdomain: data.subdomain || `${docId}.somospadel.tech`,
                status: data.status || 'active',
                isDefaultLegacy: docId === DEFAULT_ORG_ID,
                branding: {
                    appName: branding.appName || data.name || 'Pádel App',
                    shortName: branding.shortName || (data.name ? String(data.name).slice(0, 14) : 'PadelApp'),
                    primaryColor: branding.primaryColor || '#CCFF00',
                    secondaryColor: branding.secondaryColor || '#0F172A',
                    accentColor: branding.accentColor || '#00E5FF',
                    logoUrl: branding.logoUrl || 'img/logo_somospadel.png'
                },
                billing: data.billing || {},
                onboarding: data.onboarding || {}
            };
        }

        async init() {
            if (this._initPromise) return this._initPromise;
            this._initPromise = this._resolveTenant().catch((err) => {
                console.warn('[TenantService] Fallback a tenant por defecto:', err?.message || err);
                return this.currentTenant;
            });
            return this._initPromise;
        }

        async _resolveTenant() {
            let requestedSlug = '';
            let isDemoMode = false;
            try {
                const params = new URLSearchParams(root.location ? root.location.search : '');
                if (params.get('resetTenant') === '1') {
                    sessionStorage.removeItem(ACTIVE_DEMO_SESSION_KEY);
                }
                requestedSlug = String(params.get('tenant') || '').trim().toLowerCase();
                isDemoMode = params.get('demo') === '1';
                if (requestedSlug) {
                    if (isDemoMode) {
                        sessionStorage.setItem(ACTIVE_DEMO_SESSION_KEY, requestedSlug);
                    }
                } else if (sessionStorage.getItem(ACTIVE_DEMO_SESSION_KEY)) {
                    requestedSlug = sessionStorage.getItem(ACTIVE_DEMO_SESSION_KEY);
                    isDemoMode = true;
                }
            } catch (e) {}

            let resolved = null;
            const db = this._getFirestore();

            if (requestedSlug && requestedSlug !== DEFAULT_ORG_ID) {
                // 1. Intentar leer desde Firestore organizations/{slug}
                if (db) {
                    try {
                        const docSnap = await db.collection('organizations').doc(requestedSlug).get();
                        if (docSnap && docSnap.exists) {
                            resolved = this._normalizeTenantDoc(docSnap.id, docSnap.data());
                        }
                    } catch (e) {
                        console.warn('[TenantService] Lectura Firestore de tenant pendiente:', e?.message || e);
                    }
                }
                // 2. Fallback a demos guardadas en localStorage o presets de demo
                if (!resolved) {
                    const localHit = this._findLocalTenantBySlug(requestedSlug);
                    if (localHit) {
                        resolved = this._normalizeTenantDoc(requestedSlug, localHit);
                    }
                }
            } else if (!requestedSlug && db && root.location && root.location.hostname) {
                const host = String(root.location.hostname).toLowerCase();
                const isStandardHost =
                    !host ||
                    host === 'localhost' ||
                    host === '127.0.0.1' ||
                    host.includes('somospadel.eu') ||
                    host.includes('web.app') ||
                    host.includes('firebaseapp.com');

                if (!isStandardHost) {
                    try {
                        const snap = await db.collection('organizations')
                            .where('customDomain', '==', host)
                            .limit(1)
                            .get();
                        if (snap && !snap.empty) {
                            const d = snap.docs[0];
                            resolved = this._normalizeTenantDoc(d.id, d.data());
                        }
                    } catch (e) {}
                }
            }

            if (resolved) {
                this.currentTenant = resolved;
                this.applyBranding(resolved, { isDemoMode });
            } else {
                this.currentTenant = this._buildDefaultTenant();
            }

            this._initialized = true;
            try {
                root.dispatchEvent(new CustomEvent('sp-tenant-ready', { detail: this.currentTenant }));
            } catch (e) {}
            return this.currentTenant;
        }

        applyBranding(tenant, options = {}) {
            if (!tenant || tenant.isDefaultLegacy || typeof document === 'undefined') return;
            const branding = tenant.branding || {};
            const primary = branding.primaryColor || '#CCFF00';
            const secondary = branding.secondaryColor || '#0F172A';
            const accent = branding.accentColor || '#00E5FF';

            try {
                const rootEl = document.documentElement;
                rootEl.style.setProperty('--primary', primary);
                rootEl.style.setProperty('--lime', primary);
                rootEl.style.setProperty('--brand-primary', primary);
                rootEl.style.setProperty('--brand-secondary', secondary);
                rootEl.style.setProperty('--brand-accent', accent);
                rootEl.setAttribute('data-tenant', tenant.slug);
            } catch (e) {}

            if (branding.appName) {
                document.title = branding.appName;
            }

            // Actualizar favicon y manifest PWA dinámicamente (White-Label)
            if (branding.logoUrl) {
                const iconLink = document.querySelector('link[rel="icon"]') || document.querySelector('link[rel="shortcut icon"]');
                if (iconLink) iconLink.href = branding.logoUrl;
            }

            try {
                const manifestPayload = {
                    name: branding.appName || tenant.name,
                    short_name: branding.shortName || tenant.name,
                    description: `App oficial de ${tenant.name} · Powered by Somos Pádel Tech`,
                    start_url: root.location ? root.location.href : './index.html',
                    display: 'standalone',
                    background_color: secondary,
                    theme_color: primary,
                    orientation: 'portrait',
                    icons: [
                        { src: branding.logoUrl || 'img/logo_somospadel.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
                        { src: branding.logoUrl || 'img/logo_somospadel.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
                    ]
                };
                const blob = new Blob([JSON.stringify(manifestPayload)], { type: 'application/manifest+json' });
                const blobUrl = URL.createObjectURL(blob);
                const manifestLink = document.querySelector('link[rel="manifest"]');
                if (manifestLink) {
                    manifestLink.href = blobUrl;
                }
            } catch (e) {}

            // Si estamos en modo demo, mostrar barra superior no intrusiva para el comercial
            if (options.isDemoMode && document.body && !document.getElementById('sp-tenant-demo-bar')) {
                const bar = document.createElement('div');
                bar.id = 'sp-tenant-demo-bar';
                bar.style.cssText = `
                    position: fixed; top: 0; left: 0; right: 0; z-index: 999999;
                    background: ${secondary}; color: #ffffff; border-bottom: 2px solid ${primary};
                    padding: 6px 12px; display: flex; align-items: center; justify-content: space-between;
                    gap: 8px; font-family: 'Inter', 'Outfit', sans-serif; font-size: 11px; font-weight: 700;
                    box-shadow: 0 4px 14px rgba(0,0,0,0.35);
                `;
                bar.innerHTML = `
                    <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                        <span style="background:${primary}; color:#0f172a; padding:2px 7px; border-radius:999px; font-weight:900; font-size:10px;">DEMO MARCA BLANCA</span>
                        <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${tenant.name} · ${this.getPlan(tenant.plan).name}</span>
                    </div>
                    <button type="button" onclick="window.TenantService.exitDemoMode()" style="background:rgba(255,255,255,0.12); color:#fff; border:1px solid rgba(255,255,255,0.28); border-radius:8px; padding:3px 9px; font-size:10px; font-weight:800; cursor:pointer; white-space:nowrap;">
                        Salir Demo
                    </button>
                `;
                document.body.prepend(bar);
            }
        }

        exitDemoMode() {
            try {
                sessionStorage.removeItem(ACTIVE_DEMO_SESSION_KEY);
                const url = new URL(root.location.href);
                url.searchParams.delete('tenant');
                url.searchParams.delete('demo');
                url.searchParams.set('resetTenant', '1');
                root.location.href = url.toString();
            } catch (e) {
                root.location.href = 'index.html';
            }
        }

        getOrgId() {
            return (this.currentTenant && this.currentTenant.orgId) || DEFAULT_ORG_ID;
        }

        getCurrentTenant() {
            return this.currentTenant;
        }

        isLegacyDefault() {
            return !this.currentTenant || this.currentTenant.isDefaultLegacy === true || this.currentTenant.orgId === DEFAULT_ORG_ID;
        }

        getCollectionPath(baseCollection) {
            const clean = String(baseCollection || '').replace(/^\/+/, '');
            if (this.isLegacyDefault()) {
                return clean;
            }
            return `organizations/${this.getOrgId()}/${clean}`;
        }

        getPlans() {
            return Object.values(SAAS_PLANS);
        }

        getPlan(planId) {
            const key = String(planId || 'pro').toLowerCase();
            return SAAS_PLANS[key] || SAAS_PLANS.pro;
        }

        hasFeature(featureKey) {
            const plan = this.getPlan(this.currentTenant?.plan || 'enterprise');
            return plan.features.includes(featureKey);
        }

        checkPlayerQuota(currentActivePlayers = 0) {
            const tenant = this.currentTenant || this._buildDefaultTenant();
            const plan = this.getPlan(tenant.plan);
            const limit = Number(tenant.maxPlayers) || plan.maxPlayers;
            const used = Math.max(0, Number(currentActivePlayers) || 0);
            const remaining = Math.max(0, limit - used);
            const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
            return {
                orgId: tenant.orgId,
                planId: plan.id,
                used,
                limit,
                remaining,
                percent,
                canAdd: used < limit,
                nearLimit: percent >= 80
            };
        }
    }

    const instance = new TenantService();
    root.TenantService = instance;

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => instance.init());
        } else {
            instance.init();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
