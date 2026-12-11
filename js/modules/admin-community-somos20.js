/**
 * admin-community-somos20.js
 * Interfaz PRO (PC + Móvil) de "Community Somos 2.0" — Empresa Autónoma IA del Grupo SomosPadel Barcelona.
 * Exclusivo para Super Admin.
 */
(function () {
    'use strict';

    window.AdminViews = window.AdminViews || {};

    const uiState = {
        activeTab: 'command', // 'command' | 'org' | 'content' | 'approved' | 'brand'
        contentFilter: 'all', // 'all' | 'instagram' | 'marca_personal' | 'app_push' | 'ventas'
        statusFilter: 'all', // 'all' | 'draft' | 'approved' | 'published'
        missionInput: '',
        geminiKeyMasked: '',
        unsubscribe: null
    };

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showToast(msg, type = 'success') {
        const prev = document.getElementById('c20-toast');
        if (prev) prev.remove();
        const t = document.createElement('div');
        t.id = 'c20-toast';
        const bg = type === 'error' ? '#dc2626' : (type === 'info' ? '#0284c7' : '#0f172a');
        t.style.cssText = `
            position:fixed; top:20px; right:20px; z-index:999999;
            background:${bg}; color:#ffffff !important; border:2px solid #ccff00;
            padding:12px 18px; border-radius:13px; font-weight:800; font-size:0.84rem;
            box-shadow:0 14px 30px rgba(15,23,42,0.35); display:flex; align-items:center; gap:9px;
            font-family:Inter, sans-serif; max-width:90vw;
        `;
        t.innerHTML = `<i class="fas ${type === 'error' ? 'fa-circle-exclamation' : 'fa-bolt'}" style="color:#ccff00 !important;"></i><span>${esc(msg)}</span>`;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 3200);
    }

    function injectStyles() {
        const prev = document.getElementById('c20-styles');
        if (prev) prev.remove();
        const style = document.createElement('style');
        style.id = 'c20-styles';
        style.textContent = `
            .c20-root {
                display: flex;
                flex-direction: column;
                gap: 1.15rem;
                padding-bottom: 4rem;
            }
            .c20-hero {
                background: radial-gradient(circle at top right, rgba(204, 255, 0, 0.18), transparent 45%),
                            linear-gradient(135deg, #090d16 0%, #111827 55%, #1e293b 100%) !important;
                border: 1.5px solid rgba(204, 255, 0, 0.35);
                border-radius: 22px;
                padding: 1.5rem 1.75rem;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 1.25rem;
                box-shadow: 0 18px 40px rgba(15, 23, 42, 0.22);
            }
            .c20-hero, .c20-hero * { color: #ffffff !important; }
            .c20-pill-neon {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: rgba(204, 255, 0, 0.16);
                border: 1px solid rgba(204, 255, 0, 0.5);
                color: #ccff00 !important;
                padding: 4px 11px;
                border-radius: 999px;
                font-size: 0.68rem;
                font-weight: 900;
                letter-spacing: 0.9px;
                text-transform: uppercase;
            }
            .c20-pill-neon * { color: #ccff00 !important; }
            .c20-btn-neon {
                background: linear-gradient(135deg, #ccff00 0%, #a3e635 100%);
                color: #0f172a !important;
                border: none;
                border-radius: 13px;
                padding: 12px 20px;
                font-weight: 900;
                font-size: 0.85rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                box-shadow: 0 8px 22px rgba(204, 255, 0, 0.28);
                transition: transform 0.14s ease, box-shadow 0.14s ease;
            }
            .c20-btn-neon * { color: #0f172a !important; }
            .c20-btn-neon:hover { transform: translateY(-1px); box-shadow: 0 12px 26px rgba(204, 255, 0, 0.4); }
            .c20-btn-neon:disabled { opacity: 0.6; cursor: wait; }

            .c20-tabs {
                display: flex;
                gap: 6px;
                background: #e2e8f0;
                padding: 5px;
                border-radius: 15px;
                overflow-x: auto;
                scrollbar-width: none;
            }
            .c20-tabs::-webkit-scrollbar { display: none; }
            .c20-tab {
                border: none;
                background: transparent;
                padding: 10px 16px;
                border-radius: 11px;
                font-weight: 800;
                font-size: 0.82rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                color: #475569 !important;
                white-space: nowrap;
                flex-shrink: 0;
                transition: all 0.15s ease;
            }
            .c20-tab.active {
                background: #0f172a;
                color: #ccff00 !important;
                box-shadow: 0 4px 12px rgba(15, 23, 42, 0.22);
            }
            .c20-tab.active * { color: #ccff00 !important; }

            .c20-card {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 18px;
                padding: 1.25rem;
                box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04);
            }
            .c20-kpi-row {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
                gap: 0.85rem;
            }
            .c20-kpi {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 16px;
                padding: 0.95rem 1.1rem;
                display: flex;
                align-items: center;
                gap: 11px;
            }
            .c20-kpi-icon {
                width: 42px;
                height: 42px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.1rem;
                flex-shrink: 0;
            }

            /* Organigrama Jerárquico */
            .c20-org-tier {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 0;
            }
            .c20-org-connector {
                width: 3px;
                height: 24px;
                background: linear-gradient(180deg, #0f172a, #94a3b8);
                border-radius: 99px;
            }
            .c20-exec-card {
                width: 100%;
                max-width: 680px;
                background: #ffffff;
                border-radius: 18px;
                padding: 1.1rem 1.35rem;
                border: 2px solid #e2e8f0;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
            }
            .c20-depts-grid {
                width: 100%;
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 1rem;
                margin-top: 6px;
            }
            @media (max-width: 1050px) {
                .c20-depts-grid { grid-template-columns: 1fr; }
            }
            .c20-dept-card {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 18px;
                overflow: hidden;
                box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04);
            }
            .c20-dept-header {
                padding: 13px 16px;
                border-bottom: 1px solid #e2e8f0;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .c20-agent-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 11px 14px;
                border-bottom: 1px solid #f1f5f9;
            }
            .c20-agent-row:last-child { border-bottom: none; }

            /* Centro de mando */
            .c20-command-grid {
                display: grid;
                grid-template-columns: 1.25fr 1fr;
                gap: 1.15rem;
                align-items: start;
            }
            @media (max-width: 1024px) {
                .c20-command-grid { grid-template-columns: 1fr; }
            }
            .c20-console {
                background: #0b1120 !important;
                border-radius: 16px;
                padding: 1rem;
                border: 1px solid #1e293b;
                max-height: 410px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 8px;
                font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            }
            .c20-console, .c20-console * { color: #e2e8f0 !important; }
            .c20-log-item {
                background: rgba(255, 255, 255, 0.04);
                border-left: 3px solid #38bdf8;
                border-radius: 8px;
                padding: 8px 10px;
                font-size: 0.76rem;
                line-height: 1.4;
            }
            .c20-log-item.ceo { border-left-color: #f59e0b; }
            .c20-log-item.coord { border-left-color: #38bdf8; }
            .c20-log-item.success { border-left-color: #22c55e; }
            .c20-log-item.work { border-left-color: #a855f7; }

            /* Fábrica de contenido */
            .c20-content-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
                gap: 1rem;
            }
            .c20-content-card {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 18px;
                padding: 1.15rem;
                display: flex;
                flex-direction: column;
                gap: 10px;
                box-shadow: 0 5px 16px rgba(15, 23, 42, 0.04);
            }
            .c20-content-body {
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 11px 13px;
                font-size: 0.8rem;
                line-height: 1.52;
                white-space: pre-wrap;
                color: #1e293b !important;
                max-height: 260px;
                overflow-y: auto;
            }
            .c20-chip {
                border: 1.5px solid #cbd5e1;
                background: #ffffff;
                border-radius: 999px;
                padding: 6px 13px;
                font-size: 0.76rem;
                font-weight: 800;
                cursor: pointer;
                color: #334155 !important;
                white-space: nowrap;
            }
            .c20-chip.active {
                background: #0f172a;
                border-color: #0f172a;
                color: #ccff00 !important;
            }
            .c20-status-badge {
                font-size: 0.65rem;
                font-weight: 900;
                padding: 3px 8px;
                border-radius: 999px;
                text-transform: uppercase;
            }
            .c20-btn-mini {
                border: 1.5px solid #cbd5e1;
                background: #ffffff;
                border-radius: 9px;
                padding: 6px 10px;
                font-size: 0.74rem;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                color: #0f172a !important;
            }
            .c20-btn-mini:hover { background: #f1f5f9; border-color: #94a3b8; }

            @media (max-width: 768px) {
                .c20-hero { padding: 1.1rem; border-radius: 16px; }
                .c20-hero h2 { font-size: 1.18rem !important; }
                .c20-btn-neon { width: 100%; justify-content: center; }
                .c20-content-grid { grid-template-columns: 1fr; }
            }
        `;
        document.head.appendChild(style);
    }

    function statusBadgeHtml(status) {
        if (status === 'working') {
            return '<span class="c20-status-badge" style="background:#fef3c7; color:#b45309 !important; border:1px solid #f59e0b;">⚡ TRABAJANDO</span>';
        }
        if (status === 'done') {
            return '<span class="c20-status-badge" style="background:#dcfce7; color:#15803d !important; border:1px solid #86efac;">✓ LISTO</span>';
        }
        return '<span class="c20-status-badge" style="background:#f1f5f9; color:#64748b !important; border:1px solid #e2e8f0;">EN ESPERA</span>';
    }

    function renderCommandTab(engine) {
        const pulse = engine.livePulse;
        const quickMissions = [
            { label: '🏆 Llenar próximas americanas', prompt: 'Detectar nuestras próximas americanas con plazas libres en Barcelona y crear campaña completa (Reel + Story + WhatsApp + Push App) para llenarlas al 100%.' },
            { label: '🌟 Marca Personal Fundador', prompt: 'Reforzar mi marca personal como fundador de SomosPadel Barcelona: guion de autoridad a cámara, post cercano y narrativa de comunidad VIP.' },
            { label: '📱 Pack Instagram @somospadelbarcelona', prompt: 'Crear pack viral semanal para @somospadelbarcelona: Reel con gancho potente, secuencia de 4 Stories interactivas y copy de conversión hacia la App.' },
            { label: '🛍️ Tienda & Patrocinadores BCN', prompt: 'Impulsar ventas de la Tienda SomosPadel y preparar propuesta atractiva para nuevos patrocinadores y clubs en Barcelona.' }
        ];

        return `
            <div class="c20-command-grid">
                <!-- Izquierda: Consola de Directrices al Jefazo -->
                <div style="display:flex; flex-direction:column; gap:1rem;">
                    <div class="c20-card">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">
                            <div>
                                <h3 style="margin:0; font-size:1rem; font-weight:900; color:#0f172a !important;">👑 Dar Orden al Jefazo (NEXUS)</h3>
                                <div style="font-size:0.78rem; color:#64748b !important; margin-top:2px;">
                                    NEXUS marca la estrategia, ORION la reparte y los departamentos producen los entregables automáticamente.
                                </div>
                            </div>
                        </div>

                        <textarea id="c20-mission-input" rows="3"
                            oninput="window.Community20UI.setMissionInput(this.value)"
                            placeholder="Ej: Quiero lanzar un Reel potente para @somospadelbarcelona, reforzar mi marca personal y llenar la americana del sábado..."
                            style="width:100%; padding:11px 13px; border:1.5px solid #cbd5e1; border-radius:12px; font-size:0.85rem; font-weight:600; font-family:Inter, sans-serif; resize:vertical;">${esc(uiState.missionInput)}</textarea>

                        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">
                            ${quickMissions.map((m, idx) => `
                                <button type="button" class="c20-btn-mini" onclick="window.Community20UI.useQuickMission(${idx})">
                                    ${m.label}
                                </button>
                            `).join('')}
                        </div>

                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-top:14px; padding-top:12px; border-top:1px solid #f1f5f9;">
                            <div style="font-size:0.75rem; font-weight:700; color:#475569 !important;">
                                ${engine.isRunning
                                    ? `<span style="color:#0284c7 !important; font-weight:900;">⚡ ${esc(engine.activeStepLabel)}</span>`
                                    : `Modo piloto automático: <strong>${esc((engine.brandDNA.autopilotMode || 'daily').toUpperCase())}</strong>`}
                            </div>
                            <button type="button" class="c20-btn-neon" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.launchMission()">
                                <i class="fas ${engine.isRunning ? 'fa-spinner fa-spin' : 'fa-rocket'}"></i>
                                ${engine.isRunning ? 'AGENTES TRABAJANDO...' : 'LANZAR MISIÓN EN CASCADA'}
                            </button>
                        </div>
                    </div>

                    <!-- Pulso Real de Firestore detectado por el Coordinador -->
                    <div class="c20-card">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                            <h3 style="margin:0; font-size:0.95rem; font-weight:900; color:#0f172a !important;">📡 Pulso Real de la App (Detectado por ORION)</h3>
                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.refreshPulse()">
                                <i class="fas fa-sync-alt"></i> Actualizar
                            </button>
                        </div>
                        ${!pulse ? `
                            <div style="font-size:0.8rem; color:#64748b !important;">Leyendo estado de la App...</div>
                        ` : `
                            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:8px; margin-bottom:10px;">
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:11px; padding:10px;">
                                    <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">JUGADORES APP</div>
                                    <div style="font-size:1.2rem; font-weight:900; color:#0f172a !important;">${pulse.totalPlayers}</div>
                                </div>
                                <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:11px; padding:10px;">
                                    <div style="font-size:0.68rem; font-weight:800; color:#0369a1 !important;">AMERICANAS ABIERTAS</div>
                                    <div style="font-size:1.2rem; font-weight:900; color:#0284c7 !important;">${pulse.openAmericanas.length}</div>
                                </div>
                                <div style="background:#fef3c7; border:1px solid #fde68a; border-radius:11px; padding:10px;">
                                    <div style="font-size:0.68rem; font-weight:800; color:#b45309 !important;">CON PLAZAS LIBRES</div>
                                    <div style="font-size:1.2rem; font-weight:900; color:#b45309 !important;">${pulse.lowFillEvents.length}</div>
                                </div>
                            </div>
                            ${pulse.lowFillEvents.length > 0 ? `
                                <div style="display:flex; flex-direction:column; gap:6px;">
                                    ${pulse.lowFillEvents.slice(0, 4).map(ev => `
                                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#fffbeb; border:1px solid #fde68a; border-radius:10px; font-size:0.78rem;">
                                            <div style="min-width:0;">
                                                <strong style="color:#0f172a !important;">${esc(ev.kind)}: ${esc(ev.name)}</strong>
                                                <div style="font-size:0.7rem; color:#64748b !important;">${esc(ev.club)} · ${esc(ev.date)} ${esc(ev.time)}</div>
                                            </div>
                                            <span style="background:#f59e0b; color:#0f172a !important; font-weight:900; font-size:0.7rem; padding:3px 8px; border-radius:999px; white-space:nowrap;">
                                                ${ev.free} libres
                                            </span>
                                        </div>
                                    `).join('')}
                                </div>
                            ` : `
                                <div style="font-size:0.78rem; color:#15803d !important; font-weight:700;">✅ Sin alertas de plazas vacías ahora mismo.</div>
                            `}
                        `}
                    </div>
                </div>

                <!-- Derecha: Consola en vivo de la Jerarquía IA -->
                <div class="c20-card" style="padding:1rem;">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                        <h3 style="margin:0; font-size:0.95rem; font-weight:900; color:#0f172a !important;">🖥️ Actividad en Vivo de la Empresa</h3>
                        <span style="font-size:0.7rem; font-weight:800; color:#64748b !important;">${engine.logs.length} eventos</span>
                    </div>
                    <div class="c20-console">
                        ${engine.logs.length === 0 ? `
                            <div style="opacity:0.7; font-size:0.78rem; padding:1rem; text-align:center;">
                                Pulsa <strong>LANZAR MISIÓN EN CASCADA</strong> para ver a NEXUS (CEO), ORION (Coordinador) y los departamentos trabajar en tiempo real.
                            </div>
                        ` : engine.logs.slice(0, 25).map(log => {
                            const time = new Date(log.ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                            return `
                                <div class="c20-log-item ${esc(log.level)}">
                                    <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:2px;">
                                        <strong style="color:#ccff00 !important;">${esc(log.agentName)}</strong>
                                        <span style="opacity:0.6; font-size:0.68rem;">${time}</span>
                                    </div>
                                    <div>${esc(log.message)}</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    function renderOrgTab(engine) {
        const org = window.COMMUNITY_20_ORG;
        const ceoState = engine.agentStates[org.ceo.id] || { enabled: true, status: 'idle', tasksDone: 0 };
        const coordState = engine.agentStates[org.coordinator.id] || { enabled: true, status: 'idle', tasksDone: 0 };

        return `
            <div class="c20-org-tier">
                <!-- NIVEL 1: EL JEFAZO (CEO) -->
                <div class="c20-exec-card" style="border-color:#f59e0b; background:linear-gradient(135deg, #fffbeb 0%, #ffffff 70%);">
                    <div style="display:flex; align-items:center; gap:13px; flex:1; min-width:220px;">
                        <div style="width:54px; height:54px; border-radius:16px; background:#0f172a; display:flex; align-items:center; justify-content:center; font-size:1.7rem; flex-shrink:0; border:2px solid #f59e0b;">
                            ${org.ceo.avatar}
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <span style="font-size:0.65rem; font-weight:900; padding:2px 8px; border-radius:999px; background:#f59e0b; color:#0f172a !important;">NIVEL 1 · EL JEFAZO</span>
                                ${statusBadgeHtml(ceoState.status)}
                            </div>
                            <div style="font-weight:900; font-size:1.08rem; color:#0f172a !important; margin-top:3px;">${org.ceo.name} · ${org.ceo.role}</div>
                            <div style="font-size:0.76rem; color:#475569 !important; margin-top:2px;">${esc(org.ceo.mission)}</div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">DIRECTRICES</div>
                        <div style="font-size:1.2rem; font-weight:900; color:#0f172a !important;">${ceoState.tasksDone || 0}</div>
                    </div>
                </div>

                <div class="c20-org-connector"></div>

                <!-- NIVEL 2: EL COORDINADOR -->
                <div class="c20-exec-card" style="border-color:#0284c7; background:linear-gradient(135deg, #f0f9ff 0%, #ffffff 70%);">
                    <div style="display:flex; align-items:center; gap:13px; flex:1; min-width:220px;">
                        <div style="width:50px; height:50px; border-radius:15px; background:#0284c7; display:flex; align-items:center; justify-content:center; font-size:1.5rem; flex-shrink:0;">
                            ${org.coordinator.avatar}
                        </div>
                        <div>
                            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <span style="font-size:0.65rem; font-weight:900; padding:2px 8px; border-radius:999px; background:#0284c7; color:#ffffff !important;">NIVEL 2 · COORDINADOR</span>
                                ${statusBadgeHtml(coordState.status)}
                            </div>
                            <div style="font-weight:900; font-size:1.02rem; color:#0f172a !important; margin-top:3px;">${org.coordinator.name} · ${org.coordinator.role}</div>
                            <div style="font-size:0.76rem; color:#475569 !important; margin-top:2px;">${esc(org.coordinator.mission)}</div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">ORQUESTACIONES</div>
                        <div style="font-size:1.2rem; font-weight:900; color:#0284c7 !important;">${coordState.tasksDone || 0}</div>
                    </div>
                </div>

                <div class="c20-org-connector"></div>

                <!-- NIVEL 3: 4 DEPARTAMENTOS Y 10 AGENTES TRABAJADORES -->
                <div class="c20-depts-grid">
                    ${org.departments.map(dept => `
                        <div class="c20-dept-card" style="border-top:4px solid ${dept.color};">
                            <div class="c20-dept-header" style="background:linear-gradient(135deg, ${dept.color}12 0%, #ffffff 70%);">
                                <div style="display:flex; align-items:center; gap:10px;">
                                    <span style="width:38px; height:38px; border-radius:11px; background:${dept.color}1f; color:${dept.color} !important; display:flex; align-items:center; justify-content:center; font-size:1.05rem;">
                                        <i class="${dept.icon}" style="color:${dept.color} !important;"></i>
                                    </span>
                                    <div>
                                        <div style="font-weight:900; font-size:0.9rem; color:#0f172a !important;">${esc(dept.name)}</div>
                                        <div style="font-size:0.72rem; color:#64748b !important;">${esc(dept.description)}</div>
                                    </div>
                                </div>
                            </div>
                            <div>
                                ${dept.agents.map(ag => {
                                    const st = engine.agentStates[ag.id] || { enabled: true, status: 'idle', tasksDone: 0 };
                                    return `
                                        <div class="c20-agent-row" style="${st.enabled ? '' : 'opacity:0.55;'}">
                                            <div style="display:flex; align-items:flex-start; gap:10px; min-width:0;">
                                                <span style="font-size:1.35rem; line-height:1;">${ag.avatar}</span>
                                                <div style="min-width:0;">
                                                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                                        <strong style="font-size:0.84rem; color:#0f172a !important;">${esc(ag.name)}</strong>
                                                        <span style="font-size:0.72rem; color:#475569 !important; font-weight:700;">· ${esc(ag.role)}</span>
                                                        ${statusBadgeHtml(st.status)}
                                                    </div>
                                                    <div style="font-size:0.72rem; color:#64748b !important; margin-top:2px;">${esc(ag.specialty)}</div>
                                                </div>
                                            </div>
                                            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                                                <button type="button" class="c20-btn-mini" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.runSingleAgent('${ag.id}')" title="Ejecutar este agente ahora">
                                                    <i class="fas fa-bolt" style="color:${dept.color} !important;"></i>
                                                </button>
                                                <label class="rbac-switch" style="width:42px; height:24px;" title="Activar o pausar agente">
                                                    <input type="checkbox" ${st.enabled ? 'checked' : ''} onchange="window.Community20UI.toggleAgent('${ag.id}', this.checked)">
                                                    <span class="rbac-slider"></span>
                                                </label>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function renderContentCard(it, isApprovedView = false) {
        const statusColors = {
            draft: { bg: '#fef3c7', fg: '#b45309', label: 'BORRADOR' },
            approved: { bg: '#dcfce7', fg: '#15803d', label: 'APROBADO' },
            published: { bg: '#dbeafe', fg: '#1d4ed8', label: 'PUBLICADO' }
        };
        const st = statusColors[it.status] || statusColors.draft;
        const borderStyle = it.status === 'approved'
            ? 'border-color:#86efac; box-shadow:0 6px 20px rgba(22,163,74,0.08);'
            : (it.status === 'published' ? 'border-color:#93c5fd;' : '');

        return `
            <div class="c20-content-card" style="${borderStyle}">
                <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                    <div>
                        <div style="font-weight:900; font-size:0.92rem; color:#0f172a !important;">${esc(it.title)}</div>
                        <div style="font-size:0.72rem; color:#64748b !important; margin-top:2px;">
                            ${esc(it.agentName)} · ${esc(it.format || 'Contenido')} · ${esc(it.engineUsed || 'Somos 2.0')}
                        </div>
                    </div>
                    <span class="c20-status-badge" style="background:${st.bg}; color:${st.fg} !important;">${st.label}</span>
                </div>
                <div class="c20-content-body">${esc(it.body)}</div>
                <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:auto;">
                    <button type="button" class="c20-btn-mini" onclick="window.Community20UI.copyContent('${it.id}')">
                        <i class="fas fa-copy"></i> Copiar
                    </button>
                    ${it.status === 'draft' ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#86efac; background:#f0fdf4; color:#15803d !important;" onclick="window.Community20UI.approveContent('${it.id}')">
                            <i class="fas fa-check"></i> Aprobar
                        </button>
                    ` : ''}
                    ${(isApprovedView || it.status === 'approved') ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#fbcfe8; background:#fdf2f8; color:#be185d !important;" onclick="window.Community20UI.shareInstagram('${it.id}')" title="Copia el texto y abre Instagram">
                            <i class="fab fa-instagram"></i> Instagram
                        </button>
                        <button type="button" class="c20-btn-mini" style="border-color:#86efac; background:#ecfdf5; color:#047857 !important;" onclick="window.Community20UI.shareWhatsApp('${it.id}')" title="Enviar por WhatsApp">
                            <i class="fab fa-whatsapp"></i> WhatsApp
                        </button>
                    ` : ''}
                    <button type="button" class="c20-btn-mini" style="border-color:#93c5fd; background:#eff6ff; color:#1d4ed8 !important;" onclick="window.Community20UI.publishBroadcast('${it.id}')" title="Enviar a la campana de notificaciones 🔔 de todos los jugadores en la App">
                        <i class="fas fa-bell"></i> ${it.status === 'published' ? 'Re-enviar Campana' : 'Campana App'}
                    </button>
                    <button type="button" class="c20-btn-mini" style="border-color:#c4b5fd; background:#f5f3ff; color:#6d28d9 !important;" onclick="window.Community20UI.publishBlog('${it.id}')" title="Publicar como noticia destacada en la portada de la App (index.html)">
                        <i class="fas fa-newspaper"></i> ${it.publishedBlogId ? 'Actualizar en Portada' : 'Portada / Blog App'}
                    </button>
                    ${it.publishedBlogId ? `
                        <a href="index.html?article=${encodeURIComponent(it.publishedBlogId)}" target="_blank" class="c20-btn-mini" style="text-decoration:none; background:#10b981; border-color:#10b981; color:#ffffff !important;">
                            <i class="fas fa-eye" style="color:#ffffff !important;"></i> Ver en la App ↗
                        </a>
                    ` : ''}
                    ${it.status === 'approved' ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#0f172a; background:#0f172a; color:#ccff00 !important;" onclick="window.Community20UI.markPublished('${it.id}')" title="Marcar como ya subido/publicado">
                            <i class="fas fa-check-double" style="color:#ccff00 !important;"></i> Ya publicado
                        </button>
                    ` : ''}
                    ${it.status !== 'draft' ? `
                        <button type="button" class="c20-btn-mini" onclick="window.Community20UI.backToDraft('${it.id}')" title="Devolver a borrador">
                            <i class="fas fa-rotate-left"></i>
                        </button>
                    ` : ''}
                    <button type="button" class="c20-btn-mini" style="margin-left:auto; color:#dc2626 !important; border-color:#fecaca;" onclick="window.Community20UI.deleteContent('${it.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderContentTab(engine) {
        const items = engine.contentItems.filter(it => {
            if (uiState.contentFilter !== 'all' && it.channel !== uiState.contentFilter) return false;
            if (uiState.statusFilter !== 'all' && it.status !== uiState.statusFilter) return false;
            return true;
        });
        const filters = [
            { id: 'all', label: `Todos (${engine.contentItems.length})` },
            { id: 'instagram', label: '📱 Instagram' },
            { id: 'marca_personal', label: '✨ Marca Personal' },
            { id: 'app_push', label: '📣 App / Push' },
            { id: 'ventas', label: '⚡ Ventas & Pistas' }
        ];
        const statusFilters = [
            { id: 'all', label: 'Todos los estados' },
            { id: 'draft', label: '📝 Borradores' },
            { id: 'approved', label: '✅ Aprobados' },
            { id: 'published', label: '🚀 Publicados' }
        ];

        return `
            <div style="display:flex; flex-direction:column; gap:1rem;">
                <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${filters.map(f => `
                            <button type="button" class="c20-chip ${uiState.contentFilter === f.id ? 'active' : ''}" onclick="window.Community20UI.setContentFilter('${f.id}')">
                                ${f.label}
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" class="c20-btn-neon" style="padding:8px 14px; font-size:0.78rem;" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.launchMission()">
                        <i class="fas fa-wand-magic-sparkles"></i> Generar nuevo pack
                    </button>
                </div>

                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                    ${statusFilters.map(sf => `
                        <button type="button" class="c20-btn-mini"
                            style="${uiState.statusFilter === sf.id ? 'background:#0f172a; color:#ccff00 !important; border-color:#0f172a;' : ''}"
                            onclick="window.Community20UI.setStatusFilter('${sf.id}')">
                            ${sf.label}
                        </button>
                    `).join('')}
                </div>

                ${items.length === 0 ? `
                    <div class="c20-card" style="text-align:center; padding:3rem 1.5rem;">
                        <div style="font-size:2.2rem; margin-bottom:8px;">🎬</div>
                        <h3 style="margin:0 0 6px; font-weight:900; color:#0f172a !important;">Sin piezas en este filtro</h3>
                        <p style="margin:0; font-size:0.84rem; color:#64748b !important;">
                            Cambia el filtro o pulsa <strong>Generar nuevo pack</strong> para que los agentes produzcan nuevas piezas.
                        </p>
                    </div>
                ` : `
                    <div class="c20-content-grid">
                        ${items.map(it => renderContentCard(it, false)).join('')}
                    </div>
                `}
            </div>
        `;
    }

    function renderApprovedTab(engine) {
        const approved = engine.contentItems.filter(i => i.status === 'approved');
        const published = engine.contentItems.filter(i => i.status === 'published');

        return `
            <div style="display:flex; flex-direction:column; gap:1.25rem;">
                <!-- Bloque 1: Aprobados listos para lanzar -->
                <div class="c20-card" style="border-top:4px solid #10b981;">
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:1rem;">
                        <div>
                            <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#0f172a !important;">✅ Aprobados · Listos para Publicar (${approved.length})</h3>
                            <div style="font-size:0.78rem; color:#64748b !important; margin-top:2px;">
                                Pulsa <strong>Portada / Blog App</strong> para que salga destacado en el inicio de la App, o <strong>Campana App</strong> para enviarlo a la 🔔 de todos los jugadores.
                            </div>
                        </div>
                        <a href="index.html" target="_blank" class="c20-btn-mini" style="text-decoration:none; background:#0f172a; color:#ccff00 !important; border-color:#0f172a;">
                            <i class="fas fa-arrow-up-right-from-square" style="color:#ccff00 !important;"></i> Abrir App (ver resultado)
                        </a>
                    </div>

                    ${approved.length === 0 ? `
                        <div style="text-align:center; padding:2rem 1rem; background:#f8fafc; border-radius:14px; border:1.5px dashed #cbd5e1; color:#64748b !important; font-size:0.84rem;">
                            Aún no tienes piezas pendientes en Aprobados. Ve a <strong>Fábrica de Contenido</strong> y pulsa <strong>✓ Aprobar</strong> en las que te gusten.
                        </div>
                    ` : `
                        <div class="c20-content-grid">
                            ${approved.map(it => renderContentCard(it, true)).join('')}
                        </div>
                    `}
                </div>

                <!-- Bloque 2: Historial de Publicados -->
                <div class="c20-card" style="border-top:4px solid #3b82f6;">
                    <h3 style="margin:0 0 0.85rem; font-size:1rem; font-weight:900; color:#0f172a !important;">🚀 Historial de Publicados (${published.length})</h3>
                    ${published.length === 0 ? `
                        <div style="font-size:0.82rem; color:#64748b !important;">
                            Cuando publiques una pieza en la App o la marques como <strong>Ya publicado</strong>, quedará guardada aquí como historial de tu marca.
                        </div>
                    ` : `
                        <div class="c20-content-grid">
                            ${published.map(it => renderContentCard(it, false)).join('')}
                        </div>
                    `}
                </div>
            </div>
        `;
    }

    function renderBrandTab(engine) {
        const dna = engine.brandDNA;
        return `
            <form id="c20-brand-form" onsubmit="window.Community20UI.saveBrandForm(event)" class="c20-card" style="display:flex; flex-direction:column; gap:1rem; max-width:860px;">
                <div>
                    <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#0f172a !important;">🌟 ADN de Marca Personal & ${esc(dna.instagramHandle)}</h3>
                    <p style="margin:3px 0 0; font-size:0.8rem; color:#64748b !important;">
                        Todos los agentes de Community Somos 2.0 usan esta identidad para escribir con tu voz, tus objetivos y el estilo real de SomosPadel Barcelona.
                    </p>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
                    <div>
                        <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">INSTAGRAM PRINCIPAL</label>
                        <input type="text" name="instagramHandle" value="${esc(dna.instagramHandle)}" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700;">
                    </div>
                    <div>
                        <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">NOMBRE MARCA PERSONAL (FUNDADOR)</label>
                        <input type="text" name="founderName" value="${esc(dna.founderName)}" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700;">
                    </div>
                    <div>
                        <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">PILOTO AUTOMÁTICO</label>
                        <select name="autopilotMode" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700; background:#fff;">
                            <option value="daily" ${dna.autopilotMode === 'daily' ? 'selected' : ''}>⚡ Diario (Recomendado)</option>
                            <option value="weekly" ${dna.autopilotMode === 'weekly' ? 'selected' : ''}>📅 Semanal</option>
                            <option value="manual" ${dna.autopilotMode === 'manual' ? 'selected' : ''}>🎛️ Solo bajo orden manual</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">TONO DE VOZ & PERSONALIDAD</label>
                    <textarea name="tone" rows="2" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600; font-family:Inter, sans-serif;">${esc(dna.tone)}</textarea>
                </div>

                <div>
                    <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">CTA PRINCIPAL (LLAMADA A LA ACCIÓN)</label>
                    <input type="text" name="ctaMain" value="${esc(dna.ctaMain)}" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600;">
                </div>

                <div>
                    <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">HASHTAGS BASE BARCELONA</label>
                    <input type="text" name="hashtags" value="${esc(dna.hashtags)}" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600;">
                </div>

                <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:14px; padding:12px 14px;">
                    <label style="display:block; font-size:0.72rem; font-weight:900; color:#0f172a !important; margin-bottom:4px;">
                        🤖 GEMINI API KEY (OPCIONAL · POTENCIA IA GENERATIVA EN VIVO)
                    </label>
                    <input type="password" name="geminiApiKey" value="${esc(uiState.geminiKeyMasked)}" placeholder="AIzaSy... (si la dejas vacía se usa el Motor Inteligente Somos 2.0)" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600; background:#ffffff;">
                    <div style="font-size:0.72rem; color:#64748b !important; margin-top:5px;">
                        ${uiState.geminiKeyMasked ? '✅ API Key de Gemini detectada y activa para todos los agentes.' : 'ℹ️ Sin API Key externa: los agentes funcionan igualmente con el Motor Nativo Somos 2.0 + datos reales de Firestore.'}
                    </div>
                </div>

                <div style="display:flex; justify-content:flex-end;">
                    <button type="submit" class="c20-btn-neon">
                        <i class="fas fa-floppy-disk"></i> GUARDAR ADN & CONFIGURACIÓN
                    </button>
                </div>
            </form>
        `;
    }

    function renderView() {
        const content = document.getElementById('content-area');
        if (!content) return;

        // 🔒 BLINDAJE EXCLUSIVO SUPER ADMIN
        if (!window.AdminPermissions || !window.AdminPermissions.isRealSuperAdmin() || window.AdminPermissions.isSimulating()) {
            window.AdminPermissions && window.AdminPermissions.renderNoAccessState('community_somos_20');
            return;
        }

        const engine = window.CommunitySomos20;
        const allAgents = engine.getAllAgentsFlat();
        const activeAgentsCount = allAgents.filter(a => engine.agentStates[a.id]?.enabled !== false).length;

        const approvedCount = engine.contentItems.filter(i => i.status === 'approved').length;

        content.innerHTML = `
            <div class="c20-root">
                <!-- HERO EMPRESA -->
                <div class="c20-hero">
                    <div>
                        <div class="c20-pill-neon">
                            <i class="fas fa-building"></i> EMPRESA DEL GRUPO SOMOSPADEL BARCELONA · EXCLUSIVO SUPER ADMIN
                        </div>
                        <h2 style="margin:8px 0 4px; font-size:1.55rem; font-weight:900; letter-spacing:-0.3px;">
                            Community Somos 2.0 🚀
                        </h2>
                        <p style="margin:0; font-size:0.85rem; opacity:0.86; max-width:640px;">
                            Agencia autónoma multi-agente IA (Jefazo → Coordinador → 4 Departamentos) diseñada para escalar tu <strong>Marca Personal</strong>, la <strong>App</strong> y <strong>${esc(engine.brandDNA.instagramHandle)}</strong>.
                        </p>
                    </div>
                    <button type="button" class="c20-btn-neon" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.launchMission()">
                        <i class="fas ${engine.isRunning ? 'fa-spinner fa-spin' : 'fa-bolt'}"></i>
                        ${engine.isRunning ? 'EJECUTANDO CICLO...' : 'EJECUTAR CICLO AUTÓNOMO'}
                    </button>
                </div>

                <!-- KPIs -->
                <div class="c20-kpi-row">
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#fef3c7; color:#b45309 !important;"><i class="fas fa-sitemap" style="color:#b45309 !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">JERARQUÍA ACTIVA</div>
                            <div style="font-size:1.15rem; font-weight:900; color:#0f172a !important;">${activeAgentsCount} / ${allAgents.length} Agentes</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#fce7f3; color:#be185d !important;"><i class="fab fa-instagram" style="color:#be185d !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">CANAL PRINCIPAL</div>
                            <div style="font-size:1rem; font-weight:900; color:#0f172a !important;">${esc(engine.brandDNA.instagramHandle)}</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#dcfce7; color:#15803d !important;"><i class="fas fa-film" style="color:#15803d !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">FÁBRICA DE CONTENIDO</div>
                            <div style="font-size:1.15rem; font-weight:900; color:#0f172a !important;">${engine.contentItems.length} Piezas</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#e0f2fe; color:#0284c7 !important;"><i class="fas fa-brain" style="color:#0284c7 !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">MOTOR IA</div>
                            <div style="font-size:1rem; font-weight:900; color:#0f172a !important;">${uiState.geminiKeyMasked ? 'Gemini Live ⚡' : 'Somos 2.0 Core'}</div>
                        </div>
                    </div>
                </div>

                <!-- TABS -->
                <div class="c20-tabs">
                    <button type="button" class="c20-tab ${uiState.activeTab === 'command' ? 'active' : ''}" onclick="window.Community20UI.setTab('command')">
                        <i class="fas fa-terminal"></i> Centro de Mando Autónomo
                    </button>
                    <button type="button" class="c20-tab ${uiState.activeTab === 'org' ? 'active' : ''}" onclick="window.Community20UI.setTab('org')">
                        <i class="fas fa-sitemap"></i> Organigrama & 12 Agentes
                    </button>
                    <button type="button" class="c20-tab ${uiState.activeTab === 'content' ? 'active' : ''}" onclick="window.Community20UI.setTab('content')">
                        <i class="fas fa-clapperboard"></i> Fábrica de Contenido (${engine.contentItems.length})
                    </button>
                    <button type="button" class="c20-tab ${uiState.activeTab === 'approved' ? 'active' : ''}" onclick="window.Community20UI.setTab('approved')">
                        <i class="fas fa-circle-check"></i> Aprobados & Agenda (${approvedCount})
                    </button>
                    <button type="button" class="c20-tab ${uiState.activeTab === 'brand' ? 'active' : ''}" onclick="window.Community20UI.setTab('brand')">
                        <i class="fas fa-crown"></i> ADN Marca Personal & IA
                    </button>
                </div>

                <div>
                    ${uiState.activeTab === 'command' ? renderCommandTab(engine) : ''}
                    ${uiState.activeTab === 'org' ? renderOrgTab(engine) : ''}
                    ${uiState.activeTab === 'content' ? renderContentTab(engine) : ''}
                    ${uiState.activeTab === 'approved' ? renderApprovedTab(engine) : ''}
                    ${uiState.activeTab === 'brand' ? renderBrandTab(engine) : ''}
                </div>
            </div>
        `;
    }

    const QUICK_MISSION_PROMPTS = [
        'Detectar nuestras próximas americanas con plazas libres en Barcelona y crear campaña completa (Reel + Story + WhatsApp + Push App) para llenarlas al 100%.',
        'Reforzar mi marca personal como fundador de SomosPadel Barcelona: guion de autoridad a cámara, post cercano y narrativa de comunidad VIP.',
        'Crear pack viral semanal para @somospadelbarcelona: Reel con gancho potente, secuencia de 4 Stories interactivas y copy de conversión hacia la App.',
        'Impulsar ventas de la Tienda SomosPadel y preparar propuesta atractiva para nuevos patrocinadores y clubs en Barcelona.'
    ];

    window.Community20UI = {
        setTab(tab) {
            uiState.activeTab = tab;
            renderView();
        },
        setContentFilter(f) {
            uiState.contentFilter = f;
            renderView();
        },
        setStatusFilter(sf) {
            uiState.statusFilter = sf;
            renderView();
        },
        setMissionInput(v) {
            uiState.missionInput = v;
        },
        useQuickMission(idx) {
            uiState.missionInput = QUICK_MISSION_PROMPTS[idx] || '';
            renderView();
        },
        async launchMission() {
            const prompt = uiState.missionInput || '';
            const res = await window.CommunitySomos20.runAutonomousCycle(prompt);
            if (res && res.length) {
                showToast(`¡Ciclo completado! ${res.length} piezas listas en la Fábrica de Contenido.`);
            }
        },
        async runSingleAgent(agentId) {
            const prompt = uiState.missionInput || '';
            await window.CommunitySomos20.runAutonomousCycle(prompt, [agentId]);
            showToast('Agente ejecutado. Nuevo entregable en la Fábrica de Contenido.');
        },
        toggleAgent(agentId, enabled) {
            window.CommunitySomos20.toggleAgentEnabled(agentId, enabled);
        },
        async refreshPulse() {
            await window.CommunitySomos20.fetchLiveAppPulse();
            showToast('Pulso de la App actualizado.', 'info');
        },
        async copyContent(id) {
            const item = window.CommunitySomos20.contentItems.find(i => i.id === id);
            if (!item) return;
            try {
                await navigator.clipboard.writeText(item.body);
                showToast('Contenido copiado al portapapeles.');
            } catch (e) {
                showToast('No se pudo copiar automáticamente.', 'error');
            }
        },
        async approveContent(id) {
            await window.CommunitySomos20.updateContentStatus(id, 'approved');
            showToast('¡Aprobado! Lo tienes en la pestaña "Aprobados & Agenda".');
        },
        async markPublished(id) {
            await window.CommunitySomos20.updateContentStatus(id, 'published');
            showToast('Marcado como Publicado en tu historial.');
        },
        async backToDraft(id) {
            await window.CommunitySomos20.updateContentStatus(id, 'draft');
            showToast('Devuelto a Borrador.', 'info');
        },
        async shareInstagram(id) {
            const item = window.CommunitySomos20.contentItems.find(i => i.id === id);
            if (!item) return;
            try { await navigator.clipboard.writeText(item.body); } catch (e) {}
            const handle = (window.CommunitySomos20.brandDNA.instagramHandle || 'somospadelbarcelona').replace(/^@/, '');
            showToast('Texto copiado. Abriendo Instagram @' + handle + '...', 'info');
            window.open(`https://www.instagram.com/${encodeURIComponent(handle)}/`, '_blank');
        },
        shareWhatsApp(id) {
            const item = window.CommunitySomos20.contentItems.find(i => i.id === id);
            if (!item) return;
            const url = `https://wa.me/?text=${encodeURIComponent(item.body)}`;
            window.open(url, '_blank');
        },
        async publishBroadcast(id) {
            try {
                const res = await window.CommunitySomos20.publishAsAppBroadcast(id);
                showToast(`¡Enviado a ${res?.notifiedCount || 'todos los'} jugadores! Ábrelo en la App → Campana 🔔.`);
            } catch (e) {
                showToast('Error al enviar a la App: ' + e.message, 'error');
            }
        },
        async publishBlog(id) {
            try {
                const post = await window.CommunitySomos20.publishAsBlogPost(id);
                showToast('¡Publicado! Pulsa el botón verde "Ver en la App ↗" para abrirlo al instante.');
                if (post && post.id) {
                    renderView();
                }
            } catch (e) {
                showToast('Error al publicar en Portada/Blog: ' + e.message, 'error');
            }
        },
        async deleteContent(id) {
            await window.CommunitySomos20.deleteContent(id);
            showToast('Pieza eliminada.', 'info');
        },
        async saveBrandForm(e) {
            e.preventDefault();
            const fd = new FormData(e.target);
            const data = Object.fromEntries(fd.entries());
            const key = data.geminiApiKey || '';
            delete data.geminiApiKey;
            await window.CommunitySomos20.saveBrandDNA(data);
            await window.CommunitySomos20.saveGeminiApiKey(key);
            uiState.geminiKeyMasked = key.trim();
            renderView();
            showToast('ADN de Marca Personal y configuración IA guardados en Firestore.');
        }
    };

    window.AdminViews.community_somos_20 = async function () {
        const titleEl = document.getElementById('page-title');
        if (titleEl) titleEl.textContent = 'COMMUNITY SOMOS 2.0 (IA)';

        injectStyles();

        if (!window.AdminPermissions || !window.AdminPermissions.isRealSuperAdmin() || window.AdminPermissions.isSimulating()) {
            window.AdminPermissions && window.AdminPermissions.renderNoAccessState('community_somos_20');
            return;
        }

        if (!window.CommunitySomos20) {
            const content = document.getElementById('content-area');
            if (content) content.innerHTML = '<div class="error-box">Error: CommunitySomos20Engine no cargado. Pulsa Ctrl+F5.</div>';
            return;
        }

        if (uiState.unsubscribe) uiState.unsubscribe();
        uiState.unsubscribe = window.CommunitySomos20.subscribe(() => {
            if (window._currentAdminView === 'community_somos_20') renderView();
        });

        // 1) Pintar de inmediato (0ms) sin esperar a Firestore
        uiState.geminiKeyMasked = (localStorage.getItem('somospadel_gemini_api_key') || '').trim();
        renderView();

        // 2) Sincronizar con Firestore en segundo plano sin bloquear la pantalla
        Promise.allSettled([
            window.CommunitySomos20.getGeminiApiKey().then(k => {
                if (k && k !== uiState.geminiKeyMasked) {
                    uiState.geminiKeyMasked = k;
                    if (window._currentAdminView === 'community_somos_20') renderView();
                }
            }),
            window.CommunitySomos20.syncFromFirestore(),
            window.CommunitySomos20.fetchLiveAppPulse()
        ]).catch(() => {});
    };
})();
