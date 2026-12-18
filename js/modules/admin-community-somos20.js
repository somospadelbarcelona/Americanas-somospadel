/**
 * admin-community-somos20.js
 * Interfaz PRO (PC + Móvil) de "Community Somos 2.0" (v3.0 — Comité de Dirección & Destinos Claros).
 * Empresa Autónoma Multi-Agente IA del Grupo SomosPadel Barcelona.
 * Exclusivo para Super Admin.
 */
(function () {
    'use strict';

    window.AdminViews = window.AdminViews || {};

    const uiState = {
        activeTab: 'command', // 'command' | 'org' | 'content' | 'approved' | 'brand'
        contentFilter: 'all', // 'all' | 'app_player' | 'social' | 'internal'
        statusFilter: 'all',  // 'all' | 'draft' | 'approved' | 'published'
        missionInput: '',
        geminiKeyMasked: '',
        geminiModel: 'auto',
        geminiKeyVisible: false,
        geminiTesting: false,
        geminiTestResult: null,
        unsubscribe: null
    };

    function renderGeminiTestResultHtml() {
        if (uiState.geminiTesting) {
            return `
                <div style="margin-top:8px; padding:9px 11px; border-radius:10px; background:#eff6ff; border:1px solid #bfdbfe; color:#1d4ed8 !important; font-size:0.74rem; font-weight:800; display:flex; align-items:center; gap:8px;">
                    <i class="fas fa-spinner fa-spin"></i> Probando conexión en vivo con Google Gemini...
                </div>
            `;
        }
        const r = uiState.geminiTestResult;
        if (!r) return '';
        if (r.ok) {
            return `
                <div style="margin-top:8px; padding:9px 11px; border-radius:10px; background:#ecfdf5; border:1px solid #86efac; color:#166534 !important; font-size:0.74rem; line-height:1.4;">
                    <strong>✅ Conexión verificada en vivo</strong> · Modelo <code>${esc(r.model || 'gemini-2.5-flash')}</code> (${r.latencyMs || 0} ms)
                    <div style="font-size:0.7rem; color:#15803d !important; margin-top:2px;">Respuesta: "${esc(r.reply || 'OK SOMOSPADEL')}" — Pulsa <strong>GUARDAR ADN & CONFIGURACIÓN</strong> para dejarla guardada.</div>
                </div>
            `;
        }
        return `
            <div style="margin-top:8px; padding:9px 11px; border-radius:10px; background:#fef2f2; border:1px solid #fecaca; color:#b91c1c !important; font-size:0.74rem; line-height:1.4;">
                <strong>❌ No se pudo conectar</strong>${r.model ? ` (${esc(r.model)})` : ''}: ${esc(r.error || 'Error desconocido')}
                ${r.hint ? `<div style="font-size:0.7rem; color:#7f1d1d !important; margin-top:3px;">💡 ${esc(r.hint)}</div>` : ''}
            </div>
        `;
    }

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
        setTimeout(() => t.remove(), 3400);
    }

    function resolveAudience(it) {
        if (!it) return 'internal';
        if (it.audience) return it.audience;
        // Compatibilidad con piezas antiguas guardadas en Firestore/localStorage
        if (it.channel === 'estrategia' || it.agentId === 'gr_atlas' || it.agentId === 'gr_vortex' || it.format === 'Estrategia IA') {
            return 'internal';
        }
        if (it.channel === 'app_push' || it.agentId === 'app_pulse') return 'app_push';
        if (it.channel === 'app_blog' || it.channel === 'blog' || it.agentId === 'app_chrono' || it.agentId === 'app_vera') return 'app_blog';
        return 'social';
    }

    function audienceMeta(aud, channel = '') {
        if (aud === 'flyer') {
            return { label: '🖼️ FLYER HD DESCARGABLE', bg: '#fef3c7', fg: '#b45309', border: '#fcd34d', hint: 'Imagen PNG 1080x1350 lista para WhatsApp y Stories' };
        }
        if (aud === 'app_blog') {
            return { label: '🗞️ PORTADA / BLOG APP', bg: '#dcfce7', fg: '#15803d', border: '#86efac', hint: 'Publicable en la App para jugadores' };
        }
        if (aud === 'app_push') {
            return { label: '🔔 CAMPANA APP (PUSH)', bg: '#dbeafe', fg: '#1d4ed8', border: '#93c5fd', hint: 'Aviso directo a la campana de jugadores' };
        }
        if (aud === 'social') {
            return { label: '📱 WHATSAPP / REDES (1 CLIC)', bg: '#fce7f3', fg: '#be185d', border: '#fbcfe8', hint: 'Listo para enviar por WhatsApp o publicar en Instagram' };
        }
        if (channel === 'producto_ux') {
            return { label: '🛠️ PRODUCTO & UX (PRIVADO)', bg: '#ecfdf5', fg: '#047857', border: '#6ee7b7', hint: 'Blueprint interno de diseño/UX para mejorar la App' };
        }
        if (channel === 'arquitectura') {
            return { label: '⚙️ ARQUITECTURA DEV (PRIVADO)', bg: '#eef2ff', fg: '#4338ca', border: '#a5b4fc', hint: 'Especificación técnica Firestore / código para desarrollo' };
        }
        if (channel === 'operacion_club') {
            return { label: '🏟️ OPERACIÓN CLUB (PRIVADO)', bg: '#f0f9ff', fg: '#0369a1', border: '#7dd3fc', hint: 'Modelo operativo de pistas, tarifas y monitores' };
        }
        return { label: '🔒 DIRECCIÓN INTERNA', bg: '#f1f5f9', fg: '#475569', border: '#cbd5e1', hint: 'Solo uso interno, nunca visible a jugadores' };
    }

    // ========================================================
    // PERFILES VISUALES 3D EN MOVIMIENTO PARA LOS 42 AGENTES IA
    // ========================================================
    const AGENT_3D_PROFILES = {
        ceo_nexus:   { photo: 'ceo_nexus.png',   flip: false, glow: '#f59e0b', delay: '0.0s' },
        coord_orion: { photo: 'coord_orion.png', flip: false, glow: '#38bdf8', delay: '0.4s' },
        app_chrono:  { photo: 'app_chrono.png',  flip: false, glow: '#10b981', delay: '0.8s' },
        app_vera:    { photo: 'app_vera.png',    flip: false, glow: '#ccff00', delay: '1.1s' },
        app_kira:    { photo: 'app_kira.png',    flip: false, glow: '#14b8a6', delay: '1.5s' },
        app_pulse:   { photo: 'gr_vortex.png',   flip: true,  glow: '#60a5fa', delay: '0.3s' },
        app_trophy:  { photo: 'ops_bruno.png',   flip: true,  glow: '#facc15', delay: '0.9s' },
        app_vibe:    { photo: 'ig_luna.png',     flip: true,  glow: '#22d3ee', delay: '1.7s' },
        ig_luna:     { photo: 'ig_luna.png',     flip: false, glow: '#f43f5e', delay: '0.2s' },
        ig_kai:      { photo: 'app_chrono.png',  flip: false, glow: '#e879f9', delay: '1.3s' },
        ig_prism:    { photo: 'coord_orion.png', flip: true,  glow: '#fb7185', delay: '0.6s' },
        pb_aura:     { photo: 'tech_nova.png',   flip: true,  glow: '#a855f7', delay: '0.5s' },
        pb_echo:     { photo: 'gr_solar.png',    flip: false, glow: '#8b5cf6', delay: '1.4s' },
        pb_mentor:   { photo: 'ceo_nexus.png',   flip: false, glow: '#818cf8', delay: '1.8s' },
        gr_vortex:   { photo: 'gr_vortex.png',   flip: false, glow: '#f97316', delay: '0.7s' },
        ig_spark:    { photo: 'gr_solar.png',    flip: true,  glow: '#22c55e', delay: '1.2s' },
        gr_closer:   { photo: 'app_vera.png',    flip: false, glow: '#ef4444', delay: '1.6s' },
        gr_solar:    { photo: 'gr_solar.png',    flip: false, glow: '#f59e0b', delay: '0.1s' },
        gr_titan:    { photo: 'ops_bruno.png',   flip: false, glow: '#94a3b8', delay: '1.0s' },
        gr_atlas:    { photo: 'coord_orion.png', flip: true,  glow: '#38bdf8', delay: '1.9s' },
        app_marco:   { photo: 'app_chrono.png',  flip: true,  glow: '#10b981', delay: '0.2s' },
        app_elena:   { photo: 'ig_luna.png',     flip: false, glow: '#34d399', delay: '0.7s' },
        app_nora:    { photo: 'app_kira.png',    flip: true,  glow: '#38bdf8', delay: '1.1s' },
        app_diego:   { photo: 'ops_bruno.png',   flip: true,  glow: '#0284c7', delay: '1.5s' },
        ig_sofia:    { photo: 'app_vera.png',    flip: true,  glow: '#f43f5e', delay: '0.4s' },
        ig_leo:      { photo: 'gr_vortex.png',   flip: true,  glow: '#fb7185', delay: '0.9s' },
        pb_hugo:     { photo: 'ceo_nexus.png',   flip: true,  glow: '#a855f7', delay: '1.3s' },
        pb_clara:    { photo: 'tech_nova.png',   flip: false, glow: '#c084fc', delay: '1.8s' },
        gr_maya:     { photo: 'app_vera.png',    flip: false, glow: '#fb923c', delay: '0.3s' },
        gr_raul:     { photo: 'gr_solar.png',    flip: true,  glow: '#f97316', delay: '0.8s' },
        gr_ivan:     { photo: 'app_chrono.png',  flip: false, glow: '#f59e0b', delay: '1.2s' },
        gr_valeria:  { photo: 'ig_luna.png',     flip: true,  glow: '#fbbf24', delay: '1.6s' },
        ops_bruno:   { photo: 'ops_bruno.png',   flip: false, glow: '#0ea5e9', delay: '0.1s' },
        ops_alba:    { photo: 'tech_nova.png',   flip: true,  glow: '#38bdf8', delay: '0.6s' },
        ops_sergio:  { photo: 'gr_vortex.png',   flip: false, glow: '#0284c7', delay: '1.0s' },
        ops_paula:   { photo: 'app_kira.png',    flip: false, glow: '#22d3ee', delay: '1.4s' },
        ops_mateo:   { photo: 'gr_solar.png',    flip: false, glow: '#7dd3fc', delay: '1.9s' },
        tech_nova:   { photo: 'tech_nova.png',   flip: false, glow: '#10b981', delay: '0.2s' },
        tech_axel:   { photo: 'ops_bruno.png',   flip: true,  glow: '#059669', delay: '0.7s' },
        tech_iris:   { photo: 'ig_luna.png',     flip: true,  glow: '#34d399', delay: '1.1s' },
        tech_lucas:  { photo: 'gr_vortex.png',   flip: true,  glow: '#ccff00', delay: '1.5s' },
        tech_carmen: { photo: 'app_vera.png',    flip: true,  glow: '#4ade80', delay: '1.8s' }
    };

    function render3DAgentFace(agentId, isWorking = false, size = 54) {
        const p = AGENT_3D_PROFILES[agentId] || { photo: 'ceo_nexus.png', flip: false, glow: '#ccff00', delay: '0s' };
        const src = `img/agents_3d/${p.photo}?v=1`;
        const flipStyle = p.flip ? 'transform: scaleX(-1);' : '';
        return `
            <div class="c20-3d-stage ${isWorking ? 'is-working' : ''}" style="width:${size}px; height:${size}px; --c20-glow:${p.glow}; --c20-delay:${p.delay};">
                ${isWorking ? '<div class="c20-3d-orbit"></div>' : ''}
                <div class="c20-3d-head">
                    <img src="${src}" alt="${esc(agentId || 'Agente IA')}" class="c20-3d-photo" style="${flipStyle}" loading="eager" onerror="this.style.opacity='0'">
                    <div class="c20-3d-rim"></div>
                    <div class="c20-3d-sheen"></div>
                </div>
                ${isWorking ? `
                    <div class="c20-3d-voice-pill" title="Hablando / Procesando en vivo">
                        <span class="c20-vbar c20-vb1"></span>
                        <span class="c20-vbar c20-vb2"></span>
                        <span class="c20-vbar c20-vb3"></span>
                    </div>
                ` : ''}
            </div>
        `;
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
                padding: 1.4rem 1.7rem;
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
                padding: 11px 19px;
                font-weight: 900;
                font-size: 0.84rem;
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

            .c20-tabs-wrap {
                display: flex;
                align-items: center;
                gap: 6px;
                width: 100%;
            }
            .c20-tabs-arrow {
                width: 34px;
                height: 38px;
                border-radius: 11px;
                border: 1.5px solid #cbd5e1;
                background: #ffffff;
                color: #0f172a !important;
                cursor: pointer;
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-weight: 900;
                transition: all 0.14s ease;
            }
            .c20-tabs-arrow:hover {
                background: #0f172a;
                border-color: #0f172a;
                color: #ccff00 !important;
            }
            .c20-tabs-arrow:hover * { color: #ccff00 !important; }
            .c20-tabs {
                flex: 1;
                min-width: 0;
                display: flex;
                gap: 6px;
                background: #e2e8f0;
                padding: 6px 6px 8px;
                border-radius: 15px;
                overflow-x: auto;
                overflow-y: hidden;
                -webkit-overflow-scrolling: touch;
                scrollbar-width: thin;
                scrollbar-color: #475569 #cbd5e1;
                scroll-behavior: smooth;
            }
            .c20-tabs::-webkit-scrollbar {
                height: 8px;
            }
            .c20-tabs::-webkit-scrollbar-track {
                background: #cbd5e1;
                border-radius: 999px;
                margin: 0 8px;
            }
            .c20-tabs::-webkit-scrollbar-thumb {
                background: #475569;
                border-radius: 999px;
            }
            .c20-tabs::-webkit-scrollbar-thumb:hover {
                background: #0f172a;
            }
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
                padding: 1.2rem;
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

            /* Sala de Juntas */
            .c20-boardroom {
                background: #0b1120 !important;
                border: 1.5px solid #1e293b;
                border-radius: 18px;
                padding: 1.1rem;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .c20-boardroom, .c20-boardroom * { color: #e2e8f0 !important; }
            .c20-campaign-banner {
                background: linear-gradient(135deg, rgba(204,255,0,0.16), rgba(14,165,233,0.14));
                border: 1.5px solid rgba(204,255,0,0.45);
                border-radius: 13px;
                padding: 10px 13px;
            }
            .c20-meeting-feed {
                max-height: 360px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 8px;
                padding-right: 4px;
            }
            .c20-meeting-msg {
                background: rgba(255,255,255,0.045);
                border-left: 3px solid #ccff00;
                border-radius: 10px;
                padding: 9px 12px;
                font-size: 0.78rem;
                line-height: 1.48;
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
                height: 22px;
                background: linear-gradient(180deg, #0f172a, #94a3b8);
                border-radius: 99px;
            }
            .c20-exec-card {
                width: 100%;
                max-width: 720px;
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
                grid-template-columns: 1.12fr 1fr;
                gap: 1.15rem;
                align-items: start;
            }
            @media (max-width: 1040px) {
                .c20-command-grid { grid-template-columns: 1fr; }
            }

            /* Fábrica de contenido */
            .c20-content-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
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
                line-height: 1.55;
                white-space: pre-wrap;
                color: #1e293b !important;
                max-height: 265px;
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
                font-size: 0.64rem;
                font-weight: 900;
                padding: 3px 8px;
                border-radius: 999px;
                text-transform: uppercase;
                white-space: nowrap;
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

            /* === SITUATION ROOM · REVISOR PRE-COMITÉ (AISLADO CONTRA CSS GLOBAL) === */
            #c20-brief-reviewer-panel,
            #c20-brief-reviewer-panel * {
                box-sizing: border-box !important;
            }
            #c20-brief-reviewer-panel {
                width: 100% !important;
                max-width: 100% !important;
                overflow: hidden !important;
                margin-bottom: 1rem !important;
            }
            .c20-rev-split {
                display: grid !important;
                grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                gap: 0.9rem !important;
                width: 100% !important;
            }
            .c20-rev-angles {
                display: grid !important;
                grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                gap: 0.75rem !important;
                width: 100% !important;
            }
            .c20-rev-dels {
                display: grid !important;
                grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                gap: 0.75rem !important;
                width: 100% !important;
            }
            .c20-del-card {
                display: flex !important;
                align-items: flex-start !important;
                gap: 11px !important;
                width: 100% !important;
                min-width: 0 !important;
                padding: 11px 13px !important;
                border-radius: 12px !important;
                cursor: pointer !important;
                overflow: hidden !important;
                transition: all 0.15s ease !important;
                text-align: left !important;
                user-select: none;
            }
            .c20-del-card:hover {
                transform: translateY(-1px);
            }
            .c20-del-check {
                width: 22px !important;
                height: 22px !important;
                min-width: 22px !important;
                border-radius: 6px !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-size: 0.78rem !important;
                font-weight: 900 !important;
                flex-shrink: 0 !important;
                margin-top: 2px !important;
            }
            #c20-brief-reviewer-panel select,
            #c20-brief-reviewer-panel input[type="text"] {
                width: 100% !important;
                max-width: 100% !important;
                margin: 0 !important;
            }
            @media (max-width: 960px) {
                .c20-rev-split,
                .c20-rev-angles,
                .c20-rev-dels {
                    grid-template-columns: 1fr !important;
                }
            }

            /* === AVATARES 3D EN MOVIMIENTO + MONITOR EN VIVO === */
            .c20-3d-stage {
                position: relative;
                perspective: 320px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
            }
            .c20-3d-head {
                width: 100%;
                height: 100%;
                border-radius: 50%;
                overflow: hidden;
                position: relative;
                background: #0b1120;
                border: 2.5px solid var(--c20-glow, #ccff00);
                transform-style: preserve-3d;
                animation: c20Float3d 4.4s ease-in-out infinite;
                animation-delay: var(--c20-delay, 0s);
                box-shadow: 0 8px 18px rgba(2, 6, 23, 0.45), inset 0 0 12px rgba(255, 255, 255, 0.2);
            }
            .c20-3d-stage.is-working .c20-3d-head {
                animation: c20Float3dActive 1.5s ease-in-out infinite;
                box-shadow: 0 0 20px var(--c20-glow, #ccff00), inset 0 0 14px rgba(255, 255, 255, 0.35);
            }
            .c20-3d-photo {
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: center 18%;
                display: block;
                animation: c20BreathZoom 6s ease-in-out infinite alternate;
                animation-delay: var(--c20-delay, 0s);
            }
            .c20-3d-rim {
                position: absolute;
                inset: 0;
                border-radius: 50%;
                pointer-events: none;
                box-shadow: inset 0 0 14px var(--c20-glow, #ccff00);
                opacity: 0.55;
                mix-blend-mode: screen;
            }
            .c20-3d-sheen {
                position: absolute;
                inset: -30%;
                background: linear-gradient(120deg, transparent 36%, rgba(255,255,255,0.28) 50%, transparent 64%);
                pointer-events: none;
                animation: c20SheenSweep 5.5s ease-in-out infinite;
                animation-delay: var(--c20-delay, 0s);
            }
            .c20-3d-orbit {
                position: absolute;
                inset: -5px;
                border-radius: 50%;
                border: 2.5px dashed var(--c20-glow, #ccff00);
                animation: c20OrbitSpin 3s linear infinite;
                pointer-events: none;
            }
            .c20-3d-voice-pill {
                position: absolute;
                bottom: -5px;
                left: 50%;
                transform: translateX(-50%);
                background: #090d16;
                border: 1.5px solid var(--c20-glow, #ccff00);
                border-radius: 999px;
                padding: 2px 6px;
                display: inline-flex;
                align-items: flex-end;
                gap: 2px;
                height: 14px;
                box-shadow: 0 3px 8px rgba(0,0,0,0.5);
                z-index: 3;
            }
            .c20-vbar {
                width: 2.5px;
                height: 8px;
                border-radius: 2px;
                background: var(--c20-glow, #ccff00);
                transform-origin: bottom center;
            }
            .c20-vb1 { animation: c20TalkBar 0.42s ease-in-out infinite alternate; }
            .c20-vb2 { animation: c20TalkBar 0.32s ease-in-out infinite alternate 0.12s; background: #ffffff; }
            .c20-vb3 { animation: c20TalkBar 0.48s ease-in-out infinite alternate 0.24s; }

            @keyframes c20Float3d {
                0%, 100% { transform: translateY(0px) rotateY(-11deg) rotateX(6deg) scale(1.01); }
                50%      { transform: translateY(-4px) rotateY(11deg) rotateX(-5deg) scale(1.04); }
            }
            @keyframes c20Float3dActive {
                0%, 100% { transform: translateY(-2px) scale(1.04) rotateY(-13deg) rotateX(6deg); }
                50%      { transform: translateY(-5px) scale(1.08) rotateY(13deg) rotateX(-6deg); }
            }
            @keyframes c20BreathZoom {
                0%   { filter: contrast(1.02) saturate(1.04); }
                100% { filter: contrast(1.07) saturate(1.1); }
            }
            @keyframes c20SheenSweep {
                0%, 60% { transform: translateX(-85%) rotate(15deg); opacity: 0; }
                75%     { opacity: 0.7; }
                100%    { transform: translateX(85%) rotate(15deg); opacity: 0; }
            }
            @keyframes c20TalkBar {
                0%   { transform: scaleY(0.35); }
                100% { transform: scaleY(1.1); }
            }
            @keyframes c20OrbitSpin {
                0%   { transform: rotate(0deg) scale(1); opacity: 0.92; }
                50%  { transform: rotate(180deg) scale(1.05); opacity: 0.45; }
                100% { transform: rotate(360deg) scale(1); opacity: 0.92; }
            }

            /* Monitor Visual de Oficina 3D en Vivo */
            .c20-live-monitor {
                background: radial-gradient(circle at 12% 20%, rgba(204,255,0,0.14), transparent 40%),
                            radial-gradient(circle at 88% 80%, rgba(56,189,248,0.14), transparent 42%),
                            linear-gradient(135deg, #070b14 0%, #0f172a 100%) !important;
                border: 1.5px solid rgba(204,255,0,0.35);
                border-radius: 20px;
                padding: 1.15rem 1.35rem;
                display: flex;
                flex-direction: column;
                gap: 12px;
                box-shadow: 0 16px 36px rgba(2,6,23,0.22);
            }
            .c20-live-monitor, .c20-live-monitor * { color: #f8fafc !important; }
            .c20-progress-track {
                width: 100%;
                height: 10px;
                background: rgba(255,255,255,0.1);
                border-radius: 999px;
                overflow: hidden;
                border: 1px solid rgba(255,255,255,0.12);
            }
            .c20-progress-fill {
                height: 100%;
                background: linear-gradient(90deg, #ccff00 0%, #38bdf8 55%, #a855f7 100%);
                border-radius: 999px;
                transition: width 0.28s ease;
            }
            .c20-roster-strip {
                display: flex;
                gap: 8px;
                overflow-x: auto;
                padding: 4px 2px 2px;
                scrollbar-width: none;
            }
            .c20-roster-strip::-webkit-scrollbar { display: none; }
            .c20-roster-pill {
                background: rgba(255,255,255,0.05);
                border: 1px solid rgba(255,255,255,0.12);
                border-radius: 14px;
                padding: 7px 10px;
                display: flex;
                align-items: center;
                gap: 8px;
                flex-shrink: 0;
                min-width: 132px;
                transition: all 0.2s ease;
            }
            .c20-roster-pill.active-now {
                background: rgba(204,255,0,0.14);
                border-color: #ccff00;
                box-shadow: 0 0 18px rgba(204,255,0,0.25);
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

    // ========================================================
    // MONITOR VISUAL 3D EN VIVO ("SABER QUÉ HACEN EN CADA MOMENTO")
    // ========================================================
    function renderLiveOfficeStage(engine) {
        const activeId = engine.activeAgentId || 'ceo_nexus';
        const activeAgent = engine.getAgentById(activeId) || window.COMMUNITY_20_ORG.ceo;
        const pct = engine.isRunning ? Math.max(8, engine.progressPct || 15) : (engine.contentItems.length > 0 ? 100 : 0);
        const phaseLabel = engine.isRunning
            ? (engine.activePhase || 'EN OPERACIÓN EN VIVO')
            : (engine.contentItems.length > 0 ? '✅ CAMPAÑA LISTA Y AUDITADA' : '🟢 EQUIPO 3D EN LÍNEA · ESPERANDO ORDEN');
        const stepMsg = engine.isRunning
            ? (engine.activeStepLabel || `${activeAgent.name} procesando misión...`)
            : (engine.boardroom?.campaign
                ? `Campaña activa: ${engine.boardroom.campaign.codename} (${engine.contentItems.length} entregables listos)`
                : 'Los 6 Jefes de Departamento y sus equipos están listos para recibir tu objetivo.');

        const keyRosterIds = ['ceo_nexus', 'coord_orion', 'app_chrono', 'app_pulse', 'ig_luna', 'ig_prism', 'pb_aura', 'gr_vortex', 'gr_solar'];
        const keyRoster = keyRosterIds.map(id => engine.getAgentById(id)).filter(Boolean);
        const dec = engine.lastAutonomousDecision;

        return `
            <div class="c20-live-monitor">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:16px;">
                    ${render3DAgentFace(activeAgent.id, engine.isRunning, 84)}
                    <div style="flex:1; min-width:220px;">
                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px;">
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <span style="font-size:0.66rem; font-weight:900; padding:3px 9px; border-radius:999px; background:${engine.isRunning ? '#ccff00' : 'rgba(204,255,0,0.18)'}; color:${engine.isRunning ? '#0f172a' : '#ccff00'} !important; letter-spacing:0.7px;">
                                    ${engine.isRunning ? '🔴 EN VIVO' : '🏢 OFICINA 3D'} · ${esc(phaseLabel)}
                                </span>
                                <strong style="font-size:0.92rem; color:#ffffff !important;">${esc(activeAgent.name)}</strong>
                                <span style="font-size:0.74rem; opacity:0.75;">· ${esc(activeAgent.role)}</span>
                            </div>
                            <span style="font-size:0.84rem; font-weight:900; color:#ccff00 !important;">${pct}%</span>
                        </div>
                        <div style="font-size:0.83rem; font-weight:700; color:#e2e8f0 !important; margin-bottom:8px;">
                            ${esc(stepMsg)}
                        </div>
                        <div class="c20-progress-track">
                            <div class="c20-progress-fill" style="width:${pct}%;"></div>
                        </div>
                    </div>
                </div>

                ${dec ? `
                    <div style="background:rgba(16,185,129,0.14); border:1px solid rgba(52,211,153,0.45); border-radius:12px; padding:9px 12px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                        <div style="font-size:0.76rem; line-height:1.4; flex:1; min-width:220px;">
                            <strong style="color:#ccff00 !important;">🧠 DECISIÓN AUTÓNOMA DE NEXUS:</strong>
                            <strong style="color:#ffffff !important;"> ${esc(dec.title)}</strong>
                            <span style="opacity:0.86;"> — ${esc(dec.reason)}</span>
                        </div>
                        <button type="button" class="c20-btn-mini" style="background:#0f172a; border-color:#34d399; color:#ccff00 !important; flex-shrink:0;" onclick="window.Community20UI.setTab('diagnosis')">
                            🛠️ Ver Diagnóstico Completo →
                        </button>
                    </div>
                ` : ''}

                <!-- Tira en vivo de los Jefes 3D -->
                <div class="c20-roster-strip">
                    ${keyRoster.map(ag => {
                        const st = engine.agentStates[ag.id]?.status || 'idle';
                        const isNow = engine.isRunning && (engine.activeAgentId === ag.id || st === 'working');
                        const stateTxt = isNow ? '⚡ ACTIVO' : (st === 'done' ? '✓ LISTO' : '● EN LÍNEA');
                        const stateCol = isNow ? '#ccff00' : (st === 'done' ? '#4ade80' : '#94a3b8');
                        return `
                            <div class="c20-roster-pill ${isNow ? 'active-now' : ''}">
                                ${render3DAgentFace(ag.id, isNow, 44)}
                                <div style="min-width:0;">
                                    <div style="font-size:0.74rem; font-weight:900; line-height:1.1; white-space:nowrap;">${esc(ag.name)}</div>
                                    <div style="font-size:0.62rem; font-weight:800; color:${stateCol} !important; margin-top:2px;">${stateTxt}</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    // ========================================================
    // TAB 1: OFICINA PIXEL LIVE + PLAN OPERATIVO DIARIO REAL
    // ========================================================
    function renderDailyOpsSection(engine) {
        const ops = Array.isArray(engine.dailyOps) ? engine.dailyOps : [];
        const doneCount = Array.isArray(engine.completedDailyOps) ? engine.completedDailyOps.length : 0;

        const prioBadge = (prio) => {
            if (prio === 'urgent') {
                return '<span class="c20-status-badge" style="background:#fee2e2; color:#dc2626 !important; border:1px solid #fca5a5;">🔴 URGENTE HOY</span>';
            }
            if (prio === 'today') {
                return '<span class="c20-status-badge" style="background:#fef3c7; color:#b45309 !important; border:1px solid #fcd34d;">🟠 PARA HOY</span>';
            }
            return '<span class="c20-status-badge" style="background:#dcfce7; color:#15803d !important; border:1px solid #86efac;">🟢 MEJORA RÁPIDA</span>';
        };

        return `
            <div class="c20-card" style="border-top:4px solid #ccff00; background:linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);">
                <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:12px;">
                    <div>
                        <h3 style="margin:0; font-size:1.02rem; font-weight:900; color:#0f172a !important;">
                            🎯 Tu Plan Operativo de Hoy (${ops.length} tareas reales detectadas)
                        </h3>
                        <div style="font-size:0.78rem; color:#64748b !important; margin-top:2px;">
                            Acciones reales extraídas de tu base de Firestore para resolver en 1 clic: jugadores compatibles para llenar pistas, cierres pendientes, pedidos y WhatsApp directos.
                        </div>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${doneCount > 0 ? `
                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.resetDailyOps()" title="Volver a mostrar las tareas marcadas hoy">
                                <i class="fas fa-rotate-left"></i> Restaurar tareas (${doneCount})
                            </button>
                        ` : ''}
                        <button type="button" class="c20-btn-mini" onclick="window.Community20UI.refreshPulse()">
                            <i class="fas fa-sync-alt"></i> Escanear ahora
                        </button>
                    </div>
                </div>

                ${!engine.livePulse ? `
                    <div style="padding:1.2rem; text-align:center; font-size:0.82rem; color:#64748b !important;">
                        ⏳ Analizando jugadores, eventos y pedidos en vivo desde Firestore...
                    </div>
                ` : ops.length === 0 ? `
                    <div style="text-align:center; padding:1.8rem 1rem; background:#f0fdf4; border:1.5px dashed #86efac; border-radius:14px;">
                        <div style="font-size:1.8rem; margin-bottom:6px;">✅</div>
                        <div style="font-weight:900; font-size:0.94rem; color:#166534 !important;">¡Día al día! No quedan tareas operativas pendientes hoy.</div>
                        <div style="font-size:0.78rem; color:#15803d !important; margin-top:4px;">
                            Tus eventos, partidas abiertas, perfiles y pedidos están bajo control.
                        </div>
                    </div>
                ` : `
                    <div class="c20-content-grid">
                        ${ops.map(op => {
                            const ag = engine.getAgentById(op.agentId);
                            const borderTop = op.priority === 'urgent' ? '#ef4444' : (op.priority === 'today' ? '#f59e0b' : '#10b981');
                            const players = Array.isArray(op.suggestedPlayers) ? op.suggestedPlayers : [];
                            return `
                                <div class="c20-content-card" style="border-top:4px solid ${borderTop};">
                                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                                        <span style="font-size:0.68rem; font-weight:900; color:#475569 !important; background:#f1f5f9; padding:3px 9px; border-radius:999px;">
                                            ${esc(ag ? ag.avatar + ' ' + ag.name : '🤖 EQUIPO')}
                                        </span>
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            ${prioBadge(op.priority)}
                                            <button type="button" class="c20-btn-mini" style="padding:4px 8px; background:#fef2f2; color:#dc2626 !important; border-color:#fca5a5;" onclick="window.Community20UI.completeDailyOp('${esc(op.id)}')" title="Descartar / marcar como hecha">
                                                <i class="fas fa-trash" style="color:#dc2626 !important;"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div style="font-weight:900; font-size:0.94rem; color:#0f172a !important; line-height:1.3;">
                                        ${esc(op.title)}
                                    </div>

                                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px; font-size:0.77rem; line-height:1.45; color:#1e293b !important;">
                                        <div><strong>Dato real:</strong> ${esc(op.detail)}</div>
                                        <div style="color:#475569 !important; margin-top:4px;">💡 ${esc(op.hint)}</div>
                                    </div>

                                    ${players.length > 0 ? `
                                        <div style="display:flex; flex-direction:column; gap:5px;">
                                            <div style="font-size:0.68rem; font-weight:900; color:#0f172a !important; text-transform:uppercase; letter-spacing:0.4px;">
                                                📲 Contacto directo en 1 clic:
                                            </div>
                                            <div style="display:flex; flex-wrap:wrap; gap:5px;">
                                                ${players.map(pl => {
                                                    const encText = encodeURIComponent(pl.waText || '');
                                                    const encPhone = encodeURIComponent(pl.phone || '');
                                                    return `
                                                        <button type="button" class="c20-btn-mini" style="border-color:#86efac; background:#ecfdf5; color:#047857 !important; font-size:0.71rem; padding:5px 8px;" onclick="window.Community20UI.openDirectWhatsApp('${encPhone}', '${encText}')" title="${pl.phone ? 'Abrir WhatsApp con ' + esc(pl.name) : 'Abrir WhatsApp para reenviar a ' + esc(pl.name)}">
                                                            <i class="fab fa-whatsapp" style="color:#059669 !important;"></i>
                                                            ${esc(pl.name.split(' ').slice(0, 2).join(' '))}${pl.level ? ` (${esc(pl.level)})` : ''}
                                                        </button>
                                                    `;
                                                }).join('')}
                                            </div>
                                        </div>
                                    ` : ''}

                                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:auto; padding-top:4px;">
                                        ${op.adminView ? `
                                            <button type="button" class="c20-btn-mini" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a;" onclick="window.Community20UI.openAdminModule('${esc(op.adminView)}')">
                                                <i class="fas fa-arrow-up-right-from-square" style="color:#ccff00 !important;"></i> ${esc(op.adminBtnLabel || 'Abrir módulo')}
                                            </button>
                                        ` : ''}
                                        ${op.secondaryView ? `
                                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.openAdminModule('${esc(op.secondaryView)}')">
                                                <i class="fas fa-life-ring"></i> ${esc(op.secondaryBtnLabel || 'Acción extra')}
                                            </button>
                                        ` : ''}
                                        <button type="button" class="c20-btn-mini" style="margin-left:auto; border-color:#86efac; background:#f0fdf4; color:#15803d !important;" onclick="window.Community20UI.completeDailyOp('${esc(op.id)}')">
                                            <i class="fas fa-check" style="color:#15803d !important;"></i> Hecho
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    }

    function renderCommandTab(engine) {
        const pulse = engine.livePulse;
        const br = engine.boardroom || { campaign: null, messages: [] };

        const quickMissions = [
            { label: '🛠️ Mejorar sección Entrenos (UX + Club)', prompt: 'Como podemos mejorar la seccion de entrenos en la App y en los clubes para conseguir alumnos recurrentes y cero pistas cojas' },
            { label: '💡 Diseñar nuevo formato / Liga VIP', prompt: 'Quiero diseñar y montar una liga nocturna por niveles para parejas y empresas en Barcelona con seguimiento en la App' },
            { label: '📲 Captar jugadores desde grupos WhatsApp', prompt: 'Dar a conocer la app a todos los jugadores que tengo en grupos de WhatsApp, necesito subir el número de jugadores registrados en la app.' },
            { label: '⚡ Llenar próxima Americana / Entreno', prompt: 'Llenar las plazas de nuestra próxima americana en Barcelona usando Campana App, WhatsApp y Reels.' },
            { label: '💼 Captar Clubes & Patrocinadores B2B', prompt: 'Preparar campaña comercial B2B para enviar el dossier a nuevos clubes y patrocinadores en Barcelona.' },
            { label: '🎾 Retener jugadores dentro de la App', prompt: 'Crear contenido de alto valor dentro de la App: táctica pro, salud física, destacado de ranking ELO y Tienda.' }
        ];

        const renderBriefReviewerPanel = () => {
            if (engine.isReviewingBrief) {
                return `
                    <div style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%); border:2px solid #ccff00; border-radius:16px; padding:1.1rem; color:#f8fafc !important; box-shadow:0 16px 32px rgba(15,23,42,0.28);">
                        <div style="display:flex; align-items:center; gap:10px; font-weight:900; font-size:0.9rem; color:#ccff00 !important;">
                            <i class="fas fa-spinner fa-spin" style="color:#ccff00 !important;"></i>
                            <span>🏛️ JEFE DE GABINETE REVISANDO TU DIRECTRIZ EN SITUATION ROOM...</span>
                        </div>
                        <div style="font-size:0.76rem; color:#cbd5e1 !important; margin-top:6px;">
                            Analizando intención real, puntos ciegos Red-Team, rentabilidad en pista y arquitectura en App antes de producir nada.
                        </div>
                    </div>
                `;
            }
            const brf = engine.pendingBriefReview;
            if (!brf) return '';
            const modes = [
                { id: 'product_innovation', label: '🛠️ Arquitectura Producto, UX & Mejora App' },
                { id: 'padel_event_engineering', label: '🏟️ Ingeniería de Eventos & Formatos Pádel' },
                { id: 'growth_marketing', label: '🚀 Marketing, Captación WhatsApp & Ocupación' },
                { id: 'club_b2b_strategy', label: '💼 Dirección Club, Alianzas & B2B' },
                { id: 'retention_community', label: '💎 Fidelización, Comunidad & Ranking ELO' },
                { id: 'hybrid_executive', label: '🏛️ Plan Maestro Integral (Producto + Club + Mkt)' }
            ];
            const selectedCount = (brf.plannedDeliverables || []).filter(d => d && d.selected !== false).length;

            return `
                <div id="c20-brief-reviewer-panel" style="background:linear-gradient(145deg,#0b1120 0%,#0f172a 55%,#172554 100%); border:2px solid #ccff00; border-radius:18px; padding:1.15rem; color:#f8fafc !important; box-shadow:0 20px 40px rgba(15,23,42,0.35); display:flex; flex-direction:column; gap:0.95rem;">
                    <div style="display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:10px; border-bottom:1px solid rgba(255,255,255,0.12); padding-bottom:0.8rem;">
                        <div>
                            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                                <span style="font-size:0.64rem; font-weight:900; padding:3px 9px; border-radius:999px; background:#ccff00; color:#0f172a !important; letter-spacing:0.6px;">
                                    🏛️ REVISOR ESTRATÉGICO PRE-COMITÉ · CHIEF OF STAFF
                                </span>
                                <span style="font-size:0.64rem; font-weight:800; padding:3px 9px; border-radius:999px; background:rgba(56,189,248,0.18); color:#7dd3fc !important; border:1px solid rgba(56,189,248,0.4);">
                                    ${esc(brf.engineUsed || 'Motor Estratégico Somos 5.0')}
                                </span>
                            </div>
                            <h4 style="margin:7px 0 2px; font-size:1.05rem; font-weight:900; color:#ffffff !important;">${esc(brf.codename)}</h4>
                            <div style="font-size:0.74rem; color:#94a3b8 !important;">Foco detectado: <strong style="color:#e2e8f0 !important;">${esc(brf.targetTopicLabel)}</strong></div>
                        </div>
                        <div style="text-align:right; background:rgba(15,23,42,0.75); border:1px solid rgba(204,255,0,0.45); border-radius:12px; padding:7px 12px;">
                            <div style="font-size:0.62rem; font-weight:800; color:#94a3b8 !important;">PRECISIÓN BRIEF</div>
                            <div style="font-size:1.15rem; font-weight:900; color:#ccff00 !important;">${brf.clarityScore || 85}/100</div>
                            <div style="font-size:0.61rem; font-weight:800; color:#4ade80 !important;">${esc(brf.impactVerdict || '')}</div>
                        </div>
                    </div>

                    <div class="c20-rev-split">
                        <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.14); border-radius:12px; padding:0.85rem; min-width:0;">
                            <div style="font-size:0.68rem; font-weight:900; color:#ccff00 !important; letter-spacing:0.5px;">🎯 INTERPRETACIÓN REAL DE TU PETICIÓN</div>
                            <div style="font-size:0.8rem; font-weight:700; color:#ffffff !important; margin-top:5px; line-height:1.45; overflow-wrap:anywhere;">${esc(brf.understoodGoal)}</div>
                            <div style="font-size:0.74rem; color:#cbd5e1 !important; margin-top:6px; line-height:1.42; overflow-wrap:anywhere;">${esc(brf.executiveThesis)}</div>
                            <div style="margin-top:9px;">
                                <label style="display:block; font-size:0.65rem; font-weight:800; color:#94a3b8 !important; margin-bottom:4px;">MODO ESTRATÉGICO (puedes cambiarlo):</label>
                                <select onchange="window.Community20UI.setBriefMissionMode(this.value)" style="width:100%; background:#0f172a; color:#ffffff !important; border:1px solid #475569; border-radius:9px; padding:6px 9px; font-size:0.74rem; font-weight:700;">
                                    ${modes.map(m => `<option value="${m.id}" ${brf.missionMode === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
                                </select>
                            </div>
                        </div>

                        <div style="background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.4); border-radius:12px; padding:0.85rem; min-width:0;">
                            <div style="font-size:0.68rem; font-weight:900; color:#fbbf24 !important; letter-spacing:0.5px;">⚠️ AUDITORÍA CRÍTICA · PUNTOS CIEGOS (RED-TEAM)</div>
                            <ul style="margin:7px 0 0; padding-left:1.1rem; display:flex; flex-direction:column; gap:6px;">
                                ${(brf.blindSpots || []).map(bs => `<li style="font-size:0.75rem; color:#fde68a !important; line-height:1.4; overflow-wrap:anywhere;">${esc(bs)}</li>`).join('')}
                            </ul>
                        </div>
                    </div>

                    <div>
                        <div style="font-size:0.7rem; font-weight:900; color:#ccff00 !important; letter-spacing:0.5px; margin-bottom:7px;">
                            🧭 ELIGE EL ENFOQUE ESTRATÉGICO ANTES DE PRODUCIR (3 PROPUESTAS):
                        </div>
                        <div class="c20-rev-angles">
                            ${(brf.strategicAngles || []).map(ang => {
                                const isSel = brf.selectedAngleId === ang.id;
                                return `
                                    <button type="button" onclick="window.Community20UI.selectBriefAngle('${esc(ang.id)}')" style="text-align:left; cursor:pointer; background:${isSel ? 'rgba(204,255,0,0.14)' : 'rgba(255,255,255,0.04)'}; border:${isSel ? '2px solid #ccff00' : '1px solid rgba(255,255,255,0.16)'}; border-radius:12px; padding:10px 11px; color:#ffffff !important; transition:all 0.15s; min-width:0; width:100%;">
                                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                                            <span style="font-size:0.62rem; font-weight:900; padding:2px 7px; border-radius:999px; background:${isSel ? '#ccff00' : 'rgba(255,255,255,0.12)'}; color:${isSel ? '#0f172a' : '#e2e8f0'} !important;">
                                                ${esc(ang.impactTag || 'ENFOQUE')}
                                            </span>
                                            <span style="font-size:0.7rem; font-weight:900; color:${isSel ? '#ccff00' : '#94a3b8'} !important;">${isSel ? '● ACTIVO' : 'Elegir'}</span>
                                        </div>
                                        <div style="font-size:0.79rem; font-weight:900; color:#ffffff !important; line-height:1.3; overflow-wrap:anywhere;">${esc(ang.title)}</div>
                                        <div style="font-size:0.71rem; color:#cbd5e1 !important; margin-top:4px; line-height:1.38; overflow-wrap:anywhere;">${esc(ang.summary)}</div>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div>
                        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:6px; margin-bottom:7px;">
                            <span style="font-size:0.7rem; font-weight:900; color:#ccff00 !important; letter-spacing:0.5px;">
                                📦 ENTREGABLES EXACTOS QUE PRODUCIRÁ EL COMITÉ (${selectedCount}/${(brf.plannedDeliverables || []).length} ACTIVOS):
                            </span>
                            <span style="font-size:0.66rem; color:#94a3b8 !important;">Haz clic en cualquier tarjeta para activar / desactivar</span>
                        </div>
                        <div class="c20-rev-dels">
                            ${(brf.plannedDeliverables || []).map((del, idx) => {
                                const ag = engine.getAgentById(del.agentId) || { name: del.agentId, avatar: '🤖' };
                                const checked = del.selected !== false;
                                return `
                                    <div role="checkbox" tabindex="0" aria-checked="${checked ? 'true' : 'false'}" class="c20-del-card"
                                        onclick="window.Community20UI.toggleBriefDeliverable(${idx})"
                                        onkeydown="if(event.key===' '||event.key==='Enter'){event.preventDefault();window.Community20UI.toggleBriefDeliverable(${idx});}"
                                        style="background:${checked ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.5)'}; border:1.5px solid ${checked ? 'rgba(204,255,0,0.55)' : 'rgba(255,255,255,0.12)'}; opacity:${checked ? '1' : '0.55'};">
                                        <span class="c20-del-check" style="background:${checked ? '#ccff00' : 'rgba(15,23,42,0.9)'}; color:${checked ? '#0f172a' : 'transparent'} !important; border:1.5px solid ${checked ? '#ccff00' : '#475569'};">
                                            ${checked ? '✓' : ''}
                                        </span>
                                        ${render3DAgentFace(del.agentId, false, 40)}
                                        <div style="min-width:0; flex:1; overflow-wrap:anywhere;">
                                            <div style="font-size:0.77rem; font-weight:900; color:#ffffff !important; line-height:1.3;">${esc(del.title)}</div>
                                            <div style="font-size:0.66rem; font-weight:800; color:#ccff00 !important; margin-top:3px;">${esc(ag.name)} · ${esc(del.format)}</div>
                                            <div style="font-size:0.71rem; color:#cbd5e1 !important; margin-top:3px; line-height:1.38;">${esc(del.mandate)}</div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; gap:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.12);">
                        <div>
                            <label style="display:block; font-size:0.66rem; font-weight:800; color:#94a3b8 !important; margin-bottom:4px;">✏️ MATIZ O INSTRUCCIÓN EXTRA ANTES DE LANZAR (opcional):</label>
                            <input type="text" value="${esc(brf.founderAdjustments || '')}" oninput="window.Community20UI.setBriefFounderAdjustments(this.value)" placeholder="Ej: prioriza grupos de martes/jueves noche, ticket máximo 18€ y conecta con Suplentes SOS..." style="width:100%; background:#0f172a; color:#ffffff !important; border:1.5px solid #475569; border-radius:10px; padding:8px 11px; font-size:0.78rem; font-weight:600;">
                        </div>
                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                            <div style="display:flex; flex-wrap:wrap; gap:6px;">
                                <button type="button" class="c20-btn-mini" style="background:rgba(255,255,255,0.08); border-color:rgba(255,255,255,0.22); color:#f8fafc !important;" onclick="window.Community20UI.reReviewMission()">
                                    🔄 Re-analizar con mis ajustes
                                </button>
                                <button type="button" class="c20-btn-mini" style="background:transparent; border-color:rgba(248,113,113,0.45); color:#fca5a5 !important;" onclick="window.Community20UI.cancelBriefReview()">
                                    ✖️ Cancelar
                                </button>
                            </div>
                            <button type="button" class="c20-btn-neon" ${engine.isRunning || selectedCount === 0 ? 'disabled' : ''} onclick="window.Community20UI.approveAndLaunchBrief()">
                                <i class="fas fa-rocket"></i> 🚀 APROBAR BRIEF Y CONVOCAR COMITÉ (${selectedCount})
                            </button>
                        </div>
                    </div>
                </div>
            `;
        };

        return `
            <div style="display:flex; flex-direction:column; gap:1.1rem;">
                <!-- 1. OFICINA VIRTUAL PIXEL ART ISOMÉTRICA EN VIVO -->
                <div id="c20-pixel-office-mount"></div>

                ${engine.isRunning ? `
                    <div class="c20-live-monitor" style="padding:0.9rem 1.1rem;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                            <strong style="color:#ccff00 !important; font-size:0.82rem;">⚡ ${esc(engine.activePhase || 'EJECUTANDO CAMPAÑA')} · ${esc(engine.activeStepLabel || '')}</strong>
                            <span style="font-weight:900; color:#ccff00 !important;">${engine.progressPct || 15}%</span>
                        </div>
                        <div class="c20-progress-track">
                            <div class="c20-progress-fill" style="width:${Math.max(8, engine.progressPct || 15)}%;"></div>
                        </div>
                    </div>
                ` : ''}

                <!-- 2. PLAN OPERATIVO DIARIO REAL -->
                ${renderDailyOpsSection(engine)}

                <!-- 3. SALA DE JUNTAS & GENERADOR MANUAL DE CAMPAÑAS -->
                <details class="c20-card" ${(br.messages.length > 0 || engine.isReviewingBrief || engine.pendingBriefReview) ? 'open' : ''}>
                    <summary style="cursor:pointer; font-weight:900; font-size:0.95rem; color:#0f172a !important; list-style:none; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <span>👑 Directriz Manual al Comité & Sala de Juntas (Campañas, Flyers & Contenido)</span>
                        <span style="font-size:0.72rem; font-weight:800; color:#64748b !important;">Pulsa para expandir / ocultar ▾</span>
                    </summary>
                    <div style="margin-top:1rem;">
                ${renderBriefReviewerPanel()}
                <div class="c20-command-grid">
                <!-- Izquierda: Directriz al Comité + Revisor Pre-Envío + Pulso Real Firestore -->
                <div style="display:flex; flex-direction:column; gap:1rem;">
                    <div class="c20-card">
                        <div style="margin-bottom:10px;">
                            <h3 style="margin:0; font-size:1rem; font-weight:900; color:#0f172a !important;">👑 Convocar Comité de Dirección (NEXUS CEO)</h3>
                            <div style="font-size:0.78rem; color:#64748b !important; margin-top:2px;">
                                <strong>Jefe de Gabinete (Revisor Pre-Envío)</strong> + 8 Departamentos · 42 Agentes IA. Primero valida qué has pedido y qué van a construir antes de generar nada.
                            </div>
                        </div>

                        <textarea id="c20-mission-input" rows="3"
                            oninput="window.Community20UI.setMissionInput(this.value)"
                            placeholder="Escribe tu petición real (ej: 'cómo podemos mejorar la sección de entrenos', 'diseña una liga nocturna para empresas', 'captar jugadores por WhatsApp')..."
                            style="width:100%; padding:11px 13px; border:1.5px solid #cbd5e1; border-radius:12px; font-size:0.84rem; font-weight:600; font-family:Inter, sans-serif; resize:vertical;">${esc(uiState.missionInput)}</textarea>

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
                                    : `Listo · Pasa primero por el Revisor Pre-Comité`}
                            </div>
                            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:7px;">
                                <button type="button" class="c20-btn-mini" ${engine.isRunning || engine.isReviewingBrief ? 'disabled' : ''} onclick="window.Community20UI.launchMission()" title="Generar sin pasar por el Revisor">
                                    ⚡ Lanzar directo
                                </button>
                                <button type="button" class="c20-btn-neon" ${engine.isRunning || engine.isReviewingBrief ? 'disabled' : ''} onclick="window.Community20UI.reviewMission()">
                                    <i class="fas ${engine.isReviewingBrief ? 'fa-spinner fa-spin' : 'fa-landmark'}"></i>
                                    ${engine.isReviewingBrief ? 'REVISANDO BRIEF...' : '🏛️ REVISAR BRIEF CON JEFE DE GABINETE'}
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Pulso Real de Firestore -->
                    <div class="c20-card">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                            <h3 style="margin:0; font-size:0.95rem; font-weight:900; color:#0f172a !important;">📡 Datos Reales de la App (Entrada para ATLAS & VORTEX)</h3>
                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.refreshPulse()">
                                <i class="fas fa-sync-alt"></i> Actualizar
                            </button>
                        </div>
                        ${!pulse ? `
                            <div style="font-size:0.8rem; color:#64748b !important;">Leyendo estado real de Firestore...</div>
                        ` : `
                            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(125px, 1fr)); gap:8px; margin-bottom:10px;">
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:11px; padding:10px;">
                                    <div style="font-size:0.66rem; font-weight:800; color:#64748b !important;">JUGADORES</div>
                                    <div style="font-size:1.2rem; font-weight:900; color:#0f172a !important;">${pulse.totalPlayers}</div>
                                </div>
                                <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:11px; padding:10px;">
                                    <div style="font-size:0.66rem; font-weight:800; color:#0369a1 !important;">AMERICANAS</div>
                                    <div style="font-size:1.2rem; font-weight:900; color:#0284c7 !important;">${pulse.openAmericanas.length}</div>
                                </div>
                                <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:11px; padding:10px;">
                                    <div style="font-size:0.66rem; font-weight:800; color:#15803d !important;">ENTRENOS</div>
                                    <div style="font-size:1.2rem; font-weight:900; color:#15803d !important;">${pulse.openEntrenos.length}</div>
                                </div>
                            </div>
                            ${pulse.topPlayers && pulse.topPlayers.length > 0 ? `
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px; margin-bottom:8px; font-size:0.76rem;">
                                    <strong style="color:#0f172a !important;">🏆 Top Ranking actual (usado por CHRONO):</strong>
                                    <span style="color:#475569 !important; margin-left:4px;">
                                        ${pulse.topPlayers.map((p, i) => `${i + 1}º ${esc(p.name)}`).join(' · ')}
                                    </span>
                                </div>
                            ` : ''}
                            ${pulse.lowFillEvents.length > 0 ? `
                                <div style="display:flex; flex-direction:column; gap:6px;">
                                    ${pulse.lowFillEvents.slice(0, 3).map(ev => `
                                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; background:#fffbeb; border:1px solid #fde68a; border-radius:10px; font-size:0.78rem;">
                                            <div style="min-width:0;">
                                                <strong style="color:#0f172a !important;">${esc(ev.kind)}: ${esc(ev.name)}</strong>
                                                <div style="font-size:0.7rem; color:#64748b !important;">${esc(ev.club)} · ${esc(ev.date)} ${esc(ev.time)}</div>
                                            </div>
                                            <span style="background:#f59e0b; color:#0f172a !important; font-weight:900; font-size:0.7rem; padding:3px 8px; border-radius:999px; white-space:nowrap;">
                                                ${ev.fillPct}% lleno
                                            </span>
                                        </div>
                                    `).join('')}
                                </div>
                            ` : `
                                <div style="font-size:0.78rem; color:#15803d !important; font-weight:700;">✅ Todos los eventos activos al día.</div>
                            `}
                        `}
                    </div>
                </div>

                <!-- Derecha: SALA DE JUNTAS EN VIVO (Debate real de los Jefes) -->
                <div class="c20-boardroom">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <div>
                            <div style="font-size:0.95rem; font-weight:900; color:#ccff00 !important;">🏢 Sala de Juntas · Comité de Dirección</div>
                            <div style="font-size:0.72rem; opacity:0.75;">Los jefes deciden juntos para que todos los departamentos vayan a una</div>
                        </div>
                        <span style="font-size:0.68rem; font-weight:900; background:rgba(204,255,0,0.16); color:#ccff00 !important; padding:3px 9px; border-radius:999px; border:1px solid rgba(204,255,0,0.4);">
                            ${br.messages.length > 0 ? 'ACTA ACTIVA' : 'EN ESPERA'}
                        </span>
                    </div>

                    ${br.campaign ? `
                        <div class="c20-campaign-banner">
                            <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                                <div>
                                    <div style="font-size:0.66rem; font-weight:900; color:#ccff00 !important; letter-spacing:0.8px;">🎯 ${esc(br.campaign.intentLabel || 'CAMPAÑA ÚNICA APROBADA POR NEXUS')}</div>
                                    <div style="font-size:0.92rem; font-weight:900; margin-top:2px;">${esc(br.campaign.codename)}</div>
                                </div>
                                <button type="button" class="c20-btn-neon" style="padding:8px 13px; font-size:0.74rem;" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.executeAutonomousPlan()" title="Los agentes ejecutan automáticamente las acciones internas de esta campaña">
                                    <i class="fas fa-robot"></i> EJECUTAR PLAN AUTÓNOMO
                                </button>
                            </div>
                            <div style="font-size:0.75rem; opacity:0.9; margin-top:5px;">${esc(br.campaign.directive)}</div>
                        </div>
                    ` : ''}

                    <div class="c20-meeting-feed">
                        ${br.messages.length === 0 ? `
                            <div style="text-align:center; padding:2.2rem 1rem; opacity:0.75; font-size:0.8rem;">
                                Pulsa <strong>REUNIR COMITÉ Y GENERAR CAMPAÑA</strong> para ver a ATLAS, VORTEX, CHRONO, LUNA, AURA y NEXUS debatir con datos reales y pactar la campaña de la semana.
                            </div>
                        ` : br.messages.map(m => `
                            <div class="c20-meeting-msg" style="border-left-color:${esc(m.deptColor || '#ccff00')}; display:flex; align-items:flex-start; gap:10px;">
                                ${render3DAgentFace(m.agentId, engine.isRunning && engine.activeAgentId === m.agentId, 46)}
                                <div style="flex:1; min-width:0;">
                                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:3px;">
                                        <strong style="color:#ccff00 !important;">${esc(m.speaker)} <span style="opacity:0.75; font-weight:600; color:#cbd5e1 !important;">· ${esc(m.role)}</span></strong>
                                    </div>
                                    <div>${esc(m.text)}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
            </div>
            </details>
            </div>
        `;
    }

    // ========================================================
    // TAB 2: ORGANIGRAMA CORPORATIVO (13 AGENTES · 4 DPTOS)
    // ========================================================
    function renderOrgTab(engine) {
        const org = window.COMMUNITY_20_ORG;
        const ceoState = engine.agentStates[org.ceo.id] || { enabled: true, status: 'idle', tasksDone: 0 };
        const coordState = engine.agentStates[org.coordinator.id] || { enabled: true, status: 'idle', tasksDone: 0 };

        return `
            <div class="c20-org-tier">
                <!-- NIVEL 1: CEO -->
                <div class="c20-exec-card" style="border-color:#f59e0b; background:linear-gradient(135deg, #fffbeb 0%, #ffffff 70%);">
                    <div style="display:flex; align-items:center; gap:13px; flex:1; min-width:220px;">
                        ${render3DAgentFace(org.ceo.id, ceoState.status === 'working', 70)}
                        <div>
                            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <span style="font-size:0.65rem; font-weight:900; padding:2px 8px; border-radius:999px; background:#f59e0b; color:#0f172a !important;">NIVEL 1 · CEO</span>
                                ${statusBadgeHtml(ceoState.status)}
                            </div>
                            <div style="font-weight:900; font-size:1.06rem; color:#0f172a !important; margin-top:3px;">${org.ceo.name} · ${org.ceo.role}</div>
                            <div style="font-size:0.76rem; color:#475569 !important; margin-top:2px;">${esc(org.ceo.mission)}</div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">DECISIONES</div>
                        <div style="font-size:1.2rem; font-weight:900; color:#0f172a !important;">${ceoState.tasksDone || 0}</div>
                    </div>
                </div>

                <div class="c20-org-connector"></div>

                <!-- NIVEL 2: COO / CONTROL CALIDAD -->
                <div class="c20-exec-card" style="border-color:#0284c7; background:linear-gradient(135deg, #f0f9ff 0%, #ffffff 70%);">
                    <div style="display:flex; align-items:center; gap:13px; flex:1; min-width:220px;">
                        ${render3DAgentFace(org.coordinator.id, coordState.status === 'working', 64)}
                        <div>
                            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <span style="font-size:0.65rem; font-weight:900; padding:2px 8px; border-radius:999px; background:#0284c7; color:#ffffff !important;">NIVEL 2 · COO & QA</span>
                                ${statusBadgeHtml(coordState.status)}
                            </div>
                            <div style="font-weight:900; font-size:1.02rem; color:#0f172a !important; margin-top:3px;">${org.coordinator.name} · ${org.coordinator.role}</div>
                            <div style="font-size:0.76rem; color:#475569 !important; margin-top:2px;">${esc(org.coordinator.mission)}</div>
                        </div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">AUDITORÍAS</div>
                        <div style="font-size:1.2rem; font-weight:900; color:#0284c7 !important;">${coordState.tasksDone || 0}</div>
                    </div>
                </div>

                <div class="c20-org-connector"></div>

                <!-- NIVEL 3: 4 DEPARTAMENTOS (JEFE + ESPECIALISTAS) -->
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
                                    const am = audienceMeta(ag.audience);
                                    return `
                                        <div class="c20-agent-row" style="${st.enabled ? '' : 'opacity:0.55;'}">
                                            <div style="display:flex; align-items:center; gap:11px; min-width:0;">
                                                ${render3DAgentFace(ag.id, st.status === 'working', 56)}
                                                <div style="min-width:0;">
                                                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                                                        <strong style="font-size:0.84rem; color:#0f172a !important;">${esc(ag.name)}</strong>
                                                        ${ag.isLead ? `<span style="font-size:0.6rem; font-weight:900; background:#0f172a; color:#ccff00 !important; padding:2px 6px; border-radius:6px;">JEFE DPTO</span>` : ''}
                                                        <span style="font-size:0.7rem; color:#475569 !important; font-weight:700;">· ${esc(ag.role)}</span>
                                                    </div>
                                                    <div style="font-size:0.71rem; color:#64748b !important; margin-top:2px;">${esc(ag.specialty)}</div>
                                                    <div style="margin-top:4px; display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                                                        <span class="c20-status-badge" style="background:${am.bg}; color:${am.fg} !important; border:1px solid ${am.border};">${am.label}</span>
                                                        ${statusBadgeHtml(st.status)}
                                                    </div>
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

    // ========================================================
    // TAB 3: FÁBRICA DE CONTENIDO (SEPARACIÓN ESTRICTA POR DESTINO)
    // ========================================================
    function renderContentCard(it, isApprovedView = false) {
        const aud = resolveAudience(it);
        const am = audienceMeta(aud, it.channel || '');
        const isInternal = aud === 'internal';
        const isAppBlog = aud === 'app_blog';
        const isAppPush = aud === 'app_push';
        const isSocial = aud === 'social';
        const isFlyer = aud === 'flyer' || Boolean(it.flyerConfig);
        const flyerPreview = isFlyer && it.flyerConfig ? window.CommunitySomos20.generateFlyerDataUrl(it.flyerConfig) : null;

        const statusColors = {
            draft: { bg: '#fef3c7', fg: '#b45309', label: 'BORRADOR' },
            pending_approval: { bg: '#fff7ed', fg: '#c2410c', label: 'PENDIENTE VALIDACIÓN' },
            approved: { bg: '#dcfce7', fg: '#15803d', label: isInternal ? 'REVISADO' : 'LISTO' },
            published: { bg: '#dbeafe', fg: '#1d4ed8', label: it.executedByAI ? 'EJECUTADO IA' : (isInternal ? 'APLICADO' : 'PUBLICADO') }
        };
        const st = statusColors[it.status] || statusColors.draft;
        const borderStyle = it.status === 'approved'
            ? 'border-color:#86efac; box-shadow:0 6px 20px rgba(22,163,74,0.08);'
            : (it.status === 'published' ? 'border-color:#93c5fd;' : `border-top:4px solid ${am.fg};`);

        return `
            <div class="c20-content-card" style="${borderStyle}">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                    <span class="c20-status-badge" style="background:${am.bg}; color:${am.fg} !important; border:1px solid ${am.border};" title="${esc(am.hint)}">${am.label}</span>
                    <span class="c20-status-badge" style="background:${st.bg}; color:${st.fg} !important;">${st.label}</span>
                </div>

                <div style="display:flex; align-items:center; gap:10px;">
                    ${render3DAgentFace(it.agentId, false, 48)}
                    <div style="min-width:0;">
                        <div style="font-weight:900; font-size:0.93rem; color:#0f172a !important; line-height:1.3;">${esc(it.title)}</div>
                        <div style="font-size:0.71rem; color:#64748b !important; margin-top:3px;">
                            ${esc(it.agentName)} · ${esc(it.format || 'Contenido')}${it.campaignName ? ` · <strong style="color:#0f172a !important;">${esc(it.campaignName)}</strong>` : ''}
                        </div>
                    </div>
                </div>

                ${flyerPreview ? `
                    <div style="background:#0f172a; border-radius:12px; padding:8px; text-align:center;">
                        <img src="${flyerPreview}" alt="Flyer HD SomosPadel" style="max-height:240px; width:auto; border-radius:8px; display:inline-block; box-shadow:0 8px 20px rgba(0,0,0,0.4);">
                    </div>
                ` : `
                    <div class="c20-content-body">${esc(it.body)}</div>
                `}

                ${it.qaNote ? `
                    <div style="font-size:0.69rem; font-weight:700; color:#475569 !important; background:#f8fafc; padding:5px 9px; border-radius:8px; border:1px solid #e2e8f0;">
                        ${esc(it.qaNote)}
                    </div>
                ` : ''}

                <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:auto;">
                    ${isFlyer ? `
                        <button type="button" class="c20-btn-mini" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a;" onclick="window.Community20UI.downloadFlyer('${it.id}')">
                            <i class="fas fa-download" style="color:#ccff00 !important;"></i> Descargar Flyer HD (PNG)
                        </button>
                    ` : `
                        <button type="button" class="c20-btn-mini" onclick="window.Community20UI.copyContent('${it.id}')">
                            <i class="fas fa-copy"></i> Copiar
                        </button>
                    `}

                    ${it.status === 'draft' && !isFlyer ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#86efac; background:#f0fdf4; color:#15803d !important;" onclick="window.Community20UI.approveContent('${it.id}')">
                            <i class="fas fa-check"></i> ${isInternal ? 'Marcar revisado' : 'Aprobar'}
                        </button>
                    ` : ''}

                    ${isSocial ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#86efac; background:#ecfdf5; color:#047857 !important;" onclick="window.Community20UI.shareWhatsApp('${it.id}')" title="Abrir WhatsApp con el mensaje ya escrito">
                            <i class="fab fa-whatsapp"></i> Enviar WhatsApp
                        </button>
                        <button type="button" class="c20-btn-mini" style="border-color:#fbcfe8; background:#fdf2f8; color:#be185d !important;" onclick="window.Community20UI.shareInstagram('${it.id}')" title="Copia el texto y abre Instagram">
                            <i class="fab fa-instagram"></i> Instagram
                        </button>
                    ` : ''}

                    ${it.agentId === 'gr_titan' ? `
                        <a href="dossier_clubes.html" target="_blank" class="c20-btn-mini" style="text-decoration:none; border-color:#fcd34d; background:#fffbeb; color:#b45309 !important;">
                            <i class="fas fa-file-pdf"></i> Abrir Dossier Clubes
                        </a>
                    ` : ''}

                    ${isAppPush ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#93c5fd; background:#eff6ff; color:#1d4ed8 !important;" onclick="window.Community20UI.publishBroadcast('${it.id}')" title="Enviar a la Bandeja de Validación Final de Álex (0 jugadores notificados hasta aprobar)">
                            <i class="fas fa-shield-halved"></i> ${it.queuedPushId ? 'Re-enviar a Validación Push' : '🛡️ Enviar a Validación Push'}
                        </button>
                    ` : ''}

                    ${isAppBlog ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#c4b5fd; background:#f5f3ff; color:#6d28d9 !important;" onclick="window.Community20UI.publishBlog('${it.id}')" title="Publicar en la portada / Blog de la App">
                            <i class="fas fa-newspaper"></i> ${it.publishedBlogId ? 'Actualizar Portada' : 'Portada / Blog App'}
                        </button>
                    ` : ''}

                    ${(isAppBlog && it.publishedBlogId) ? `
                        <a href="index.html?article=${encodeURIComponent(it.publishedBlogId)}" target="_blank" class="c20-btn-mini" style="text-decoration:none; background:#10b981; border-color:#10b981; color:#ffffff !important;">
                            <i class="fas fa-eye" style="color:#ffffff !important;"></i> Ver en App ↗
                        </a>
                    ` : ''}

                    ${it.status === 'approved' ? `
                        <button type="button" class="c20-btn-mini" style="border-color:#0f172a; background:#0f172a; color:#ccff00 !important;" onclick="window.Community20UI.markPublished('${it.id}')">
                            <i class="fas fa-check-double" style="color:#ccff00 !important;"></i> ${isInternal ? 'Ya aplicado' : 'Hecho'}
                        </button>
                    ` : ''}

                    ${it.status !== 'draft' ? `
                        <button type="button" class="c20-btn-mini" onclick="window.Community20UI.backToDraft('${it.id}')" title="Devolver a borrador">
                            <i class="fas fa-rotate-left"></i>
                        </button>
                    ` : ''}

                    <button type="button" class="c20-btn-mini" style="border-color:#fde68a; background:#fffbeb; color:#b45309 !important;" onclick="window.Community20UI.promoteContentToDailyOp('${it.id}')" title="Enviar esta pieza a Tu Plan Operativo de Hoy">
                        📌 Plan de Hoy
                    </button>

                    <button type="button" class="c20-btn-mini" style="margin-left:auto; color:#dc2626 !important; border-color:#fecaca;" onclick="window.Community20UI.deleteContent('${it.id}')" title="Eliminar">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderContentTab(engine) {
        const counts = {
            all: engine.contentItems.length,
            app_player: engine.contentItems.filter(it => { const a = resolveAudience(it); return a === 'app_blog' || a === 'app_push'; }).length,
            social: engine.contentItems.filter(it => { const a = resolveAudience(it); return a === 'social' || a === 'flyer'; }).length,
            internal: engine.contentItems.filter(it => resolveAudience(it) === 'internal').length,
            drafts: engine.contentItems.filter(it => !it.status || it.status === 'draft').length
        };

        const items = engine.contentItems.filter(it => {
            const aud = resolveAudience(it);
            if (uiState.contentFilter === 'app_player' && aud !== 'app_blog' && aud !== 'app_push') return false;
            if (uiState.contentFilter === 'social' && aud !== 'social' && aud !== 'flyer') return false;
            if (uiState.contentFilter === 'internal' && aud !== 'internal') return false;
            if (uiState.statusFilter !== 'all' && it.status !== uiState.statusFilter) return false;
            return true;
        });

        const filters = [
            { id: 'all', label: `Todos (${counts.all})` },
            { id: 'app_player', label: `🗞️ Acciones en App (${counts.app_player})` },
            { id: 'social', label: `📲 WhatsApp, Flyers & Redes (${counts.social})` },
            { id: 'internal', label: `🔒 Dirección Interna (${counts.internal})` }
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
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${counts.drafts > 0 ? `
                            <button type="button" class="c20-btn-mini" style="border-color:#fecaca; color:#dc2626 !important;" onclick="window.Community20UI.clearDrafts()" title="Borra todos los borradores antiguos para empezar limpio">
                                <i class="fas fa-broom"></i> Limpiar borradores (${counts.drafts})
                            </button>
                        ` : ''}
                        ${counts.all > 0 ? `
                            <button type="button" id="c20-btn-clear-all-content" class="c20-btn-mini" style="background:#fef2f2; border-color:#fca5a5; color:#dc2626 !important; font-weight:900;" onclick="window.Community20UI.clearAllContent()" title="Borra TODAS las piezas de esta pestaña (borradores, pendientes, aprobados y publicados)">
                                <i class="fas fa-trash" style="color:#dc2626 !important;"></i> Borrar todo (${counts.all})
                            </button>
                        ` : ''}
                        <button type="button" class="c20-btn-neon" style="padding:8px 14px; font-size:0.78rem;" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.launchMission()">
                            <i class="fas fa-users-gear"></i> Nueva campaña del Comité
                        </button>
                    </div>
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
                        <div style="font-size:2.2rem; margin-bottom:8px;">🏢</div>
                        <h3 style="margin:0 0 6px; font-weight:900; color:#0f172a !important;">Sin piezas en este filtro</h3>
                        <p style="margin:0; font-size:0.84rem; color:#64748b !important;">
                            Pulsa <strong>Nueva campaña del Comité</strong> para que los 4 departamentos trabajen juntos y generen un pack limpio y útil.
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
                <div class="c20-card" style="border-top:4px solid #10b981;">
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:1rem;">
                        <div>
                            <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#0f172a !important;">✅ Aprobados · Listos para Publicar (${approved.length})</h3>
                            <div style="font-size:0.78rem; color:#64748b !important; margin-top:2px;">
                                Solo las piezas marcadas como <strong>🗞️ Portada / Blog App</strong> o <strong>🔔 Campana App</strong> se publican a los jugadores. Las de Redes son para copiar a Instagram/WhatsApp.
                            </div>
                        </div>
                        <a href="index.html" target="_blank" class="c20-btn-mini" style="text-decoration:none; background:#0f172a; color:#ccff00 !important; border-color:#0f172a;">
                            <i class="fas fa-arrow-up-right-from-square" style="color:#ccff00 !important;"></i> Abrir App
                        </a>
                    </div>

                    ${approved.length === 0 ? `
                        <div style="text-align:center; padding:2rem 1rem; background:#f8fafc; border-radius:14px; border:1.5px dashed #cbd5e1; color:#64748b !important; font-size:0.84rem;">
                            Aún no tienes piezas en Aprobados. Ve a <strong>Fábrica de Contenido</strong> y aprueba las que quieras lanzar.
                        </div>
                    ` : `
                        <div class="c20-content-grid">
                            ${approved.map(it => renderContentCard(it, true)).join('')}
                        </div>
                    `}
                </div>

                <div class="c20-card" style="border-top:4px solid #3b82f6;">
                    <h3 style="margin:0 0 0.85rem; font-size:1rem; font-weight:900; color:#0f172a !important;">🚀 Historial de Publicados (${published.length})</h3>
                    ${published.length === 0 ? `
                        <div style="font-size:0.82rem; color:#64748b !important;">
                            Aquí aparecerán las piezas publicadas en la App o marcadas como Ya publicadas.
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
                        Todos los departamentos usan esta identidad para mantener una sola voz en la App, Instagram y tu Marca Personal.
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
                    <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">CTA PRINCIPAL</label>
                    <input type="text" name="ctaMain" value="${esc(dna.ctaMain)}" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600;">
                </div>

                <div>
                    <label style="display:block; font-size:0.72rem; font-weight:900; color:#475569 !important; margin-bottom:4px;">HASHTAGS BASE BARCELONA</label>
                    <input type="text" name="hashtags" value="${esc(dna.hashtags)}" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600;">
                </div>

                <div id="c20-gemini-config-box" style="background:#f8fafc; border:1.5px solid ${uiState.geminiKeyMasked ? '#86efac' : '#cbd5e1'}; border-radius:14px; padding:14px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                        <label for="c20-gemini-key-input" style="display:block; font-size:0.74rem; font-weight:900; color:#0f172a !important; margin:0;">
                            🤖 GEMINI API KEY (IA GENERATIVA EN VIVO)
                        </label>
                        <span style="font-size:0.65rem; font-weight:900; padding:3px 9px; border-radius:999px; ${uiState.geminiKeyMasked ? 'background:#dcfce7; color:#15803d !important; border:1px solid #86efac;' : 'background:#e2e8f0; color:#475569 !important; border:1px solid #cbd5e1;'}">
                            ${uiState.geminiKeyMasked ? '✅ GEMINI LIVE ACTIVO' : '⚪ MOTOR LOCAL 4.0'}
                        </span>
                    </div>

                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px; font-size:0.71rem; color:#475569 !important;">
                        <span>Conecta tu clave de Google AI Studio para redacción 100% nueva y diaria en los 20 agentes y el Auto-Blog.</span>
                        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:5px; background:#0f172a; color:#ccff00 !important; padding:5px 10px; border-radius:8px; font-weight:850; font-size:0.68rem; text-decoration:none; white-space:nowrap;">
                            <i class="fas fa-key" style="color:#ccff00 !important;"></i> Obtener API Key en AI Studio ↗
                        </a>
                    </div>

                    <div style="display:flex; gap:6px; align-items:center; margin-bottom:8px;">
                        <input id="c20-gemini-key-input" type="${uiState.geminiKeyVisible ? 'text' : 'password'}" name="geminiApiKey" value="${esc(uiState.geminiKeyMasked)}" placeholder="AIzaSy... (si la dejas vacía se usa el Motor Editorial Somos 4.0)" autocomplete="off" style="flex:1; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:600; background:#ffffff; color:#0f172a !important;">
                        <button type="button" id="c20-gemini-eye-btn" class="c20-btn-mini" onclick="window.Community20UI.toggleGeminiKeyVisibility()" title="Mostrar / ocultar API Key" style="padding:9px 11px; white-space:nowrap;">
                            <i class="fas ${uiState.geminiKeyVisible ? 'fa-eye-slash' : 'fa-eye'}"></i>
                        </button>
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
                        <div style="flex:1; min-width:210px;">
                            <label for="c20-gemini-model-select" style="display:block; font-size:0.64rem; font-weight:850; color:#64748b !important; margin-bottom:3px;">MODELO PREFERIDO</label>
                            <select id="c20-gemini-model-select" name="geminiModel" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700; font-size:0.76rem; background:#ffffff; color:#0f172a !important;">
                                <option value="auto" ${uiState.geminiModel === 'auto' ? 'selected' : ''}>Automático (Gemini 2.5 Flash → 2.0 Flash)</option>
                                <option value="gemini-2.5-flash" ${uiState.geminiModel === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash (Recomendado)</option>
                                <option value="gemini-2.0-flash" ${uiState.geminiModel === 'gemini-2.0-flash' ? 'selected' : ''}>gemini-2.0-flash</option>
                                <option value="gemini-2.5-flash-lite" ${uiState.geminiModel === 'gemini-2.5-flash-lite' ? 'selected' : ''}>gemini-2.5-flash-lite (Ultra rápido)</option>
                            </select>
                        </div>
                        <div style="display:flex; gap:6px; align-items:flex-end; padding-top:15px;">
                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.testGeminiKey()" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a; padding:9px 13px; font-weight:900;">
                                <i class="fas fa-bolt" style="color:#ccff00 !important;"></i> Probar Conexión
                            </button>
                            ${uiState.geminiKeyMasked ? `
                                <button type="button" class="c20-btn-mini" onclick="window.Community20UI.clearGeminiKey()" style="background:#fef2f2; color:#dc2626 !important; border-color:#fecaca; padding:9px 11px; font-weight:850;" title="Eliminar API Key guardada">
                                    <i class="fas fa-trash-can" style="color:#dc2626 !important;"></i> Desconectar
                                </button>
                            ` : ''}
                        </div>
                    </div>

                    <div id="c20-gemini-test-result">${renderGeminiTestResultHtml()}</div>

                    <div style="font-size:0.72rem; color:#64748b !important; margin-top:7px;">
                        ${uiState.geminiKeyMasked ? '✅ API Key de Gemini activa para todos los departamentos y guardada de forma segura (solo Staff).' : 'ℹ️ Funcionando con Motor Editorial Somos 4.0 + datos reales de Firestore.'}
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

    // ========================================================
    // TAB 6: DIAGNÓSTICO REAL DE LA APP & ROADMAP DE DESARROLLO
    // ========================================================
    function renderDiagnosisTab(engine) {
        const diag = engine.diagnosis;
        if (!diag) {
            return `
                <div class="c20-card" style="text-align:center; padding:2.5rem 1.5rem;">
                    <div style="font-size:2rem; margin-bottom:8px;">🔎</div>
                    <h3 style="margin:0 0 8px; font-weight:900; color:#0f172a !important;">Escaneando el estado real de tu App...</h3>
                    <p style="margin:0 0 14px; font-size:0.84rem; color:#64748b !important;">
                        Pulsa para que ATLAS y NEXUS auditen jugadores, niveles, eventos, portada, notificaciones y tienda en Firestore.
                    </p>
                    <button type="button" class="c20-btn-neon" onclick="window.Community20UI.runAppAudit()">
                        <i class="fas fa-radar"></i> ESCANEAR APP AHORA
                    </button>
                </div>
            `;
        }

        const score = diag.healthScore || 0;
        const scoreColor = score >= 75 ? '#15803d' : (score >= 45 ? '#b45309' : '#dc2626');
        const scoreBg = score >= 75 ? '#dcfce7' : (score >= 45 ? '#fef3c7' : '#fee2e2');
        const snap = diag.snapshot || {};
        const recs = diag.recommendations || [];
        const dismissedCount = typeof diag.dismissedCount === 'number'
            ? diag.dismissedCount
            : (Array.isArray(engine.dismissedRecommendationIds) ? engine.dismissedRecommendationIds.length : 0);

        const sevBadge = (sev) => {
            if (sev === 'critical') return '<span class="c20-status-badge" style="background:#fee2e2; color:#dc2626 !important; border:1px solid #fca5a5;">🔴 CRÍTICO</span>';
            if (sev === 'opportunity') return '<span class="c20-status-badge" style="background:#fef3c7; color:#b45309 !important; border:1px solid #fcd34d;">🟠 OPORTUNIDAD</span>';
            return '<span class="c20-status-badge" style="background:#dcfce7; color:#15803d !important; border:1px solid #86efac;">🟢 OPTIMIZACIÓN</span>';
        };

        const telemetryItems = [
            { label: 'Jugadores', val: snap.totalPlayers ?? 0 },
            { label: 'Sin nivel', val: snap.playersWithoutLevel ?? 0 },
            { label: 'Americanas', val: snap.openAmericanas ?? 0 },
            { label: 'Entrenos', val: snap.openEntrenos ?? 0 },
            { label: 'Portada Blog', val: snap.blogPostsCount ?? 0 },
            { label: 'Push Enviados', val: snap.broadcastsCount ?? 0 },
            { label: 'Productos Tienda', val: snap.storeProductsCount ?? 0 },
            { label: 'Pedidos Tienda', val: snap.storeOrdersCount ?? 0 },
            { label: 'Partidas Abiertas', val: snap.openMatchesCount ?? 0 },
            { label: 'Torneos', val: snap.tournamentsCount ?? 0 }
        ];

        return `
            <div style="display:flex; flex-direction:column; gap:1.1rem;">
                <!-- Cabecera Salud Global + 5 Pilares + Telemetría -->
                <div class="c20-card" style="border-top:4px solid ${scoreColor};">
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px; margin-bottom:14px;">
                        <div style="display:flex; align-items:center; gap:14px;">
                            <div style="width:74px; height:74px; border-radius:18px; background:${scoreBg}; border:2px solid ${scoreColor}; display:flex; flex-direction:column; align-items:center; justify-content:center; flex-shrink:0;">
                                <div style="font-size:1.55rem; font-weight:900; line-height:1; color:${scoreColor} !important;">${score}</div>
                                <div style="font-size:0.62rem; font-weight:900; color:${scoreColor} !important;">/ 100</div>
                            </div>
                            <div>
                                <div style="font-size:0.7rem; font-weight:900; color:#64748b !important; letter-spacing:0.6px;">RADIOGRAFÍA EN VIVO DE SOMOSPADEL.EU</div>
                                <h3 style="margin:2px 0 4px; font-size:1.12rem; font-weight:900; color:#0f172a !important;">Salud Actual de tu App & Qué Necesita Hoy</h3>
                                <div style="font-size:0.77rem; color:#475569 !important;">
                                    Auditado por ATLAS & NEXUS con datos reales de Firestore (${new Date(diag.generatedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}).
                                </div>
                            </div>
                        </div>
                        <div style="display:flex; flex-wrap:wrap; gap:8px;">
                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.runAppAudit()">
                                <i class="fas fa-sync-alt"></i> Re-escanear App ahora
                            </button>
                            <button type="button" class="c20-btn-neon" style="padding:9px 15px; font-size:0.78rem;" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.runFullAutopilot()">
                                <i class="fas fa-bolt"></i> Que la IA actúe sobre la prioridad nº1
                            </button>
                        </div>
                    </div>

                    <!-- 5 Pilares -->
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:14px;">
                        ${(diag.pillars || []).map(pl => {
                            const barCol = pl.score >= 75 ? '#10b981' : (pl.score >= 45 ? '#f59e0b' : '#ef4444');
                            return `
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:10px;">
                                    <div style="display:flex; justify-content:space-between; font-size:0.73rem; font-weight:800; color:#334155 !important; margin-bottom:6px;">
                                        <span>${esc(pl.label)}</span>
                                        <strong style="color:${barCol} !important;">${pl.score}%</strong>
                                    </div>
                                    <div style="height:7px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
                                        <div style="height:100%; width:${pl.score}%; background:${barCol}; border-radius:999px;"></div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>

                    <!-- Tira de Telemetría Real -->
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(105px, 1fr)); gap:7px;">
                        ${telemetryItems.map(t => `
                            <div style="background:#0f172a; border-radius:10px; padding:8px 10px; text-align:center;">
                                <div style="font-size:1.05rem; font-weight:900; color:#ccff00 !important;">${t.val}</div>
                                <div style="font-size:0.63rem; font-weight:700; color:#cbd5e1 !important; margin-top:2px;">${esc(t.label)}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Tarjetas de Qué Necesita la App y Cómo lo Desarrollamos -->
                <div>
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">
                        <h3 style="margin:0; font-size:1rem; font-weight:900; color:#0f172a !important;">
                            🛠️ Qué necesita tu App hoy y cómo lo podemos desarrollar (${recs.length} mejoras detectadas)
                        </h3>
                        <div style="display:flex; flex-wrap:wrap; gap:6px;">
                            ${dismissedCount > 0 ? `
                                <button type="button" class="c20-btn-mini" onclick="window.Community20UI.restoreRecommendations()" title="Volver a mostrar las propuestas eliminadas">
                                    <i class="fas fa-rotate-left"></i> Restaurar eliminadas (${dismissedCount})
                                </button>
                            ` : ''}
                            ${recs.length > 0 ? `
                                <button type="button" class="c20-btn-mini" style="background:#fef2f2; border-color:#fca5a5; color:#dc2626 !important;" onclick="window.Community20UI.clearAllRecommendations()" title="Borrar todas las propuestas detectadas">
                                    <i class="fas fa-trash" style="color:#dc2626 !important;"></i> Borrar todo (${recs.length})
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    ${recs.length === 0 ? `
                        <div class="c20-card" style="text-align:center; padding:2.5rem 1.5rem;">
                            <div style="font-size:2rem; margin-bottom:8px;">🧹</div>
                            <h4 style="margin:0 0 6px; font-weight:900; color:#0f172a !important;">No hay propuestas pendientes en el diagnóstico</h4>
                            <p style="margin:0 0 14px; font-size:0.83rem; color:#64748b !important;">
                                Has limpiado las tarjetas de propuestas. Puedes restaurarlas en cualquier momento o volver a escanear la App.
                            </p>
                            <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:8px;">
                                ${dismissedCount > 0 ? `
                                    <button type="button" class="c20-btn-mini" onclick="window.Community20UI.restoreRecommendations()">
                                        <i class="fas fa-rotate-left"></i> Restaurar eliminadas (${dismissedCount})
                                    </button>
                                ` : ''}
                                <button type="button" class="c20-btn-neon" style="padding:8px 14px; font-size:0.78rem;" onclick="window.Community20UI.runAppAudit()">
                                    <i class="fas fa-sync-alt"></i> Re-escanear App ahora
                                </button>
                            </div>
                        </div>
                    ` : `
                    <div class="c20-content-grid">
                        ${recs.map((rec, idx) => {
                            const owner = engine.getAgentById(rec.ownerAgentId);
                            return `
                                <div class="c20-content-card" style="border-top:4px solid ${rec.severity === 'critical' ? '#ef4444' : (rec.severity === 'opportunity' ? '#f59e0b' : '#10b981')};">
                                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                                        <span style="font-size:0.68rem; font-weight:900; color:#475569 !important; background:#f1f5f9; padding:3px 9px; border-radius:999px;">${esc(rec.area)}</span>
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            ${sevBadge(rec.severity)}
                                            <button type="button" class="c20-btn-mini" style="padding:4px 8px; background:#fef2f2; color:#dc2626 !important; border-color:#fca5a5;" onclick="window.Community20UI.deleteRecommendation('${esc(rec.id)}')" title="Borrar esta propuesta" aria-label="Borrar esta propuesta">
                                                <i class="fas fa-trash" style="color:#dc2626 !important;"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div style="display:flex; align-items:center; gap:11px;">
                                        ${render3DAgentFace(rec.ownerAgentId, false, 48)}
                                        <div style="min-width:0;">
                                            <div style="font-weight:900; font-size:0.93rem; color:#0f172a !important; line-height:1.28;">${esc(rec.title)}</div>
                                            <div style="font-size:0.7rem; color:#64748b !important; margin-top:2px;">
                                                Propuesto por <strong>${esc(owner ? owner.name : 'NEXUS')}</strong> · ${esc(owner ? owner.role : 'Dirección')}
                                            </div>
                                        </div>
                                    </div>

                                    <div style="display:flex; flex-direction:column; gap:7px; font-size:0.77rem; line-height:1.45;">
                                        <div style="background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; padding:8px 10px;">
                                            <strong style="color:#9a3412 !important;">🔎 Qué ha visto la IA en tu App:</strong>
                                            <div style="color:#334155 !important; margin-top:2px;">${esc(rec.detected)}</div>
                                        </div>
                                        <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:10px; padding:8px 10px;">
                                            <strong style="color:#075985 !important;">💡 Qué necesita la App:</strong>
                                            <div style="color:#334155 !important; margin-top:2px;">${esc(rec.whatAppNeeds)}</div>
                                        </div>
                                        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 10px; white-space:pre-line;">
                                            <strong style="color:#0f172a !important;">🛠️ Cómo lo podemos desarrollar:</strong>
                                            <div style="color:#1e293b !important; margin-top:2px;">${esc(rec.howToBuild)}</div>
                                        </div>
                                    </div>

                                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:auto; padding-top:4px;">
                                        ${rec.id === 'rec_gemini_key' ? `
                                            <button type="button" class="c20-btn-mini" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a;" onclick="window.Community20UI.openGeminiSetup()">
                                                <i class="fas fa-key" style="color:#ccff00 !important;"></i> Conectar Gemini API Key ahora
                                            </button>
                                        ` : ''}
                                        ${rec.autoMissionPrompt ? `
                                            <button type="button" class="c20-btn-mini" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a;" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.actOnRecommendation(${idx})">
                                                <i class="fas fa-bolt" style="color:#ccff00 !important;"></i> Activar Comité en esto
                                            </button>
                                        ` : ''}
                                        <button type="button" class="c20-btn-mini" onclick="window.Community20UI.copyDevSpec(${idx})" title="Copia el prompt técnico exacto para desarrollarlo en la App">
                                            <i class="fas fa-code"></i> Copiar Plan Técnico
                                        </button>
                                        <button type="button" class="c20-btn-mini" style="margin-left:auto; background:#fef2f2; color:#dc2626 !important; border-color:#fca5a5;" onclick="window.Community20UI.deleteRecommendation('${esc(rec.id)}')" title="Eliminar propuesta">
                                            <i class="fas fa-trash" style="color:#dc2626 !important;"></i> Borrar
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

    function renderView() {
        const content = document.getElementById('content-area');
        if (!content) return;

        if (!window.AdminPermissions || !window.AdminPermissions.isRealSuperAdmin() || window.AdminPermissions.isSimulating()) {
            window.AdminPermissions && window.AdminPermissions.renderNoAccessState('community_somos_20');
            return;
        }

        const engine = window.CommunitySomos20;
        const allAgents = engine.getAllAgentsFlat();
        const activeAgentsCount = allAgents.filter(a => engine.agentStates[a.id]?.enabled !== false).length;
        const playerReadyCount = engine.contentItems.filter(i => {
            const a = resolveAudience(i);
            return a === 'app_blog' || a === 'app_push';
        }).length;
        const approvedCount = engine.contentItems.filter(i => i.status === 'approved').length;
        const diagCount = (engine.diagnosis && Array.isArray(engine.diagnosis.recommendations)) ? engine.diagnosis.recommendations.length : 0;
        const isAutopilotOn = engine.brandDNA.autopilotEnabled === true;

        content.innerHTML = `
            <div class="c20-root">
                <!-- HERO -->
                <div class="c20-hero">
                    <div>
                        <div class="c20-pill-neon">
                            <i class="fas fa-shield-halved"></i> CONTROL TOTAL (OPCIÓN A) · LA IA NUNCA ENVÍA PUSH SIN TU VALIDACIÓN FINAL
                        </div>
                        <h2 style="margin:8px 0 4px; font-size:1.5rem; font-weight:900; letter-spacing:-0.3px;">
                            Community Somos 2.0 🚀
                        </h2>
                        <p style="margin:0; font-size:0.84rem; opacity:0.86; max-width:650px;">
                            <strong>${allAgents.length} Agentes IA · ${window.COMMUNITY_20_ORG.departments.length} Departamentos</strong> que auditan tu App real en Firestore y preparan borradores. Cualquier aviso Push pasa primero por tu bandeja en <strong>Control Push & Alertas</strong>.
                        </p>
                    </div>
                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:9px;">
                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end; gap:8px;">
                            <button type="button" class="c20-btn-mini" onclick="window.Community20UI.setTab('whatsapp_bots')" style="background:#052e16; border-color:#25d366; color:#25d366 !important;">
                                <i class="fab fa-whatsapp" style="color:#25d366 !important;"></i> WhatsApp IA Bots (+34 694 58 48 26)
                            </button>
                            <a href="dossier_community_somos_20.html" target="_blank" class="c20-btn-mini" style="text-decoration:none; background:rgba(255,255,255,0.1); border-color:rgba(204,255,0,0.45); color:#ccff00 !important;">
                                <i class="fas fa-book-open" style="color:#ccff00 !important;"></i> Ver Mini-Dossier IA ↗
                            </a>
                            <label style="display:inline-flex; align-items:center; gap:9px; background:rgba(255,255,255,0.08); border:1px solid rgba(204,255,0,0.4); padding:6px 12px; border-radius:999px; cursor:pointer; font-size:0.74rem; font-weight:800;">
                                <span style="color:${isAutopilotOn ? '#ccff00' : '#cbd5e1'} !important;">🤖 AUTOPILOTO 100%: ${isAutopilotOn ? 'ACTIVADO' : 'PAUSADO'}</span>
                                <input type="checkbox" ${isAutopilotOn ? 'checked' : ''} onchange="window.Community20UI.toggleAutopilot(this.checked)" style="accent-color:#ccff00; width:16px; height:16px; cursor:pointer;">
                            </label>
                        </div>
                        <button type="button" class="c20-btn-neon" ${engine.isRunning ? 'disabled' : ''} onclick="window.Community20UI.runFullAutopilot()">
                            <i class="fas ${engine.isRunning ? 'fa-spinner fa-spin' : 'fa-bolt'}"></i>
                            ${engine.isRunning ? 'AUTOPILOTO EN MARCHA...' : 'MODO AUTÓNOMO: DECIDIR Y EJECUTAR SOLO'}
                        </button>
                    </div>
                </div>

                <!-- KPIs -->
                <div class="c20-kpi-row">
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#fef3c7; color:#b45309 !important;"><i class="fas fa-sitemap" style="color:#b45309 !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">EQUIPO EMPRESA</div>
                            <div style="font-size:1.12rem; font-weight:900; color:#0f172a !important;">${activeAgentsCount} / ${allAgents.length} Agentes</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#dcfce7; color:#15803d !important;"><i class="fas fa-newspaper" style="color:#15803d !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">LISTO PARA JUGADORES</div>
                            <div style="font-size:1.12rem; font-weight:900; color:#15803d !important;">${playerReadyCount} Piezas App</div>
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
                        <div class="c20-kpi-icon" style="background:#e0f2fe; color:#0284c7 !important;"><i class="fas fa-brain" style="color:#0284c7 !important;"></i></div>
                        <div>
                            <div style="font-size:0.7rem; font-weight:800; color:#64748b !important;">MOTOR EDITORIAL</div>
                            <div style="font-size:1rem; font-weight:900; color:#0f172a !important;">${uiState.geminiKeyMasked ? 'Gemini Live ⚡' : 'Somos 4.0 Pro'}</div>
                        </div>
                    </div>
                </div>

                <!-- TABS -->
                <div class="c20-tabs-wrap">
                    <button type="button" class="c20-tabs-arrow" onclick="window.Community20UI.scrollTabs(-240)" title="Desplazar pestañas a la izquierda" aria-label="Desplazar pestañas a la izquierda">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <div id="c20-tabs-strip" class="c20-tabs" onwheel="if(Math.abs(event.deltaY)>Math.abs(event.deltaX)){event.preventDefault();this.scrollLeft+=event.deltaY;}">
                        <button type="button" class="c20-tab ${uiState.activeTab === 'command' ? 'active' : ''}" onclick="window.Community20UI.setTab('command')">
                            <i class="fas fa-desktop"></i> Oficina IA en Vivo & Día a Día
                        </button>
                        <button type="button" id="c20-tab-whatsapp-bots" class="c20-tab ${uiState.activeTab === 'whatsapp_bots' ? 'active' : ''}" onclick="window.Community20UI.setTab('whatsapp_bots')" style="${uiState.activeTab === 'whatsapp_bots' ? 'background:#052e16; border:1.5px solid #25d366;' : ''}">
                            <i class="fab fa-whatsapp"></i> WhatsApp IA Bots (${window.WhatsAppBots ? window.WhatsAppBots.conversations.length : 4})
                        </button>
                        <button type="button" class="c20-tab ${uiState.activeTab === 'diagnosis' ? 'active' : ''}" onclick="window.Community20UI.setTab('diagnosis')">
                            <i class="fas fa-stethoscope"></i> Diagnóstico App & Desarrollo (${diagCount})
                        </button>
                        <button type="button" class="c20-tab ${uiState.activeTab === 'org' ? 'active' : ''}" onclick="window.Community20UI.setTab('org')">
                            <i class="fas fa-sitemap"></i> Organigrama (${allAgents.length} Agentes)
                        </button>
                        <button type="button" class="c20-tab ${uiState.activeTab === 'content' ? 'active' : ''}" onclick="window.Community20UI.setTab('content')">
                            <i class="fas fa-clapperboard"></i> Fábrica de Contenido (${engine.contentItems.length})
                        </button>
                        <button type="button" class="c20-tab ${uiState.activeTab === 'approved' ? 'active' : ''}" onclick="window.Community20UI.setTab('approved')">
                            <i class="fas fa-circle-check"></i> Aprobados & Publicados (${approvedCount})
                        </button>
                        <button type="button" class="c20-tab ${uiState.activeTab === 'brand' ? 'active' : ''}" onclick="window.Community20UI.setTab('brand')">
                            <i class="fas fa-crown"></i> ADN Marca & IA
                        </button>
                    </div>
                    <button type="button" class="c20-tabs-arrow" onclick="window.Community20UI.scrollTabs(240)" title="Desplazar pestañas a la derecha" aria-label="Desplazar pestañas a la derecha">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                </div>

                <div>
                    ${uiState.activeTab === 'command' ? renderCommandTab(engine) : ''}
                    ${uiState.activeTab === 'whatsapp_bots' ? (window.WhatsAppBotsUI ? window.WhatsAppBotsUI.renderHub() : '<div class="c20-card">Cargando módulo WhatsApp IA Bots...</div>') : ''}
                    ${uiState.activeTab === 'diagnosis' ? renderDiagnosisTab(engine) : ''}
                    ${uiState.activeTab === 'org' ? renderOrgTab(engine) : ''}
                    ${uiState.activeTab === 'content' ? renderContentTab(engine) : ''}
                    ${uiState.activeTab === 'approved' ? renderApprovedTab(engine) : ''}
                    ${uiState.activeTab === 'brand' ? renderBrandTab(engine) : ''}
                </div>
            </div>
        `;

        if (window.CommunityPixelOffice) {
            if (uiState.activeTab === 'command') {
                window.CommunityPixelOffice.mount('c20-pixel-office-mount', engine);
            } else {
                window.CommunityPixelOffice.unmount();
            }
        }
    }

    const QUICK_MISSION_PROMPTS = [
        'Como podemos mejorar la seccion de entrenos en la App y en los clubes para conseguir alumnos recurrentes y cero pistas cojas',
        'Quiero diseñar y montar una liga nocturna por niveles para parejas y empresas en Barcelona con seguimiento en la App',
        'Dar a conocer la app a todos los jugadores que tengo en grupos de WhatsApp, necesito subir el número de jugadores registrados en la app.',
        'Llenar las plazas de nuestra próxima americana en Barcelona usando Campana App, WhatsApp y Reels.',
        'Preparar campaña comercial B2B para enviar el dossier a nuevos clubes y patrocinadores en Barcelona.',
        'Crear contenido de alto valor dentro de la App: táctica pro, salud física, destacado de ranking ELO y Tienda.'
    ];

    window.Community20UI = {
        notifyToast(msg, type = 'success') {
            showToast(msg, type);
        },
        completeDailyOp(opId) {
            window.CommunitySomos20.completeDailyOp(opId);
            showToast('Tarea operativa marcada como hecha hoy.', 'info');
        },
        resetDailyOps() {
            const n = window.CommunitySomos20.resetDailyOps();
            showToast(`Tareas de hoy restauradas (${n} disponibles).`);
        },
        openAdminModule(viewName) {
            if (!viewName) return;
            if (window.CommunityPixelOffice) window.CommunityPixelOffice.unmount();
            if (typeof window.loadAdminView === 'function') {
                window.loadAdminView(viewName);
            } else {
                showToast('No se encontró el router del panel Admin.', 'error');
            }
        },
        openDirectWhatsApp(encodedPhone, encodedText) {
            let phone = '';
            let text = '';
            try { phone = decodeURIComponent(encodedPhone || ''); } catch (_) { phone = String(encodedPhone || ''); }
            try { text = decodeURIComponent(encodedText || ''); } catch (_) { text = String(encodedText || ''); }
            let digits = phone.replace(/[^\d]/g, '');
            if (digits.length === 9 && /^[6789]/.test(digits)) {
                digits = '34' + digits;
            }
            const url = digits
                ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
                : `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        },
        scrollTabs(delta) {
            const el = document.getElementById('c20-tabs-strip');
            if (el && typeof el.scrollBy === 'function') {
                el.scrollBy({ left: delta, behavior: 'smooth' });
            } else if (el) {
                el.scrollLeft += delta;
            }
        },
        setTab(tab) {
            uiState.activeTab = tab;
            renderView();
            if (tab === 'whatsapp_bots' && window.WhatsAppBotsUI && typeof window.WhatsAppBotsUI.initData === 'function') {
                window.WhatsAppBotsUI.initData().catch(() => {});
            }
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
        async reviewMission() {
            try {
                const prompt = uiState.missionInput || '';
                const brief = await window.CommunitySomos20.reviewMissionBrief(prompt);
                renderView();
                if (brief) {
                    showToast(`🏛️ Brief revisado: "${brief.codename}". Elige enfoque y aprueba para convocar el Comité.`);
                }
            } catch (e) {
                renderView();
                showToast('Error al revisar brief: ' + (e && e.message ? e.message : 'reintenta'), 'error');
            }
        },
        async reReviewMission() {
            try {
                const brf = window.CommunitySomos20.pendingBriefReview;
                const prompt = (brf && brf.rawDirective) || uiState.missionInput || '';
                const brief = await window.CommunitySomos20.reviewMissionBrief(prompt, {
                    missionMode: brf ? brf.missionMode : undefined,
                    founderAdjustments: brf ? brf.founderAdjustments : ''
                });
                renderView();
                if (brief) {
                    showToast('🔄 Brief re-analizado con tus ajustes.');
                }
            } catch (e) {
                renderView();
                showToast('Error al re-analizar brief: ' + (e && e.message ? e.message : 'reintenta'), 'error');
            }
        },
        selectBriefAngle(angleId) {
            window.CommunitySomos20.selectBriefAngle(angleId);
            renderView();
        },
        toggleBriefDeliverable(idx) {
            window.CommunitySomos20.toggleBriefDeliverable(idx);
            renderView();
        },
        setBriefMissionMode(modeId) {
            window.CommunitySomos20.setBriefMissionMode(modeId);
            renderView();
        },
        setBriefFounderAdjustments(val) {
            window.CommunitySomos20.setBriefFounderAdjustments(val);
        },
        cancelBriefReview() {
            window.CommunitySomos20.clearPendingBriefReview();
            renderView();
            showToast('Revisión de brief descartada.', 'info');
        },
        async approveAndLaunchBrief() {
            try {
                const brf = window.CommunitySomos20.pendingBriefReview;
                if (!brf) return;
                const res = await window.CommunitySomos20.runAutonomousCycle(brf.rawDirective || uiState.missionInput || '', null, brf);
                renderView();
                if (res && res.length) {
                    showToast(`🚀 "${brf.codename}": ${res.length} entregables a medida listos en la Fábrica de Contenido.`);
                }
            } catch (e) {
                renderView();
                showToast('Error al ejecutar brief aprobado: ' + (e && e.message ? e.message : 'reintenta'), 'error');
            }
        },
        async launchMission() {
            try {
                const prompt = uiState.missionInput || '';
                const res = await window.CommunitySomos20.runAutonomousCycle(prompt);
                renderView();
                if (res && res.length) {
                    showToast(`¡Campaña lista! ${res.length} piezas adaptadas a tu objetivo real.`);
                }
            } catch (e) {
                renderView();
                showToast('Aviso al ejecutar comité: ' + (e && e.message ? e.message : 'reintenta'), 'error');
            }
        },
        async toggleAutopilot(enabled) {
            await window.CommunitySomos20.toggleAutopilot(enabled);
            renderView();
            showToast(enabled ? '🤖 Autopiloto 100% ACTIVADO: NEXUS decidirá solo.' : 'Autopiloto pausado (modo manual).', 'info');
        },
        async runFullAutopilot() {
            try {
                const res = await window.CommunitySomos20.runFullAutopilot(true);
                renderView();
                if (res && res.decision) {
                    const execCount = res.execResult ? res.execResult.executedCount : 0;
                    showToast(`🤖 NEXUS decidió "${res.decision.title}" y ejecutó ${execCount} acciones.`);
                }
            } catch (e) {
                renderView();
                showToast('Error en modo autónomo: ' + (e && e.message ? e.message : 'reintenta'), 'error');
            }
        },
        async runAppAudit() {
            await window.CommunitySomos20.fetchLiveAppPulse();
            renderView();
            const score = window.CommunitySomos20.diagnosis?.healthScore ?? '--';
            showToast(`🔎 App escaneada en vivo. Salud actual: ${score}/100.`);
        },
        async actOnRecommendation(idx) {
            const rec = window.CommunitySomos20.diagnosis?.recommendations?.[idx];
            if (!rec || !rec.autoMissionPrompt) return;
            uiState.missionInput = rec.autoMissionPrompt;
            const res = await window.CommunitySomos20.runAutonomousCycle(rec.autoMissionPrompt);
            uiState.activeTab = 'content';
            uiState.contentFilter = 'all';
            renderView();
            if (res && res.length) {
                showToast(`⚡ Comité activado sobre "${rec.title}": ${res.length} piezas listas.`);
            }
        },
        async copyDevSpec(idx) {
            const rec = window.CommunitySomos20.diagnosis?.recommendations?.[idx];
            if (!rec || !rec.devPrompt) return;
            try {
                await navigator.clipboard.writeText(rec.devPrompt);
                showToast('Spec técnico copiado. Pégalo en el chat para desarrollarlo en la App.');
            } catch (e) {
                showToast('No se pudo copiar automáticamente.', 'error');
            }
        },
        async deleteRecommendation(recId) {
            try {
                await window.CommunitySomos20.deleteRecommendation(recId);
                renderView();
                showToast('Propuesta eliminada del diagnóstico.', 'info');
            } catch (e) {
                showToast('Error al eliminar propuesta: ' + (e && e.message ? e.message : 'desconocido'), 'error');
            }
        },
        async clearAllRecommendations() {
            try {
                const n = await window.CommunitySomos20.clearAllRecommendations();
                renderView();
                showToast(n > 0 ? `Limpieza completada: ${n} propuestas eliminadas.` : 'No hay propuestas para eliminar.', 'info');
            } catch (e) {
                showToast('Error al borrar propuestas: ' + (e && e.message ? e.message : 'desconocido'), 'error');
            }
        },
        async restoreRecommendations() {
            try {
                const n = await window.CommunitySomos20.restoreRecommendations();
                renderView();
                showToast(`Propuestas restauradas (${n} disponibles en diagnóstico).`);
            } catch (e) {
                showToast('Error al restaurar propuestas: ' + (e && e.message ? e.message : 'desconocido'), 'error');
            }
        },
        async executeAutonomousPlan() {
            try {
                const res = await window.CommunitySomos20.executeAutonomousPlan(uiState.missionInput || '');
                uiState.activeTab = 'content';
                uiState.contentFilter = 'all';
                renderView();
                if (res && (res.executedCount > 0 || res.totalGenerated > 0)) {
                    showToast(`🤖 ¡Listo! ${res.executedCount} acciones ejecutadas por IA y ${res.totalGenerated} piezas listas aquí.`);
                } else {
                    showToast('Todas las acciones internas de esta campaña ya estaban ejecutadas.', 'info');
                }
            } catch (e) {
                renderView();
                showToast('Error en ejecución autónoma: ' + e.message, 'error');
            }
        },
        downloadFlyer(id) {
            const item = window.CommunitySomos20.contentItems.find(i => i.id === id);
            if (!item || !item.flyerConfig) return;
            const url = window.CommunitySomos20.generateFlyerDataUrl(item.flyerConfig);
            if (!url) {
                showToast('No se pudo generar el Flyer PNG.', 'error');
                return;
            }
            const a = document.createElement('a');
            a.href = url;
            a.download = `SomosPadel_Flyer_${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            showToast('🖼️ Flyer HD descargado. Ya puedes enviarlo a tus grupos de WhatsApp o Stories.');
        },
        async runSingleAgent(agentId) {
            const res = await window.CommunitySomos20.runAutonomousCycle(uiState.missionInput || '', [agentId]);
            if (res && res.length) {
                showToast('Agente ejecutado. Nueva pieza validada en la Fábrica de Contenido.');
            }
        },
        toggleAgent(agentId, enabled) {
            window.CommunitySomos20.toggleAgentEnabled(agentId, enabled);
            showToast(enabled ? 'Agente activado.' : 'Agente en pausa.', 'info');
        },
        async refreshPulse() {
            await window.CommunitySomos20.fetchLiveAppPulse();
            showToast('Datos reales de Firestore actualizados.');
        },
        async clearDrafts() {
            try {
                const n = await window.CommunitySomos20.clearDrafts();
                renderView();
                showToast(`Limpieza completada: ${n} borradores eliminados.`, 'info');
            } catch (e) {
                showToast('Error al limpiar borradores: ' + e.message, 'error');
            }
        },
        async clearAllContent() {
            try {
                const n = await window.CommunitySomos20.clearAllContent();
                renderView();
                showToast(n > 0 ? `Limpieza total completada: ${n} piezas eliminadas.` : 'No hay piezas para eliminar.', 'info');
            } catch (e) {
                showToast('Error al borrar todo: ' + (e && e.message ? e.message : 'desconocido'), 'error');
            }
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
        promoteContentToDailyOp(itemId) {
            const op = window.CommunitySomos20.promoteContentToDailyOp(itemId);
            if (op) {
                renderView();
                showToast('📌 Añadido a Tu Plan Operativo de Hoy.');
            }
        },
        async approveContent(id) {
            await window.CommunitySomos20.updateContentStatus(id, 'approved');
            renderView();
            showToast('¡Aprobado! Lo tienes en "Aprobados & Publicados".');
        },
        async markPublished(id) {
            await window.CommunitySomos20.updateContentStatus(id, 'published');
            renderView();
            showToast('Actualizado en tu historial.');
        },
        async backToDraft(id) {
            await window.CommunitySomos20.updateContentStatus(id, 'draft');
            renderView();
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
                await window.CommunitySomos20.publishAsAppBroadcast(id);
                renderView();
                showToast('🛡️ Enviado a tu Bandeja de Validación Final (0 jugadores notificados). Apruébalo en "Control Push & Alertas".');
            } catch (e) {
                showToast('Error al enviar a validación: ' + e.message, 'error');
            }
        },
        async publishBlog(id) {
            try {
                const post = await window.CommunitySomos20.publishAsBlogPost(id);
                showToast('¡Publicado en Portada App! Pulsa "Ver en App ↗".');
                if (post && post.id) renderView();
            } catch (e) {
                showToast('Error al publicar en Portada/Blog: ' + e.message, 'error');
            }
        },
        async deleteContent(id) {
            try {
                await window.CommunitySomos20.deleteContent(id);
                renderView();
                showToast('Pieza eliminada correctamente.', 'info');
            } catch (e) {
                showToast('Error al eliminar: ' + e.message, 'error');
            }
        },
        openGeminiSetup() {
            uiState.activeTab = 'brand';
            renderView();
            setTimeout(() => {
                const box = document.getElementById('c20-gemini-config-box');
                if (box && typeof box.scrollIntoView === 'function') {
                    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                const input = document.getElementById('c20-gemini-key-input');
                if (input && typeof input.focus === 'function') {
                    input.focus();
                }
            }, 80);
        },
        toggleGeminiKeyVisibility() {
            uiState.geminiKeyVisible = !uiState.geminiKeyVisible;
            const input = document.getElementById('c20-gemini-key-input');
            if (input) {
                input.type = uiState.geminiKeyVisible ? 'text' : 'password';
            }
            const eyeBtn = document.getElementById('c20-gemini-eye-btn');
            if (eyeBtn) {
                eyeBtn.innerHTML = `<i class="fas ${uiState.geminiKeyVisible ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
            }
        },
        async testGeminiKey() {
            const input = document.getElementById('c20-gemini-key-input');
            const select = document.getElementById('c20-gemini-model-select');
            const rawKey = input ? input.value.trim() : uiState.geminiKeyMasked;
            const model = select ? select.value : uiState.geminiModel;

            uiState.geminiModel = model || 'auto';
            uiState.geminiTesting = true;
            uiState.geminiTestResult = null;
            const resBox = document.getElementById('c20-gemini-test-result');
            if (resBox) resBox.innerHTML = renderGeminiTestResultHtml();

            try {
                const result = await window.CommunitySomos20.testGeminiConnection(rawKey, model);
                uiState.geminiTesting = false;
                uiState.geminiTestResult = result;
                const latestResBox = document.getElementById('c20-gemini-test-result');
                if (latestResBox) latestResBox.innerHTML = renderGeminiTestResultHtml();

                if (result.ok) {
                    showToast(`⚡ Conexión Gemini OK (${result.model}, ${result.latencyMs}ms). Pulsa Guardar para activarla.`);
                } else {
                    showToast(result.error || 'No se pudo conectar con Gemini.', 'error');
                }
            } catch (e) {
                uiState.geminiTesting = false;
                uiState.geminiTestResult = { ok: false, error: e?.message || 'Error inesperado probando Gemini.' };
                const latestResBox = document.getElementById('c20-gemini-test-result');
                if (latestResBox) latestResBox.innerHTML = renderGeminiTestResultHtml();
                showToast('Error probando Gemini: ' + (e?.message || 'desconocido'), 'error');
            }
        },
        async clearGeminiKey() {
            await window.CommunitySomos20.saveGeminiApiKey('', uiState.geminiModel || 'auto');
            uiState.geminiKeyMasked = '';
            uiState.geminiTestResult = null;
            renderView();
            showToast('Gemini API Key desconectada. Usando Motor Editorial Somos 4.0.', 'info');
        },
        async saveBrandForm(e) {
            e.preventDefault();
            const fd = new FormData(e.target);
            const data = Object.fromEntries(fd.entries());
            const key = (data.geminiApiKey || '').trim();
            const model = (data.geminiModel || 'auto').trim();
            delete data.geminiApiKey;
            delete data.geminiModel;
            await window.CommunitySomos20.saveBrandDNA(data);
            await window.CommunitySomos20.saveGeminiApiKey(key, model);
            uiState.geminiKeyMasked = key;
            uiState.geminiModel = model || 'auto';
            uiState.geminiTestResult = null;
            renderView();
            showToast(key
                ? '⚡ Gemini Live activado y guardado de forma segura junto a tu ADN de Marca.'
                : 'ADN de Marca guardado. Operando con Motor Editorial Somos 4.0.');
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

        uiState.geminiKeyMasked = (localStorage.getItem('somospadel_gemini_api_key') || '').trim();
        uiState.geminiModel = typeof window.CommunitySomos20.getGeminiModel === 'function'
            ? window.CommunitySomos20.getGeminiModel()
            : ((localStorage.getItem('somospadel_gemini_model') || 'auto').trim() || 'auto');
        renderView();

        Promise.allSettled([
            window.CommunitySomos20.getGeminiApiKey().then(k => {
                if (k && k !== uiState.geminiKeyMasked) {
                    uiState.geminiKeyMasked = k;
                    if (window._currentAdminView === 'community_somos_20') renderView();
                }
            }),
            window.CommunitySomos20.syncFromFirestore(),
            window.CommunitySomos20.fetchLiveAppPulse(),
            (window.WhatsAppBots ? window.WhatsAppBots.syncSomosPadelData() : Promise.resolve())
        ]).then(() => {
            window.CommunitySomos20.checkAutoPilotSchedule().catch(() => {});
        }).catch(() => {});
    };
})();
