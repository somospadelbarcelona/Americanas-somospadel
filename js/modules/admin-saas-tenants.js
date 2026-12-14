/**
 * admin-saas-tenants.js
 * Panel SuperAdmin SaaS · Somos Pádel Tech (Modelo B Multiempresa)
 *
 * Funcionalidades:
 * 1. Cartera de clientes / tenants (KPIs MRR, ARR, Setups, cuota jugadores, onboarding 4 fases, RGPD/SEPA).
 * 2. Alta rápida de cliente o demo personalizada White-Label en 2 minutos (con previsualización móvil).
 * 3. Calculadora comercial ROI para reuniones B2B (escenarios ilustrativos, sin prometer rentabilidades).
 */
(function (root) {
    'use strict';

    const DEMO_STORAGE_KEY = 'sp_saas_demo_tenants_v1';

    class AdminSaasTenantsController {
        constructor() {
            this.containerId = 'content-area';
            this.activeTab = 'clients'; // 'clients' | 'create' | 'roi'
            this.tenants = [];
            this.editingSlug = null;
        }

        get tenantSvc() {
            return root.TenantService;
        }

        _getFirestore() {
            try {
                if (root.db) return root.db;
                if (typeof firebase !== 'undefined' && firebase.firestore) return firebase.firestore();
            } catch (e) {}
            return null;
        }

        async init(containerId = 'content-area') {
            this.containerId = containerId;
            await this.loadTenants();
            this.render();
        }

        async loadTenants() {
            const bySlug = new Map();

            // 1. Incluir presets/locales de demo si existen
            const localList = this._readLocalTenants();
            localList.forEach(t => {
                if (t && t.slug) bySlug.set(t.slug, this._normalize(t.slug, t));
            });

            // 2. Leer organizaciones reales desde Firestore
            const db = this._getFirestore();
            if (db) {
                try {
                    const snap = await db.collection('organizations').get();
                    snap.forEach(doc => {
                        const d = doc.data() || {};
                        bySlug.set(doc.id, this._normalize(doc.id, d, 'firestore'));
                    });
                } catch (e) {
                    console.warn('[AdminSaasTenants] Lectura Firestore organizations:', e?.message || e);
                }
            }

            // 3. Asegurar al menos un preset de demostración visible para comerciales
            if (!bySlug.has('club-demo-bcn')) {
                const preset = this.tenantSvc?._findLocalTenantBySlug?.('club-demo-bcn');
                if (preset) {
                    bySlug.set('club-demo-bcn', this._normalize('club-demo-bcn', preset, 'demo_preset'));
                }
            }

            this.tenants = Array.from(bySlug.values());
            return this.tenants;
        }

        _readLocalTenants() {
            try {
                const raw = localStorage.getItem(DEMO_STORAGE_KEY);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return [];
            }
        }

        _normalize(slug, raw, source = 'local') {
            const planCfg = this.tenantSvc?.getPlan?.(raw.plan || 'pro') || {
                id: raw.plan || 'pro',
                name: 'PACK 02 · PRO',
                monthlyFee: 199,
                setupFee: 790,
                maxPlayers: 300
            };
            const billing = raw.billing || {};
            const branding = raw.branding || {};
            const onboarding = raw.onboarding || {};

            return {
                orgId: slug,
                slug,
                source,
                name: raw.name || slug,
                city: raw.city || 'Cataluña',
                contactEmail: raw.contactEmail || '',
                phone: raw.phone || '',
                plan: planCfg.id,
                planName: planCfg.name,
                monthlyFee: Number(billing.monthlyFee) || planCfg.monthlyFee,
                setupFee: Number(billing.setupFee) || planCfg.setupFee,
                cycle: billing.cycle === 'annual' ? 'annual' : 'monthly',
                sepaActive: Boolean(billing.sepaActive),
                dpaSigned: Boolean(billing.dpaSigned),
                maxPlayers: Number(raw.maxPlayers) || planCfg.maxPlayers,
                activePlayersCount: Number(raw.activePlayersCount) || 0,
                customDomain: raw.customDomain || '',
                subdomain: raw.subdomain || `${slug}.somospadel.tech`,
                status: raw.status || 'active',
                branding: {
                    appName: branding.appName || raw.name || slug,
                    primaryColor: branding.primaryColor || '#CCFF00',
                    secondaryColor: branding.secondaryColor || '#0F172A',
                    accentColor: branding.accentColor || '#00E5FF',
                    logoUrl: branding.logoUrl || 'img/logo_somospadel.png'
                },
                onboarding: {
                    phase1Demo: onboarding.phase1Demo !== false,
                    phase2Branding: Boolean(onboarding.phase2Branding),
                    phase3Training: Boolean(onboarding.phase3Training),
                    phase4Launch: Boolean(onboarding.phase4Launch)
                }
            };
        }

        _computeMetrics() {
            const activeReal = this.tenants.filter(t => t.source === 'firestore' && t.status !== 'paused');
            const sample = activeReal.length > 0 ? activeReal : this.tenants;

            let mrr = 0;
            let setups = 0;
            let nearLimitCount = 0;
            sample.forEach(t => {
                const effectiveMonthly = t.cycle === 'annual' ? Math.round(t.monthlyFee * 0.9) : t.monthlyFee;
                mrr += effectiveMonthly;
                setups += t.setupFee;
                const pct = t.maxPlayers > 0 ? (t.activePlayersCount / t.maxPlayers) * 100 : 0;
                if (pct >= 80) nearLimitCount++;
            });

            return {
                isDemoOnly: activeReal.length === 0,
                totalTenants: this.tenants.length,
                firestoreTenants: activeReal.length,
                mrr,
                arr: mrr * 12,
                setups,
                nearLimitCount
            };
        }

        setTab(tab) {
            this.activeTab = tab;
            if (tab !== 'create') this.editingSlug = null;
            this.render();
        }

        render() {
            const container = document.getElementById(this.containerId);
            if (!container) return;

            const metrics = this._computeMetrics();

            container.innerHTML = `
                <div style="padding: 18px 20px 64px; max-width: 1320px; margin: 0 auto; font-family: 'Inter', 'Outfit', sans-serif; color: #0f172a;">
                    <!-- CABECERA -->
                    <div style="background: linear-gradient(135deg, #070B14 0%, #0F172A 60%, #11242B 100%); color: #ffffff; border: 1.5px solid rgba(204,255,0,0.45); border-radius: 22px; padding: 22px 24px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; box-shadow: 0 14px 32px rgba(7,11,20,0.2);">
                        <div>
                            <div style="display: inline-flex; align-items: center; gap: 6px; background: rgba(204,255,0,0.16); color: #CCFF00; border: 1px solid rgba(204,255,0,0.4); font-size: 0.68rem; font-weight: 900; padding: 3px 10px; border-radius: 999px; letter-spacing: 0.7px; margin-bottom: 8px;">
                                <i class="fas fa-cubes"></i> ARQUITECTURA SAAS MULTIEMPRESA · MODELO B
                            </div>
                            <h2 style="margin: 0 0 4px; font-family: 'Outfit', sans-serif; font-size: 1.5rem; font-weight: 950;">
                                Somos Pádel Tech · Cartera de Clubes &amp; Equipos
                            </h2>
                            <p style="margin: 0; font-size: 0.84rem; color: #cbd5e1;">
                                Gestiona clientes marca blanca, cuotas de jugadores, onboarding en 4 fases, demos en vivo y calculadora ROI comercial.
                            </p>
                        </div>

                        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                            <button type="button" onclick="window.AdminSaasTenants.setTab('clients')"
                                style="padding: 10px 14px; border-radius: 12px; font-weight: 900; font-size: 0.8rem; cursor: pointer; border: 1px solid rgba(255,255,255,0.2); background: ${this.activeTab === 'clients' ? '#CCFF00' : 'rgba(255,255,255,0.08)'}; color: ${this.activeTab === 'clients' ? '#070B14' : '#ffffff'};">
                                <i class="fas fa-building"></i> Cartera (${this.tenants.length})
                            </button>
                            <button type="button" onclick="window.AdminSaasTenants.setTab('create')"
                                style="padding: 10px 14px; border-radius: 12px; font-weight: 900; font-size: 0.8rem; cursor: pointer; border: 1px solid rgba(255,255,255,0.2); background: ${this.activeTab === 'create' ? '#00E5FF' : 'rgba(255,255,255,0.08)'}; color: ${this.activeTab === 'create' ? '#070B14' : '#ffffff'};">
                                <i class="fas fa-plus-circle"></i> Alta / Demo 2 min
                            </button>
                            <button type="button" onclick="window.AdminSaasTenants.setTab('roi')"
                                style="padding: 10px 14px; border-radius: 12px; font-weight: 900; font-size: 0.8rem; cursor: pointer; border: 1px solid rgba(255,255,255,0.2); background: ${this.activeTab === 'roi' ? '#f472b6' : 'rgba(255,255,255,0.08)'}; color: ${this.activeTab === 'roi' ? '#070B14' : '#ffffff'};">
                                <i class="fas fa-calculator"></i> Calculadora ROI Venta
                            </button>
                        </div>
                    </div>

                    <!-- KPIs -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-bottom: 18px;">
                        <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 14px 18px;">
                            <div style="font-size: 0.7rem; font-weight: 800; color: #64748b; text-transform: uppercase;">Organizaciones (${metrics.isDemoOnly ? 'Incl. Demo' : 'Cloud'})</div>
                            <div style="font-family: 'Outfit', sans-serif; font-size: 1.65rem; font-weight: 950; color: #0f172a;">${metrics.totalTenants}</div>
                        </div>
                        <div style="background: #ffffff; border: 1.5px solid #bbf7d0; border-radius: 16px; padding: 14px 18px;">
                            <div style="font-size: 0.7rem; font-weight: 800; color: #166534; text-transform: uppercase;">MRR Estimado (sin IVA)</div>
                            <div style="font-family: 'Outfit', sans-serif; font-size: 1.65rem; font-weight: 950; color: #15803d;">${metrics.mrr.toLocaleString('es-ES')} €/mes</div>
                        </div>
                        <div style="background: #ffffff; border: 1.5px solid #bae6fd; border-radius: 16px; padding: 14px 18px;">
                            <div style="font-size: 0.7rem; font-weight: 800; color: #0369a1; text-transform: uppercase;">ARR Recurrente Anual</div>
                            <div style="font-family: 'Outfit', sans-serif; font-size: 1.65rem; font-weight: 950; color: #0284c7;">${metrics.arr.toLocaleString('es-ES')} €/año</div>
                        </div>
                        <div style="background: #ffffff; border: 1.5px solid ${metrics.nearLimitCount > 0 ? '#fed7aa' : '#e2e8f0'}; border-radius: 16px; padding: 14px 18px;">
                            <div style="font-size: 0.7rem; font-weight: 800; color: #64748b; text-transform: uppercase;">Alertas Cuota (&ge;80%)</div>
                            <div style="font-family: 'Outfit', sans-serif; font-size: 1.65rem; font-weight: 950; color: ${metrics.nearLimitCount > 0 ? '#ea580c' : '#0f172a'};">${metrics.nearLimitCount}</div>
                        </div>
                    </div>

                    ${this.activeTab === 'clients' ? this._renderClientsTab() : ''}
                    ${this.activeTab === 'create' ? this._renderCreateTab() : ''}
                    ${this.activeTab === 'roi' ? this._renderRoiTab() : ''}
                </div>
            `;

            if (this.activeTab === 'roi') {
                this.recalcRoi();
            }
            if (this.activeTab === 'create') {
                this.updateCreatePreview();
            }
        }

        _renderClientsTab() {
            if (!this.tenants.length) {
                return `<div style="background:#fff; border:1.5px solid #e2e8f0; border-radius:18px; padding:32px; text-align:center;">No hay organizaciones registradas todavía. Crea tu primera demo o cliente en la pestaña "Alta / Demo 2 min".</div>`;
            }

            return `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 14px;">
                    ${this.tenants.map(t => {
                        const pct = t.maxPlayers > 0 ? Math.min(100, Math.round((t.activePlayersCount / t.maxPlayers) * 100)) : 0;
                        const barColor = pct >= 85 ? '#ef4444' : (pct >= 65 ? '#f59e0b' : '#10b981');
                        const donePhases = ['phase1Demo', 'phase2Branding', 'phase3Training', 'phase4Launch'].filter(k => t.onboarding[k]).length;
                        return `
                            <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-top: 5px solid ${t.branding.primaryColor}; border-radius: 18px; padding: 16px 18px; box-shadow: 0 6px 18px rgba(15,23,42,0.05); display: flex; flex-direction: column; justify-content: space-between; gap: 12px;">
                                <div>
                                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                                        <div style="display: flex; align-items: center; gap: 10px;">
                                            <img src="${t.branding.logoUrl}" alt="${t.name}" style="width: 42px; height: 42px; border-radius: 12px; object-fit: contain; background: ${t.branding.secondaryColor}; padding: 4px; border: 1px solid #cbd5e1;">
                                            <div>
                                                <div style="font-family: 'Outfit', sans-serif; font-size: 1.05rem; font-weight: 900; color: #0f172a;">${t.name}</div>
                                                <div style="font-size: 0.74rem; color: #64748b; font-weight: 600;">${t.city} · <code>${t.slug}</code></div>
                                            </div>
                                        </div>
                                        <span style="background: #0f172a; color: #CCFF00; font-size: 0.68rem; font-weight: 900; padding: 3px 9px; border-radius: 999px; white-space: nowrap;">
                                            ${t.planName}
                                        </span>
                                    </div>

                                    <div style="margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 11px; font-size: 0.76rem;">
                                        <div>
                                            <span style="color: #64748b; font-weight: 700; display: block;">Cuota / Alta</span>
                                            <strong style="color: #0f172a;">${t.monthlyFee} €/mes · ${t.setupFee} €</strong>
                                        </div>
                                        <div>
                                            <span style="color: #64748b; font-weight: 700; display: block;">Dominio</span>
                                            <strong style="color: #0284c7; word-break: break-all;">${t.customDomain || t.subdomain}</strong>
                                        </div>
                                    </div>

                                    <div style="margin-top: 10px;">
                                        <div style="display: flex; justify-content: space-between; font-size: 0.73rem; font-weight: 800; margin-bottom: 4px;">
                                            <span style="color: #475569;">Cuota de jugadores</span>
                                            <span style="color: #0f172a;">${t.activePlayersCount} / ${t.maxPlayers} (${pct}%)</span>
                                        </div>
                                        <div style="height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden;">
                                            <div style="width: ${pct}%; height: 100%; background: ${barColor};"></div>
                                        </div>
                                    </div>

                                    <div style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px; font-size: 0.7rem; font-weight: 800;">
                                        <span style="padding: 3px 8px; border-radius: 999px; background: ${donePhases === 4 ? '#dcfce7' : '#e0f2fe'}; color: ${donePhases === 4 ? '#166534' : '#0369a1'};">
                                            Onboarding: ${donePhases}/4 fases
                                        </span>
                                        <span style="padding: 3px 8px; border-radius: 999px; background: ${t.dpaSigned ? '#dcfce7' : '#fef3c7'}; color: ${t.dpaSigned ? '#166534' : '#92400e'};">
                                            RGPD DPA: ${t.dpaSigned ? 'Firmado' : 'Pendiente'}
                                        </span>
                                        <span style="padding: 3px 8px; border-radius: 999px; background: ${t.sepaActive ? '#dcfce7' : '#f1f5f9'}; color: ${t.sepaActive ? '#166534' : '#475569'};">
                                            SEPA: ${t.sepaActive ? 'Activo' : 'Pendiente'}
                                        </span>
                                    </div>
                                </div>

                                <div style="display: flex; flex-wrap: wrap; gap: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1;">
                                    <a href="index.html?tenant=${encodeURIComponent(t.slug)}&demo=1" target="_blank" rel="noopener noreferrer"
                                        style="flex: 1; text-align: center; background: #0f172a; color: #CCFF00; text-decoration: none; padding: 9px 10px; border-radius: 10px; font-size: 0.76rem; font-weight: 900;">
                                        <i class="fas fa-mobile-screen"></i> Abrir Demo Marca Blanca
                                    </a>
                                    <button type="button" onclick="window.AdminSaasTenants.editTenant('${t.slug}')"
                                        style="background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; padding: 9px 12px; border-radius: 10px; font-size: 0.76rem; font-weight: 800; cursor: pointer;">
                                        <i class="fas fa-sliders"></i> Plan / Branding
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        editTenant(slug) {
            this.editingSlug = slug;
            this.activeTab = 'create';
            this.render();
        }

        _renderCreateTab() {
            const plans = this.tenantSvc?.getPlans?.() || [];
            const editing = this.editingSlug ? this.tenants.find(t => t.slug === this.editingSlug) : null;
            const currentPlan = editing?.plan || 'pro';

            return `
                <div style="display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 18px; align-items: start;">
                    <form id="saas-tenant-form" onsubmit="window.AdminSaasTenants.handleSaveTenant(event)"
                        style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 20px; padding: 20px 22px; display: flex; flex-direction: column; gap: 14px;">
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <h3 style="margin: 0; font-family: 'Outfit', sans-serif; font-size: 1.15rem; font-weight: 900;">
                                ${editing ? `Editar Organización: ${editing.name}` : 'Nueva Organización / Demo en 2 Minutos'}
                            </h3>
                            ${editing ? `<button type="button" onclick="window.AdminSaasTenants.setTab('clients')" style="background:#f1f5f9; border:none; border-radius:8px; padding:6px 10px; font-size:0.75rem; font-weight:800; cursor:pointer;">Cancelar edición</button>` : ''}
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                            <div>
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Nombre del Club / Equipo *</label>
                                <input id="st-name" type="text" required value="${editing ? editing.name : ''}" placeholder="Ej: Club Pàdel Maresme"
                                    oninput="window.AdminSaasTenants.syncSlugAndPreview()"
                                    style="width:100%; box-sizing:border-box; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Identificador (slug) *</label>
                                <input id="st-slug" type="text" required ${editing ? 'readonly' : ''} value="${editing ? editing.slug : ''}" placeholder="club-padel-maresme"
                                    oninput="window.AdminSaasTenants.updateCreatePreview()"
                                    style="width:100%; box-sizing:border-box; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700; background:${editing ? '#f1f5f9' : '#fff'};">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Ciudad / Provincia</label>
                                <input id="st-city" type="text" value="${editing ? editing.city : 'Barcelona · Cataluña'}"
                                    style="width:100%; box-sizing:border-box; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Plan SaaS Contratado</label>
                                <select id="st-plan" onchange="window.AdminSaasTenants.onPlanChanged()"
                                    style="width:100%; box-sizing:border-box; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:800;">
                                    ${plans.map(p => `<option value="${p.id}" ${p.id === currentPlan ? 'selected' : ''}>${p.name} (${p.monthlyFee} €/mes · ≤${p.maxPlayers} jug.)</option>`).join('')}
                                </select>
                            </div>
                            <div>
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Dominio propio (PRO / Enterprise)</label>
                                <input id="st-domain" type="text" value="${editing ? editing.customDomain : ''}" placeholder="app.tuclub.com"
                                    style="width:100%; box-sizing:border-box; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Ciclo de Facturación</label>
                                <select id="st-cycle" style="width:100%; box-sizing:border-box; padding:10px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700;">
                                    <option value="monthly" ${editing?.cycle !== 'annual' ? 'selected' : ''}>Mensual (permanencia 6 meses + SEPA)</option>
                                    <option value="annual" ${editing?.cycle === 'annual' ? 'selected' : ''}>Anual (-10% descuento)</option>
                                </select>
                            </div>
                        </div>

                        <div style="display: grid; grid-template-columns: 1fr 1fr 1.6fr; gap: 12px; background: #f8fafc; padding: 12px; border-radius: 14px; border: 1px solid #e2e8f0;">
                            <div>
                                <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:4px;">Color Principal</label>
                                <input id="st-primary" type="color" value="${editing?.branding?.primaryColor || '#CCFF00'}" oninput="window.AdminSaasTenants.updateCreatePreview()"
                                    style="width:100%; height:38px; border:none; border-radius:8px; cursor:pointer;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:4px;">Color Fondo / Cabecera</label>
                                <input id="st-secondary" type="color" value="${editing?.branding?.secondaryColor || '#0F172A'}" oninput="window.AdminSaasTenants.updateCreatePreview()"
                                    style="width:100%; height:38px; border:none; border-radius:8px; cursor:pointer;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.72rem; font-weight:800; margin-bottom:4px;">URL Logo / Escudo</label>
                                <input id="st-logo" type="text" value="${editing?.branding?.logoUrl || 'img/logo_somospadel.png'}" oninput="window.AdminSaasTenants.updateCreatePreview()"
                                    style="width:100%; box-sizing:border-box; padding:9px 10px; border:1.5px solid #cbd5e1; border-radius:8px; font-size:0.8rem;">
                            </div>
                        </div>

                        <div style="display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.78rem; font-weight: 700;">
                            <label><input id="st-dpa" type="checkbox" ${editing?.dpaSigned ? 'checked' : ''}> Contrato SaaS + DPA RGPD firmado</label>
                            <label><input id="st-sepa" type="checkbox" ${editing?.sepaActive ? 'checked' : ''}> Domiciliación SEPA activa</label>
                            <label><input id="st-p2" type="checkbox" ${editing?.onboarding?.phase2Branding ? 'checked' : ''}> Fase 2 Branding</label>
                            <label><input id="st-p3" type="checkbox" ${editing?.onboarding?.phase3Training ? 'checked' : ''}> Fase 3 Formación</label>
                            <label><input id="st-p4" type="checkbox" ${editing?.onboarding?.phase4Launch ? 'checked' : ''}> Fase 4 Lanzamiento</label>
                        </div>

                        <button type="submit"
                            style="background: #0f172a; color: #CCFF00; border: none; padding: 13px 18px; border-radius: 12px; font-weight: 950; font-size: 0.9rem; cursor: pointer;">
                            <i class="fas fa-floppy-disk"></i> ${editing ? 'Guardar Cambios Organización' : 'Crear Organización & Generar Demo Marca Blanca'}
                        </button>
                    </form>

                    <!-- PREVISUALIZACIÓN MÓVIL EN VIVO -->
                    <div style="background: #0f172a; color: #ffffff; border-radius: 24px; padding: 18px; border: 2px solid #334155;">
                        <div style="font-size: 0.72rem; font-weight: 900; letter-spacing: 1px; color: #94a3b8; text-transform: uppercase; margin-bottom: 10px;">
                            Previsualización Móvil White-Label
                        </div>
                        <div id="st-mobile-preview" style="border-radius: 22px; overflow: hidden; border: 3px solid #1e293b; background: #0f172a;">
                            <div id="st-prev-head" style="padding: 16px; display: flex; align-items: center; gap: 10px; border-bottom: 2px solid #CCFF00;">
                                <img id="st-prev-img" src="img/logo_somospadel.png" style="width: 40px; height: 40px; border-radius: 10px; object-fit: contain; background: rgba(255,255,255,0.08); padding: 4px;">
                                <div>
                                    <div id="st-prev-name" style="font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 1rem; color: #fff;">Tu Club App</div>
                                    <div id="st-prev-plan" style="font-size: 0.7rem; font-weight: 800; color: #CCFF00;">PACK 02 · PRO</div>
                                </div>
                            </div>
                            <div style="padding: 14px; background: #f8fafc; color: #0f172a;">
                                <div id="st-prev-btn" style="background: #CCFF00; color: #0f172a; padding: 10px; border-radius: 12px; text-align: center; font-weight: 950; font-size: 0.82rem;">
                                    APUNTARME A LA AMERICANA
                                </div>
                                <div style="margin-top: 10px; font-size: 0.73rem; color: #475569; font-weight: 600; text-align: center;">
                                    URL demo: <code id="st-prev-url">index.html?tenant=club-demo-bcn&amp;demo=1</code>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        syncSlugAndPreview() {
            const nameEl = document.getElementById('st-name');
            const slugEl = document.getElementById('st-slug');
            if (nameEl && slugEl && !slugEl.readOnly) {
                slugEl.value = nameEl.value
                    .toLowerCase()
                    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '');
            }
            this.updateCreatePreview();
        }

        onPlanChanged() {
            this.updateCreatePreview();
        }

        updateCreatePreview() {
            const name = document.getElementById('st-name')?.value || 'Tu Club App';
            const slug = document.getElementById('st-slug')?.value || 'tu-club';
            const planId = document.getElementById('st-plan')?.value || 'pro';
            const primary = document.getElementById('st-primary')?.value || '#CCFF00';
            const secondary = document.getElementById('st-secondary')?.value || '#0F172A';
            const logo = document.getElementById('st-logo')?.value || 'img/logo_somospadel.png';
            const plan = this.tenantSvc?.getPlan?.(planId);

            const head = document.getElementById('st-prev-head');
            const img = document.getElementById('st-prev-img');
            const nameOut = document.getElementById('st-prev-name');
            const planOut = document.getElementById('st-prev-plan');
            const btn = document.getElementById('st-prev-btn');
            const urlOut = document.getElementById('st-prev-url');

            if (head) {
                head.style.background = secondary;
                head.style.borderBottomColor = primary;
            }
            if (img) img.src = logo;
            if (nameOut) nameOut.textContent = name;
            if (planOut) {
                planOut.textContent = plan ? `${plan.name} · ≤${plan.maxPlayers} jug.` : planId;
                planOut.style.color = primary;
            }
            if (btn) btn.style.background = primary;
            if (urlOut) urlOut.textContent = `index.html?tenant=${slug}&demo=1`;
        }

        async handleSaveTenant(e) {
            e.preventDefault();
            const name = document.getElementById('st-name')?.value?.trim();
            const slug = document.getElementById('st-slug')?.value?.trim().toLowerCase();
            const city = document.getElementById('st-city')?.value?.trim() || 'Cataluña';
            const planId = document.getElementById('st-plan')?.value || 'pro';
            const customDomain = document.getElementById('st-domain')?.value?.trim().toLowerCase() || '';
            const cycle = document.getElementById('st-cycle')?.value || 'monthly';
            const primaryColor = document.getElementById('st-primary')?.value || '#CCFF00';
            const secondaryColor = document.getElementById('st-secondary')?.value || '#0F172A';
            const logoUrl = document.getElementById('st-logo')?.value?.trim() || 'img/logo_somospadel.png';
            const dpaSigned = Boolean(document.getElementById('st-dpa')?.checked);
            const sepaActive = Boolean(document.getElementById('st-sepa')?.checked);
            const phase2Branding = Boolean(document.getElementById('st-p2')?.checked);
            const phase3Training = Boolean(document.getElementById('st-p3')?.checked);
            const phase4Launch = Boolean(document.getElementById('st-p4')?.checked);

            if (!name || !slug) return;
            const plan = this.tenantSvc?.getPlan?.(planId);

            const payload = {
                name,
                slug,
                city,
                plan: plan.id,
                maxPlayers: plan.maxPlayers,
                customDomain,
                subdomain: `${slug}.somospadel.tech`,
                status: 'active',
                branding: {
                    appName: name,
                    shortName: name.slice(0, 14),
                    primaryColor,
                    secondaryColor,
                    accentColor: '#00E5FF',
                    logoUrl
                },
                billing: {
                    monthlyFee: plan.monthlyFee,
                    setupFee: plan.setupFee,
                    cycle,
                    commitmentMonths: 6,
                    sepaActive,
                    dpaSigned
                },
                onboarding: {
                    phase1Demo: true,
                    phase2Branding,
                    phase3Training,
                    phase4Launch
                }
            };

            // Guardar en localStorage para demo instantánea incluso offline
            this.tenantSvc?.saveLocalDemoTenant?.(payload);

            // Persistir en Firestore si está disponible
            const db = this._getFirestore();
            if (db) {
                try {
                    await db.collection('organizations').doc(slug).set(payload, { merge: true });
                } catch (err) {
                    console.warn('[AdminSaasTenants] Guardado en modo demo local (Firestore sin permiso o sin red):', err?.message || err);
                }
            }

            this.editingSlug = null;
            await this.loadTenants();
            this.setTab('clients');
        }

        _renderRoiTab() {
            const plans = this.tenantSvc?.getPlans?.() || [];
            return `
                <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 20px; padding: 22px 24px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;">
                        <div>
                            <h3 style="margin: 0 0 4px; font-family: 'Outfit', sans-serif; font-size: 1.2rem; font-weight: 900;">
                                Calculadora Comercial ROI (Reuniones de Venta)
                            </h3>
                            <p style="margin: 0; font-size: 0.82rem; color: #475569;">
                                Demuestra en 30 segundos cómo se financia la App por jugador, por patrocinador o por plazas cubiertas en americanas.
                            </p>
                        </div>
                        <span style="background: #fef3c7; color: #92400e; font-size: 0.72rem; font-weight: 800; padding: 4px 10px; border-radius: 999px; border: 1px solid #fde68a;">
                            Escenario ilustrativo (no es previsión garantizada)
                        </span>
                    </div>

                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-bottom: 18px;">
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Plan SaaS</label>
                            <select id="roi-plan" onchange="window.AdminSaasTenants.recalcRoi()" style="width:100%; padding:10px; border-radius:10px; border:1.5px solid #cbd5e1; font-weight:800;">
                                ${plans.map(p => `<option value="${p.monthlyFee}" ${p.id === 'pro' ? 'selected' : ''}>${p.name} — ${p.monthlyFee} €/mes</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Jugadores activos del equipo/club</label>
                            <input id="roi-players" type="number" min="10" max="2000" value="60" oninput="window.AdminSaasTenants.recalcRoi()" style="width:100%; box-sizing:border-box; padding:10px; border-radius:10px; border:1.5px solid #cbd5e1; font-weight:800;">
                        </div>
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Aporte medio 1 Sponsor local (€/mes)</label>
                            <input id="roi-sponsor" type="number" min="20" max="1000" value="65" oninput="window.AdminSaasTenants.recalcRoi()" style="width:100%; box-sizing:border-box; padding:10px; border-radius:10px; border:1.5px solid #cbd5e1; font-weight:800;">
                        </div>
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:4px;">Margen por jugador en americana (€)</label>
                            <input id="roi-margin" type="number" min="2" max="40" value="8" oninput="window.AdminSaasTenants.recalcRoi()" style="width:100%; box-sizing:border-box; padding:10px; border-radius:10px; border:1.5px solid #cbd5e1; font-weight:800;">
                        </div>
                    </div>

                    <div id="roi-results" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;"></div>
                </div>
            `;
        }

        recalcRoi() {
            const out = document.getElementById('roi-results');
            if (!out) return;
            const fee = Number(document.getElementById('roi-plan')?.value) || 199;
            const players = Math.max(1, Number(document.getElementById('roi-players')?.value) || 60);
            const sponsorFee = Math.max(1, Number(document.getElementById('roi-sponsor')?.value) || 65);
            const marginPerSlot = Math.max(1, Number(document.getElementById('roi-margin')?.value) || 8);

            const perPlayer = (fee / players).toFixed(2);
            const sponsorsNeeded = Math.ceil(fee / sponsorFee);
            const slotsPerMonth = Math.ceil(fee / marginPerSlot);
            const slotsPerWeek = (slotsPerMonth / 4).toFixed(1);
            const annualSave = Math.round(fee * 12 * 0.10);

            out.innerHTML = `
                <div style="background:#f0f9ff; border:1.5px solid #bae6fd; border-radius:14px; padding:14px;">
                    <div style="font-size:0.72rem; font-weight:800; color:#0369a1; text-transform:uppercase;">Coste por jugador / mes</div>
                    <div style="font-family:'Outfit',sans-serif; font-size:1.7rem; font-weight:950; color:#0f172a;">${perPlayer} €</div>
                    <div style="font-size:0.75rem; color:#334155;">En base a ${players} jugadores</div>
                </div>
                <div style="background:#f7fee7; border:1.5px solid #bef264; border-radius:14px; padding:14px;">
                    <div style="font-size:0.72rem; font-weight:800; color:#3f6212; text-transform:uppercase;">Patrocinadores para coste 0 €</div>
                    <div style="font-family:'Outfit',sans-serif; font-size:1.7rem; font-weight:950; color:#1a2e05;">${sponsorsNeeded} sponsors</div>
                    <div style="font-size:0.75rem; color:#365314;">A ${sponsorFee} €/mes cada negocio local</div>
                </div>
                <div style="background:#fdf2f8; border:1.5px solid #fbcfe8; border-radius:14px; padding:14px;">
                    <div style="font-size:0.72rem; font-weight:800; color:#9d174d; text-transform:uppercase;">Plazas de americana semanales</div>
                    <div style="font-family:'Outfit',sans-serif; font-size:1.7rem; font-weight:950; color:#831843;">~${slotsPerWeek} plazas/sem</div>
                    <div style="font-size:0.75rem; color:#831843;">${slotsPerMonth} inscripciones extra al mes (${marginPerSlot} € margen/u.)</div>
                </div>
                <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:14px; padding:14px;">
                    <div style="font-size:0.72rem; font-weight:800; color:#475569; text-transform:uppercase;">Ahorro pago anual (-10%)</div>
                    <div style="font-family:'Outfit',sans-serif; font-size:1.7rem; font-weight:950; color:#0f172a;">${annualSave} €/año</div>
                    <div style="font-size:0.75rem; color:#475569;">Equivalente a >1 mes gratis</div>
                </div>
            `;
        }
    }

    root.AdminSaasTenants = new AdminSaasTenantsController();
})(typeof window !== 'undefined' ? window : globalThis);
