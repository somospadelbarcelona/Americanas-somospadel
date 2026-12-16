/**
 * community-pixel-office.js (v3.0 — Sede 3D Moderna + Pista de Pádel Panorámica + 42 Agentes)
 * Escenario interactivo 3D en tiempo real para Community Somos 2.0.
 */
(function () {
    'use strict';

    const CANVAS_W = 1280;
    const CANVAS_H = 700;
    const HQ_BG_FILE = 'hq_office_padel_3d.png';

    const PADEL_MATCH_PLAYER_IDS = ['app_vera', 'ops_bruno', 'ops_paula', 'app_diego'];
    const PADEL_MATCH_PLAYER_SET = new Set(PADEL_MATCH_PLAYER_IDS);

    // 12 puestos bien espaciados sobre la oficina 3D y terraza (0 solapamientos)
    const STATION_SLOTS = [
        // 0-1: Entreplanta ejecutiva (Dirección)
        { x: 350, y: 218, isCeo: true, zone: 'exec' },
        { x: 440, y: 255, zone: 'exec' },
        // 2-4: Barra Espresso, Lounge y Árbol
        { x: 175, y: 385, zone: 'cafe' },
        { x: 445, y: 336, zone: 'lounge' },
        { x: 295, y: 462, zone: 'lounge' },
        // 5-7: Isla central-derecha
        { x: 520, y: 405, zone: 'desk' },
        { x: 612, y: 378, zone: 'desk' },
        { x: 668, y: 446, zone: 'desk' },
        // 8-10: Isla inferior
        { x: 410, y: 538, zone: 'desk' },
        { x: 508, y: 578, zone: 'desk' },
        { x: 635, y: 535, zone: 'desk' },
        // 11: Terraza panorámica exterior
        { x: 965, y: 535, zone: 'terrace' }
    ];

    // 12 puestos prioritarios en oficina (los 4 jugadores en pista van aparte en la pista azul)
    const ALL_HQ_STATION_IDS = [
        'ceo_nexus',
        'coord_orion',
        'ig_spark',
        'pb_aura',
        'app_kira',
        'gr_atlas',
        'app_chrono',
        'gr_vortex',
        'ig_luna',
        'tech_nova',
        'gr_solar',
        'gr_maya'
    ];

    const PORTRAIT_FILES = [
        'ceo_nexus.png',
        'coord_orion.png',
        'app_chrono.png',
        'app_vera.png',
        'app_kira.png',
        'gr_vortex.png',
        'ig_luna.png',
        'ops_bruno.png',
        'tech_nova.png',
        'gr_solar.png'
    ];

    const SUIT_PALETTES = [
        ['#1e3a8a', '#3b82f6'],
        ['#0369a1', '#38bdf8'],
        ['#065f46', '#10b981'],
        ['#5b21b6', '#a855f7'],
        ['#9f1239', '#fb7185'],
        ['#9a3412', '#fb923c'],
        ['#115e59', '#2dd4bf'],
        ['#312e81', '#818cf8']
    ];
    const ACCENT_PALETTES = ['#ccff00', '#38bdf8', '#34d399', '#f472b6', '#fb923c', '#c084fc', '#facc15'];

    const EXPLICIT_VISUALS = {
        ceo_nexus:   { portrait: 'ceo_nexus.png',   suitTop: '#1e3a8a', suitBot: '#0f172a', accent: '#f59e0b', task: 'SUPERVISIÓN HQ' },
        coord_orion: { portrait: 'coord_orion.png', suitTop: '#4338ca', suitBot: '#1e1b4b', accent: '#38bdf8', task: 'QA & CONTROL' },
        gr_vortex:   { portrait: 'gr_vortex.png',   suitTop: '#1e293b', suitBot: '#0f172a', accent: '#ccff00', task: 'LLENAR PISTAS' },
        ig_luna:     { portrait: 'ig_luna.png',     suitTop: '#be185d', suitBot: '#4c0519', accent: '#f472b6', task: 'REELS VIRALES' },
        ops_bruno:   { portrait: 'ops_bruno.png',   suitTop: '#0369a1', suitBot: '#0c4a6e', accent: '#ccff00', task: 'EN PISTA 2VS2' },
        ops_paula:   { portrait: 'ig_luna.png',     suitTop: '#db2777', suitBot: '#831843', accent: '#38bdf8', task: 'EN PISTA 2VS2' },
        app_diego:   { portrait: 'gr_vortex.png',   suitTop: '#2563eb', suitBot: '#1e3a8a', accent: '#38bdf8', task: 'EN PISTA 2VS2' },
        tech_nova:   { portrait: 'tech_nova.png',   suitTop: '#047857', suitBot: '#064e3b', accent: '#34d399', task: 'PRODUCTO & IA' },
        gr_solar:    { portrait: 'gr_solar.png',    suitTop: '#c2410c', suitBot: '#431407', accent: '#fb923c', task: 'TIENDA & B2B' },
        app_chrono:  { portrait: 'app_chrono.png',  suitTop: '#6d28d9', suitBot: '#2e1065', accent: '#c084fc', task: 'PORTADA & ELO' },
        app_vera:    { portrait: 'app_vera.png',    suitTop: '#059669', suitBot: '#064e3b', accent: '#ccff00', task: 'EN PISTA 2VS2' },
        app_kira:    { portrait: 'app_kira.png',    suitTop: '#0f766e', suitBot: '#134e4a', accent: '#2dd4bf', task: 'SALUD & FÍSICO' },
        gr_atlas:    { portrait: 'coord_orion.png', suitTop: '#0284c7', suitBot: '#0c4a6e', accent: '#60a5fa', task: 'DATOS FIRESTORE' },
        app_pulse:   { portrait: 'gr_vortex.png',   suitTop: '#0d9488', suitBot: '#134e4a', accent: '#34d399', task: 'CAMPANA & SOS' },
        ig_spark:    { portrait: 'gr_solar.png',    suitTop: '#15803d', suitBot: '#052e16', accent: '#4ade80', task: 'GRUPOS WHATSAPP' },
        pb_aura:     { portrait: 'ig_luna.png',     suitTop: '#7e22ce', suitBot: '#3b0764', accent: '#e879f9', task: 'MARCA FUNDADOR' },
        gr_maya:     { portrait: 'app_vera.png',    suitTop: '#ea580c', suitBot: '#431407', accent: '#facc15', task: 'SUPLENTES SOS' },
        tech_axel:   { portrait: 'ops_bruno.png',   suitTop: '#0f766e', suitBot: '#042f2e', accent: '#38bdf8', task: 'RENDIMIENTO APP' }
    };

    function hashId(str) {
        let h = 2166136261;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function getVisualProfile(agent) {
        const id = typeof agent === 'string' ? agent : (agent && agent.id) || 'ceo_nexus';
        const name = (agent && agent.name) || id.toUpperCase();
        const role = (agent && agent.role) || 'Especialista IA';
        const explicit = EXPLICIT_VISUALS[id];
        if (explicit) {
            return { id, name, role, isLead: Boolean(agent && agent.isLead), ...explicit };
        }
        const h = hashId(id);
        const suit = SUIT_PALETTES[(h >>> 3) % SUIT_PALETTES.length] || SUIT_PALETTES[0];
        return {
            id,
            name,
            role,
            isLead: Boolean(agent && agent.isLead),
            portrait: PORTRAIT_FILES[h % PORTRAIT_FILES.length] || PORTRAIT_FILES[0],
            suitTop: suit[0],
            suitBot: suit[1],
            accent: ACCENT_PALETTES[(h >>> 7) % ACCENT_PALETTES.length] || ACCENT_PALETTES[0],
            task: name.slice(0, 12) + ' OPS'
        };
    }

    // Pasillos abiertos y zona exterior de pista para los 3 agentes caminando
    const WALK_WAYPOINTS = [
        { x: 280, y: 428, label: '☕ Zona Espresso' },
        { x: 405, y: 472, label: '🤝 Lounge Equipo' },
        { x: 515, y: 480, label: '📊 Revisando KPIs' },
        { x: 618, y: 378, label: '🪟 Mirador Pista' },
        { x: 748, y: 475, label: '📡 Sync Playtomic' },
        { x: 878, y: 570, label: '🎾 Pista Panorámica' },
        { x: 1072, y: 482, label: '📋 Actas al día' }
    ];

    const state = {
        mountedId: null,
        engine: null,
        canvas: null,
        ctx: null,
        rafId: null,
        initTimerId: null,
        tickTimerId: null,
        unsubOffice: null,
        soundEnabled: false,
        audioCtx: null,
        activeZone: 'all',
        selectedAgentId: 'gr_vortex',
        activeSpeech: null,
        packets: [],
        pulses: {},
        walkers: [],
        padelMatchPlayers: [],
        images: {},
        renderedStations: [],
        activityHistory: [24, 30, 27, 36, 32, 41, 38, 46, 43, 50, 47, 54],
        stylesInjected: false
    };

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function preloadAssets() {
        if (typeof Image !== 'function') return;
        const files = [HQ_BG_FILE, ...PORTRAIT_FILES];
        files.forEach(file => {
            if (state.images[file]) return;
            try {
                const img = new Image();
                img.src = `img/agents_3d/${file}?v=2`;
                state.images[file] = img;
            } catch (_) { /* ignore non-browser */ }
        });
    }

    function injectOfficeStyles() {
        if (state.stylesInjected && document.getElementById('c20-pixel-office-styles')) return;
        const prev = document.getElementById('c20-pixel-office-styles');
        if (prev) prev.remove();
        const style = document.createElement('style');
        style.id = 'c20-pixel-office-styles';
        style.textContent = `
            .c20-po-shell {
                background: linear-gradient(180deg, #0b1120 0%, #0f172a 100%);
                border: 1.5px solid rgba(204, 255, 0, 0.28);
                border-radius: 20px;
                overflow: hidden;
                box-shadow: 0 22px 50px rgba(15, 23, 42, 0.35);
                font-family: Inter, system-ui, sans-serif;
            }
            .c20-po-topbar {
                background: rgba(15, 23, 42, 0.96);
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                padding: 11px 16px;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            .c20-po-title {
                display: flex;
                align-items: center;
                gap: 9px;
                color: #ffffff !important;
                font-weight: 900;
                font-size: 0.9rem;
                letter-spacing: 0.2px;
            }
            .c20-po-live-dot {
                width: 9px; height: 9px; border-radius: 50%;
                background: #22c55e;
                box-shadow: 0 0 10px #22c55e;
                display: inline-block;
            }
            .c20-po-live-dot.paused { background: #f59e0b; box-shadow: 0 0 10px #f59e0b; }
            .c20-po-controls { display: flex; flex-wrap: wrap; gap: 6px; }
            .c20-po-zones {
                background: #111827;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                padding: 8px 14px;
                display: flex;
                gap: 6px;
                overflow-x: auto;
                scrollbar-width: thin;
                scrollbar-color: #475569 #1e293b;
            }
            .c20-po-zones::-webkit-scrollbar { height: 6px; }
            .c20-po-zones::-webkit-scrollbar-thumb { background: #475569; border-radius: 999px; }
            .c20-po-zone-btn {
                border: 1px solid #334155;
                background: #1e293b;
                color: #cbd5e1 !important;
                border-radius: 999px;
                padding: 5px 12px;
                font-size: 0.72rem;
                font-weight: 800;
                cursor: pointer;
                white-space: nowrap;
                flex-shrink: 0;
                transition: all 0.14s ease;
            }
            .c20-po-zone-btn.active {
                background: #ccff00;
                border-color: #ccff00;
                color: #0f172a !important;
            }
            .c20-po-btn {
                background: #1e293b;
                color: #e2e8f0 !important;
                border: 1px solid #475569;
                border-radius: 9px;
                padding: 6px 11px;
                font-size: 0.73rem;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                transition: all 0.14s ease;
            }
            .c20-po-btn:hover { border-color: #ccff00; color: #ccff00 !important; }
            .c20-po-btn.neon { background: #ccff00; color: #0f172a !important; border-color: #ccff00; }
            .c20-po-btn.neon * { color: #0f172a !important; }
            .c20-po-stage-wrap {
                position: relative;
                width: 100%;
                background: #0f172a;
                line-height: 0;
            }
            .c20-po-canvas {
                width: 100%;
                height: auto;
                display: block;
                image-rendering: auto;
                cursor: pointer;
            }
            /* Barra HUD glassmorphic debajo del Canvas: nunca recorta ni tapa el escenario */
            .c20-po-hud-grid {
                display: grid;
                grid-template-columns: 1.25fr 1fr;
                gap: 12px;
                padding: 12px 14px;
                background: #0b1120;
                border-top: 1px solid rgba(255, 255, 255, 0.08);
            }
            .c20-hud-panel {
                background: rgba(15, 23, 42, 0.9);
                border: 1px solid #334155;
                border-radius: 14px;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            .c20-hud-head {
                background: rgba(30, 41, 59, 0.9);
                border-bottom: 1px solid #334155;
                padding: 7px 12px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 0.71rem;
                font-weight: 900;
                color: #f8fafc !important;
                letter-spacing: 0.4px;
            }
            .c20-retro-feed {
                padding: 9px 12px;
                height: 155px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 7px;
                font-size: 0.75rem;
                line-height: 1.4;
                color: #cbd5e1 !important;
            }
            .c20-retro-feed::-webkit-scrollbar { width: 5px; }
            .c20-retro-feed::-webkit-scrollbar-thumb { background: #475569; border-radius: 3px; }
            .c20-po-inspector {
                background: rgba(15, 23, 42, 0.95);
                border-top: 1px solid #334155;
                padding: 11px 14px;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
            }
            @media (max-width: 900px) {
                .c20-po-hud-grid { grid-template-columns: 1fr; }
                .c20-retro-feed { height: 130px; }
            }
        `;
        document.head.appendChild(style);
        state.stylesInjected = true;
    }

    function playRetroBlip(freq = 660) {
        if (!state.soundEnabled) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!state.audioCtx) state.audioCtx = new Ctx();
            const ctx = state.audioCtx;
            if (ctx.state === 'suspended') ctx.resume();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.22, ctx.currentTime + 0.06);
            gain.gain.setValueAtTime(0.03, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.085);
        } catch (_) { /* ignore audio restrictions */ }
    }

    function buildActiveFloor(engine) {
        const allAgents = engine ? engine.getAllAgentsFlat() : [];
        const byId = new Map(allAgents.map(a => [a.id, a]));
        const org = (typeof window !== 'undefined' && window.COMMUNITY_20_ORG) || { departments: [] };

        let stationIds = [];
        if (state.activeZone === 'all') {
            stationIds = ALL_HQ_STATION_IDS.filter(id => byId.has(id) && !PADEL_MATCH_PLAYER_SET.has(id));
            for (const ag of allAgents) {
                if (stationIds.length >= STATION_SLOTS.length) break;
                if (!stationIds.includes(ag.id) && !PADEL_MATCH_PLAYER_SET.has(ag.id)) {
                    stationIds.push(ag.id);
                }
            }
        } else {
            const dept = (org.departments || []).find(d => d.id === state.activeZone);
            const deptIds = dept ? dept.agents.map(a => a.id).filter(id => !PADEL_MATCH_PLAYER_SET.has(id)) : [];
            const priorityIds = ['ceo_nexus', 'coord_orion', ...deptIds];
            const restIds = ALL_HQ_STATION_IDS.filter(id => !priorityIds.includes(id) && !PADEL_MATCH_PLAYER_SET.has(id));
            stationIds = [...priorityIds, ...restIds]
                .filter(id => byId.has(id) && !PADEL_MATCH_PLAYER_SET.has(id))
                .slice(0, STATION_SLOTS.length);
        }

        state.renderedStations = stationIds.slice(0, STATION_SLOTS.length).map((id, idx) => {
            const ag = byId.get(id) || { id, name: id.toUpperCase(), role: 'Especialista IA' };
            return {
                slot: STATION_SLOTS[idx],
                agent: ag,
                profile: getVisualProfile(ag)
            };
        });

        const courtBases = [
            { id: 'app_vera',  baseX: 765, baseY: 305, team: 'A', side: 'left',  defaultName: 'VERA' },
            { id: 'ops_bruno', baseX: 852, baseY: 275, team: 'A', side: 'left',  defaultName: 'BRUNO' },
            { id: 'ops_paula', baseX: 892, baseY: 412, team: 'B', side: 'right', defaultName: 'PAULA' },
            { id: 'app_diego', baseX: 988, baseY: 372, team: 'B', side: 'right', defaultName: 'DIEGO' }
        ];
        state.padelMatchPlayers = courtBases.map(cfg => {
            const ag = byId.get(cfg.id) || {
                id: cfg.id,
                name: cfg.defaultName,
                role: 'Jugador/a en Pista HQ'
            };
            return {
                ...cfg,
                x: cfg.baseX,
                y: cfg.baseY,
                agent: ag,
                profile: getVisualProfile(ag)
            };
        });

        const seatedSet = new Set(stationIds);
        const walkerPool = allAgents.filter(a => !seatedSet.has(a.id) && !PADEL_MATCH_PLAYER_SET.has(a.id));
        const picked = walkerPool.slice(0, 2);
        state.walkers = picked.map((ag, i) => {
            const startWp = WALK_WAYPOINTS[(i * 2) % WALK_WAYPOINTS.length];
            const nextWp = WALK_WAYPOINTS[(i * 2 + 1) % WALK_WAYPOINTS.length];
            return {
                agent: ag,
                profile: getVisualProfile(ag),
                x: startWp.x,
                y: startWp.y,
                targetIdx: (i * 2 + 1) % WALK_WAYPOINTS.length,
                targetX: nextWp.x,
                targetY: nextWp.y,
                pauseUntil: 0,
                bubble: startWp.label,
                speed: 0.65 + i * 0.14
            };
        });
    }

    function resolveVisibleStation(agentId) {
        const direct = state.renderedStations.find(s => s.agent.id === agentId);
        if (direct) return direct;
        const courtPlayer = (state.padelMatchPlayers || []).find(p => p.agent.id === agentId);
        if (courtPlayer) {
            return {
                slot: { x: courtPlayer.x, y: courtPlayer.y, zone: 'padel' },
                agent: courtPlayer.agent,
                profile: courtPlayer.profile
            };
        }
        const engine = state.engine;
        const ag = engine ? engine.getAgentById(agentId) : null;
        if (ag && ag.departmentId) {
            const deptLead = state.renderedStations.find(s => s.agent.departmentId === ag.departmentId);
            if (deptLead) return deptLead;
        }
        return state.renderedStations[1] || state.renderedStations[0] || null;
    }

    // ========================================================
    // RENDERIZADO 3D MODERNO + PISTA DE PÁDEL ANIMADA
    // ========================================================
    function drawFallback3DBackground(ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(1, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Suelo oficina moderno izquierda
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(480, 180);
        ctx.lineTo(740, 340);
        ctx.lineTo(480, 650);
        ctx.lineTo(90, 420);
        ctx.closePath();
        ctx.fill();

        // Pista de pádel azul derecha
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.moveTo(820, 200);
        ctx.lineTo(1160, 355);
        ctx.lineTo(920, 505);
        ctx.lineTo(630, 335);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    function draw3DBackgroundAndCourtOverlay(ctx, now, engine) {
        const bgImg = state.images[HQ_BG_FILE];
        if (bgImg && bgImg.complete && bgImg.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
            ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);
        } else {
            drawFallback3DBackground(ctx);
        }

        // Marcador flotante de Club Pro en esquina superior derecha
        const pulse = engine && engine.livePulse;
        const totalPlayers = pulse ? (pulse.totalPlayers || 0) : 0;
        const totalAgents = engine ? engine.getAllAgentsFlat().length : 42;
        const hudText = `🎾 SOMOSPADEL HQ · ${totalPlayers} JUGADORES · ${totalAgents} AGENTES 3D`;

        ctx.font = '800 12px Inter, system-ui, sans-serif';
        const hw = ctx.measureText(hudText).width + 26;
        const hx = CANVAS_W - hw - 18;
        const hy = 16;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
        drawRoundedRect(ctx, hx, hy, hw, 32, 16);
        ctx.fill();
        ctx.strokeStyle = 'rgba(204, 255, 0, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ccff00';
        ctx.fillText(hudText, hx + 13, hy + 20);
    }

    const PADEL_RALLY_SHOTS = [
        { from: 'app_vera',  to: 'app_diego', fromX: 774, fromY: 300, toX: 980, toY: 368, arc: 44, shotType: 'VOLEA CRUZADA' },
        { from: 'app_diego', to: 'ops_bruno', fromX: 980, fromY: 368, toX: 856, toY: 274, arc: 48, shotType: 'BANDEJA' },
        { from: 'ops_bruno', to: 'ops_paula', fromX: 856, fromY: 274, toX: 896, toY: 408, arc: 42, shotType: 'REMATE SUAVE' },
        { from: 'ops_paula', to: 'app_vera',  fromX: 896, fromY: 408, toX: 774, toY: 300, arc: 76, shotType: 'GLOBO TÁCTICO' }
    ];

    function drawPadelRacket(ctx, handX, handY, angleRad, accentColor) {
        ctx.save();
        if (typeof ctx.translate === 'function') {
            ctx.translate(handX, handY);
        }
        if (typeof ctx.rotate === 'function') {
            ctx.rotate(angleRad);
        }

        // Mango de la pala
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-1.5, -1, 3, 9);

        // Corazón / puente
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2.5, -5, 5, 5);

        // Cabeza lágrima de la pala
        ctx.beginPath();
        ctx.arc(0, -13, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.strokeStyle = accentColor || '#ccff00';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Núcleo interior y puntos de perforación
        ctx.fillStyle = accentColor || '#ccff00';
        ctx.beginPath();
        ctx.arc(0, -13, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        [[-3.2, -15.5], [3.2, -15.5], [-3.2, -10.5], [3.2, -10.5]].forEach(([hx, hy]) => {
            ctx.beginPath();
            ctx.arc(hx, hy, 1, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    function drawCourtPlayer(ctx, player, now, isHitter, isReceiver, shotProgress, shotType) {
        const isPaused = Boolean(state.engine && state.engine.officePaused);
        const isSelected = state.selectedAgentId === player.agent.id;
        const isCurrentSpeaker = Boolean(
            state.activeSpeech &&
            state.activeSpeech.from === player.agent.id &&
            (now - state.activeSpeech.startedAt) <= state.activeSpeech.durationMs
        );

        const swingAmt = isHitter
            ? Math.sin(Math.min(1, shotProgress * 3.5) * Math.PI)
            : (isReceiver && shotProgress > 0.72 ? Math.sin(((shotProgress - 0.72) / 0.28) * Math.PI) * 0.55 : 0);
        const footStep = isPaused ? 0 : Math.sin(now / 150 + player.baseX) * (isHitter || isReceiver ? 2.8 : 1.4);
        const bounceBody = isPaused ? 0 : Math.abs(Math.sin(now / 180 + player.baseY)) * (isHitter || isReceiver ? 2.4 : 1.1);

        const x = Math.round(player.x);
        const y = Math.round(player.y - bounceBody);
        const headR = 16;

        // Sombra deportiva en la pista azul
        ctx.save();
        ctx.fillStyle = isSelected || isHitter ? 'rgba(204, 255, 0, 0.24)' : 'rgba(15, 23, 42, 0.45)';
        ctx.beginPath();
        ctx.arc(x, Math.round(player.y) + 21, isHitter ? 20 : 16, 0, Math.PI * 2);
        ctx.fill();
        if (isSelected || isCurrentSpeaker) {
            ctx.strokeStyle = '#ccff00';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.restore();

        // Piernas en split-step de pádel
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, x - 7, y + 12, 5, 11 + footStep * 0.4, 2);
        ctx.fill();
        drawRoundedRect(ctx, x + 2, y + 12, 5, 11 - footStep * 0.4, 2);
        ctx.fill();

        // Camiseta técnica de equipo (Verde Lima vs Azul Cian)
        ctx.save();
        ctx.fillStyle = player.profile.suitTop;
        drawRoundedRect(ctx, x - 14, y - 4, 28, 18, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.32)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Ribete dorsal de equipo
        ctx.fillStyle = player.team === 'A' ? '#ccff00' : '#38bdf8';
        drawRoundedRect(ctx, x - 5, y - 4, 10, 3, 1.5);
        ctx.fill();

        // Brazo libre + brazo con pala de pádel
        const handSide = player.team === 'A' ? 1 : -1;
        ctx.fillStyle = player.profile.suitTop;
        drawRoundedRect(ctx, x - handSide * 17, y, 5, 10, 2.5);
        ctx.fill();

        const racketArmX = x + handSide * (14 + swingAmt * 5);
        const racketArmY = y + 2 - swingAmt * 6;
        drawRoundedRect(ctx, x + handSide * 11, y - 1, 6, 10, 3);
        ctx.fill();
        const racketAngle = player.team === 'A'
            ? (0.45 - swingAmt * 1.45)
            : (-0.45 + swingAmt * 1.45);
        drawPadelRacket(ctx, racketArmX, racketArmY, racketAngle, player.team === 'A' ? '#ccff00' : '#38bdf8');
        ctx.restore();

        // Cabeza / Retrato 3D
        const headCx = x;
        const headCy = y - headR + 1;
        const img = state.images[player.profile.portrait];
        ctx.save();
        ctx.beginPath();
        ctx.arc(headCx, headCy, headR, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.save();
        ctx.clip();
        if (img && img.complete && img.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
            ctx.drawImage(img, headCx - headR * 1.15, headCy - headR * 1.05, headR * 2.3, headR * 2.3);
        } else {
            ctx.fillStyle = player.profile.suitTop;
            ctx.fillRect(headCx - headR, headCy - headR, headR * 2, headR * 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(player.profile.name.slice(0, 2), headCx, headCy + 4);
        }
        ctx.restore();

        ctx.strokeStyle = isCurrentSpeaker || isHitter ? '#ccff00' : (player.team === 'A' ? '#a3e635' : '#38bdf8');
        ctx.lineWidth = isCurrentSpeaker || isSelected ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.arc(headCx, headCy, headR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Etiqueta compacta de nombre
        ctx.font = '800 9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        const nw = ctx.measureText(player.profile.name).width + 12;
        const ny = Math.round(player.y) + 24;
        ctx.fillStyle = isSelected ? '#ccff00' : 'rgba(15, 23, 42, 0.9)';
        drawRoundedRect(ctx, x - nw / 2, ny, nw, 15, 7);
        ctx.fill();
        ctx.fillStyle = isSelected ? '#0f172a' : '#f8fafc';
        ctx.fillText(player.profile.name, x, ny + 10.5);

        // Pill de golpeo activo o seleccionado
        if (isSelected || isCurrentSpeaker || (isHitter && shotProgress < 0.34)) {
            const pillTxt = isCurrentSpeaker
                ? `⚡ ${player.profile.name}`
                : (isHitter && shotProgress < 0.34 ? `🎾 ${shotType}` : '🟢 SELECCIONADO');
            ctx.font = '800 9px Inter, system-ui, sans-serif';
            const pw = ctx.measureText(pillTxt).width + 12;
            const px = Math.max(660, Math.min(CANVAS_W - pw - 14, x - pw / 2));
            const py = Math.max(54, headCy - headR - 22);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
            drawRoundedRect(ctx, px, py, pw, 17, 8);
            ctx.fill();
            ctx.strokeStyle = isHitter || isCurrentSpeaker ? '#ccff00' : '#34d399';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = isHitter || isCurrentSpeaker ? '#ccff00' : '#6ee7b7';
            ctx.fillText(pillTxt, px + pw / 2, py + 11.5);
        }
    }

    function updateAndDrawPadelMatch(ctx, now, engine) {
        const players = state.padelMatchPlayers || [];
        if (!players.length) return;

        const shotDuration = 1450;
        const totalCycle = PADEL_RALLY_SHOTS.length * shotDuration;
        const matchTime = (engine && engine.officePaused) ? 450 : now;
        const cyclePos = matchTime % totalCycle;
        const shotIdx = Math.floor(cyclePos / shotDuration);
        const shotP = (cyclePos % shotDuration) / shotDuration;
        const shot = PADEL_RALLY_SHOTS[shotIdx];

        // Desplazamiento reactivo en pista para los 4 trabajadores
        players.forEach(p => {
            let targetX = p.baseX;
            let targetY = p.baseY;
            if (p.agent.id === shot.from) {
                const lunge = Math.sin(Math.min(1, shotP * 2.2) * Math.PI);
                targetX += (shot.fromX - p.baseX) * lunge + (p.team === 'A' ? 10 : -10) * lunge;
                targetY += (shot.fromY - p.baseY) * lunge;
            } else if (p.agent.id === shot.to) {
                const prep = Math.sin(shotP * Math.PI);
                targetX += (shot.toX - p.baseX) * (0.35 + prep * 0.45) + (p.team === 'A' ? -8 : 8) * prep;
                targetY += (shot.toY - p.baseY) * (0.35 + prep * 0.45) + Math.sin(shotP * Math.PI * 2) * 5;
            } else {
                const shift = Math.sin(shotP * Math.PI);
                targetX += (p.team === 'A' ? 7 : -7) * shift;
                targetY += Math.cos(shotP * Math.PI * 2 + p.baseX) * 5;
            }
            p.x += (targetX - p.x) * 0.16;
            p.y += (targetY - p.y) * 0.16;
        });

        // Dibujar primero jugadores del fondo (Y menor) y después cercanos
        const orderedPlayers = [...players].sort((a, b) => a.y - b.y);
        orderedPlayers.forEach(p => {
            drawCourtPlayer(
                ctx,
                p,
                now,
                p.agent.id === shot.from,
                p.agent.id === shot.to,
                shotP,
                shot.shotType
            );
        });

        // Trayectoria parabólica realista + bote en el campo contrario (t ~ 0.74)
        const bx = shot.fromX + (shot.toX - shot.fromX) * shotP;
        const groundY = shot.fromY + (shot.toY - shot.fromY) * shotP;
        const bouncePhase = 0.74;
        let lift = 0;
        if (shotP <= bouncePhase) {
            lift = Math.sin((shotP / bouncePhase) * Math.PI) * shot.arc;
        } else {
            lift = Math.sin(((shotP - bouncePhase) / (1 - bouncePhase)) * Math.PI) * 16;
        }
        const by = groundY - lift;

        // Sombra de pelota sobre la pista
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
        const shR = Math.max(2.4, 5 - lift * 0.03);
        ctx.beginPath();
        ctx.arc(bx, groundY + 4, shR, 0, Math.PI * 2);
        ctx.fill();

        // Estela de movimiento de la pelota
        for (let s = 1; s <= 4; s++) {
            const sp = Math.max(0, shotP - s * 0.04);
            const sx = shot.fromX + (shot.toX - shot.fromX) * sp;
            const sg = shot.fromY + (shot.toY - shot.fromY) * sp;
            const sl = sp <= bouncePhase
                ? Math.sin((sp / bouncePhase) * Math.PI) * shot.arc
                : Math.sin(((sp - bouncePhase) / (1 - bouncePhase)) * Math.PI) * 16;
            ctx.globalAlpha = 0.45 - s * 0.1;
            ctx.fillStyle = '#ccff00';
            ctx.beginPath();
            ctx.arc(sx, sg - sl, Math.max(1.5, 4.5 - s * 0.7), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Destello breve en impacto de pala o bote
        if (shotP < 0.12 || Math.abs(shotP - bouncePhase) < 0.05) {
            ctx.strokeStyle = 'rgba(204, 255, 0, 0.75)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(bx, by, 9, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Pelota verde neón
        ctx.fillStyle = 'rgba(204, 255, 0, 0.35)';
        ctx.beginPath();
        ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ccff00';
        ctx.beginPath();
        ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Marcador en vivo del partido HQ en pista azul
        const scoreStates = ['4-3 · 30-15', '4-3 · 40-15', '5-3 · 15-0', '5-3 · 30-30'];
        const scoreStr = scoreStates[Math.floor(now / 18000) % scoreStates.length];
        const sbText = `🎾 PARTIDO HQ · VERA/BRUNO vs PAULA/DIEGO · ${scoreStr}`;
        ctx.font = '800 10.5px Inter, system-ui, sans-serif';
        const sw = ctx.measureText(sbText).width + 20;
        const sx = Math.min(CANVAS_W - sw - 16, 750);
        const sy = 56;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        drawRoundedRect(ctx, sx, sy, sw, 24, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(sbText, sx + 10, sy + 15.5);
    }

    // Dibuja personaje 3D moderno con silueta estilizada, cara 3D nítida y animaciones de voz/movimiento
    function drawModern3DAgent(ctx, profile, cx, cy, taskInfo, isSelected, isPulsing, now, idx, isWalking = false) {
        const isTalking = Boolean(taskInfo && taskInfo.state === 'talking');
        const isWorking = Boolean(taskInfo && (taskInfo.state === 'working' || taskInfo.state === 'talking'));
        const bob = isWalking
            ? Math.sin(now / 120 + idx) * 2.4
            : (isTalking ? Math.sin(now / 150 + idx) * 1.8 : Math.sin(now / 650 + idx * 1.3) * 1.0);

        const x = Math.round(cx);
        const y = Math.round(cy + bob);
        const headR = profile.id === 'ceo_nexus' ? 23 : 20;
        const isCurrentSpeaker = Boolean(
            state.activeSpeech &&
            state.activeSpeech.from === profile.id &&
            (now - state.activeSpeech.startedAt) <= state.activeSpeech.durationMs
        );

        // 1. Halo suelo si está activo, hablando o seleccionado
        if (isSelected || isTalking || isPulsing) {
            ctx.save();
            ctx.strokeStyle = isTalking ? '#ccff00' : (isPulsing ? '#38bdf8' : profile.accent);
            ctx.lineWidth = isTalking ? 2.5 : 2;
            ctx.fillStyle = isTalking ? 'rgba(204,255,0,0.16)' : 'rgba(56,189,248,0.14)';
            ctx.beginPath();
            ctx.arc(cx, cy + 28, headR + 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // 2. Sombra suave 3D en el suelo
        if (typeof ctx.createRadialGradient === 'function') {
            const sh = ctx.createRadialGradient(cx, cy + 29, 2, cx, cy + 29, 24);
            sh.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
            sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sh;
            ctx.beginPath();
            ctx.arc(cx, cy + 29, 24, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. Piernas animadas si camina
        if (isWalking) {
            const stride = Math.sin(now / 110 + idx) * 5;
            ctx.fillStyle = '#0f172a';
            drawRoundedRect(ctx, x - 9, y + 18, 7, 13 + stride * 0.35, 3);
            ctx.fill();
            drawRoundedRect(ctx, x + 2, y + 18, 7, 13 - stride * 0.35, 3);
            ctx.fill();
        }

        // 4. Silueta moderna 3D (hombros + torso con degradado volumétrico y cuello deportivo/ejecutivo)
        ctx.save();
        if (typeof ctx.createLinearGradient === 'function') {
            const tg = ctx.createLinearGradient(x - 18, y - 4, x + 18, y + 22);
            tg.addColorStop(0, profile.suitTop);
            tg.addColorStop(1, profile.suitBot);
            ctx.fillStyle = tg;
        } else {
            ctx.fillStyle = profile.suitTop;
        }
        drawRoundedRect(ctx, x - 19, y - 2, 38, 24, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Detalle cuello / ribete neón
        ctx.fillStyle = profile.accent;
        drawRoundedRect(ctx, x - 6, y - 2, 12, 4, 2);
        ctx.fill();

        // Brazos animados (gesticulando/tecleando/caminando)
        const armSwing = isWalking
            ? Math.sin(now / 110 + idx) * 4
            : (isTalking ? Math.sin(now / 140) * 3 : (isWorking ? (Math.floor(now / 220 + idx) % 2 === 0 ? -2 : 1) : 0));
        ctx.fillStyle = profile.suitTop;
        drawRoundedRect(ctx, x - 24, y + 2 + armSwing * 0.4, 7, 14, 4);
        ctx.fill();
        drawRoundedRect(ctx, x + 17, y + 2 - armSwing * 0.4, 7, 14, 4);
        ctx.fill();
        ctx.restore();

        // 5. Cabeza / Retrato 3D grande y expresivo
        const headCx = x;
        const headCy = y - headR + 3;
        const img = state.images[profile.portrait];

        ctx.save();
        // Halo externo si habla
        if (isTalking) {
            const pulseR = headR + 4 + Math.abs(Math.sin(now / 180)) * 5;
            ctx.strokeStyle = 'rgba(204, 255, 0, 0.72)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(headCx, headCy, pulseR, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Recorte circular + imagen 3D
        ctx.beginPath();
        ctx.arc(headCx, headCy, headR, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.save();
        ctx.clip();
        if (img && img.complete && img.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
            // Zoom ligeramente centrado en la cara para que se vea súper nítida
            ctx.drawImage(img, headCx - headR * 1.15, headCy - headR * 1.05, headR * 2.3, headR * 2.3);
        } else {
            ctx.fillStyle = profile.suitTop;
            ctx.fillRect(headCx - headR, headCy - headR, headR * 2, headR * 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 14px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(profile.name.slice(0, 2), headCx, headCy + 5);
        }
        ctx.restore();

        // Borde luminoso del retrato 3D
        ctx.strokeStyle = isTalking ? '#ccff00' : (isSelected ? '#ffffff' : profile.accent);
        ctx.lineWidth = isTalking || isSelected ? 2.6 : 2;
        ctx.beginPath();
        ctx.arc(headCx, headCy, headR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 6. Ecualizador animado de voz cuando habla
        if (isTalking) {
            const pillX = headCx + headR - 6;
            const pillY = headCy + headR - 12;
            ctx.fillStyle = '#0f172a';
            drawRoundedRect(ctx, pillX, pillY, 18, 12, 6);
            ctx.fill();
            ctx.strokeStyle = '#ccff00';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            for (let b = 0; b < 3; b++) {
                const bh = 3 + Math.abs(Math.sin(now / 110 + b * 1.3)) * 5;
                ctx.fillStyle = '#ccff00';
                ctx.fillRect(pillX + 4 + b * 4, pillY + 9 - bh, 2, bh);
            }
        }

        // 7. Placa glassmorphic de nombre debajo
        ctx.font = '800 10px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        const nw = ctx.measureText(profile.name).width + 14;
        const ny = cy + 31;
        ctx.fillStyle = isSelected ? 'rgba(204, 255, 0, 0.96)' : 'rgba(15, 23, 42, 0.88)';
        drawRoundedRect(ctx, cx - nw / 2, ny, nw, 17, 8);
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#0f172a' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isSelected ? '#0f172a' : '#f8fafc';
        ctx.fillText(profile.name, cx, ny + 12);

        // 8. Pill de estado moderna encima solo para el hablante activo o el agente seleccionado
        if (isCurrentSpeaker || isSelected) {
            const labelTxt = `${isCurrentSpeaker ? '⚡ HABLANDO' : '🟢 SELECCIONADO'} · ${(taskInfo && taskInfo.label) ? taskInfo.label : profile.task}`;
            ctx.font = '800 10px Inter, system-ui, sans-serif';
            const pw = ctx.measureText(labelTxt).width + 16;
            const px = Math.max(14, Math.min(CANVAS_W - pw - 14, cx - pw / 2));
            const py = Math.max(10, headCy - headR - 26);

            ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
            drawRoundedRect(ctx, px, py, pw, 20, 10);
            ctx.fill();
            ctx.strokeStyle = isCurrentSpeaker ? '#ccff00' : '#34d399';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = isCurrentSpeaker ? '#ccff00' : '#6ee7b7';
            ctx.fillText(labelTxt, px + pw / 2, py + 13.5);
        }
    }

    function updateAndDrawWalkers(ctx, now) {
        for (let i = 0; i < state.walkers.length; i++) {
            const w = state.walkers[i];
            if (now >= w.pauseUntil) {
                const dx = w.targetX - w.x;
                const dy = w.targetY - w.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 4) {
                    w.pauseUntil = now + 2600 + i * 700;
                    w.targetIdx = (w.targetIdx + 1 + i) % WALK_WAYPOINTS.length;
                    const wp = WALK_WAYPOINTS[w.targetIdx];
                    w.targetX = wp.x;
                    w.targetY = wp.y;
                    w.bubble = wp.label;
                } else {
                    w.x += (dx / dist) * w.speed;
                    w.y += (dy / dist) * w.speed;
                }
            }

            drawModern3DAgent(
                ctx,
                w.profile,
                w.x,
                w.y,
                now < w.pauseUntil ? { state: 'working', label: w.bubble } : null,
                state.selectedAgentId === w.agent.id,
                false,
                now,
                30 + i,
                now >= w.pauseUntil
            );
        }
    }

    function drawFlyingPackets(ctx, now) {
        const remaining = [];
        for (const p of state.packets) {
            const t = (now - p.startedAt) / p.durationMs;
            if (t >= 1) {
                state.pulses[p.toId] = now + 800;
                playRetroBlip(820);
                continue;
            }
            remaining.push(p);
            const midX = (p.fromX + p.toX) / 2;
            const midY = Math.min(p.fromY, p.toY) - 80;
            const inv = 1 - t;
            const px = inv * inv * p.fromX + 2 * inv * t * midX + t * t * p.toX;
            const py = inv * inv * p.fromY + 2 * inv * t * midY + t * t * p.toY;

            for (let s = 1; s <= 4; s++) {
                const st = Math.max(0, t - s * 0.045);
                const sinv = 1 - st;
                const sx = sinv * sinv * p.fromX + 2 * sinv * st * midX + st * st * p.toX;
                const sy = sinv * sinv * p.fromY + 2 * sinv * st * midY + st * st * p.toY;
                ctx.globalAlpha = 0.65 - s * 0.14;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(sx, sy, 4 - s * 0.6, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;

            ctx.fillStyle = '#0f172a';
            drawRoundedRect(ctx, px - 10, py - 7, 20, 14, 5);
            ctx.fill();
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = p.color;
            ctx.fillRect(px - 6, py - 1, 12, 2);
        }
        state.packets = remaining;
    }

    function drawSpeechBubble(ctx, now) {
        const sp = state.activeSpeech;
        if (!sp) return;
        const elapsed = now - sp.startedAt;
        if (elapsed > sp.durationMs) {
            state.activeSpeech = null;
            return;
        }
        const isFounderMsg = sp.from === 'founder_alex';
        const stObj = isFounderMsg ? { slot: { x: 255, y: 155 }, agent: { id: 'founder_alex', name: '👑 ALEX (FUNDADOR)' } } : resolveVisibleStation(sp.from);
        const toObj = sp.to === 'founder_alex' ? { agent: { id: 'founder_alex', name: 'ALEX' } } : resolveVisibleStation(sp.to);
        if (!stObj) return;

        const engine = state.engine;
        const fromAgent = isFounderMsg
            ? { id: 'founder_alex', name: '👑 ALEX' }
            : ((engine && engine.getAgentById(sp.from)) || stObj.agent);
        const toAgent = sp.to === 'founder_alex'
            ? { id: 'founder_alex', name: 'ALEX' }
            : ((engine && engine.getAgentById(sp.to)) || (toObj && toObj.agent) || { name: 'EQUIPO' });
        const fromProf = isFounderMsg
            ? { portrait: 'ceo_nexus.png', accent: '#facc15' }
            : getVisualProfile(fromAgent);

        const charsVisible = Math.min(sp.text.length, Math.max(12, Math.floor(elapsed / 18)));
        const shownText = sp.text.slice(0, charsVisible);
        const header = `${fromAgent.name} → ${toAgent.name}`;

        ctx.font = '600 12px Inter, system-ui, sans-serif';
        const words = shownText.split(' ');
        const lines = [];
        let cur = '';
        const maxTextW = 260;
        for (const w of words) {
            const test = cur ? cur + ' ' + w : w;
            if (ctx.measureText(test).width > maxTextW && cur) {
                lines.push(cur);
                cur = w;
            } else {
                cur = test;
            }
        }
        if (cur) lines.push(cur);

        const bw = 344;
        const bh = Math.max(66, 36 + lines.length * 16);
        const bx = Math.max(18, Math.min(CANVAS_W - bw - 18, stObj.slot.x - bw / 2));
        const by = Math.max(16, stObj.slot.y - 125 - lines.length * 10);

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        drawRoundedRect(ctx, bx, by, bw, bh, 14);
        ctx.fill();
        ctx.strokeStyle = '#ccff00';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Retrato 3D grande dentro del bocadillo
        const img = state.images[fromProf.portrait];
        const acx = bx + 30;
        const acy = by + Math.min(34, bh / 2);
        if (img && img.complete && img.naturalWidth > 0 && typeof ctx.drawImage === 'function') {
            ctx.save();
            ctx.beginPath();
            ctx.arc(acx, acy, 20, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(img, acx - 22, acy - 21, 44, 44);
            ctx.restore();
            ctx.strokeStyle = fromProf.accent || '#ccff00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(acx, acy, 20, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.textAlign = 'left';
        ctx.font = '900 11px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#ccff00';
        ctx.fillText(header, bx + 60, by + 20);

        ctx.font = '600 12px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#f8fafc';
        lines.forEach((ln, i) => {
            ctx.fillText(ln, bx + 60, by + 39 + i * 16);
        });
        ctx.restore();
    }

    function drawSparklineChart() {
        const spark = document.getElementById('c20-po-sparkline');
        if (!spark || typeof spark.getContext !== 'function') return;
        const sctx = spark.getContext('2d');
        if (!sctx) return;
        const w = spark.width;
        const h = spark.height;
        sctx.fillStyle = '#090d16';
        sctx.fillRect(0, 0, w, h);

        sctx.strokeStyle = '#334155';
        sctx.lineWidth = 1;
        sctx.beginPath();
        sctx.moveTo(10, 8);
        sctx.lineTo(10, h - 10);
        sctx.lineTo(w - 8, h - 10);
        sctx.stroke();

        const pts = state.activityHistory;
        if (pts.length > 1) {
            sctx.strokeStyle = '#22c55e';
            sctx.lineWidth = 2.2;
            sctx.beginPath();
            pts.forEach((val, idx) => {
                const px = 14 + (idx / (pts.length - 1)) * (w - 26);
                const py = (h - 14) - Math.min(1, val / 65) * (h - 24);
                if (idx === 0) sctx.moveTo(px, py);
                else sctx.lineTo(px, py);
            });
            sctx.stroke();
        }
    }

    function renderFrame() {
        if (!state.canvas || !state.ctx) return;
        if (typeof document.body !== 'undefined' && document.body && typeof document.body.contains === 'function') {
            if (!document.body.contains(state.canvas)) {
                unmount();
                return;
            }
        }

        const now = Date.now();
        const ctx = state.ctx;
        const engine = state.engine;
        const tasks = (engine && engine.officeAgentTasks) || {};

        draw3DBackgroundAndCourtOverlay(ctx, now, engine);
        updateAndDrawPadelMatch(ctx, now, engine);

        const sorted = [...state.renderedStations].sort((a, b) => a.slot.y - b.slot.y);
        sorted.forEach((item, idx) => {
            const isSelected = state.selectedAgentId === item.agent.id;
            const isPulsing = Boolean(state.pulses[item.agent.id] && state.pulses[item.agent.id] > now);
            drawModern3DAgent(
                ctx,
                item.profile,
                item.slot.x,
                item.slot.y,
                tasks[item.agent.id],
                isSelected,
                isPulsing,
                now,
                idx,
                false
            );
        });

        updateAndDrawWalkers(ctx, now);
        drawFlyingPackets(ctx, now);
        drawSpeechBubble(ctx, now);

        if (typeof window.requestAnimationFrame === 'function') {
            state.rafId = window.requestAnimationFrame(renderFrame);
        }
    }

    function updateTerminalDom() {
        const engine = state.engine;
        const feedEl = document.getElementById('c20-po-terminal-feed');
        if (feedEl && engine) {
            const list = engine.officeFeed || [];
            if (list.length === 0) {
                feedEl.innerHTML = `<div style="color:#94a3b8;">Conectando ${engine.getAllAgentsFlat().length} agentes 3D con Firestore en vivo...</div>`;
            } else {
                feedEl.innerHTML = list.slice(0, 20).map(item => {
                    const isFounder = item.isFounder || item.from === 'founder_alex';
                    const prof = isFounder
                        ? { portrait: 'ceo_nexus.png', name: 'ALEX', accent: '#facc15' }
                        : getVisualProfile(item.from);
                    const timeStr = new Date(item.ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    const act = item.action || null;
                    let actBtnHtml = '';
                    if (act && act.type === 'admin_view' && act.view) {
                        actBtnHtml = `
                            <button type="button" class="c20-po-btn neon" style="padding:3px 8px; font-size:0.66rem;" onclick="window.Community20UI.openAdminModule('${esc(act.view)}')">
                                ⚡ ${esc(act.label || 'Abrir')}
                            </button>
                        `;
                    } else if (act && act.type === 'whatsapp') {
                        const ep = encodeURIComponent(act.phone || '');
                        const et = encodeURIComponent(act.text || '');
                        actBtnHtml = `
                            <button type="button" class="c20-po-btn neon" style="padding:3px 8px; font-size:0.66rem;" onclick="window.Community20UI.openDirectWhatsApp('${ep}', '${et}')">
                                💬 ${esc(act.label || 'WhatsApp')}
                            </button>
                        `;
                    }
                    const rowBorder = isFounder ? 'border-left:3px solid #facc15; background:rgba(250,204,21,0.08); padding:5px 7px; border-radius:8px;' : '';
                    return `
                        <div style="display:flex; align-items:flex-start; gap:8px; ${rowBorder}">
                            <img src="img/agents_3d/${esc(prof.portrait)}?v=2" alt="${esc(prof.name)}" style="width:24px; height:24px; border-radius:50%; object-fit:cover; border:1.5px solid ${prof.accent}; flex-shrink:0; margin-top:2px;" onerror="this.style.display='none'">
                            <div style="min-width:0; flex:1;">
                                <div>
                                    <span style="color:#64748b; font-size:0.68rem;">[${timeStr}]</span>
                                    <strong style="color:${prof.accent};">${esc(item.fromName)}</strong>
                                    <span style="color:#94a3b8;">→ ${esc(item.toName)}:</span>
                                    <span>${esc(item.text)}</span>
                                </div>
                                ${(!isFounder || actBtnHtml) ? `
                                    <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:4px;">
                                        ${actBtnHtml}
                                        ${!isFounder ? `
                                            <button type="button" class="c20-po-btn" style="padding:2px 7px; font-size:0.65rem;" onclick="window.CommunityPixelOffice.promoteMessage('${esc(item.id)}')" title="Guardar este punto en Tu Plan Operativo de Hoy">
                                                ➕ Plan de Hoy
                                            </button>
                                        ` : ''}
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

        const costEl = document.getElementById('c20-po-cost-mode');
        if (costEl && engine) {
            costEl.textContent = engine.officeCostMode || 'BAJO (CACHEADO €0)';
        }

        const statusDot = document.getElementById('c20-po-live-dot');
        const statusTxt = document.getElementById('c20-po-live-text');
        const pauseBtn = document.getElementById('c20-po-pause-btn');
        if (engine) {
            if (statusDot) statusDot.className = `c20-po-live-dot ${engine.officePaused ? 'paused' : ''}`;
            if (statusTxt) statusTxt.textContent = engine.officePaused ? 'PAUSADO' : 'EN VIVO';
            if (pauseBtn) {
                pauseBtn.innerHTML = engine.officePaused
                    ? '<i class="fas fa-play"></i> Reanudar'
                    : '<i class="fas fa-pause"></i> Pausar';
            }
        }

        drawSparklineChart();
        updateInspectorDom();
    }

    function updateInspectorDom() {
        const box = document.getElementById('c20-po-inspector');
        const engine = state.engine;
        if (!box || !engine) return;
        const ag = engine.getAgentById(state.selectedAgentId) || engine.getAllAgentsFlat()[0];
        const prof = getVisualProfile(ag);
        const task = (engine.officeAgentTasks && engine.officeAgentTasks[prof.id]) || null;
        const lastMsg = (engine.officeFeed || []).find(f => f.from === prof.id || f.to === prof.id);

        box.innerHTML = `
            <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:240px;">
                <img src="img/agents_3d/${esc(prof.portrait)}?v=2" alt="${esc(prof.name)}" style="width:46px; height:46px; border-radius:50%; object-fit:cover; border:2px solid ${prof.accent}; flex-shrink:0;" onerror="this.style.display='none'">
                <div style="min-width:0;">
                    <div style="font-size:0.86rem; font-weight:900; color:#ffffff !important;">
                        ${esc(prof.name)} <span style="font-weight:700; color:#94a3b8 !important;">· ${esc(prof.role)}</span>
                        <span style="margin-left:6px; font-size:0.68rem; background:rgba(204,255,0,0.16); color:#ccff00 !important; padding:2px 8px; border-radius:999px;">
                            ${esc(task ? task.label : prof.task)}
                        </span>
                    </div>
                    <div style="font-size:0.76rem; color:#cbd5e1 !important; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${lastMsg ? `"${esc(lastMsg.text)}"` : esc((ag && ag.specialty) || 'Supervisando en tiempo real el pulso de SomosPadel BCN.')}
                    </div>
                </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="c20-po-btn neon" onclick="window.CommunityPixelOffice.runSelectedAgent('${esc(prof.id)}')">
                    <i class="fas fa-bolt"></i> Dar tarea a ${esc(prof.name)}
                </button>
            </div>
        `;
    }

    function handleOfficeEvent(evt) {
        if (!evt) return;
        if (evt.type === 'dialogue' && evt.entry) {
            const isFounderFrom = evt.entry.from === 'founder_alex';
            const isFounderTo = evt.entry.to === 'founder_alex';
            const fromVis = isFounderFrom ? { slot: { x: 255, y: 155 }, profile: { accent: '#facc15' } } : resolveVisibleStation(evt.entry.from);
            const toVis = isFounderTo ? { slot: { x: 255, y: 155 }, agent: { id: 'founder_alex' } } : resolveVisibleStation(evt.entry.to);
            const now = Date.now();

            state.activeSpeech = {
                from: evt.entry.from,
                to: evt.entry.to,
                text: evt.entry.text,
                startedAt: now,
                durationMs: 5200
            };

            if (fromVis && toVis) {
                state.packets.push({
                    fromX: fromVis.slot.x,
                    fromY: fromVis.slot.y - 16,
                    toX: toVis.slot.x,
                    toY: toVis.slot.y - 16,
                    toId: toVis.agent.id,
                    color: fromVis.profile.accent || '#ccff00',
                    startedAt: now,
                    durationMs: 850
                });
            }

            state.activityHistory.push(28 + Math.floor(Math.random() * 26));
            if (state.activityHistory.length > 14) state.activityHistory.shift();
            playRetroBlip(580);
        }
        updateTerminalDom();
    }

    function onCanvasClick(e) {
        if (!state.canvas) return;
        const rect = state.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const scaleX = CANVAS_W / rect.width;
        const scaleY = CANVAS_H / rect.height;
        const mx = (e.clientX - rect.left) * scaleX;
        const my = (e.clientY - rect.top) * scaleY;

        let nearest = null;
        let bestDist = 58;
        for (const item of state.renderedStations) {
            const dist = Math.hypot(mx - item.slot.x, my - (item.slot.y - 10));
            if (dist < bestDist) {
                bestDist = dist;
                nearest = item.agent.id;
            }
        }
        if (!nearest) {
            for (const p of (state.padelMatchPlayers || [])) {
                const dist = Math.hypot(mx - p.x, my - (p.y - 8));
                if (dist < 42) {
                    nearest = p.agent.id;
                    break;
                }
            }
        }
        if (!nearest) {
            for (const w of state.walkers) {
                const dist = Math.hypot(mx - w.x, my - (w.y - 10));
                if (dist < 44) {
                    nearest = w.agent.id;
                    break;
                }
            }
        }
        if (nearest) {
            state.selectedAgentId = nearest;
            const selEl = document.getElementById('c20-po-chat-target');
            if (selEl) selEl.value = nearest;
            updateInspectorDom();
            playRetroBlip(720);
        }
    }

    function unmount() {
        if (state.rafId && typeof window.cancelAnimationFrame === 'function') {
            window.cancelAnimationFrame(state.rafId);
        }
        state.rafId = null;
        if (state.initTimerId) {
            clearTimeout(state.initTimerId);
            state.initTimerId = null;
        }
        if (state.tickTimerId) {
            clearInterval(state.tickTimerId);
            state.tickTimerId = null;
        }
        if (typeof state.unsubOffice === 'function') {
            state.unsubOffice();
            state.unsubOffice = null;
        }
        state.canvas = null;
        state.ctx = null;
        state.mountedId = null;
    }

    function renderZoneButtons(engine) {
        const org = (typeof window !== 'undefined' && window.COMMUNITY_20_ORG) || { departments: [] };
        const total = engine ? engine.getAllAgentsFlat().length : 42;
        const buttons = [
            `<button type="button" class="c20-po-zone-btn ${state.activeZone === 'all' ? 'active' : ''}" onclick="window.CommunityPixelOffice.setZone('all')">🏢 Toda la Sede + Pista (${total} agentes · ${STATION_SLOTS.length} puestos + 4 en pista)</button>`
        ];
        (org.departments || []).forEach(dep => {
            buttons.push(`
                <button type="button" class="c20-po-zone-btn ${state.activeZone === dep.id ? 'active' : ''}" onclick="window.CommunityPixelOffice.setZone('${esc(dep.id)}')">
                    ${esc(dep.shortName || dep.name)} (${dep.agents.length})
                </button>
            `);
        });
        return buttons.join('');
    }

    function mount(containerId, engine) {
        const container = document.getElementById(containerId);
        if (!container || !engine) return false;

        unmount();
        injectOfficeStyles();
        preloadAssets();
        buildActiveFloor(engine);

        state.mountedId = containerId;
        state.engine = engine;
        const totalAgentsCount = engine.getAllAgentsFlat().length;

        container.innerHTML = `
            <div class="c20-po-shell">
                <div class="c20-po-topbar">
                    <div class="c20-po-title">
                        <span id="c20-po-live-dot" class="c20-po-live-dot ${engine.officePaused ? 'paused' : ''}"></span>
                        <span>🎾 SEDE 3D SOMOSPADEL + PISTA DE PÁDEL · ${totalAgentsCount} AGENTES</span>
                        <span id="c20-po-live-text" style="font-size:0.65rem; background:rgba(204,255,0,0.16); color:#ccff00 !important; padding:2px 8px; border-radius:999px;">
                            ${engine.officePaused ? 'PAUSADO' : 'EN VIVO'}
                        </span>
                    </div>
                    <div class="c20-po-controls">
                        <button type="button" id="c20-po-pause-btn" class="c20-po-btn" onclick="window.CommunityPixelOffice.togglePause()">
                            <i class="fas ${engine.officePaused ? 'fa-play' : 'fa-pause'}"></i> ${engine.officePaused ? 'Reanudar' : 'Pausar'}
                        </button>
                        <button type="button" class="c20-po-btn" onclick="window.CommunityPixelOffice.nextDialogue()">
                            <i class="fas fa-comments"></i> Nuevo Debate
                        </button>
                        <button type="button" class="c20-po-btn neon" onclick="window.CommunityPixelOffice.runGeminiDebate()">
                            <i class="fas fa-wand-magic-sparkles"></i> Debate Gemini
                        </button>
                        <button type="button" id="c20-po-sound-btn" class="c20-po-btn" onclick="window.CommunityPixelOffice.toggleSound()" title="Activar/silenciar sonido">
                            <i class="fas ${state.soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}"></i>
                        </button>
                    </div>
                </div>

                <div id="c20-po-zones-bar" class="c20-po-zones">
                    ${renderZoneButtons(engine)}
                </div>

                <div class="c20-po-stage-wrap">
                    <canvas id="c20-po-canvas" class="c20-po-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
                </div>

                <div class="c20-po-hud-grid">
                    <div class="c20-hud-panel">
                        <div class="c20-hud-head">
                            <span>💬 COMUNICACIÓN INTERNA · EN VIVO</span>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <span style="color:#4ade80 !important;">● AUTÓNOMO</span>
                                <button type="button" class="c20-po-btn" style="padding:2px 7px; font-size:0.64rem;" onclick="window.CommunityPixelOffice.clearFeed()" title="Limpiar historial de chat">
                                    🗑️ Limpiar
                                </button>
                            </div>
                        </div>
                        <div id="c20-po-terminal-feed" class="c20-retro-feed"></div>
                        <div style="padding:8px 10px; border-top:1px solid #334155; background:rgba(15,23,42,0.96); display:flex; flex-direction:column; gap:6px;">
                            <div style="display:flex; flex-wrap:wrap; gap:5px;">
                                <button type="button" class="c20-po-btn" style="padding:3px 8px; font-size:0.66rem;" onclick="window.CommunityPixelOffice.quickFounderPrompt('¿Qué plazas faltan hoy?')">
                                    🎾 ¿Qué plazas faltan hoy?
                                </button>
                                <button type="button" class="c20-po-btn" style="padding:3px 8px; font-size:0.66rem;" onclick="window.CommunityPixelOffice.quickFounderPrompt('Dame un WhatsApp para llenar pista hoy')">
                                    💬 WhatsApp para llenar pista
                                </button>
                                <button type="button" class="c20-po-btn" style="padding:3px 8px; font-size:0.66rem;" onclick="window.CommunityPixelOffice.quickFounderPrompt('¿Qué eventos o actas faltan cerrar?')">
                                    📋 ¿Qué eventos faltan cerrar?
                                </button>
                            </div>
                            <form onsubmit="window.CommunityPixelOffice.sendFounderMessage(event)" style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                                <select id="c20-po-chat-target" style="background:#1e293b; color:#f8fafc !important; border:1px solid #475569; border-radius:8px; padding:6px 8px; font-size:0.72rem; font-weight:700; max-width:170px;">
                                    <option value="all">📢 Toda la Sede (auto)</option>
                                    <option value="ceo_nexus">👑 NEXUS (CEO)</option>
                                    <option value="coord_orion">🧠 ORION (QA)</option>
                                    <option value="gr_vortex">⚡ VORTEX (Pistas)</option>
                                    <option value="ig_spark">💬 SPARK (WhatsApp)</option>
                                    <option value="gr_atlas">📊 ATLAS (Datos)</option>
                                    <option value="ops_bruno">🏟️ BRUNO (En Pista)</option>
                                    <option value="app_vera">🎾 VERA (En Pista)</option>
                                    <option value="ops_paula">🎾 PAULA (En Pista)</option>
                                    <option value="app_diego">🎾 DIEGO (En Pista)</option>
                                    <option value="app_pulse">📣 PULSE (Push/SOS)</option>
                                    <option value="gr_solar">🛍️ SOLAR (Tienda)</option>
                                    <option value="ig_luna">🎬 LUNA (Reels)</option>
                                    <option value="tech_nova">🚀 NOVA (Producto)</option>
                                </select>
                                <input id="c20-po-chat-input" type="text" placeholder="Habla con tu equipo IA (ej: Vortex, ayúdame a llenar la americana)..." style="flex:1; min-width:180px; background:#0f172a; color:#ffffff !important; border:1.5px solid #475569; border-radius:8px; padding:6px 10px; font-size:0.74rem; font-weight:600;">
                                <button type="submit" class="c20-po-btn neon" style="padding:6px 12px;">
                                    <i class="fas fa-paper-plane"></i> Enviar
                                </button>
                            </form>
                        </div>
                    </div>

                    <div class="c20-hud-panel">
                        <div class="c20-hud-head">
                            <span>📊 TABLERO DE CONTROL</span>
                            <span style="color:#ccff00 !important;">${totalAgentsCount} AGENTES · ${STATION_SLOTS.length} PUESTOS + 4 EN PISTA + 2 EN RUTA</span>
                        </div>
                        <div style="padding:10px 12px; display:flex; flex-direction:column; gap:8px; flex:1; justify-content:space-between;">
                            <canvas id="c20-po-sparkline" width="380" height="84" style="width:100%; height:84px; display:block; border-radius:8px; border:1px solid #334155;"></canvas>
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:0.72rem; font-weight:800; color:#94a3b8 !important;">
                                <span>CONSUMO ACTUAL: <strong id="c20-po-cost-mode" style="color:#4ade80 !important;">${esc(engine.officeCostMode || 'BAJO (CACHEADO €0)')}</strong></span>
                                <span style="color:#cbd5e1 !important;">Clic en cualquier agente para darle orden</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="c20-po-inspector" class="c20-po-inspector"></div>
            </div>
        `;

        const canvas = document.getElementById('c20-po-canvas');
        if (!canvas || typeof canvas.getContext !== 'function') return false;
        state.canvas = canvas;
        state.ctx = canvas.getContext('2d');
        if (typeof canvas.addEventListener === 'function') {
            canvas.addEventListener('click', onCanvasClick);
        }

        state.unsubOffice = engine.subscribeOffice(handleOfficeEvent);
        updateTerminalDom();
        renderFrame();

        if (!engine.officeFeed || engine.officeFeed.length === 0) {
            state.initTimerId = setTimeout(() => {
                state.initTimerId = null;
                if (state.engine === engine && state.canvas) {
                    engine.stepAutonomousOfficeDialogue(false);
                }
            }, 600);
        }

        state.tickTimerId = setInterval(() => {
            if (!state.canvas || (document.body && typeof document.body.contains === 'function' && !document.body.contains(state.canvas))) {
                unmount();
                return;
            }
            if (!engine.officePaused) {
                engine.stepAutonomousOfficeDialogue(false);
            }
        }, 5500);

        return true;
    }

    window.CommunityPixelOffice = {
        STATION_SLOTS,
        mount,
        unmount,
        setZone(zoneId) {
            state.activeZone = zoneId || 'all';
            if (state.engine) {
                buildActiveFloor(state.engine);
                const zBar = document.getElementById('c20-po-zones-bar');
                if (zBar) zBar.innerHTML = renderZoneButtons(state.engine);
                if (state.activeZone !== 'all' && state.renderedStations[2]) {
                    state.selectedAgentId = state.renderedStations[2].agent.id;
                }
                updateInspectorDom();
            }
        },
        togglePause() {
            if (!state.engine) return;
            state.engine.setOfficePaused(!state.engine.officePaused);
            updateTerminalDom();
        },
        nextDialogue() {
            if (!state.engine) return;
            state.engine.stepAutonomousOfficeDialogue(true);
        },
        async runGeminiDebate() {
            if (!state.engine) return;
            const res = await state.engine.triggerGeminiOfficeDebate();
            updateTerminalDom();
            if (window.Community20UI && typeof window.Community20UI.notifyToast === 'function') {
                window.Community20UI.notifyToast(
                    res && res.usedGemini
                        ? '✨ Debate en vivo generado con Gemini (1 sola llamada controlada).'
                        : '💬 Nuevo debate autónomo generado con datos reales de Firestore (€0).'
                );
            }
        },
        toggleSound() {
            state.soundEnabled = !state.soundEnabled;
            const btn = document.getElementById('c20-po-sound-btn');
            if (btn) {
                btn.innerHTML = `<i class="fas ${state.soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}"></i>`;
            }
            if (state.soundEnabled) playRetroBlip(760);
        },
        async runSelectedAgent(agentId) {
            if (window.Community20UI && typeof window.Community20UI.runSingleAgent === 'function') {
                await window.Community20UI.runSingleAgent(agentId);
            }
        },
        async sendFounderMessage(e) {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            if (!state.engine) return;
            const input = document.getElementById('c20-po-chat-input');
            const select = document.getElementById('c20-po-chat-target');
            const text = input ? input.value.trim() : '';
            if (!text) return;
            const target = select ? select.value : 'all';
            if (input) input.value = '';
            await state.engine.sendFounderOfficeMessage(text, target);
            updateTerminalDom();
        },
        async quickFounderPrompt(text) {
            if (!state.engine || !text) return;
            const select = document.getElementById('c20-po-chat-target');
            const target = select ? select.value : 'all';
            await state.engine.sendFounderOfficeMessage(text, target);
            updateTerminalDom();
        },
        promoteMessage(entryId) {
            if (!state.engine || !entryId) return;
            const op = state.engine.promoteOfficeMessageToDailyOp(entryId);
            if (op && window.Community20UI && typeof window.Community20UI.notifyToast === 'function') {
                window.Community20UI.notifyToast('📌 Añadido a Tu Plan Operativo de Hoy.');
            }
        },
        clearFeed() {
            if (!state.engine) return;
            state.activeSpeech = null;
            state.engine.clearOfficeFeed();
            updateTerminalDom();
        }
    };
})();
