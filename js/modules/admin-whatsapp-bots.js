/**
 * admin-whatsapp-bots.js (v2.0 — Buscador Real 100% Jugadores App + Modo WhatsApp Real)
 * 💬 INTERFAZ VISUAL WHATSAPP WEB PRO + BUSCADOR GLOBAL DE JUGADORES + AGENTES IA + CAMPAÑAS RGPD
 * Integrado directamente dentro de COMMUNITY SOMOS 2.0 (Panel Admin Somos Pádel Barcelona).
 * Línea configurada: +34 694 58 48 26.
 */
(function () {
    'use strict';

    const viewState = {
        subTab: 'smart', // 'smart' | 'inbox' | 'agents' | 'campaigns' | 'settings'
        selectedConvId: null,
        searchQuery: '',
        inboxFilter: 'all', // 'all' | 'unread' | 'approval' | 'human'
        manualDraft: '',
        editingSuggestionText: null,
        simPanelOpen: true, // Abierto para facilitar selección rápida de cualquier jugador real y prueba inmediata
        simSelectedPlayerId: '',
        simPlayerSearchQuery: '',
        simPlayerDropdownOpen: false,
        simOnlyValidPhones: true,
        simCustomName: 'Carlos Martí',
        simCustomPhone: '+34 622 44 88 10',
        simMessageText: '',
        isGenerating: false,
        editingAgent: null,
        campaignPlayerSearch: '',
        campaignForm: {
            name: 'Nuevas Actividades Somos Pádel BCN',
            templateId: 'tpl_nuevas_actividades_v1',
            categoryFilter: 'all',
            activityFilter: 'all',
            agentId: 'wa_captacion',
            scheduledAt: '',
            customBody: '¡Hola, {{nombre}}! 🎾💛💙 Estamos preparando nuevas actividades en Somos Pádel para nivel {{nivel}}. ¿Te gustaría recibir información? (Responde BAJA si prefieres no recibir avisos)',
            selectedPhones: null
        },
        ollamaTestStatus: null,
        showBridgeSetupGuide: false,
        sendingBubbleKey: null,
        smartFilter: 'all', // 'all' | 'fill_spot' | 'event_reminder' | 'reactivate' | 'onboarding'
        smartPresetId: 'auto_ai', // 'auto_ai' | 'invite_event' | 'urgent_last_spots' | 'weekly_agenda' | 'vip_elo_reactivate' | 'bring_partner' | 'event_confirmation'
        smartEventId: 'auto',
        cardPresetById: {},
        cardEventById: {},
        sendingSmartId: null,
        editingSmartId: null,
        smartDraftById: {},
        bulkSmartEditorOpen: false,
        bulkSmartDraft: ''
    };

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmtTime(iso) {
        if (!iso) return '';
        try {
            const d = new Date(iso);
            const now = new Date();
            const sameDay = d.toDateString() === now.toDateString();
            return sameDay
                ? d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
                : d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
        } catch (_) {
            return '';
        }
    }

    function formatWaRichText(raw) {
        return esc(raw)
            .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
            .replace(/_([^_\n]+)_/g, '<em>$1</em>')
            .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:#0284c7 !important; font-weight:800; text-decoration:underline;">$1</a>')
            .replace(/\n/g, '<br>');
    }

    function toast(msg, type = 'success') {
        if (window.Community20UI && typeof window.Community20UI.notifyToast === 'function') {
            window.Community20UI.notifyToast(msg, type);
            return;
        }
        console.log(`[WA-AI ${type}]`, msg);
    }

    function injectWaStyles() {
        if (document.getElementById('sp-wa-bots-styles')) return;
        const st = document.createElement('style');
        st.id = 'sp-wa-bots-styles';
        st.textContent = `
            .spwa-wrap { display:flex; flex-direction:column; gap:1rem; font-family:Inter, system-ui, sans-serif; }
            .spwa-topbar {
                background: linear-gradient(135deg, #071318 0%, #0b2228 55%, #0f172a 100%);
                border: 1.5px solid rgba(37, 211, 102, 0.45);
                border-radius: 18px;
                padding: 1rem 1.25rem;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                box-shadow: 0 14px 32px rgba(15, 23, 42, 0.18);
            }
            .spwa-topbar, .spwa-topbar * { color: #f8fafc !important; }
            .spwa-subnav {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                background: #e2e8f0;
                padding: 6px;
                border-radius: 14px;
            }
            .spwa-subtab {
                border: none;
                background: transparent;
                padding: 9px 15px;
                border-radius: 10px;
                font-size: 0.8rem;
                font-weight: 850;
                cursor: pointer;
                color: #334155 !important;
                display: inline-flex;
                align-items: center;
                gap: 7px;
                transition: all 0.15s ease;
            }
            .spwa-subtab.active {
                background: #0f172a;
                color: #25d366 !important;
                box-shadow: 0 4px 12px rgba(15,23,42,0.2);
            }
            .spwa-subtab.active * { color: #25d366 !important; }

            .spwa-mode-pill-group {
                display: inline-flex;
                background: rgba(15, 23, 42, 0.85);
                border: 1px solid rgba(255,255,255,0.16);
                border-radius: 12px;
                padding: 3px;
                gap: 3px;
            }
            .spwa-mode-btn {
                border: none;
                background: transparent;
                padding: 6px 11px;
                border-radius: 9px;
                font-size: 0.73rem;
                font-weight: 850;
                cursor: pointer;
                color: #cbd5e1 !important;
                transition: all 0.15s;
            }
            .spwa-mode-btn.active {
                background: #25d366;
                color: #052e16 !important;
            }

            /* Buscador Real de Jugadores App */
            .spwa-player-search-wrap {
                position: relative;
                width: 100%;
            }
            .spwa-player-dropdown {
                position: absolute;
                top: calc(100% + 5px);
                left: 0;
                right: 0;
                z-index: 9999;
                background: #0f172a;
                border: 2px solid #25d366;
                border-radius: 14px;
                max-height: 330px;
                overflow-y: auto;
                box-shadow: 0 22px 45px rgba(2, 6, 23, 0.75);
            }
            .spwa-player-option {
                padding: 9px 12px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                cursor: pointer;
                transition: background 0.12s;
            }
            .spwa-player-option:hover, .spwa-player-option.selected {
                background: rgba(37, 211, 102, 0.18);
            }

            /* Layout 3 Columnas estilo WhatsApp Web */
            .spwa-web-grid {
                display: grid;
                grid-template-columns: 325px minmax(0, 1fr) 315px;
                height: 690px;
                min-height: 580px;
                background: #ffffff;
                border: 1.5px solid #cbd5e1;
                border-radius: 18px;
                overflow: hidden;
                box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
            }
            @media (max-width: 1220px) {
                .spwa-web-grid {
                    grid-template-columns: 280px minmax(0, 1fr);
                    height: auto;
                    min-height: 640px;
                }
                .spwa-right-col {
                    grid-column: 1 / -1;
                    border-left: none !important;
                    border-top: 1.5px solid #e2e8f0;
                }
            }
            @media (max-width: 780px) {
                .spwa-web-grid {
                    grid-template-columns: 1fr;
                    height: auto;
                }
                .spwa-left-col { max-height: 290px; border-right: none !important; border-bottom: 1.5px solid #e2e8f0; }
                .spwa-center-col { min-height: 480px; }
            }

            .spwa-left-col {
                display: flex;
                flex-direction: column;
                border-right: 1.5px solid #e2e8f0;
                background: #ffffff;
                min-height: 0;
            }
            .spwa-conv-list {
                flex: 1;
                overflow-y: auto;
            }
            .spwa-conv-item {
                padding: 11px 13px;
                border-bottom: 1px solid #f1f5f9;
                cursor: pointer;
                display: flex;
                align-items: flex-start;
                gap: 10px;
                transition: background 0.12s;
            }
            .spwa-conv-item:hover { background: #f8fafc; }
            .spwa-conv-item.active {
                background: #ecfdf5;
                border-left: 4px solid #25d366;
            }
            .spwa-avatar {
                width: 42px;
                height: 42px;
                border-radius: 50%;
                background: linear-gradient(135deg, #0f172a, #1e293b);
                color: #ccff00 !important;
                font-weight: 900;
                font-size: 0.92rem;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                border: 2px solid #25d366;
            }

            .spwa-center-col {
                display: flex;
                flex-direction: column;
                background: #efeae2;
                background-image: radial-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 0);
                background-size: 18px 18px;
                min-height: 0;
            }
            .spwa-chat-header {
                background: #f0f2f5;
                border-bottom: 1px solid #cbd5e1;
                padding: 10px 15px;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
            }
            .spwa-chat-messages {
                flex: 1;
                overflow-y: auto;
                padding: 16px;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .spwa-bubble {
                max-width: 78%;
                padding: 9px 13px;
                border-radius: 14px;
                font-size: 0.82rem;
                line-height: 1.48;
                position: relative;
                box-shadow: 0 2px 5px rgba(15, 23, 42, 0.07);
                word-wrap: break-word;
            }
            .spwa-bubble.inbound {
                align-self: flex-start;
                background: #ffffff;
                color: #0f172a !important;
                border-top-left-radius: 3px;
            }
            .spwa-bubble.outbound {
                align-self: flex-end;
                background: #d9fdd3;
                color: #0f172a !important;
                border-top-right-radius: 3px;
            }
            .spwa-suggestion-box {
                margin: 0 12px 8px;
                background: #fffbeb;
                border: 2px solid #f59e0b;
                border-radius: 14px;
                padding: 10px 12px;
                box-shadow: 0 6px 18px rgba(245, 158, 11, 0.15);
            }
            .spwa-chat-composer {
                background: #f0f2f5;
                border-top: 1px solid #cbd5e1;
                padding: 10px 13px;
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .spwa-right-col {
                display: flex;
                flex-direction: column;
                gap: 10px;
                padding: 13px;
                background: #f8fafc;
                border-left: 1.5px solid #e2e8f0;
                overflow-y: auto;
            }
            .spwa-info-box {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                border-radius: 13px;
                padding: 11px 12px;
            }
            .spwa-switch-pill {
                width: 100%;
                border-radius: 12px;
                padding: 9px 12px;
                font-weight: 900;
                font-size: 0.78rem;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: space-between;
                border: 1.5px solid;
                transition: all 0.15s;
            }
            .spwa-switch-pill.on {
                background: #dcfce7;
                border-color: #22c55e;
                color: #166534 !important;
            }
            .spwa-switch-pill.off {
                background: #fee2e2;
                border-color: #ef4444;
                color: #991b1b !important;
            }
        `;
        document.head.appendChild(st);
    }

    // Cerrar desplegable de buscador de jugadores al hacer clic fuera
    if (!window._spwaOutsideClickBound) {
        window._spwaOutsideClickBound = true;
        document.addEventListener('click', (e) => {
            const wrap = document.getElementById('spwa-real-player-search-wrap');
            if (wrap && !wrap.contains(e.target) && viewState.simPlayerDropdownOpen) {
                viewState.simPlayerDropdownOpen = false;
                const dd = document.getElementById('spwa-real-player-dropdown');
                if (dd) dd.style.display = 'none';
            }
        });
    }

    function ensureSelectedConversation(engine) {
        if (!engine.conversations || engine.conversations.length === 0) {
            viewState.selectedConvId = null;
            return null;
        }
        const found = engine.conversations.find(c => c.id === viewState.selectedConvId);
        if (found) return found;
        viewState.selectedConvId = engine.conversations[0].id;
        return engine.conversations[0];
    }

    function statusTicksHtml(status, autoSent = false) {
        if (status === 'sending') return '<span style="color:#0284c7 !important; font-weight:900;" title="Enviando automáticamente en 2º plano...">⏳ Auto-enviando...</span>';
        if (status === 'pending_bridge') return '<span style="color:#d97706 !important; font-weight:900;" title="Pendiente de conectar Puente Auto-Envío">⚡ Pendiente puente</span>';
        if (status === 'failed') return '<span style="color:#dc2626 !important; font-weight:900;" title="Error de envío">⚠️ Fallo</span>';
        if (autoSent) return '<span style="color:#16a34a !important; font-weight:900;" title="Auto-enviado directamente a WhatsApp">✅ Auto-enviado ✓✓</span>';
        if (status === 'read') return '<span style="color:#0284c7 !important; font-weight:900;" title="Registrado en panel">✓✓</span>';
        if (status === 'delivered') return '<span style="color:#16a34a !important; font-weight:900;" title="Entregado">✓✓</span>';
        return '<span style="color:#64748b !important; font-weight:900;" title="Enviado">✓</span>';
    }

    // Renderiza el interior del desplegable de búsqueda sobre el 100% de jugadores reales de la App
    function buildRealPlayerDropdownInnerHtml(engine) {
        const res = engine.searchAllAppPlayers(viewState.simPlayerSearchQuery, {
            onlyWithValidPhone: viewState.simOnlyValidPhones,
            limit: 200
        });

        const headerBar = `
            <div style="position:sticky; top:0; z-index:2; background:#020617; padding:8px 12px; border-bottom:1px solid #334155; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; font-size:0.71rem;">
                <span style="color:#ccff00 !important; font-weight:900;">
                    🔎 ${res.totalMatches} jugadores encontrados (de ${res.totalPlayersInApp} totales en la App · ${res.totalWithValidPhone} con móvil WhatsApp)
                </span>
                <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; color:#cbd5e1 !important; font-weight:800;">
                    <input type="checkbox" ${viewState.simOnlyValidPhones ? 'checked' : ''} onchange="window.WhatsAppBotsUI.toggleOnlyValidPhones(this.checked)">
                    Ocultar fichas sin móvil válido
                </label>
            </div>
        `;

        if (res.items.length === 0) {
            return headerBar + `
                <div style="padding:18px 14px; text-align:center; color:#94a3b8 !important; font-size:0.79rem;">
                    No se encontró ningún jugador con "<strong>${esc(viewState.simPlayerSearchQuery)}</strong>".
                    ${viewState.simOnlyValidPhones ? '<div style="margin-top:6px;"><button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.toggleOnlyValidPhones(false)">Mostrar también jugadores sin móvil</button></div>' : ''}
                </div>
            `;
        }

        const rowsHtml = res.items.map(pl => {
            const isSel = viewState.simSelectedPlayerId === pl.id;
            const initial = (pl.name || 'J').trim().charAt(0).toUpperCase();
            return `
                <div class="spwa-player-option ${isSel ? 'selected' : ''}" onclick="window.WhatsAppBotsUI.pickRealPlayerFromSearch('${esc(pl.id)}')">
                    <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                        <div style="width:34px; height:34px; border-radius:50%; background:#1e293b; border:1.5px solid ${pl.hasValidPhone ? '#25d366' : '#64748b'}; display:flex; align-items:center; justify-content:center; font-weight:900; font-size:0.82rem; color:#ccff00 !important; flex-shrink:0;">
                            ${esc(initial)}
                        </div>
                        <div style="min-width:0;">
                            <div style="font-weight:900; font-size:0.82rem; color:#ffffff !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${esc(pl.name)}
                                <span style="font-size:0.68rem; font-weight:800; color:#38bdf8 !important; margin-left:5px;">Nivel ${esc(pl.level)}</span>
                            </div>
                            <div style="font-size:0.7rem; color:#94a3b8 !important; display:flex; flex-wrap:wrap; gap:6px; margin-top:1px;">
                                <span style="color:${pl.hasValidPhone ? '#4ade80' : '#f87171'} !important; font-weight:800;">
                                    ${pl.hasValidPhone ? `📱 ${esc(pl.phoneDisplay)}` : '⚠️ Sin móvil válido'}
                                </span>
                                <span>· 🎾 ${pl.matchesPlayed} part.</span>
                                <span>· 🏆 ${pl.points} pts</span>
                            </div>
                        </div>
                    </div>
                    <div style="display:flex; gap:5px; flex-shrink:0;">
                        <span style="background:#25d366; color:#052e16 !important; font-weight:900; font-size:0.68rem; padding:4px 9px; border-radius:8px;">
                            Elegir ➔
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        return headerBar + rowsHtml;
    }

    function renderConversationItemsHtml(engine, activeConv) {
        const q = viewState.searchQuery.toLowerCase().trim();
        const filteredConvs = engine.conversations.filter(c => {
            if (viewState.inboxFilter === 'unread' && !(c.unreadCount > 0)) return false;
            if (viewState.inboxFilter === 'approval' && !c.awaitingApproval) return false;
            if (viewState.inboxFilter === 'human' && !c.needsHuman) return false;
            if (q) {
                const hay = `${c.contactName || ''} ${c.phoneDisplay || ''} ${c.lastMessagePreview || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (filteredConvs.length === 0) {
            return `
                <div style="padding:2rem 1rem; text-align:center; font-size:0.79rem; color:#64748b !important;">
                    No hay conversaciones abiertas con ese filtro.<br>
                    <button type="button" class="c20-btn-mini" style="margin-top:8px; background:#0f172a; color:#25d366 !important; border-color:#0f172a;" onclick="window.WhatsAppBotsUI.focusRealPlayerFinder()">
                        🔍 Buscar jugador real de la App
                    </button>
                </div>
            `;
        }

        return filteredConvs.map(c => {
            const ag = engine.getAgentById(c.assignedAgentId);
            const isSel = activeConv && activeConv.id === c.id;
            const initials = String(c.contactName || 'JP').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
            return `
                <div class="spwa-conv-item ${isSel ? 'active' : ''}" onclick="window.WhatsAppBotsUI.selectConversation('${esc(c.id)}')">
                    <div class="spwa-avatar" style="border-color:${c.aiEnabled && engine.config.globalAiEnabled ? '#22c55e' : '#ef4444'};">
                        ${esc(initials || '🎾')}
                    </div>
                    <div style="flex:1; min-width:0;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:4px;">
                            <strong style="font-size:0.81rem; font-weight:900; color:#0f172a !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${esc(c.contactName)}
                            </strong>
                            <span style="font-size:0.66rem; color:#64748b !important; flex-shrink:0;">${fmtTime(c.lastMessageAt)}</span>
                        </div>
                        <div style="font-size:0.73rem; color:#475569 !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                            ${esc(c.lastMessagePreview || 'Sin mensajes')}
                        </div>
                        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:4px; margin-top:5px;">
                            <span style="font-size:0.62rem; font-weight:850; padding:2px 6px; border-radius:999px; background:${ag.badgeBg || '#e0f2fe'}; color:${ag.color || '#0284c7'} !important;">
                                ${esc(ag.emoji)} ${esc(ag.shortName)}
                            </span>
                            <span style="font-size:0.6rem; font-weight:900; padding:2px 6px; border-radius:999px; background:${c.aiEnabled ? '#dcfce7' : '#fee2e2'}; color:${c.aiEnabled ? '#166534' : '#991b1b'} !important;">
                                ${c.aiEnabled ? '🟢 IA' : '🔴 MANUAL'}
                            </span>
                            ${c.playerId ? '<span style="font-size:0.59rem; font-weight:900; padding:2px 6px; border-radius:999px; background:#e0f2fe; color:#0369a1 !important;">✓ APP</span>' : ''}
                            ${c.awaitingApproval ? '<span style="font-size:0.6rem; font-weight:900; padding:2px 6px; border-radius:999px; background:#fef3c7; color:#b45309 !important;">⏳ APROBAR</span>' : ''}
                            ${c.needsHuman ? '<span style="font-size:0.6rem; font-weight:900; padding:2px 6px; border-radius:999px; background:#fee2e2; color:#dc2626 !important;">🙋 HUMANO</span>' : ''}
                            ${(c.unreadCount || 0) > 0 ? `<span style="margin-left:auto; background:#25d366; color:#052e16 !important; font-weight:900; font-size:0.66rem; padding:1px 7px; border-radius:999px;">${c.unreadCount}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // =========================================================================
    // SUB-TAB 0: RECOMENDADOR INTELIGENTE IA ("¿A QUIÉN ENVIAR HOY?" · 1 CLIC ENVIAR SÍ)
    // =========================================================================
    function renderSmartQueueSubTab(engine) {
        const presets = engine.getSmartMessagePresets();
        const activeEvents = engine.getActiveSelectableEvents();
        const featuredOpen = typeof engine.getFeaturedMajorOpenEvent === 'function' ? engine.getFeaturedMajorOpenEvent() : null;
        const selectedGlobalPreset = presets.find(p => p.id === viewState.smartPresetId) || presets[0];

        const recs = engine.computeSmartOutboundRecommendations({
            limit: 24,
            filterType: viewState.smartFilter || 'all',
            preferredEventId: viewState.smartEventId || 'auto',
            presetId: viewState.smartPresetId || 'auto_ai'
        });
        const allRecs = engine.computeSmartOutboundRecommendations({
            limit: 150,
            filterType: 'all',
            preferredEventId: viewState.smartEventId || 'auto',
            presetId: viewState.smartPresetId || 'auto_ai'
        });
        const countByType = (t) => allRecs.filter(r => r.type === t).length;
        // Restaurar cola completa en engine.smartQueue para acciones por id
        engine.smartQueue = allRecs;

        const filterPills = [
            { id: 'all', label: `🎯 Todos recomendados (${allRecs.length})` },
            { id: 'fill_spot', label: `🔥 Llenar plazas por Nivel (${countByType('fill_spot')})` },
            { id: 'event_reminder', label: `✅ Confirmados próxima partida (${countByType('event_reminder')})` },
            { id: 'reactivate', label: `💛💙 Reactivar habituales (${countByType('reactivate')})` },
            { id: 'onboarding', label: `🆕 Nuevos sin estrenarse (${countByType('onboarding')})` }
        ];

        const activePresetKey = viewState.smartPresetId || 'auto_ai';
        const savedBulkTpl = typeof engine.getCustomSmartTemplate === 'function'
            ? engine.getCustomSmartTemplate(activePresetKey)
            : '';
        const hasCustomBulkActive = Boolean(savedBulkTpl && String(savedBulkTpl).trim());
        const cleanReadableDefault = typeof engine.getCleanReadableBulkDraft === 'function'
            ? engine.getCleanReadableBulkDraft(activePresetKey, viewState.smartEventId || 'auto')
            : (allRecs[0]?.text || '');
        const currentBulkDraft = viewState.bulkSmartDraft || cleanReadableDefault;

        const previewSamplePlayer = allRecs[0]
            ? (engine.appData?.playersById?.get(allRecs[0].playerId) || { name: allRecs[0].playerName, level: allRecs[0].playerLevel, matchesPlayed: allRecs[0].matchesPlayed })
            : { name: 'David', level: '4.08', matchesPlayed: 12 };
        const normalizedForPreview = typeof engine.normalizeNaturalTextToSmartTemplate === 'function'
            ? engine.normalizeNaturalTextToSmartTemplate(currentBulkDraft, allRecs[0] || previewSamplePlayer)
            : currentBulkDraft;
        const liveWhatsappPreview = typeof engine.renderSmartBulkTemplate === 'function'
            ? engine.renderSmartBulkTemplate(normalizedForPreview, previewSamplePlayer, null, activePresetKey)
            : currentBulkDraft;

        return `
            <div style="display:flex; flex-direction:column; gap:1rem;">
                <div class="c20-card" style="background:linear-gradient(135deg,#071318 0%,#0f172a 100%); border:2px solid #25d366; color:#f8fafc !important;">
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;">
                        <div>
                            <span style="background:#ccff00; color:#0f172a !important; font-size:0.66rem; font-weight:900; padding:3px 10px; border-radius:999px;">
                                🧠 SELECCIÓN INTELIGENTE DE JUGADORES + 6 MENSAJES ESTRATÉGICOS · 1 CLIC
                            </span>
                            <h3 style="margin:7px 0 3px; font-size:1.06rem; font-weight:900; color:#ffffff !important;">
                                Elige qué tipo de mensaje y evento quieres impulsar hoy y pulsa "✅ ENVIAR SÍ"
                            </h3>
                            <div style="font-size:0.78rem; color:#cbd5e1 !important;">
                                La IA personaliza automáticamente cada WhatsApp con el nombre, nivel ELO, partidos jugados, plazas libres reales y enlace directo del evento.
                            </div>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                            <button type="button" class="c20-btn-neon" style="background:${viewState.bulkSmartEditorOpen || hasCustomBulkActive ? 'linear-gradient(135deg,#ccff00 0%,#a3e635 100%)' : 'linear-gradient(135deg,#25d366 0%,#16a34a 100%)'}; color:#052e16 !important; border:none; font-weight:950; box-shadow:0 6px 18px rgba(37,211,102,0.35);" onclick="window.WhatsAppBotsUI.toggleBulkSmartEditor()" title="Edita el mensaje una sola vez y aplícalo masivamente a todos los jugadores recomendados">
                                ✏️ ${viewState.bulkSmartEditorOpen ? 'Cerrar Editor Masivo' : (hasCustomBulkActive ? 'Mensaje Masivo Activo (Editar)' : 'Editar Mensaje Masivamente (Todos)')}
                            </button>
                            ${featuredOpen ? `
                                <button type="button" class="c20-btn-neon" style="background:linear-gradient(135deg,#f59e0b 0%,#fbbf24 100%); color:#0f172a !important; border:none; font-weight:950; box-shadow:0 6px 18px rgba(245,158,11,0.35);" onclick="window.WhatsAppBotsUI.focusFeaturedMajorOpen('${esc(featuredOpen.id)}')" title="Fijar promoción directa del ${esc(featuredOpen.name)} en todas las tarjetas">
                                    🏆 Promocionar ${esc(featuredOpen.name)} (${featuredOpen.date || 'Activo'})
                                </button>
                            ` : ''}
                            <button type="button" class="c20-btn-mini" style="background:#1e293b; border-color:#475569; color:#e2e8f0 !important;" onclick="window.WhatsAppBotsUI.refreshSmartRecommendations()">
                                🔄 Recalcular IA
                            </button>
                            ${Object.keys(engine.smartDecisions || {}).length > 0 ? `
                                <button type="button" class="c20-btn-mini" style="background:transparent; border-color:#64748b; color:#94a3b8 !important;" onclick="window.WhatsAppBotsUI.resetSmartDismissed()" title="Volver a mostrar propuestas omitidas hoy">
                                    Restaurar omitidos
                                </button>
                            ` : ''}
                        </div>
                    </div>

                    <!-- BARRA DE SELECCIÓN DE LOS 6 TIPOS DE MENSAJE + EVENTO ACTIVO -->
                    <div style="margin-top:13px; padding:12px; border-radius:13px; background:rgba(15,23,42,0.75); border:1px solid rgba(37,211,102,0.35); display:flex; flex-direction:column; gap:10px;">
                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;">
                            <div style="font-size:0.72rem; font-weight:900; color:#ccff00 !important; text-transform:uppercase; letter-spacing:0.3px;">
                                💬 1. ELIGE EL TIPO DE MENSAJE SUGERIDO (cambia todas las tarjetas al instante):
                            </div>
                            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                                <label style="font-size:0.69rem; font-weight:900; color:#94a3b8 !important;">🎾 EVENTO ACTIVO OBJETIVO:</label>
                                <select onchange="window.WhatsAppBotsUI.setSmartEvent(this.value)" style="padding:6px 10px; border-radius:9px; border:1.5px solid #25d366; background:#020617; color:#ffffff !important; font-size:0.75rem; font-weight:800; max-width:390px;">
                                    <option value="auto" ${viewState.smartEventId === 'auto' ? 'selected' : ''}>⚡ Automático (Prioriza 5º OPEN + Mejor nivel)</option>
                                    ${activeEvents.map(ev => `
                                        <option value="${esc(ev.id)}" ${viewState.smartEventId === ev.id ? 'selected' : ''}>
                                            ${ev.isMajorOpen ? '🏆' : '🎾'} [${esc(ev.kind)}] ${esc(ev.name)} · ${ev.date || 'Activa'} (${ev.free} libres)
                                        </option>
                                    `).join('')}
                                </select>
                            </div>
                        </div>

                        <div style="display:flex; flex-wrap:wrap; gap:6px;">
                            ${presets.map(pr => {
                                const active = viewState.smartPresetId === pr.id;
                                const prHasCustom = Boolean(engine.getCustomSmartTemplate && engine.getCustomSmartTemplate(pr.id));
                                return `
                                    <button type="button" onclick="window.WhatsAppBotsUI.setSmartPreset('${esc(pr.id)}')" style="border:1.5px solid ${active ? '#25d366' : (prHasCustom ? '#ccff00' : 'rgba(255,255,255,0.18)')}; background:${active ? '#25d366' : 'rgba(255,255,255,0.06)'}; color:${active ? '#052e16' : '#f8fafc'} !important; font-weight:900; font-size:0.73rem; padding:7px 12px; border-radius:10px; cursor:pointer; transition:all 0.15s;" title="${esc(pr.description)}">
                                        ${esc(pr.shortLabel)}${prHasCustom ? ' ✏️' : ''}
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                            <div style="font-size:0.73rem; color:#94a3b8 !important;">
                                📌 <strong style="color:#e2e8f0 !important;">${esc(selectedGlobalPreset.title)}:</strong> ${esc(selectedGlobalPreset.description)}
                            </div>
                            <button type="button" onclick="window.WhatsAppBotsUI.toggleBulkSmartEditor()" style="border:1px solid #ccff00; background:rgba(204,255,0,0.14); color:#ccff00 !important; font-weight:900; font-size:0.71rem; padding:5px 11px; border-radius:8px; cursor:pointer;">
                                ✏️ ${viewState.bulkSmartEditorOpen ? 'Ocultar editor masivo' : 'Editar plantilla para TODOS'}
                            </button>
                        </div>

                        ${hasCustomBulkActive && !viewState.bulkSmartEditorOpen ? `
                            <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; background:rgba(204,255,0,0.12); border:1px solid rgba(204,255,0,0.45); padding:8px 11px; border-radius:10px; font-size:0.73rem;">
                                <span style="color:#ccff00 !important; font-weight:900;">
                                    ✅ Plantilla masiva personalizada ACTIVA para "${esc(selectedGlobalPreset.shortLabel)}" (aplicada a los ${allRecs.length} jugadores).
                                </span>
                                <div style="display:flex; gap:6px;">
                                    <button type="button" onclick="window.WhatsAppBotsUI.toggleBulkSmartEditor(true)" style="border:1px solid #ccff00; background:#ccff00; color:#0f172a !important; font-weight:900; font-size:0.69rem; padding:4px 9px; border-radius:7px; cursor:pointer;">
                                        ✏️ Modificar texto
                                    </button>
                                    <button type="button" onclick="window.WhatsAppBotsUI.resetBulkSmartTemplate()" style="border:1px solid rgba(255,255,255,0.3); background:transparent; color:#e2e8f0 !important; font-weight:800; font-size:0.69rem; padding:4px 9px; border-radius:7px; cursor:pointer;">
                                        ↺ Volver al texto original IA
                                    </button>
                                </div>
                            </div>
                        ` : ''}

                        ${viewState.bulkSmartEditorOpen ? `
                            <div style="margin-top:6px; padding:14px; border-radius:14px; background:#020617; border:2px solid #ccff00; display:flex; flex-direction:column; gap:11px;">
                                <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                                    <div>
                                        <div style="font-size:0.82rem; font-weight:950; color:#ccff00 !important;">
                                            ✏️ ESCRIBE TU MENSAJE NORMAL (SIN VARIABLES RARAS) · YO LO ADAPTO A LOS ${allRecs.length} JUGADORES
                                        </div>
                                        <div style="font-size:0.74rem; color:#e2e8f0 !important; margin-top:3px;">
                                            Escribe o pega aquí el texto tal cual quieres que llegue. <strong>No hace falta poner códigos</strong>: aunque escribas <em>"¡Hola David!"</em> o simplemente <em>"¡Hola!"</em>, el sistema pondrá solo el nombre y el nivel de cada jugador en las ${allRecs.length} tarjetas.
                                        </div>
                                    </div>
                                    ${hasCustomBulkActive ? `
                                        <span style="background:#25d366; color:#052e16 !important; font-size:0.68rem; font-weight:900; padding:4px 10px; border-radius:999px;">
                                            ✓ ACTIVO EN TODOS
                                        </span>
                                    ` : ''}
                                </div>

                                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:12px; align-items:stretch;">
                                    <div style="display:flex; flex-direction:column; gap:6px;">
                                        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                                            <span style="font-size:0.7rem; font-weight:900; color:#94a3b8 !important;">1️⃣ EDITA AQUÍ EL TEXTO A TU GUSTO:</span>
                                            <div style="display:flex; gap:5px;">
                                                <button type="button" onclick="window.WhatsAppBotsUI.insertBulkSmartVar('[NOMBRE]')" style="border:1px solid #25d366; background:rgba(37,211,102,0.16); color:#4ade80 !important; font-size:0.67rem; font-weight:900; padding:2px 8px; border-radius:6px; cursor:pointer;" title="Opcional: insertar el nombre del jugador aquí">
                                                    + Poner Nombre aquí
                                                </button>
                                                <button type="button" onclick="window.WhatsAppBotsUI.insertBulkSmartVar('[NIVEL]')" style="border:1px solid #38bdf8; background:rgba(56,189,248,0.16); color:#38bdf8 !important; font-size:0.67rem; font-weight:900; padding:2px 8px; border-radius:6px; cursor:pointer;" title="Opcional: insertar el nivel del jugador aquí">
                                                    + Poner Nivel aquí
                                                </button>
                                            </div>
                                        </div>
                                        <textarea
                                            id="spwa-bulk-smart-textarea"
                                            rows="9"
                                            spellcheck="false"
                                            oninput="window.WhatsAppBotsUI.onBulkSmartInput(this.value)"
                                            placeholder="Escribe o pega aquí tu mensaje de WhatsApp normal..."
                                            style="width:100%; flex:1; padding:11px 13px; border:2px solid #25d366; border-radius:11px; background:#ffffff; color:#0f172a !important; font-size:0.83rem; line-height:1.5; font-family:Inter, system-ui, sans-serif; font-weight:500;"
                                        >${esc(currentBulkDraft)}</textarea>
                                    </div>

                                    <div style="display:flex; flex-direction:column; gap:6px;">
                                        <span style="font-size:0.7rem; font-weight:900; color:#4ade80 !important;">
                                            2️⃣ ASÍ QUEDARÁ ARREGLADO EN WHATSAPP (Ejemplo real: ${esc(previewSamplePlayer.name)}):
                                        </span>
                                        <div id="spwa-bulk-live-preview" style="flex:1; background:#d9fdd3; border:1.5px solid #86efac; border-radius:12px; padding:12px 14px; font-size:0.81rem; line-height:1.48; color:#0f172a !important; overflow-y:auto;">
                                            ${formatWaRichText(liveWhatsappPreview)}
                                        </div>
                                    </div>
                                </div>

                                <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding-top:2px;">
                                    <button type="button" onclick="window.WhatsAppBotsUI.resetBulkSmartTemplate()" style="border:1px solid #ef4444; background:rgba(239,68,68,0.14); color:#fca5a5 !important; font-weight:800; font-size:0.72rem; padding:8px 12px; border-radius:9px; cursor:pointer;">
                                        ↺ Volver al mensaje original automático
                                    </button>
                                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                                        <button type="button" onclick="window.WhatsAppBotsUI.toggleBulkSmartEditor(false)" style="border:1px solid #64748b; background:transparent; color:#cbd5e1 !important; font-weight:800; font-size:0.75rem; padding:9px 14px; border-radius:10px; cursor:pointer;">
                                            Cerrar
                                        </button>
                                        <button type="button" onclick="window.WhatsAppBotsUI.applyBulkSmartTemplateToAll()" style="border:none; background:linear-gradient(135deg,#25d366 0%,#ccff00 100%); color:#052e16 !important; font-weight:950; font-size:0.84rem; padding:10px 20px; border-radius:10px; cursor:pointer; box-shadow:0 6px 18px rgba(37,211,102,0.35);">
                                            ✨ Arreglar y Aplicar a TODOS (${allRecs.length} jugadores)
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:11px;">
                        ${filterPills.map(fp => `
                            <button type="button" onclick="window.WhatsAppBotsUI.setSmartFilter('${fp.id}')" style="border:1.5px solid ${viewState.smartFilter === fp.id ? '#ccff00' : 'rgba(255,255,255,0.2)'}; background:${viewState.smartFilter === fp.id ? '#ccff00' : 'rgba(255,255,255,0.07)'}; color:${viewState.smartFilter === fp.id ? '#0f172a' : '#e2e8f0'} !important; font-weight:900; font-size:0.72rem; padding:5px 11px; border-radius:999px; cursor:pointer;">
                                ${esc(fp.label)}
                            </button>
                        `).join('')}
                    </div>
                </div>

                ${recs.length === 0 ? `
                    <div class="c20-card" style="text-align:center; padding:2.2rem 1.2rem;">
                        <div style="font-size:1.8rem; margin-bottom:6px;">🎉</div>
                        <strong style="font-size:0.96rem; color:#0f172a !important;">¡Todo al día en este filtro!</strong>
                        <div style="font-size:0.79rem; color:#64748b !important; margin-top:4px;">
                            ${engine.appData.players.length === 0
                                ? 'Cargando jugadores reales de Firestore...'
                                : 'No quedan jugadores pendientes para este criterio ahora mismo (o pulsa arriba "Todos recomendados").'}
                        </div>
                    </div>
                ` : `
                    <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(365px, 1fr)); gap:14px;">
                        ${recs.map(rec => {
                            const isSending = viewState.sendingSmartId === rec.id;
                            const isEditing = viewState.editingSmartId === rec.id;
                            const cardPreset = viewState.cardPresetById[rec.id] || rec.presetId;
                            const cardEventId = viewState.cardEventById[rec.id] || rec.eventId || (activeEvents[0]?.id || '');
                            const cardEventObj = activeEvents.find(e => e.id === cardEventId) || null;

                            let computedCardText = rec.text;
                            if (viewState.cardPresetById[rec.id] || viewState.cardEventById[rec.id]) {
                                computedCardText = engine.buildSmartMessageByPreset(cardPreset, rec.playerId, cardEventObj) || rec.text;
                            }
                            const draftVal = viewState.smartDraftById[rec.id] !== undefined ? viewState.smartDraftById[rec.id] : computedCardText;

                            return `
                                <div class="c20-card" style="display:flex; flex-direction:column; gap:9px; border:1.5px solid #cbd5e1; box-shadow:0 8px 20px rgba(15,23,42,0.06);">
                                    <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
                                        <div>
                                            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
                                                <span style="font-size:0.63rem; font-weight:900; padding:2px 8px; border-radius:999px; background:${rec.badgeBg}; color:${rec.badgeColor} !important;">
                                                    ${esc(rec.badge)}
                                                </span>
                                                <span style="font-size:0.63rem; font-weight:900; padding:2px 7px; border-radius:999px; background:#0f172a; color:#ccff00 !important;">
                                                    Afinidad IA ${rec.score}%
                                                </span>
                                            </div>
                                            <div style="font-weight:900; font-size:0.95rem; color:#0f172a !important;">
                                                ${esc(rec.playerName)}
                                            </div>
                                            <div style="font-size:0.73rem; color:#475569 !important;">
                                                📱 ${esc(rec.phoneDisplay)} · <strong>Nivel ${esc(rec.playerLevel)}</strong> · 🎾 ${rec.matchesPlayed} part.
                                            </div>
                                        </div>
                                        <button type="button" class="c20-btn-mini" style="padding:4px 8px; font-size:0.67rem;" onclick="window.WhatsAppBotsUI.toggleEditSmartRec('${esc(rec.id)}')" title="Editar libremente el texto de este mensaje">
                                            ✏️ ${isEditing ? 'Listo' : 'Editar'}
                                        </button>
                                    </div>

                                    <div style="background:#f8fafc; border-left:3px solid #25d366; padding:6px 9px; border-radius:7px; font-size:0.71rem; color:#334155 !important;">
                                        <strong>🧠 Por qué la IA lo eligió:</strong> ${esc(rec.reason)}
                                    </div>

                                    <!-- SELECTOR INDIVIDUAL DE TIPO DE MENSAJE Y EVENTO EN CADA JUGADOR -->
                                    <div style="display:grid; grid-template-columns:${activeEvents.length > 1 ? '1.1fr 1fr' : '1fr'}; gap:6px;">
                                        <select aria-label="Tipo de mensaje para ${esc(rec.playerName)}" onchange="window.WhatsAppBotsUI.changeCardPreset('${esc(rec.id)}', this.value)" style="width:100%; padding:6px 8px; border-radius:8px; border:1.5px solid #94a3b8; background:#f8fafc; color:#0f172a !important; font-size:0.72rem; font-weight:800;">
                                            ${presets.filter(p => p.id !== 'auto_ai').map(p => `
                                                <option value="${esc(p.id)}" ${cardPreset === p.id ? 'selected' : ''}>
                                                    ${esc(p.shortLabel)}
                                                </option>
                                            `).join('')}
                                        </select>
                                        ${activeEvents.length > 1 ? `
                                            <select aria-label="Evento objetivo para ${esc(rec.playerName)}" onchange="window.WhatsAppBotsUI.changeCardEvent('${esc(rec.id)}', this.value)" style="width:100%; padding:6px 8px; border-radius:8px; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a !important; font-size:0.71rem; font-weight:700;">
                                                ${activeEvents.map(ev => `
                                                    <option value="${esc(ev.id)}" ${cardEventId === ev.id ? 'selected' : ''}>
                                                        ${esc(ev.name)} (${ev.free} lib.)
                                                    </option>
                                                `).join('')}
                                            </select>
                                        ` : ''}
                                    </div>

                                    ${isEditing ? `
                                        <textarea rows="5" oninput="window.WhatsAppBotsUI.setSmartDraft('${esc(rec.id)}', this.value)" style="width:100%; padding:9px 10px; border:1.5px solid #22c55e; border-radius:10px; font-size:0.79rem; font-family:Inter, sans-serif; background:#ffffff; color:#0f172a !important;">${esc(draftVal)}</textarea>
                                    ` : `
                                        <div style="background:#d9fdd3; border:1px solid #bbf7d0; border-radius:12px; padding:10px 12px; font-size:0.79rem; line-height:1.45; color:#0f172a !important;">
                                            ${formatWaRichText(draftVal)}
                                        </div>
                                    `}

                                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:auto; padding-top:4px;">
                                        <button type="button" ${isSending ? 'disabled' : ''} onclick="window.WhatsAppBotsUI.dismissSmartRec('${esc(rec.id)}')" style="border:1.5px solid #cbd5e1; background:#ffffff; color:#64748b !important; font-weight:850; font-size:0.75rem; padding:9px 13px; border-radius:11px; cursor:pointer;">
                                            ✕ No / Omitir
                                        </button>
                                        <button type="button" ${isSending ? 'disabled' : ''} onclick="window.WhatsAppBotsUI.sendSmartRecYes('${esc(rec.id)}')" style="flex:1; border:none; background:linear-gradient(135deg,#16a34a 0%,#22c55e 100%); color:#ffffff !important; font-weight:900; font-size:0.84rem; padding:10px 16px; border-radius:11px; cursor:pointer; box-shadow:0 6px 16px rgba(22,163,74,0.28); display:inline-flex; align-items:center; justify-content:center; gap:7px;">
                                            ${isSending ? '⏳ Enviando WhatsApp solo...' : '✅ ENVIAR SÍ (Auto WhatsApp)'}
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

    // =========================================================================
    // SUB-TAB 1: PANEL WHATSAPP WEB + BUSCADOR REAL DE TODOS LOS JUGADORES
    // =========================================================================
    function renderInboxSubTab(engine) {
        const activeConv = ensureSelectedConversation(engine);
        const unreadTotal = engine.conversations.filter(c => (c.unreadCount || 0) > 0).length;
        const approvalTotal = engine.conversations.filter(c => c.awaitingApproval).length;
        const humanTotal = engine.conversations.filter(c => c.needsHuman).length;

        const player = activeConv ? engine.identifyPlayerForConversation(activeConv) : null;
        const assignedAgent = activeConv ? engine.getAgentById(activeConv.assignedAgentId) : null;
        const effectiveAiOn = Boolean(engine.config.globalAiEnabled && activeConv?.aiEnabled);
        const selectedRealPlayer = viewState.simSelectedPlayerId
            ? engine.appData.playersById.get(viewState.simSelectedPlayerId)
            : null;

        const quickSimPrompts = [
            { label: '🎾 ¿Qué americanas hay y plazas?', text: '¡Hola! ¿Qué americanas tenéis abiertas esta semana y cuántas plazas libres quedan?' },
            { label: '📊 Consultar mis estadísticas reales', text: 'Buenas! ¿Cuántos partidos y puntos ELO llevo registrados en mi ficha y qué me recomendáis jugar?' },
            { label: '🆕 Soy nuevo en BCN', text: 'Hola! Soy nuevo por Barcelona, suelo jugar nivel 3.5. ¿Cómo funciona Somos Pádel para apuntarme?' },
            { label: '💳 Dudas inscripción y tarifa', text: '¿Cómo me inscribo a un entreno o americana y cuánto cuesta?' },
            { label: '🙋‍♂️ Pedir ayuda humana (Alex)', text: 'Hola, tuve un problema con mi reserva de pareja y necesito hablar con Alex por favor.' },
            { label: '🛑 Probar BAJA RGPD', text: 'BAJA' }
        ];

        return `
            ${viewState.simPanelOpen ? `
                <div class="c20-card" style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%); border:2px solid #25d366; color:#f8fafc !important; overflow:visible;">
                    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;">
                        <div>
                            <span style="font-size:0.66rem; font-weight:900; background:#25d366; color:#052e16 !important; padding:3px 9px; border-radius:999px;">
                                🔍 BUSCADOR REAL DE JUGADORES (${engine.appData.players.length} EN FIRESTORE) & SIMULADOR IA
                            </span>
                            <h4 style="margin:6px 0 0; font-size:0.95rem; font-weight:900; color:#ffffff !important;">
                                Busca cualquier jugador real de Somos Pádel para abrir su chat real o probar cómo le responde la IA
                            </h4>
                        </div>
                        <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                            <button type="button" class="c20-btn-mini" style="background:${engine.simAutopilotRunning ? '#dc2626' : '#ccff00'}; border-color:${engine.simAutopilotRunning ? '#dc2626' : '#ccff00'}; color:${engine.simAutopilotRunning ? '#ffffff' : '#0f172a'} !important; font-weight:900;" onclick="window.WhatsAppBotsUI.toggleSimAutopilot()">
                                ${engine.simAutopilotRunning ? '⏹️ Piloto Automático EN MARCHA (Parar)' : '🤖 Hacer que trabaje SOLO (Piloto Automático)'}
                            </button>
                            <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.toggleSimPanel(false)">Ocultar barra ▴</button>
                        </div>
                    </div>

                    <div style="display:grid; grid-template-columns:1.5fr 1fr 0.9fr; gap:10px; margin-bottom:10px; align-items:end;">
                        <!-- BUSCADOR REAL AUTOCOMPLETABLE DE TODOS LOS JUGADORES DE LA APP -->
                        <div id="spwa-real-player-search-wrap" class="spwa-player-search-wrap">
                            <label style="display:block; font-size:0.68rem; font-weight:900; color:#ccff00 !important; margin-bottom:4px;">
                                🔎 BUSCAR JUGADOR REAL DE LA APP (${engine.appData.players.length} JUGADORES · NOMBRE, TELÉFONO O NIVEL)
                            </label>
                            <div style="display:flex; gap:6px; align-items:center;">
                                <div style="position:relative; flex:1;">
                                    <input
                                        id="spwa-real-player-search-input"
                                        type="text"
                                        autocomplete="off"
                                        value="${esc(viewState.simPlayerSearchQuery)}"
                                        onfocus="window.WhatsAppBotsUI.openRealPlayerDropdown()"
                                        oninput="window.WhatsAppBotsUI.onRealPlayerSearchInput(this.value)"
                                        placeholder="Escribe nombre, apellido, móvil o nivel (ej: Cristina, Vicenç, 622, 3.5)..."
                                        style="width:100%; padding:9px 32px 9px 12px; border-radius:10px; border:2px solid #25d366; background:#020617; color:#ffffff !important; font-size:0.81rem; font-weight:700;"
                                    >
                                    ${(viewState.simPlayerSearchQuery || viewState.simSelectedPlayerId) ? `
                                        <button type="button" onclick="window.WhatsAppBotsUI.clearRealPlayerSearch()" title="Limpiar búsqueda" style="position:absolute; right:7px; top:50%; transform:translateY(-50%); background:transparent; border:none; color:#94a3b8 !important; cursor:pointer; font-weight:900; font-size:0.85rem;">✕</button>
                                    ` : ''}
                                </div>
                                ${selectedRealPlayer ? `
                                    <button type="button" class="c20-btn-mini" style="background:#25d366; border-color:#25d366; color:#052e16 !important; padding:9px 11px; white-space:nowrap;" onclick="window.WhatsAppBotsUI.openSelectedRealPlayerChat()" title="Abrir directamente la conversación de este jugador en el panel">
                                        💬 Abrir Ficha
                                    </button>
                                ` : ''}
                            </div>
                            <div id="spwa-real-player-dropdown" class="spwa-player-dropdown" style="display:${viewState.simPlayerDropdownOpen ? 'block' : 'none'};">
                                ${buildRealPlayerDropdownInnerHtml(engine)}
                            </div>
                        </div>

                        <div>
                            <label style="display:block; font-size:0.68rem; font-weight:800; color:#94a3b8 !important; margin-bottom:4px;">NOMBRE JUGADOR SELECCIONADO</label>
                            <input id="spwa-sim-name" type="text" value="${esc(viewState.simCustomName)}" oninput="window.WhatsAppBotsUI.setSimField('simCustomName', this.value)" style="width:100%; padding:9px 10px; border-radius:10px; border:1px solid #475569; background:#0b1120; color:#ffffff !important; font-size:0.8rem; font-weight:700;">
                        </div>
                        <div>
                            <label style="display:block; font-size:0.68rem; font-weight:800; color:#94a3b8 !important; margin-bottom:4px;">TELÉFONO WHATSAPP</label>
                            <input id="spwa-sim-phone" type="text" value="${esc(viewState.simCustomPhone)}" oninput="window.WhatsAppBotsUI.setSimField('simCustomPhone', this.value)" style="width:100%; padding:9px 10px; border-radius:10px; border:1px solid #475569; background:#0b1120; color:#ffffff !important; font-size:0.8rem; font-weight:700;">
                        </div>
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:9px;">
                        ${quickSimPrompts.map((p, i) => `
                            <button type="button" class="c20-btn-mini" style="background:rgba(255,255,255,0.08); border-color:rgba(255,255,255,0.2); color:#e2e8f0 !important;" onclick="window.WhatsAppBotsUI.fireQuickSimulation(${i})">
                                ${esc(p.label)}
                            </button>
                        `).join('')}
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
                        <input id="spwa-sim-text" type="text" value="${esc(viewState.simMessageText)}" oninput="window.WhatsAppBotsUI.setSimField('simMessageText', this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();window.WhatsAppBotsUI.sendSimulatedInbound();}" placeholder="Escribe lo que pregunta el jugador por WhatsApp para generar (y auto-enviar si está activo) la respuesta IA..." style="flex:1; min-width:240px; padding:10px 13px; border-radius:11px; border:1.5px solid #475569; background:#0b1120; color:#ffffff !important; font-size:0.83rem;">
                        <button type="button" class="c20-btn-neon" style="background:#25d366;" ${viewState.isGenerating ? 'disabled' : ''} onclick="window.WhatsAppBotsUI.sendSimulatedInbound()">
                            <i class="fas fa-bolt"></i> ${viewState.isGenerating ? 'Procesando y enviando...' : (engine.config.autoSendRealWhatsApp && selectedRealPlayer ? '⚡ Responder y Auto-Enviar IA' : '⚡ Probar Respuesta IA')}
                        </button>
                    </div>
                </div>
            ` : ''}

            <div class="spwa-web-grid">
                <!-- ================= PANEL IZQUIERDO: LISTA DE CONVERSACIONES ================= -->
                <div class="spwa-left-col">
                    <div style="padding:11px 12px; background:#f0f2f5; border-bottom:1px solid #e2e8f0; display:flex; flex-direction:column; gap:8px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                            <strong style="font-size:0.86rem; font-weight:900; color:#0f172a !important;">
                                <i class="fab fa-whatsapp" style="color:#16a34a !important;"></i> Chats (${engine.conversations.length})
                            </strong>
                            <div style="display:flex; gap:5px;">
                                <button type="button" class="c20-btn-mini" style="background:#0f172a; color:#25d366 !important; border-color:#0f172a; padding:5px 9px;" onclick="window.WhatsAppBotsUI.focusRealPlayerFinder()" title="Buscar cualquier jugador real de la App">
                                    🔍 Buscar Jugador App
                                </button>
                            </div>
                        </div>

                        <input id="spwa-conv-filter-input" type="text" value="${esc(viewState.searchQuery)}" oninput="window.WhatsAppBotsUI.setSearch(this.value)" placeholder="Filtrar conversaciones abiertas..." style="width:100%; padding:7px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.77rem; background:#ffffff; color:#0f172a !important;">

                        <div style="display:flex; gap:4px; overflow-x:auto; padding-bottom:2px;">
                            <button type="button" class="c20-chip ${viewState.inboxFilter === 'all' ? 'active' : ''}" style="padding:4px 9px; font-size:0.69rem;" onclick="window.WhatsAppBotsUI.setInboxFilter('all')">
                                Todos (${engine.conversations.length})
                            </button>
                            <button type="button" class="c20-chip ${viewState.inboxFilter === 'unread' ? 'active' : ''}" style="padding:4px 9px; font-size:0.69rem;" onclick="window.WhatsAppBotsUI.setInboxFilter('unread')">
                                Pendientes (${unreadTotal})
                            </button>
                            <button type="button" class="c20-chip ${viewState.inboxFilter === 'approval' ? 'active' : ''}" style="padding:4px 9px; font-size:0.69rem;" onclick="window.WhatsAppBotsUI.setInboxFilter('approval')">
                                Por aprobar (${approvalTotal})
                            </button>
                            <button type="button" class="c20-chip ${viewState.inboxFilter === 'human' ? 'active' : ''}" style="padding:4px 9px; font-size:0.69rem;" onclick="window.WhatsAppBotsUI.setInboxFilter('human')">
                                Humano (${humanTotal})
                            </button>
                        </div>
                    </div>

                    <div id="spwa-conv-list-container" class="spwa-conv-list">
                        ${renderConversationItemsHtml(engine, activeConv)}
                    </div>
                </div>

                <!-- ================= PANEL CENTRAL: CONVERSACIÓN COMPLETA ================= -->
                <div class="spwa-center-col">
                    ${!activeConv ? `
                        <div style="margin:auto; text-align:center; padding:2rem; color:#475569 !important;">
                            Busca un jugador arriba en <strong>🔎 Buscar Jugador Real de la App</strong> para iniciar conversación.
                        </div>
                    ` : `
                        <div class="spwa-chat-header">
                            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                                <div>
                                    <div style="font-weight:900; font-size:0.9rem; color:#0f172a !important; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                        <span>${esc(activeConv.contactName)}</span>
                                        <span style="font-size:0.72rem; font-weight:700; color:#64748b !important;">(${esc(activeConv.phoneDisplay)})</span>
                                    </div>
                                    <div style="font-size:0.71rem; color:#475569 !important;">
                                        Agente activo: <strong>${esc(assignedAgent?.emoji)} ${esc(assignedAgent?.name)}</strong> · Modo: <strong>${esc(engine.config.operationMode.toUpperCase())}</strong>
                                    </div>
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.regenerateDraft('${esc(activeConv.id)}')" title="Pedir al Agente IA que prepare un mensaje personalizado con datos reales">
                                    <i class="fas fa-wand-magic-sparkles"></i> Generar Respuesta IA
                                </button>
                                ${activeConv.phoneDigits ? `
                                    <button type="button" class="c20-btn-mini" style="background:#f1f5f9; border-color:#cbd5e1; color:#334155 !important;" onclick="window.WhatsAppBotsUI.openRealWhatsAppForConv('${esc(activeConv.id)}')" title="Opcional: abrir chat en WhatsApp Web si quieres revisarlo allí">
                                        <i class="fab fa-whatsapp" style="color:#16a34a !important;"></i> Chat Web ↗
                                    </button>
                                ` : ''}
                                <button type="button" class="c20-btn-mini" style="background:${activeConv.aiEnabled ? '#dcfce7' : '#fee2e2'}; border-color:${activeConv.aiEnabled ? '#22c55e' : '#ef4444'}; color:${activeConv.aiEnabled ? '#166534' : '#991b1b'} !important;" onclick="window.WhatsAppBotsUI.toggleChatAi('${esc(activeConv.id)}', ${!activeConv.aiEnabled})">
                                    ${activeConv.aiEnabled ? '🟢 IA ON' : '🔴 IA OFF'}
                                </button>
                            </div>
                        </div>

                        <div id="spwa-messages-scroll" class="spwa-chat-messages">
                            ${(activeConv.messages || []).length === 0 ? `
                                <div style="margin:auto; text-align:center; background:rgba(255,255,255,0.88); padding:16px 20px; border-radius:14px; max-width:420px; font-size:0.79rem; color:#334155 !important;">
                                    <strong>Chat abierto con ${esc(activeConv.contactName)}</strong><br>
                                    Pulsa <strong>✨ Generar Respuesta IA</strong> arriba o escribe abajo para enviarle un WhatsApp personalizado con sus datos reales.
                                </div>
                            ` : (activeConv.messages || []).map((m, mIdx) => `
                                <div class="spwa-bubble ${m.direction === 'outbound' ? 'outbound' : 'inbound'}">
                                    <div style="font-size:0.66rem; font-weight:900; color:${m.direction === 'outbound' ? '#15803d' : '#0369a1'} !important; margin-bottom:3px; display:flex; justify-content:space-between; gap:10px;">
                                        <span>${esc(m.senderName || (m.direction === 'outbound' ? 'Somos Pádel' : activeConv.contactName))}</span>
                                        ${m.provider ? `<span style="font-weight:700; opacity:0.7;">${esc(m.provider)}</span>` : ''}
                                    </div>
                                    <div style="color:#0f172a !important;">${formatWaRichText(m.text)}</div>
                                    ${m.deliveryError ? `
                                        <div style="margin-top:6px; padding:5px 8px; border-radius:7px; background:#fffbeb; border:1px solid #fcd34d; color:#92400e !important; font-size:0.66rem; font-weight:700;">
                                            ℹ️ ${esc(m.deliveryError)}
                                        </div>
                                    ` : ''}
                                    <div style="display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:6px; font-size:0.64rem; color:#64748b !important; margin-top:5px;">
                                        ${m.direction === 'outbound' && activeConv.phoneDigits ? `
                                            <button type="button" ${m.status === 'sending' ? 'disabled' : ''} onclick="window.WhatsAppBotsUI.autoSendBubbleNow('${esc(activeConv.id)}', ${mIdx})" style="border:none; background:${m.autoSent ? 'rgba(22,163,74,0.12)' : '#16a34a'}; color:${m.autoSent ? '#15803d' : '#ffffff'} !important; font-weight:900; font-size:0.64rem; padding:3px 9px; border-radius:6px; cursor:pointer;" title="Enviar automáticamente en segundo plano sin abrir WhatsApp Web">
                                                ${m.status === 'sending' ? '⏳ Enviando solo...' : (m.autoSent ? '🔄 Reenviar Auto' : '⚡ Auto-Enviar Solo')}
                                            </button>
                                            <button type="button" onclick="window.WhatsAppBotsUI.sendBubbleToRealWhatsApp('${esc(activeConv.id)}', ${mIdx})" style="border:1px solid #cbd5e1; background:rgba(255,255,255,0.75); color:#475569 !important; font-weight:800; font-size:0.61rem; padding:2px 6px; border-radius:6px; cursor:pointer;" title="Alternativa manual: abrir en WhatsApp Web">
                                                ↗
                                            </button>
                                        ` : ''}
                                        <span>${fmtTime(m.timestamp)}</span>
                                        ${m.direction === 'outbound' ? statusTicksHtml(m.status, Boolean(m.autoSent)) : ''}
                                    </div>
                                </div>
                            `).join('')}
                        </div>

                        ${activeConv.pendingSuggestion ? `
                            <div class="spwa-suggestion-box">
                                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                                    <span style="font-size:0.71rem; font-weight:900; color:#b45309 !important;">
                                        🤖 PROPUESTA DE IA LISTA (${esc(activeConv.pendingSuggestion.reason)})
                                    </span>
                                    <span style="font-size:0.65rem; font-weight:800; color:#78350f !important;">Motor: ${esc(activeConv.pendingSuggestion.provider)}</span>
                                </div>
                                <textarea id="spwa-suggestion-editor" rows="3" style="width:100%; padding:8px 10px; border:1px solid #fcd34d; border-radius:9px; font-size:0.79rem; font-family:Inter, sans-serif; background:#ffffff; color:#0f172a !important;">${esc(activeConv.pendingSuggestion.text)}</textarea>
                                <div style="display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px; margin-top:7px;">
                                    <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.discardDraft('${esc(activeConv.id)}')">
                                        Descartar
                                    </button>
                                    <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.regenerateDraft('${esc(activeConv.id)}')">
                                        🔄 Otra versión
                                    </button>
                                    <button type="button" class="c20-btn-mini" style="background:#0f172a; border-color:#0f172a; color:#ccff00 !important;" onclick="window.WhatsAppBotsUI.approveDraft('${esc(activeConv.id)}', 'panel')">
                                        ✓ Guardar solo en Panel
                                    </button>
                                    ${activeConv.phoneDigits ? `
                                        <button type="button" class="c20-btn-mini" style="background:#16a34a; border-color:#16a34a; color:#ffffff !important;" onclick="window.WhatsAppBotsUI.approveDraft('${esc(activeConv.id)}', 'auto')">
                                            <i class="fas fa-bolt" style="color:#ffffff !important;"></i> Aprobar y Auto-Enviar Solo
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        ` : ''}

                        <form class="spwa-chat-composer" onsubmit="window.WhatsAppBotsUI.sendManual(event, '${esc(activeConv.id)}', '${activeConv.phoneDigits && engine.config.autoSendRealWhatsApp ? 'auto' : 'panel'}')">
                            <input id="spwa-manual-input" type="text" value="${esc(viewState.manualDraft)}" oninput="window.WhatsAppBotsUI.setManualDraft(this.value)" placeholder="Escribe como Alex / Somos Pádel y pulsa Enter para auto-enviar..." style="flex:1; padding:10px 13px; border:1.5px solid #cbd5e1; border-radius:999px; font-size:0.82rem; background:#ffffff; color:#0f172a !important;">
                            <button type="button" onclick="window.WhatsAppBotsUI.sendManual(null, '${esc(activeConv.id)}', 'panel')" class="c20-btn-mini" style="border-radius:999px; padding:9px 12px; background:#0f172a; color:#ccff00 !important; border-color:#0f172a;" title="Registrar únicamente en el historial interno sin enviar WhatsApp">
                                Solo Panel
                            </button>
                            ${activeConv.phoneDigits ? `
                                <button type="button" onclick="window.WhatsAppBotsUI.sendManual(null, '${esc(activeConv.id)}', 'auto')" class="c20-btn-neon" style="border-radius:999px; padding:9px 15px; background:#16a34a; color:#ffffff !important;" title="Enviar automáticamente por WhatsApp en segundo plano sin abrir WhatsApp Web">
                                    <i class="fas fa-bolt" style="color:#ffffff !important;"></i> Auto-Enviar WhatsApp
                                </button>
                                <button type="button" onclick="window.WhatsAppBotsUI.sendManual(null, '${esc(activeConv.id)}', 'web')" class="c20-btn-mini" style="border-radius:999px; padding:9px 10px;" title="Alternativa: abrir en pestaña WhatsApp Web">
                                    ↗
                                </button>
                            ` : ''}
                        </form>
                    `}
                </div>

                <!-- ================= PANEL DERECHO: FICHA REAL DEL JUGADOR & CONTROL IA ================= -->
                <div class="spwa-right-col">
                    ${!activeConv ? '' : `
                        <button type="button" class="spwa-switch-pill ${effectiveAiOn ? 'on' : 'off'}" onclick="window.WhatsAppBotsUI.toggleChatAi('${esc(activeConv.id)}', ${!activeConv.aiEnabled})">
                            <span>${effectiveAiOn ? '🟢 IA ACTIVADA EN CHAT' : '🔴 IA DESACTIVADA EN CHAT'}</span>
                            <span style="font-size:0.7rem; text-decoration:underline;">Cambiar</span>
                        </button>

                        <div class="spwa-info-box">
                            <div style="font-size:0.67rem; font-weight:900; color:#64748b !important; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:6px;">
                                👤 Información Real del Jugador
                            </div>
                            <div style="font-weight:900; font-size:0.93rem; color:#0f172a !important;">${esc(player ? player.name : activeConv.contactName)}</div>
                            <div style="font-size:0.75rem; color:#475569 !important; margin-top:2px;">${esc(activeConv.phoneDisplay)}</div>
                            <div style="margin-top:7px;">
                                ${player ? `
                                    <span style="font-size:0.65rem; font-weight:900; padding:3px 8px; border-radius:999px; background:#dcfce7; color:#15803d !important; border:1px solid #86efac;">
                                        ✅ JUGADOR VINCULADO EN FIRESTORE
                                    </span>
                                ` : `
                                    <span style="font-size:0.65rem; font-weight:900; padding:3px 8px; border-radius:999px; background:#ffedd5; color:#c2410c !important; border:1px solid #fdba74;">
                                        📢 CONTACTO EXTERNO / LEAD
                                    </span>
                                `}
                            </div>

                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-top:10px;">
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:7px 9px;">
                                    <div style="font-size:0.62rem; font-weight:800; color:#64748b !important;">CATEGORÍA / NIVEL</div>
                                    <div style="font-size:0.86rem; font-weight:900; color:#0f172a !important;">${esc(player ? player.level : (activeConv.tags?.[1] || 'Por definir'))}</div>
                                </div>
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:7px 9px;">
                                    <div style="font-size:0.62rem; font-weight:800; color:#64748b !important;">PARTIDOS APP</div>
                                    <div style="font-size:0.86rem; font-weight:900; color:#0284c7 !important;">${player ? player.matchesPlayed : 0}</div>
                                </div>
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:7px 9px;">
                                    <div style="font-size:0.62rem; font-weight:800; color:#64748b !important;">RANKING ELO</div>
                                    <div style="font-size:0.86rem; font-weight:900; color:#15803d !important;">${player ? player.points : 0} pts</div>
                                </div>
                                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:9px; padding:7px 9px;">
                                    <div style="font-size:0.62rem; font-weight:800; color:#64748b !important;">RGPD / AVISOS</div>
                                    <div style="font-size:0.75rem; font-weight:900; color:${activeConv.consentStatus === 'granted' ? '#15803d' : (activeConv.consentStatus === 'revoked' ? '#dc2626' : '#b45309')} !important;">
                                        ${activeConv.consentStatus === 'granted' ? '✅ Autorizado' : (activeConv.consentStatus === 'revoked' ? '🛑 Baja RGPD' : '⏳ Pendiente')}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="spwa-info-box">
                            <div style="font-size:0.67rem; font-weight:900; color:#64748b !important; text-transform:uppercase; margin-bottom:6px;">
                                🎾 Actividades Registradas
                            </div>
                            ${player && player.enrolledActivities && player.enrolledActivities.length > 0 ? `
                                <ul style="margin:0; padding-left:16px; font-size:0.75rem; color:#1e293b !important; display:flex; flex-direction:column; gap:4px;">
                                    ${player.enrolledActivities.map(act => `<li>${esc(act)}</li>`).join('')}
                                </ul>
                            ` : `
                                <div style="font-size:0.75rem; color:#64748b !important;">
                                    Sin inscripciones activas en americanas o entrenos abiertos ahora mismo.
                                </div>
                            `}
                        </div>

                        <div class="spwa-info-box">
                            <label style="display:block; font-size:0.67rem; font-weight:900; color:#64748b !important; text-transform:uppercase; margin-bottom:6px;">
                                🤖 Agente IA Asignado
                            </label>
                            <select onchange="window.WhatsAppBotsUI.changeConvAgent('${esc(activeConv.id)}', this.value)" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:0.78rem; font-weight:800; background:#ffffff; color:#0f172a !important;">
                                ${engine.getAgents().map(ag => `
                                    <option value="${esc(ag.id)}" ${activeConv.assignedAgentId === ag.id ? 'selected' : ''}>
                                        ${esc(ag.emoji)} ${esc(ag.name)} ${ag.enabled === false ? '(Pausado)' : ''}
                                    </option>
                                `).join('')}
                            </select>
                            <div style="font-size:0.7rem; color:#64748b !important; margin-top:6px;">
                                Estado automatización: <strong>${effectiveAiOn ? `Activa (${engine.config.operationMode})` : 'Pausada (Control Manual)'}</strong>
                            </div>
                        </div>

                        <div class="spwa-info-box">
                            <div style="font-size:0.67rem; font-weight:900; color:#64748b !important; text-transform:uppercase; margin-bottom:6px;">
                                🛡️ Consentimiento RGPD Rápido
                            </div>
                            <div style="display:flex; gap:5px;">
                                <button type="button" class="c20-btn-mini" style="flex:1; justify-content:center; border-color:#86efac; background:#f0fdf4; color:#166534 !important;" onclick="window.WhatsAppBotsUI.setConsent('${esc(activeConv.phoneDigits)}', 'granted', '${esc(activeConv.contactName)}')">
                                    ✅ Opt-In
                                </button>
                                <button type="button" class="c20-btn-mini" style="flex:1; justify-content:center; border-color:#fca5a5; background:#fef2f2; color:#dc2626 !important;" onclick="window.WhatsAppBotsUI.setConsent('${esc(activeConv.phoneDigits)}', 'revoked', '${esc(activeConv.contactName)}')">
                                    🛑 Dar Baja
                                </button>
                            </div>
                        </div>
                    `}
                </div>
            </div>
        `;
    }

    // =========================================================================
    // SUB-TAB 2: GESTOR Y CONFIGURACIÓN INDIVIDUAL DE AGENTES IA
    // =========================================================================
    function renderAgentsSubTab(engine) {
        const agents = engine.getAgents();
        const editing = viewState.editingAgent;

        return `
            <div style="display:flex; flex-direction:column; gap:1rem;">
                <div class="c20-card" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;">
                    <div>
                        <h3 style="margin:0; font-size:1.02rem; font-weight:900; color:#0f172a !important;">🤖 Equipo de Agentes Conversacionales WhatsApp (${agents.length} Agentes)</h3>
                        <div style="font-size:0.78rem; color:#64748b !important; margin-top:2px;">
                            Cada agente consulta los datos reales de Somos Pádel sin inventar información, mantiene tono cercano y deportivo, y se identifica como asistente virtual del club.
                        </div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.76rem; font-weight:800; color:#334155 !important; cursor:pointer;">
                            <input type="checkbox" ${engine.config.autoRouteByIntent ? 'checked' : ''} onchange="window.WhatsAppBotsUI.toggleAutoRoute(this.checked)">
                            Enrutamiento inteligente según tema del jugador
                        </label>
                        <button type="button" class="c20-btn-neon" onclick="window.WhatsAppBotsUI.openAgentEditor(null)">
                            <i class="fas fa-plus"></i> Crear Nuevo Agente IA
                        </button>
                    </div>
                </div>

                ${editing ? `
                    <form class="c20-card" style="border:2px solid #0f172a; background:#f8fafc;" onsubmit="window.WhatsAppBotsUI.saveAgentForm(event)">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                            <h4 style="margin:0; font-size:0.95rem; font-weight:900; color:#0f172a !important;">
                                ${editing.id ? `✏️ Configurar ${esc(editing.name)}` : '➕ Crear Nuevo Agente de WhatsApp IA'}
                            </h4>
                            <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.closeAgentEditor()">✕ Cerrar</button>
                        </div>
                        <input type="hidden" name="id" value="${esc(editing.id || '')}">
                        <div style="display:grid; grid-template-columns:90px 1fr 180px 140px; gap:10px; margin-bottom:10px;">
                            <div>
                                <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">ICONO</label>
                                <input type="text" name="emoji" value="${esc(editing.emoji || '🤖')}" style="width:100%; padding:8px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:800; text-align:center;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">NOMBRE DEL AGENTE</label>
                                <input type="text" name="name" required value="${esc(editing.name || '')}" placeholder="Ej: Agente 5 · Ligas Empresas" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">NOMBRE CORTO</label>
                                <input type="text" name="shortName" value="${esc(editing.shortName || '')}" placeholder="Ej: Ligas VIP" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">CREATIVIDAD (0.1-1.0)</label>
                                <input type="number" step="0.05" min="0.1" max="1.0" name="temperature" value="${esc(editing.temperature ?? 0.65)}" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700;">
                            </div>
                        </div>

                        <div style="margin-bottom:10px;">
                            <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">ESPECIALIDAD / MISIÓN</label>
                            <input type="text" name="role" value="${esc(editing.role || '')}" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:600;">
                        </div>

                        <div style="margin-bottom:10px;">
                            <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">INSTRUCCIONES DEL SISTEMA & PERSONALIDAD (SYSTEM PROMPT)</label>
                            <textarea name="systemPrompt" rows="5" required style="width:100%; padding:9px 11px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:0.8rem; font-family:Inter, sans-serif;">${esc(editing.systemPrompt || '')}</textarea>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
                            <div>
                                <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">PALABRAS CLAVE DE ACTIVACIÓN (SEPARADAS POR COMA)</label>
                                <input type="text" name="autoTriggers" value="${esc((editing.autoTriggers || []).join(', '))}" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.68rem; font-weight:800; color:#475569 !important;">PALABRAS PARA DERIVAR A HUMANO / ALEX</label>
                                <input type="text" name="handoffKeywords" value="${esc((editing.handoffKeywords || []).join(', '))}" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                            </div>
                        </div>

                        <div style="display:flex; justify-content:flex-end; gap:8px;">
                            <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.closeAgentEditor()">Cancelar</button>
                            <button type="submit" class="c20-btn-neon">💾 Guardar Configuración del Agente</button>
                        </div>
                    </form>
                ` : ''}

                <div class="c20-content-grid">
                    ${agents.map(ag => `
                        <div class="c20-content-card" style="border-top:4px solid ${esc(ag.color || '#0284c7')};">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                                <div style="display:flex; align-items:center; gap:9px;">
                                    <span style="font-size:1.5rem;">${esc(ag.emoji)}</span>
                                    <div>
                                        <div style="font-weight:900; font-size:0.93rem; color:#0f172a !important;">${esc(ag.name)}</div>
                                        <div style="font-size:0.72rem; color:#64748b !important;">${esc(ag.role)}</div>
                                    </div>
                                </div>
                                <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.71rem; font-weight:900; cursor:pointer; color:${ag.enabled !== false ? '#16a34a' : '#dc2626'} !important;">
                                    <input type="checkbox" ${ag.enabled !== false ? 'checked' : ''} onchange="window.WhatsAppBotsUI.toggleAgentEnabled('${esc(ag.id)}', this.checked)">
                                    ${ag.enabled !== false ? 'ACTIVO' : 'PAUSADO'}
                                </label>
                            </div>

                            <div class="c20-content-body" style="max-height:130px; font-size:0.76rem;">${esc(ag.systemPrompt)}</div>

                            <div style="font-size:0.7rem; color:#475569 !important;">
                                <strong>Disparadores:</strong> ${esc((ag.autoTriggers || []).slice(0, 8).join(', ')) || 'General'}
                            </div>

                            <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:auto; padding-top:4px;">
                                <button type="button" class="c20-btn-mini" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a;" onclick="window.WhatsAppBotsUI.openAgentEditor('${esc(ag.id)}')">
                                    <i class="fas fa-sliders" style="color:#ccff00 !important;"></i> Configurar Agente
                                </button>
                                <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.testAgentInSandbox('${esc(ag.id)}')">
                                    🧪 Probar en Chat
                                </button>
                                ${!ag.isSystemDefault ? `
                                    <button type="button" class="c20-btn-mini" style="margin-left:auto; background:#fef2f2; border-color:#fca5a5; color:#dc2626 !important;" onclick="window.WhatsAppBotsUI.deleteAgent('${esc(ag.id)}')">
                                        <i class="fas fa-trash" style="color:#dc2626 !important;"></i>
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // =========================================================================
    // SUB-TAB 3: CAMPAÑAS IA & GESTIÓN ESTRICTA DE CONSENTIMIENTOS RGPD
    // =========================================================================
    function buildCampaignAudienceRowsHtml(engine) {
        const cf = viewState.campaignForm;
        const audience = engine.getCampaignAudience({
            categoryFilter: cf.categoryFilter,
            activityFilter: cf.activityFilter,
            onlyWithConsent: true,
            searchQuery: viewState.campaignPlayerSearch
        });

        if (audience.length === 0) {
            return '<div style="padding:12px; font-size:0.76rem; color:#64748b !important;">No hay jugadores con teléfono válido y consentimiento para esta búsqueda.</div>';
        }

        return audience.slice(0, 120).map(p => {
            const msgForPlayer = engine.renderPersonalizedCampaignText(cf.customBody, p);
            const encMsg = encodeURIComponent(msgForPlayer);
            return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; border-bottom:1px solid #f1f5f9; font-size:0.75rem;">
                    <div style="min-width:0;">
                        <strong style="color:#0f172a !important;">${esc(p.name)}</strong>
                        <span style="color:#64748b !important;"> · N${esc(p.level)} · ${esc(p.phoneDisplay)}</span>
                    </div>
                    <div style="display:flex; gap:5px; flex-shrink:0;">
                        <button type="button" class="c20-btn-mini" style="padding:3px 8px; font-size:0.66rem; background:#16a34a; border-color:#15803d; color:#ffffff !important;" onclick="window.WhatsAppBotsUI.autoSendCampaignItem('${esc(p.phoneDigits)}', '${encMsg}', '${esc(p.name)}')" title="Auto-enviar este mensaje directamente en segundo plano sin abrir WhatsApp Web">
                            ⚡ Auto-Enviar
                        </button>
                        <button type="button" class="c20-btn-mini" style="padding:3px 6px; font-size:0.66rem;" onclick="window.WhatsAppBotsUI.openDirectWaLink('${esc(p.phoneDigits)}', '${encMsg}')" title="Alternativa manual: abrir en WhatsApp Web">
                            ↗
                        </button>
                        <button type="button" class="c20-btn-mini" style="padding:3px 7px; font-size:0.66rem; color:#dc2626 !important; border-color:#fecaca;" onclick="window.WhatsAppBotsUI.setConsent('${esc(p.phoneDigits)}', 'revoked', '${esc(p.name)}')">
                            Dar Baja
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    function renderCampaignsSubTab(engine) {
        const templates = engine.getOfficialTemplates();
        const cf = viewState.campaignForm;
        const audience = engine.getCampaignAudience({
            categoryFilter: cf.categoryFilter,
            activityFilter: cf.activityFilter,
            onlyWithConsent: true,
            searchQuery: viewState.campaignPlayerSearch
        });
        const sampleRecipient = audience[0] || { name: 'Miguel', level: '3.75' };
        const livePreview = engine.renderPersonalizedCampaignText(cf.customBody, sampleRecipient);
        const allConsents = Object.values(engine.consents || {});
        const revokedCount = allConsents.filter(c => c.status === 'revoked').length;
        const grantedCount = allConsents.filter(c => c.status === 'granted').length;

        return `
            <div style="display:flex; flex-direction:column; gap:1.1rem;">
                <div class="c20-command-grid">
                    <!-- Constructor de Campaña IA -->
                    <form class="c20-card" onsubmit="window.WhatsAppBotsUI.submitCampaign(event)" style="display:flex; flex-direction:column; gap:10px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <h3 style="margin:0; font-size:1rem; font-weight:900; color:#0f172a !important;">📢 Crear Campaña IA Personalizada (RGPD Safe)</h3>
                            <span style="font-size:0.66rem; font-weight:900; padding:3px 9px; border-radius:999px; background:#dcfce7; color:#166534 !important; border:1px solid #86efac;">
                                🛡️ Filtro Consentimiento RGPD Obligatorio Activo
                            </span>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                            <div>
                                <label style="display:block; font-size:0.69rem; font-weight:800; color:#475569 !important; margin-bottom:3px;">NOMBRE DE LA CAMPAÑA</label>
                                <input type="text" required value="${esc(cf.name)}" oninput="window.WhatsAppBotsUI.setCampField('name', this.value)" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.69rem; font-weight:800; color:#475569 !important; margin-bottom:3px;">PLANTILLA APROBADA WHATSAPP (HSM)</label>
                                <select onchange="window.WhatsAppBotsUI.selectCampaignTemplate(this.value)" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700; background:#fff;">
                                    ${templates.map(t => `
                                        <option value="${esc(t.id)}" ${cf.templateId === t.id ? 'selected' : ''}>
                                            [${esc(t.category)}] ${esc(t.name)} (${t.status})
                                        </option>
                                    `).join('')}
                                </select>
                            </div>
                        </div>

                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:10px;">
                            <div>
                                <label style="display:block; font-size:0.69rem; font-weight:800; color:#475569 !important; margin-bottom:3px;">FILTRAR POR CATEGORÍA / NIVEL</label>
                                <select onchange="window.WhatsAppBotsUI.setCampField('categoryFilter', this.value, true)" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700; background:#fff;">
                                    <option value="all" ${cf.categoryFilter === 'all' ? 'selected' : ''}>Todas las categorías</option>
                                    <option value="iniciacion" ${cf.categoryFilter === 'iniciacion' ? 'selected' : ''}>Iniciación (&lt; 3.0)</option>
                                    <option value="intermedio" ${cf.categoryFilter === 'intermedio' ? 'selected' : ''}>Intermedio (3.0 - 4.0)</option>
                                    <option value="avanzado" ${cf.categoryFilter === 'avanzado' ? 'selected' : ''}>Avanzado (&gt; 4.0)</option>
                                </select>
                            </div>
                            <div>
                                <label style="display:block; font-size:0.69rem; font-weight:800; color:#475569 !important; margin-bottom:3px;">FILTRAR POR ACTIVIDAD</label>
                                <select onchange="window.WhatsAppBotsUI.setCampField('activityFilter', this.value, true)" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:700; background:#fff;">
                                    <option value="all" ${cf.activityFilter === 'all' ? 'selected' : ''}>Todos con consentimiento</option>
                                    <option value="not_enrolled" ${cf.activityFilter === 'not_enrolled' ? 'selected' : ''}>Sin partida esta semana (Reactivar)</option>
                                    <option value="active_enrolled" ${cf.activityFilter === 'active_enrolled' ? 'selected' : ''}>Inscritos en próximos eventos</option>
                                    <option value="experienced" ${cf.activityFilter === 'experienced' ? 'selected' : ''}>Habituales (3+ partidos jugados)</option>
                                </select>
                            </div>
                            <div>
                                <label style="display:block; font-size:0.69rem; font-weight:800; color:#475569 !important; margin-bottom:3px;">PROGRAMAR ENVÍO (OPCIONAL)</label>
                                <input type="datetime-local" value="${esc(cf.scheduledAt)}" oninput="window.WhatsAppBotsUI.setCampField('scheduledAt', this.value)" style="width:100%; padding:7px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-weight:600;">
                            </div>
                        </div>

                        <div>
                            <label style="display:block; font-size:0.69rem; font-weight:800; color:#475569 !important; margin-bottom:3px;">
                                MENSAJE PERSONALIZADO — Variables: <code>{{nombre}}</code> <code>{{nivel}}</code> <code>{{proximo_evento}}</code> <code>{{plazas_libres}}</code>
                            </label>
                            <textarea rows="3" oninput="window.WhatsAppBotsUI.setCampField('customBody', this.value, true)" style="width:100%; padding:9px 11px; border:1.5px solid #cbd5e1; border-radius:10px; font-size:0.81rem; font-family:Inter, sans-serif;">${esc(cf.customBody)}</textarea>
                        </div>

                        <div style="background:#efeae2; border:1px solid #cbd5e1; border-radius:12px; padding:10px 12px;">
                            <div style="font-size:0.67rem; font-weight:900; color:#475569 !important; margin-bottom:5px;">
                                📱 VISTA PREVIA WHATSAPP (Ejemplo real con ${esc(sampleRecipient.name)}):
                            </div>
                            <div style="background:#d9fdd3; color:#0f172a !important; padding:9px 12px; border-radius:11px; font-size:0.8rem; line-height:1.45;">
                                ${formatWaRichText(livePreview)}
                            </div>
                        </div>

                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
                            <div style="font-size:0.78rem; font-weight:800; color:#0f172a !important;">
                                👥 Jugadores elegibles con consentimiento válido: <span id="spwa-camp-eligible-count" style="color:#16a34a !important;">${audience.length}</span>
                            </div>
                            <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.scheduleCampaignOnly()">
                                    📅 Guardar / Programar
                                </button>
                                <button type="submit" class="c20-btn-neon" style="background:#25d366;">
                                    🧪 Ejecutar Simulación de Campaña (0,00 €)
                                </button>
                            </div>
                        </div>
                    </form>

                    <!-- Buscador Real de Jugadores Elegibles & Gestor RGPD -->
                    <div style="display:flex; flex-direction:column; gap:1rem;">
                        <div class="c20-card">
                            <h4 style="margin:0 0 8px; font-size:0.94rem; font-weight:900; color:#0f172a !important;">
                                🔍 Buscar Jugador en Audiencia & Envío Individual Real
                            </h4>
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
                                <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:9px;">
                                    <div style="font-size:0.65rem; font-weight:800; color:#166534 !important;">OPT-IN AUTORIZADOS</div>
                                    <div style="font-size:1.15rem; font-weight:900; color:#15803d !important;">${grantedCount}</div>
                                </div>
                                <div style="background:#fef2f2; border:1px solid #fca5a5; border-radius:10px; padding:9px;">
                                    <div style="font-size:0.65rem; font-weight:800; color:#991b1b !important;">BAJAS BLOQUEADAS (STOP)</div>
                                    <div style="font-size:1.15rem; font-weight:900; color:#dc2626 !important;">${revokedCount}</div>
                                </div>
                            </div>

                            <input
                                type="text"
                                value="${esc(viewState.campaignPlayerSearch)}"
                                oninput="window.WhatsAppBotsUI.onCampaignPlayerSearchInput(this.value)"
                                placeholder="🔍 Buscar jugador por nombre o teléfono dentro de la audiencia..."
                                style="width:100%; padding:8px 11px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem; margin-bottom:8px;"
                            >

                            <div id="spwa-campaign-audience-list" style="max-height:245px; overflow-y:auto; border:1px solid #e2e8f0; border-radius:10px;">
                                ${buildCampaignAudienceRowsHtml(engine)}
                            </div>
                        </div>

                        <div class="c20-card">
                            <h4 style="margin:0 0 8px; font-size:0.94rem; font-weight:900; color:#0f172a !important;">
                                📈 Historial y Resultados de Campañas (${engine.campaigns.length})
                            </h4>
                            ${engine.campaigns.length === 0 ? `
                                <div style="font-size:0.77rem; color:#64748b !important;">Aún no has lanzado ni programado ninguna campaña.</div>
                            ` : `
                                <div style="display:flex; flex-direction:column; gap:8px; max-height:220px; overflow-y:auto;">
                                    ${engine.campaigns.map(c => `
                                        <div style="border:1px solid #e2e8f0; border-radius:11px; padding:9px 11px; background:#f8fafc; font-size:0.75rem;">
                                            <div style="display:flex; justify-content:space-between; gap:6px; font-weight:900; color:#0f172a !important;">
                                                <span>${esc(c.name)}</span>
                                                <span style="color:#0284c7 !important;">${c.status === 'scheduled' ? '📅 Programada' : '🧪 Simulada OK'}</span>
                                            </div>
                                            <div style="color:#475569 !important; margin-top:3px;">
                                                Destinatarios: <strong>${c.stats.targeted}</strong> · Entregados: <strong>${c.stats.delivered}</strong> · Leídos est.: <strong>${c.stats.read}</strong> · Coste real: <strong>0,00 €</strong>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // SUB-TAB 4: CONSUMO, COSTES (€0), LÍMITES SEGURIDAD & WHATSAPP CLOUD API META
    // =========================================================================
    function renderSettingsSubTab(engine) {
        const m = engine.metrics;
        const cfg = engine.config;
        const projectId = window.firebaseConfig?.projectId || 'americanas-somospadel';
        const webhookComputedUrl = `https://us-central1-${projectId}.cloudfunctions.net/whatsappWebhook`;
        const hasGemini = Boolean(localStorage.getItem('somospadel_gemini_api_key'));

        return `
            <div style="display:flex; flex-direction:column; gap:1.1rem;">
                <div class="c20-kpi-row">
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#dcfce7; color:#15803d !important;"><i class="fas fa-paper-plane" style="color:#15803d !important;"></i></div>
                        <div>
                            <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">MENSAJES ENVIADOS</div>
                            <div style="font-size:1.18rem; font-weight:900; color:#0f172a !important;">${m.messagesSent}</div>
                            <div style="font-size:0.66rem; color:#15803d !important;">Hoy: ${m.dailyOutboundCount || 0} / ${cfg.limits.maxDailyOutboundMessages}</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#e0f2fe; color:#0284c7 !important;"><i class="fas fa-inbox" style="color:#0284c7 !important;"></i></div>
                        <div>
                            <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">MENSAJES RECIBIDOS</div>
                            <div style="font-size:1.18rem; font-weight:900; color:#0f172a !important;">${m.messagesReceived}</div>
                            <div style="font-size:0.66rem; color:#64748b !important;">Duplicados frenados: ${m.blockedDuplicates}</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#f3e8ff; color:#7c3aed !important;"><i class="fas fa-microchip" style="color:#7c3aed !important;"></i></div>
                        <div>
                            <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">CONSUMO DE IA</div>
                            <div style="font-size:1.08rem; font-weight:900; color:#0f172a !important;">${m.aiRepliesGenerated + m.aiDraftsSuggested} resp.</div>
                            <div style="font-size:0.65rem; color:#64748b !important;">Gemini: ${m.geminiCalls} · Ollama: ${m.ollamaCalls} · Nativo: ${m.localNluCalls}</div>
                        </div>
                    </div>
                    <div class="c20-kpi">
                        <div class="c20-kpi-icon" style="background:#ecfdf5; color:#059669 !important;"><i class="fas fa-euro-sign" style="color:#059669 !important;"></i></div>
                        <div>
                            <div style="font-size:0.68rem; font-weight:800; color:#64748b !important;">COSTE REAL ACUMULADO</div>
                            <div style="font-size:1.18rem; font-weight:900; color:#059669 !important;">0,00 €</div>
                            <div style="font-size:0.65rem; color:#059669 !important;">100% Cuota Gratuita / Directo</div>
                        </div>
                    </div>
                </div>

                <div class="c20-command-grid">
                    <!-- Selección de Motor IA Gratuito + Límites Anti-Spam -->
                    <form class="c20-card" onsubmit="window.WhatsAppBotsUI.saveAiAndLimitsForm(event)" style="display:flex; flex-direction:column; gap:11px;">
                        <h3 style="margin:0; font-size:0.98rem; font-weight:900; color:#0f172a !important;">🧠 Motor de Inteligencia Artificial (Prioridad Coste 0 €) & Límites</h3>

                        <div>
                            <label style="display:block; font-size:0.7rem; font-weight:800; color:#475569 !important; margin-bottom:4px;">PROVEEDOR DE IA CONVERSACIONAL</label>
                            <select name="aiProvider" style="width:100%; padding:9px 11px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:800; background:#fff;">
                                <option value="auto" ${cfg.aiProvider === 'auto' ? 'selected' : ''}>⚡ Automático Gratuito (Gemini Free Tier → Ollama Local → Motor Nativo €0)</option>
                                <option value="gemini" ${cfg.aiProvider === 'gemini' ? 'selected' : ''}>🆓 Google Gemini Flash (Cuota gratuita Google AI Studio ${hasGemini ? '· Conectada ✅' : '· Configurar en ADN Marca'})</option>
                                <option value="ollama" ${cfg.aiProvider === 'ollama' ? 'selected' : ''}>💻 Ollama Local Open-Source (100% Gratis en tu equipo · Llama 3.1 / Qwen)</option>
                                <option value="local_nlu" ${cfg.aiProvider === 'local_nlu' ? 'selected' : ''}>🎾 Motor Conversacional Nativo SomosPadel (0 € · Instantáneo con Firestore)</option>
                            </select>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr auto; gap:8px; align-items:end; background:#f8fafc; padding:10px; border-radius:11px; border:1px solid #e2e8f0;">
                            <div>
                                <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">URL OLLAMA LOCAL</label>
                                <input type="text" id="spwa-ollama-url" name="ollamaBaseUrl" value="${esc(cfg.ollamaBaseUrl)}" style="width:100%; padding:7px 9px; border:1px solid #cbd5e1; border-radius:8px; font-size:0.76rem;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">MODELO OLLAMA</label>
                                <input type="text" id="spwa-ollama-model" name="ollamaModel" value="${esc(cfg.ollamaModel)}" placeholder="llama3.1:8b" style="width:100%; padding:7px 9px; border:1px solid #cbd5e1; border-radius:8px; font-size:0.76rem;">
                            </div>
                            <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.testOllama()">
                                Probar Ollama
                            </button>
                        </div>
                        ${viewState.ollamaTestStatus ? `
                            <div style="font-size:0.74rem; padding:8px 10px; border-radius:9px; background:${viewState.ollamaTestStatus.ok ? '#ecfdf5' : '#fef2f2'}; color:${viewState.ollamaTestStatus.ok ? '#166534' : '#991b1b'} !important; border:1px solid ${viewState.ollamaTestStatus.ok ? '#86efac' : '#fecaca'};">
                                ${viewState.ollamaTestStatus.ok
                                    ? `✅ Ollama local conectado (${viewState.ollamaTestStatus.latencyMs} ms). Modelos detectados: ${esc((viewState.ollamaTestStatus.models || []).join(', ') || 'listo')}`
                                    : `ℹ️ ${esc(viewState.ollamaTestStatus.error)}`}
                            </div>
                        ` : ''}

                        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
                            <div>
                                <label style="display:block; font-size:0.65rem; font-weight:800; color:#475569 !important;">MÁX. RESP IA / JUGADOR / HORA</label>
                                <input type="number" min="1" max="60" name="maxAiRepliesPerContactPerHour" value="${cfg.limits.maxAiRepliesPerContactPerHour}" style="width:100%; padding:7px 9px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:700;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.65rem; font-weight:800; color:#475569 !important;">LÍMITE DIARIO GLOBAL</label>
                                <input type="number" min="10" max="5000" name="maxDailyOutboundMessages" value="${cfg.limits.maxDailyOutboundMessages}" style="width:100%; padding:7px 9px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:700;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.65rem; font-weight:800; color:#475569 !important;">VENTANA ANTI-DUPLICADOS (SEG)</label>
                                <input type="number" min="3" max="120" name="dedupeWindowSeconds" value="${cfg.limits.dedupeWindowSeconds}" style="width:100%; padding:7px 9px; border:1.5px solid #cbd5e1; border-radius:8px; font-weight:700;">
                            </div>
                        </div>

                        <div style="display:flex; justify-content:flex-end;">
                            <button type="submit" class="c20-btn-neon">💾 Guardar Motor IA y Límites de Seguridad</button>
                        </div>
                    </form>

                    <!-- Conexión Oficial Meta WhatsApp Cloud API (+34 694 58 48 26) -->
                    <form class="c20-card" onsubmit="window.WhatsAppBotsUI.saveMetaCredentialsForm(event)" style="display:flex; flex-direction:column; gap:10px; border-top:4px solid #25d366;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                            <h3 style="margin:0; font-size:0.98rem; font-weight:900; color:#0f172a !important;">
                                <i class="fab fa-meta" style="color:#0284c7 !important;"></i> WhatsApp Cloud API Oficial · ${esc(cfg.businessPhone)}
                            </h3>
                            <button type="button" class="c20-btn-mini" style="background:${cfg.liveSendingEnabled ? '#dcfce7' : '#fef3c7'}; border-color:${cfg.liveSendingEnabled ? '#22c55e' : '#f59e0b'}; color:${cfg.liveSendingEnabled ? '#15803d' : '#b45309'} !important;" onclick="window.WhatsAppBotsUI.toggleLiveProductionMode(${!cfg.liveSendingEnabled})">
                                ${cfg.liveSendingEnabled ? '🌐 API META EN PRODUCCIÓN ACTIVA' : '🧪 MODO SANDBOX (Pulsa para activar API Meta Real)'}
                            </button>
                        </div>

                        <div style="font-size:0.75rem; color:#475569 !important; line-height:1.45;">
                            <strong>2 canales de AUTO-ENVÍO REAL (sin entrar a WhatsApp Web a pulsar Enviar):</strong><br>
                            1️⃣ <strong>Gratis 0,00 € en 2º plano (Recomendado):</strong> Ejecuta <code>EJECUTAR_AUTOENVIO_WHATSAPP.bat</code> en tu carpeta. Vinculas el QR 1 sola vez y el sistema auto-enviará todos los WhatsApps solo.<br>
                            2️⃣ <strong>Nube 24/7 vía Meta Cloud API:</strong> Pega abajo tus credenciales oficiales de <em>developers.facebook.com</em>, sella en servidor y activa producción arriba.
                        </div>

                        <div style="background:#0f172a; color:#e2e8f0 !important; padding:9px 11px; border-radius:10px; font-size:0.72rem;">
                            <div style="color:#ccff00 !important; font-weight:900;">🔗 Webhook URL para pegar en Meta App Dashboard:</div>
                            <code style="color:#38bdf8 !important; word-break:break-all;">${esc(webhookComputedUrl)}</code>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                            <div>
                                <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">PHONE NUMBER ID (META)</label>
                                <input type="text" name="phoneNumberId" value="${esc(cfg.metaConfig.phoneNumberId)}" placeholder="Ej: 10492837465..." style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">WHATSAPP BUSINESS ACCOUNT ID (WABA)</label>
                                <input type="text" name="wabaId" value="${esc(cfg.metaConfig.wabaId)}" placeholder="Ej: 10982374655..." style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                            </div>
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                            <div>
                                <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">VERIFY TOKEN (WEBHOOK)</label>
                                <input type="text" name="verifyToken" value="${esc(cfg.metaConfig.verifyToken)}" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">APP SECRET META (FIRMA HMAC-SHA256)</label>
                                <input type="password" name="appSecret" value="" autocomplete="off" placeholder="Solo escritura hacia servidor..." style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                            </div>
                        </div>

                        <div>
                            <label style="display:block; font-size:0.66rem; font-weight:800; color:#475569 !important;">
                                PERMANENT ACCESS TOKEN META ${cfg.metaConfig.hasServerToken ? `(✅ Guardado en servidor: ****${esc(cfg.metaConfig.tokenLast4)})` : '(Se guarda solo en Cloud Functions, nunca se muestra aquí)'}
                            </label>
                            <input type="password" name="accessToken" value="" autocomplete="off" placeholder="EAAG... (dejar vacío para no modificar)" style="width:100%; padding:8px 10px; border:1.5px solid #cbd5e1; border-radius:9px; font-size:0.78rem;">
                        </div>

                        <div style="display:flex; justify-content:flex-end; align-items:center; gap:8px; flex-wrap:wrap; margin-top:4px;">
                            <button type="submit" class="c20-btn-mini" style="background:#0f172a; color:#ccff00 !important; border-color:#0f172a; padding:8px 14px;">
                                🔐 Sellar Credenciales en Servidor
                            </button>
                        </div>
                    </form>
                </div>

                <!-- Registro de Auditoría y Seguridad -->
                <div class="c20-card">
                    <h4 style="margin:0 0 8px; font-size:0.94rem; font-weight:900; color:#0f172a !important;">🛡️ Registro de Actividad, Seguridad y Cumplimiento RGPD</h4>
                    <div style="max-height:190px; overflow-y:auto; display:flex; flex-direction:column; gap:5px; font-size:0.74rem;">
                        ${(engine.auditLogs || []).slice(0, 25).map(log => `
                            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; padding:6px 10px; background:#f8fafc; border-left:3px solid ${log.severity === 'error' ? '#dc2626' : (log.severity === 'warning' ? '#f59e0b' : '#22c55e')}; border-radius:7px;">
                                <div><strong style="color:#0f172a !important;">[${esc(log.action)}]</strong> <span style="color:#334155 !important;">${esc(log.detail)}</span></div>
                                <span style="color:#64748b !important; font-size:0.68rem;">${fmtTime(log.ts)} · ${esc(log.actor)}</span>
                            </div>
                        `).join('') || '<div style="color:#64748b !important;">Sin eventos registrados todavía.</div>'}
                    </div>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // RENDER PRINCIPAL DEL MÓDULO DENTRO DE COMMUNITY SOMOS 2.0
    // =========================================================================
    function renderWhatsAppHubHtml() {
        injectWaStyles();
        const engine = window.WhatsAppBots;
        if (!engine) {
            return '<div class="c20-card">Error: WhatsAppBotsEngine no cargado. Recarga con Ctrl+F5.</div>';
        }

        const cfg = engine.config;
        const bs = engine.bridgeStatus || {};
        const hasMetaCloudReady = Boolean(cfg.liveSendingEnabled && cfg.metaConfig?.hasServerToken);
        const isAutoChannelReady = Boolean(bs.connected || hasMetaCloudReady);
        const unreadTotal = engine.conversations.filter(c => (c.unreadCount || 0) > 0).length;
        const approvalTotal = engine.conversations.filter(c => c.awaitingApproval).length;

        let channelBadgeHtml = '';
        if (bs.connected) {
            channelBadgeHtml = `
                <button type="button" onclick="window.WhatsAppBotsUI.checkBridgeNow()" style="border:1px solid #22c55e; background:rgba(34,197,94,0.22); color:#4ade80 !important; font-size:0.66rem; font-weight:900; padding:3px 10px; border-radius:999px; cursor:pointer;" title="Servicio autónomo activo en segundo plano. Haz clic para verificar.">
                    🟢 SERVICIO AUTÓNOMO CONECTADO (${bs.sentCount || 0} enviados · Sin .bat · 0,00 €)
                </button>
            `;
        } else if (bs.qrRequired) {
            channelBadgeHtml = `
                <button type="button" onclick="window.WhatsAppBotsUI.showInlineQrNow()" style="border:1px solid #f59e0b; background:rgba(245,158,11,0.25); color:#fde68a !important; font-size:0.66rem; font-weight:900; padding:3px 10px; border-radius:999px; cursor:pointer;">
                    📱 ESCANEA EL QR AQUÍ EN PANTALLA (1 sola vez)
                </button>
            `;
        } else if (hasMetaCloudReady) {
            channelBadgeHtml = `
                <span style="background:rgba(34,197,94,0.22); border:1px solid #22c55e; color:#4ade80 !important; font-size:0.66rem; font-weight:900; padding:3px 10px; border-radius:999px;">
                    🌐 AUTO-ENVÍO META CLOUD API ACTIVO (24/7)
                </span>
            `;
        } else {
            channelBadgeHtml = `
                <button type="button" onclick="window.WhatsAppBotsUI.checkBridgeNow()" style="border:1.5px solid #ccff00; background:rgba(204,255,0,0.18); color:#ccff00 !important; font-size:0.66rem; font-weight:900; padding:3px 10px; border-radius:999px; cursor:pointer;">
                    🔄 COMPROBAR SERVICIO AUTÓNOMO WHATSAPP
                </button>
            `;
        }

        return `
            <div class="spwa-wrap" id="sp-wa-bots-root">
                <div class="spwa-topbar">
                    <div>
                        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:7px; margin-bottom:5px;">
                            <span style="background:#25d366; color:#052e16 !important; font-size:0.66rem; font-weight:900; padding:3px 9px; border-radius:999px; letter-spacing:0.5px;">
                                <i class="fab fa-whatsapp" style="color:#052e16 !important;"></i> LÍNEA ASOCIADA: ${esc(cfg.businessPhone)}
                            </span>
                            ${channelBadgeHtml}
                            <span style="font-size:0.68rem; opacity:0.86;">
                                Firestore en vivo: <strong>${engine.appData.players.length} jugadores</strong> · ${engine.appData.openAmericanas.length} americanas · ${engine.appData.openEntrenos.length} entrenos
                            </span>
                        </div>
                        <h3 style="margin:0; font-size:1.18rem; font-weight:900;">
                            Somos Pádel · WhatsApp AI Automation Hub
                        </h3>
                    </div>

                    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:10px;">
                        ${!viewState.simPanelOpen && viewState.subTab === 'inbox' ? `
                            <button type="button" class="c20-btn-mini" style="background:#25d366; border-color:#25d366; color:#052e16 !important;" onclick="window.WhatsAppBotsUI.focusRealPlayerFinder()">
                                🔍 Buscar Jugador App (${engine.appData.players.length})
                            </button>
                        ` : ''}
                        <button type="button" onclick="window.WhatsAppBotsUI.toggleAutoSendReal(${cfg.autoSendRealWhatsApp === false})" style="border:2px solid ${cfg.autoSendRealWhatsApp !== false ? '#25d366' : '#64748b'}; background:${cfg.autoSendRealWhatsApp !== false ? 'rgba(37,211,102,0.22)' : 'rgba(100,116,139,0.2)'}; padding:8px 12px; border-radius:12px; font-weight:900; font-size:0.74rem; cursor:pointer;" title="Cuando está activo, la IA y tus mensajes aprobados se envían solos al WhatsApp del jugador sin abrir WhatsApp Web">
                            ${cfg.autoSendRealWhatsApp !== false ? '🚀 AUTO-ENVÍO: ON' : '⏸️ AUTO-ENVÍO: OFF'}
                        </button>
                        <div>
                            <div style="font-size:0.61rem; font-weight:800; opacity:0.75; margin-bottom:3px;">MODO DE FUNCIONAMIENTO</div>
                            <div class="spwa-mode-pill-group">
                                <button type="button" class="spwa-mode-btn ${cfg.operationMode === 'manual' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setOperationMode('manual')" title="La IA prepara borradores y tú los apruebas">
                                    ✍️ Manual
                                </button>
                                <button type="button" class="spwa-mode-btn ${cfg.operationMode === 'supervised' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setOperationMode('supervised')" title="La IA responde y auto-envía consultas sencillas, y pide aprobación en casos complejos">
                                    🛡️ Supervisado
                                </button>
                                <button type="button" class="spwa-mode-btn ${cfg.operationMode === 'automatic' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setOperationMode('automatic')" title="La IA responde y auto-envía al instante sin intervención humana">
                                    ⚡ Automático
                                </button>
                            </div>
                        </div>

                        <button type="button" onclick="window.WhatsAppBotsUI.toggleGlobalAi(${!cfg.globalAiEnabled})" style="border:2px solid ${cfg.globalAiEnabled ? '#22c55e' : '#ef4444'}; background:${cfg.globalAiEnabled ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.22)'}; padding:9px 14px; border-radius:12px; font-weight:900; font-size:0.78rem; cursor:pointer;">
                            ${cfg.globalAiEnabled ? '🟢 IA ACTIVADA' : '🔴 IA DESACTIVADA'}
                        </button>
                    </div>
                </div>

                ${(!isAutoChannelReady && (viewState.showBridgeSetupGuide || bs.qrRequired)) ? `
                    <div class="c20-card" style="background:linear-gradient(135deg,#052e16 0%,#0f172a 100%); border:2px solid #25d366; color:#f8fafc !important; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px;">
                        <div style="flex:1; min-width:260px;">
                            <div style="font-size:0.74rem; font-weight:900; color:#ccff00 !important; text-transform:uppercase; letter-spacing:0.4px;">
                                📱 VINCULACIÓN DIRECTA WHATSAPP EN PANTALLA (SIN EJECUTAR NINGÚN .BAT)
                            </div>
                            <div style="font-size:0.82rem; color:#e2e8f0 !important; margin-top:5px; line-height:1.45;">
                                ${bs.qrRequired
                                    ? 'Abre WhatsApp en el móvil del club (<strong>+34 694 58 48 26</strong>) ➔ <em>Dispositivos vinculados</em> ➔ <em>Vincular un dispositivo</em> y escanea este código QR directamente aquí. Quedará guardado de forma autónoma para siempre.'
                                    : 'El servicio autónomo se inicia solo con Windows. Pulsa <strong>"Cargar QR en Pantalla"</strong> para sincronizar o verificar el estado.'}
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:10px;">
                                <button type="button" class="c20-btn-neon" style="background:#25d366; color:#052e16 !important;" onclick="window.WhatsAppBotsUI.showInlineQrNow()">
                                    🔄 ${bs.qrImageDataUrl ? 'Actualizar Código QR' : 'Cargar QR en Pantalla'}
                                </button>
                                <button type="button" class="c20-btn-mini" style="background:#0f172a; border-color:#25d366; color:#4ade80 !important;" onclick="window.WhatsAppBotsUI.checkBridgeNow()">
                                    ✅ Ya lo escaneé · Comprobar
                                </button>
                                <button type="button" class="c20-btn-mini" onclick="window.WhatsAppBotsUI.toggleBridgeGuide(false)">
                                    Ocultar ✕
                                </button>
                            </div>
                        </div>
                        ${bs.qrImageDataUrl ? `
                            <div style="background:#ffffff; padding:10px; border-radius:14px; box-shadow:0 10px 25px rgba(0,0,0,0.35); text-align:center;">
                                <img src="${bs.qrImageDataUrl}" alt="Código QR WhatsApp Somos Pádel" style="width:210px; height:210px; object-fit:contain; display:block; border-radius:8px;">
                                <div style="font-size:0.66rem; font-weight:900; color:#0f172a !important; margin-top:5px;">Escanea con WhatsApp</div>
                            </div>
                        ` : ''}
                    </div>
                ` : ''}

                <div class="spwa-subnav">
                    <button type="button" class="spwa-subtab ${viewState.subTab === 'smart' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setSubTab('smart')">
                        <i class="fas fa-wand-magic-sparkles"></i> 🎯 IA: ¿A quién enviar hoy? (Enviar SÍ)
                        ${(engine.computeSmartOutboundRecommendations({ limit: 99, filterType: 'all' }).length) > 0 ? `<span style="background:#ccff00; color:#0f172a !important; padding:1px 7px; border-radius:999px; font-size:0.68rem; font-weight:900;">${engine.smartQueue.length}</span>` : ''}
                    </button>
                    <button type="button" class="spwa-subtab ${viewState.subTab === 'inbox' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setSubTab('inbox')">
                        <i class="fab fa-whatsapp"></i> Panel WhatsApp Web
                        ${(unreadTotal + approvalTotal) > 0 ? `<span style="background:#25d366; color:#052e16 !important; padding:1px 7px; border-radius:999px; font-size:0.68rem;">${unreadTotal + approvalTotal}</span>` : ''}
                    </button>
                    <button type="button" class="spwa-subtab ${viewState.subTab === 'agents' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setSubTab('agents')">
                        <i class="fas fa-robot"></i> Agentes IA (${engine.getAgents().length})
                    </button>
                    <button type="button" class="spwa-subtab ${viewState.subTab === 'campaigns' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setSubTab('campaigns')">
                        <i class="fas fa-bullhorn"></i> Campañas IA & RGPD
                    </button>
                    <button type="button" class="spwa-subtab ${viewState.subTab === 'settings' ? 'active' : ''}" onclick="window.WhatsAppBotsUI.setSubTab('settings')">
                        <i class="fas fa-shield-halved"></i> Costes (0€), Seguridad & Meta API
                    </button>
                </div>

                <div>
                    ${viewState.subTab === 'smart' ? renderSmartQueueSubTab(engine) : ''}
                    ${viewState.subTab === 'inbox' ? renderInboxSubTab(engine) : ''}
                    ${viewState.subTab === 'agents' ? renderAgentsSubTab(engine) : ''}
                    ${viewState.subTab === 'campaigns' ? renderCampaignsSubTab(engine) : ''}
                    ${viewState.subTab === 'settings' ? renderSettingsSubTab(engine) : ''}
                </div>
            </div>
        `;
    }

    function refreshDomInPlace() {
        const root = document.getElementById('sp-wa-bots-root');
        if (root && root.parentElement) {
            root.outerHTML = renderWhatsAppHubHtml();
            const msgBox = document.getElementById('spwa-messages-scroll');
            if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
        }
    }

    const QUICK_SIM_MESSAGES = [
        '¡Hola! ¿Qué americanas tenéis abiertas esta semana y cuántas plazas libres quedan?',
        'Buenas! ¿Cuántos partidos y puntos ELO llevo registrados en mi ficha y qué me recomendáis jugar?',
        'Hola! Soy nuevo por Barcelona, suelo jugar nivel 3.5. ¿Cómo funciona Somos Pádel para apuntarme?',
        '¿Cómo me inscribo a un entreno o americana y cuánto cuesta?',
        'Hola, tuve un problema con mi reserva de pareja y necesito hablar con Alex por favor.',
        'BAJA'
    ];

    window.WhatsAppBotsUI = {
        renderHub: renderWhatsAppHubHtml,
        refresh: refreshDomInPlace,

        async initData() {
            if (!window.WhatsAppBots) return;
            if (typeof window.WhatsAppBots.startAutonomousWatchers === 'function') {
                window.WhatsAppBots.startAutonomousWatchers();
            }
            await Promise.all([
                window.WhatsAppBots.syncSomosPadelData(true),
                window.WhatsAppBots.checkLocalBridgeStatus({ silent: true }).catch(() => {})
            ]);
            refreshDomInPlace();
        },

        toggleSimAutopilot() {
            if (!window.WhatsAppBots || typeof window.WhatsAppBots.toggleSimulatorAutopilot !== 'function') return;
            const running = window.WhatsAppBots.toggleSimulatorAutopilot();
            if (running && window.WhatsAppBots.conversations[0]) {
                viewState.selectedConvId = window.WhatsAppBots.conversations[0].id;
            }
            refreshDomInPlace();
            toast(
                running
                    ? '🤖 Piloto Automático ACTIVADO: el sistema del +34 694 58 48 26 está atendiendo y respondiendo SOLO con datos reales.'
                    : '⏸️ Piloto Automático del simulador detenido.',
                running ? 'success' : 'info'
            );
        },

        toggleBridgeGuide(forceVal) {
            viewState.showBridgeSetupGuide = typeof forceVal === 'boolean' ? forceVal : !viewState.showBridgeSetupGuide;
            refreshDomInPlace();
        },

        async checkBridgeNow() {
            if (!window.WhatsAppBots) return;
            const st = await window.WhatsAppBots.checkLocalBridgeStatus();
            if (st.qrRequired) {
                await window.WhatsAppBots.fetchLiveBridgeQr().catch(() => {});
            }
            refreshDomInPlace();
            if (st.connected) {
                viewState.showBridgeSetupGuide = false;
                refreshDomInPlace();
                toast('✅ Servicio Autónomo conectado. Tus WhatsApps se envían solos al pulsar "Enviar SÍ".');
            } else if (st.qrRequired) {
                viewState.showBridgeSetupGuide = true;
                refreshDomInPlace();
                toast('📱 Escanea el código QR que aparece ahora mismo aquí en pantalla.', 'info');
            } else {
                viewState.showBridgeSetupGuide = true;
                refreshDomInPlace();
                toast('ℹ️ Conectando con el servicio autónomo en segundo plano...', 'info');
            }
        },

        async showInlineQrNow() {
            if (!window.WhatsAppBots) return;
            viewState.showBridgeSetupGuide = true;
            toast('📱 Cargando código QR de WhatsApp directamente aquí en el panel...', 'info');
            await window.WhatsAppBots.startOrFocusLocalBridge();
            const qrData = await window.WhatsAppBots.fetchLiveBridgeQr();
            refreshDomInPlace();
            if (window.WhatsAppBots.bridgeStatus?.connected) {
                viewState.showBridgeSetupGuide = false;
                refreshDomInPlace();
                toast('✅ ¡Tu WhatsApp ya está vinculado y listo! No hace falta escanear QR.');
            } else if (qrData?.qrImageDataUrl) {
                toast('📱 Código QR mostrado en pantalla. Escanéalo con el móvil del club.', 'info');
            }
        },

        async launchOrFocusBridge() {
            return this.showInlineQrNow();
        },

        // --- ACCIONES DEL RECOMENDADOR INTELIGENTE IA ("ENVIAR SÍ" EN 1 CLIC + 6 TIPOS DE MENSAJE) ---
        setSmartFilter(f) {
            viewState.smartFilter = f || 'all';
            refreshDomInPlace();
        },

        setSmartPreset(presetId) {
            viewState.smartPresetId = presetId || 'auto_ai';
            // Al cambiar el tipo de mensaje global, limpiamos overrides individuales para que todos se actualicen al nuevo estilo
            viewState.cardPresetById = {};
            viewState.smartDraftById = {};
            if (window.WhatsAppBots) {
                const key = viewState.smartPresetId;
                viewState.bulkSmartDraft = window.WhatsAppBots.getCleanReadableBulkDraft(key, viewState.smartEventId || 'auto');
            }
            refreshDomInPlace();
            const meta = window.WhatsAppBots?.getSmartMessagePresets?.()?.find(p => p.id === viewState.smartPresetId);
            if (meta) toast(`💬 Tipo de mensaje aplicado: ${meta.shortLabel}`);
        },

        toggleBulkSmartEditor(forceOpen) {
            const nextState = typeof forceOpen === 'boolean' ? forceOpen : !viewState.bulkSmartEditorOpen;
            viewState.bulkSmartEditorOpen = nextState;
            if (nextState && window.WhatsAppBots) {
                const key = viewState.smartPresetId || 'auto_ai';
                viewState.bulkSmartDraft = window.WhatsAppBots.getCleanReadableBulkDraft(key, viewState.smartEventId || 'auto');
            }
            refreshDomInPlace();
            if (nextState) {
                setTimeout(() => {
                    const ta = document.getElementById('spwa-bulk-smart-textarea');
                    if (ta) ta.focus();
                }, 30);
            }
        },

        onBulkSmartInput(val) {
            viewState.bulkSmartDraft = val;
            const previewEl = document.getElementById('spwa-bulk-live-preview');
            const engine = window.WhatsAppBots;
            if (previewEl && engine) {
                const firstRec = (engine.smartQueue && engine.smartQueue[0]) || null;
                const samplePl = firstRec
                    ? (engine.appData?.playersById?.get(firstRec.playerId) || { name: firstRec.playerName, level: firstRec.playerLevel, matchesPlayed: firstRec.matchesPlayed })
                    : { name: 'David', level: '4.08', matchesPlayed: 12 };
                const normalized = engine.normalizeNaturalTextToSmartTemplate(val, firstRec || samplePl);
                const rendered = engine.renderSmartBulkTemplate(normalized, samplePl, null, viewState.smartPresetId || 'auto_ai');
                previewEl.innerHTML = formatWaRichText(rendered);
            }
        },

        insertBulkSmartVar(tag) {
            const ta = document.getElementById('spwa-bulk-smart-textarea');
            if (!ta) return;
            const start = ta.selectionStart ?? ta.value.length;
            const end = ta.selectionEnd ?? ta.value.length;
            const nextVal = ta.value.slice(0, start) + tag + ta.value.slice(end);
            ta.value = nextVal;
            this.onBulkSmartInput(nextVal);
            ta.focus();
            const cursor = start + tag.length;
            ta.setSelectionRange(cursor, cursor);
        },

        applyBulkSmartTemplateToAll() {
            const engine = window.WhatsAppBots;
            if (!engine) return;
            const ta = document.getElementById('spwa-bulk-smart-textarea');
            const rawText = (ta ? ta.value : viewState.bulkSmartDraft || '').trim();
            if (!rawText) {
                toast('Escribe tu mensaje antes de aplicarlo a todos.', 'error');
                return;
            }
            const firstRec = (engine.smartQueue && engine.smartQueue[0]) || null;
            const smartAdaptedTpl = engine.normalizeNaturalTextToSmartTemplate(rawText, firstRec);
            const key = viewState.smartPresetId || 'auto_ai';
            engine.setCustomSmartTemplate(key, smartAdaptedTpl);
            // Limpiar ediciones individuales previas para que TODAS las tarjetas reciban el nuevo mensaje masivo
            viewState.smartDraftById = {};
            viewState.cardPresetById = {};
            viewState.editingSmartId = null;
            viewState.bulkSmartDraft = engine.getCleanReadableBulkDraft(key, viewState.smartEventId || 'auto');
            viewState.bulkSmartEditorOpen = false;
            refreshDomInPlace();
            const total = engine.smartQueue ? engine.smartQueue.length : 0;
            toast(`✨ ¡Listo! Mensaje adaptado y aplicado a los ${total} jugadores con su nombre y nivel.`);
        },

        resetBulkSmartTemplate() {
            const engine = window.WhatsAppBots;
            if (!engine) return;
            const key = viewState.smartPresetId || 'auto_ai';
            engine.clearCustomSmartTemplate(key);
            viewState.smartDraftById = {};
            viewState.bulkSmartDraft = engine.getCleanReadableBulkDraft(key, viewState.smartEventId || 'auto');
            viewState.bulkSmartEditorOpen = false;
            refreshDomInPlace();
            toast('↺ Mensaje restaurado al formato automático original de la IA.', 'info');
        },

        setSmartEvent(eventId) {
            viewState.smartEventId = eventId || 'auto';
            viewState.cardEventById = {};
            viewState.smartDraftById = {};
            refreshDomInPlace();
        },

        focusFeaturedMajorOpen(eventId) {
            viewState.smartEventId = eventId || 'auto';
            viewState.smartPresetId = 'major_open_promo';
            viewState.smartFilter = 'all';
            viewState.cardPresetById = {};
            viewState.cardEventById = {};
            viewState.smartDraftById = {};
            refreshDomInPlace();
            const ev = window.WhatsAppBots?.getActiveSelectableEvents?.()?.find(e => e.id === eventId);
            toast(`🏆 Modo Promoción activado para: ${ev ? ev.name : '5º OPEN SOMOS PÁDEL BCN'}`);
        },

        changeCardPreset(recId, presetId) {
            viewState.cardPresetById[recId] = presetId;
            delete viewState.smartDraftById[recId];
            refreshDomInPlace();
        },

        changeCardEvent(recId, eventId) {
            viewState.cardEventById[recId] = eventId;
            delete viewState.smartDraftById[recId];
            refreshDomInPlace();
        },

        refreshSmartRecommendations() {
            if (!window.WhatsAppBots) return;
            window.WhatsAppBots.computeSmartOutboundRecommendations({
                preferredEventId: viewState.smartEventId,
                presetId: viewState.smartPresetId
            });
            refreshDomInPlace();
            toast(`🧠 IA recalculó ${window.WhatsAppBots.smartQueue.length} recomendaciones prioritarias.`);
        },

        resetSmartDismissed() {
            if (!window.WhatsAppBots) return;
            viewState.cardPresetById = {};
            viewState.cardEventById = {};
            viewState.smartDraftById = {};
            window.WhatsAppBots.resetDismissedSmartRecommendations();
            refreshDomInPlace();
            toast('🔄 Propuestas omitidas restauradas.');
        },

        toggleEditSmartRec(recId) {
            viewState.editingSmartId = viewState.editingSmartId === recId ? null : recId;
            refreshDomInPlace();
        },

        setSmartDraft(recId, val) {
            viewState.smartDraftById[recId] = val;
        },

        dismissSmartRec(recId) {
            if (!window.WhatsAppBots) return;
            window.WhatsAppBots.dismissSmartRecommendation(recId);
            delete viewState.smartDraftById[recId];
            delete viewState.cardPresetById[recId];
            delete viewState.cardEventById[recId];
            if (viewState.editingSmartId === recId) viewState.editingSmartId = null;
            refreshDomInPlace();
            toast('Propuesta omitida por hoy.', 'info');
        },

        async sendSmartRecYes(recId) {
            if (!window.WhatsAppBots || viewState.sendingSmartId) return;
            const engine = window.WhatsAppBots;
            const allRecs = engine.computeSmartOutboundRecommendations({
                limit: 150,
                filterType: 'all',
                preferredEventId: viewState.smartEventId || 'auto',
                presetId: viewState.smartPresetId || 'auto_ai'
            });
            const rec = allRecs.find(r => r.id === recId);

            // Calcular el texto exacto seleccionado en la tarjeta (ya sea por tipo de mensaje, evento elegido o edición manual)
            let finalCustomText = null;
            if (viewState.smartDraftById[recId] !== undefined) {
                finalCustomText = viewState.smartDraftById[recId];
            } else if (rec && (viewState.cardPresetById[recId] || viewState.cardEventById[recId])) {
                const activeEvents = engine.getActiveSelectableEvents();
                const cardPreset = viewState.cardPresetById[recId] || rec.presetId;
                const cardEventId = viewState.cardEventById[recId] || rec.eventId;
                const cardEv = activeEvents.find(e => e.id === cardEventId) || null;
                finalCustomText = engine.buildSmartMessageByPreset(cardPreset, rec.playerId, cardEv);
            } else if (rec) {
                finalCustomText = rec.text;
            }

            viewState.sendingSmartId = recId;
            viewState.editingSmartId = null;
            refreshDomInPlace();
            try {
                const res = await engine.approveAndSendSmartRecommendation(recId, finalCustomText);
                viewState.sendingSmartId = null;
                delete viewState.smartDraftById[recId];
                delete viewState.cardPresetById[recId];
                delete viewState.cardEventById[recId];
                refreshDomInPlace();

                if (res?.message?.autoSent) {
                    toast(`✅ ¡WhatsApp auto-enviado con éxito a ${res.recommendation.playerName}!`);
                } else {
                    viewState.showBridgeSetupGuide = true;
                    await engine.fetchLiveBridgeQr().catch(() => {});
                    refreshDomInPlace();
                    toast(res?.message?.deliveryError || 'Revisa la conexión del QR arriba.', 'error');
                }
            } catch (err) {
                viewState.sendingSmartId = null;
                refreshDomInPlace();
                toast(err?.message || 'Error al enviar propuesta IA', 'error');
            }
        },

        async toggleAutoSendReal(enable) {
            await window.WhatsAppBots.updateConfig({ autoSendRealWhatsApp: Boolean(enable) });
            if (enable) {
                const st = await window.WhatsAppBots.checkLocalBridgeStatus({ silent: true });
                if (!st.connected && !(window.WhatsAppBots.config.liveSendingEnabled && window.WhatsAppBots.config.metaConfig?.hasServerToken)) {
                    viewState.showBridgeSetupGuide = true;
                }
            }
            refreshDomInPlace();
            toast(
                enable
                    ? '🚀 Auto-Envío Real ACTIVADO: los mensajes saldrán solos sin ir a WhatsApp Web.'
                    : '⏸️ Auto-Envío Real pausado (modo simulación solo en panel).',
                enable ? 'success' : 'info'
            );
        },

        async autoSendBubbleNow(convId, msgIndex) {
            try {
                const p = window.WhatsAppBots.autoSendExistingMessage(convId, msgIndex);
                refreshDomInPlace();
                const res = await p;
                refreshDomInPlace();
                if (res && res.ok) {
                    toast('✅ Mensaje auto-enviado por WhatsApp en segundo plano.');
                } else {
                    viewState.showBridgeSetupGuide = true;
                    refreshDomInPlace();
                    toast(res?.error || 'Activa el Puente Auto-Envío para enviarlo solo.', 'error');
                }
            } catch (err) {
                refreshDomInPlace();
                toast(err?.message || 'Error al auto-enviar mensaje', 'error');
            }
        },

        async autoSendCampaignItem(phoneDigits, encodedText, contactName = '') {
            let txt = '';
            try { txt = decodeURIComponent(encodedText || ''); } catch (_) { txt = String(encodedText || ''); }
            toast(`⏳ Auto-enviando WhatsApp a ${contactName || phoneDigits}...`, 'info');
            const res = await window.WhatsAppBots.dispatchRealWhatsApp(phoneDigits, txt, { contactName });
            refreshDomInPlace();
            if (res && res.ok) {
                toast(`✅ WhatsApp auto-enviado a ${contactName || phoneDigits}.`);
            } else {
                viewState.showBridgeSetupGuide = true;
                refreshDomInPlace();
                toast(res?.error || 'Conecta el Puente Auto-Envío primero.', 'error');
            }
        },

        setSubTab(tab) {
            viewState.subTab = tab;
            refreshDomInPlace();
        },

        // --- BUSCADOR REAL DE TODOS LOS JUGADORES DE LA APP ---
        openRealPlayerDropdown() {
            viewState.simPlayerDropdownOpen = true;
            const dd = document.getElementById('spwa-real-player-dropdown');
            if (dd && window.WhatsAppBots) {
                dd.innerHTML = buildRealPlayerDropdownInnerHtml(window.WhatsAppBots);
                dd.style.display = 'block';
            }
        },

        onRealPlayerSearchInput(query) {
            viewState.simPlayerSearchQuery = query;
            viewState.simPlayerDropdownOpen = true;
            const dd = document.getElementById('spwa-real-player-dropdown');
            if (dd && window.WhatsAppBots) {
                dd.innerHTML = buildRealPlayerDropdownInnerHtml(window.WhatsAppBots);
                dd.style.display = 'block';
            }
        },

        toggleOnlyValidPhones(checked) {
            viewState.simOnlyValidPhones = Boolean(checked);
            const dd = document.getElementById('spwa-real-player-dropdown');
            if (dd && window.WhatsAppBots) {
                dd.innerHTML = buildRealPlayerDropdownInnerHtml(window.WhatsAppBots);
                dd.style.display = 'block';
            }
        },

        clearRealPlayerSearch() {
            viewState.simPlayerSearchQuery = '';
            viewState.simSelectedPlayerId = '';
            viewState.simPlayerDropdownOpen = true;
            refreshDomInPlace();
            setTimeout(() => {
                const inp = document.getElementById('spwa-real-player-search-input');
                if (inp) inp.focus();
            }, 30);
        },

        pickRealPlayerFromSearch(playerId) {
            const engine = window.WhatsAppBots;
            const pl = engine?.appData?.playersById?.get(playerId);
            if (!pl) return;

            viewState.simSelectedPlayerId = pl.id;
            viewState.simPlayerSearchQuery = `${pl.name} · Nivel ${pl.level}${pl.hasValidPhone ? ` (${pl.phoneDisplay})` : ''}`;
            viewState.simPlayerDropdownOpen = false;
            viewState.simCustomName = pl.name;
            viewState.simCustomPhone = pl.hasValidPhone ? pl.phoneDisplay : '';

            // Abrir directamente la conversación real del jugador en el Panel WhatsApp Web
            const conv = engine.openRealPlayerConversation(pl.id);
            viewState.selectedConvId = conv.id;
            refreshDomInPlace();
            toast(`✅ Jugador real cargado: ${pl.name} (Nivel ${pl.level} · ${pl.matchesPlayed} partidos).`);
        },

        openSelectedRealPlayerChat() {
            if (!viewState.simSelectedPlayerId) return;
            this.pickRealPlayerFromSearch(viewState.simSelectedPlayerId);
        },

        focusRealPlayerFinder() {
            viewState.subTab = 'inbox';
            viewState.simPanelOpen = true;
            viewState.simPlayerDropdownOpen = true;
            refreshDomInPlace();
            setTimeout(() => {
                const inp = document.getElementById('spwa-real-player-search-input');
                if (inp) {
                    inp.focus();
                    inp.select();
                }
            }, 40);
        },

        // --- ENVÍO REAL DIRECTO POR WHATSAPP ---
        openDirectWaLink(phoneRaw, encodedText = '') {
            let txt = '';
            try { txt = decodeURIComponent(encodedText || ''); } catch (_) { txt = String(encodedText || ''); }
            const url = window.WhatsAppBots.buildDirectWhatsAppUrl(phoneRaw, txt);
            window.open(url, '_blank', 'noopener,noreferrer');
        },

        openRealWhatsAppForConv(convId) {
            const conv = window.WhatsAppBots.conversations.find(c => c.id === convId);
            if (!conv || !conv.phoneDigits) {
                toast('Este jugador no tiene teléfono móvil válido registrado en su ficha.', 'error');
                return;
            }
            const draft = document.getElementById('spwa-manual-input')?.value?.trim()
                || conv.pendingSuggestion?.text
                || '';
            const url = window.WhatsAppBots.buildDirectWhatsAppUrl(conv.phoneDigits, draft);
            window.open(url, '_blank', 'noopener,noreferrer');
        },

        sendBubbleToRealWhatsApp(convId, msgIndex) {
            const conv = window.WhatsAppBots.conversations.find(c => c.id === convId);
            const msg = conv?.messages?.[msgIndex];
            if (!conv || !conv.phoneDigits || !msg) return;
            const url = window.WhatsAppBots.buildDirectWhatsAppUrl(conv.phoneDigits, msg.text);
            window.open(url, '_blank', 'noopener,noreferrer');
        },

        async toggleLiveProductionMode(enable) {
            await window.WhatsAppBots.updateConfig({
                liveSendingEnabled: Boolean(enable),
                environmentMode: enable ? 'production' : 'sandbox'
            });
            refreshDomInPlace();
            toast(
                enable
                    ? '🌐 Modo Producción Meta Cloud API ACTIVADO.'
                    : '🧪 Modo Sandbox activo (envío directo manual 1-clic disponible gratis).',
                enable ? 'success' : 'info'
            );
        },

        async toggleGlobalAi(enabled) {
            await window.WhatsAppBots.updateConfig({ globalAiEnabled: Boolean(enabled) });
            refreshDomInPlace();
            toast(enabled ? '🟢 Respuestas automáticas IA ACTIVADAS.' : '🔴 IA Global DESACTIVADA (Modo intervención manual).', enabled ? 'success' : 'info');
        },

        async setOperationMode(mode) {
            await window.WhatsAppBots.updateConfig({ operationMode: mode });
            refreshDomInPlace();
            const labels = {
                manual: '✍️ Modo Manual: la IA preparará borradores para que tú los envíes.',
                supervised: '🛡️ Modo Supervisado: responde consultas sencillas y pide aprobación en casos complejos.',
                automatic: '⚡ Modo Automático: la IA responde al instante respetando tus reglas y límites.'
            };
            toast(labels[mode] || 'Modo actualizado.');
        },

        setSearch(q) {
            viewState.searchQuery = q;
            const listEl = document.getElementById('spwa-conv-list-container');
            if (listEl && window.WhatsAppBots) {
                const activeConv = ensureSelectedConversation(window.WhatsAppBots);
                listEl.innerHTML = renderConversationItemsHtml(window.WhatsAppBots, activeConv);
            } else {
                refreshDomInPlace();
            }
        },

        setInboxFilter(f) {
            viewState.inboxFilter = f;
            refreshDomInPlace();
        },

        selectConversation(convId) {
            viewState.selectedConvId = convId;
            window.WhatsAppBots.markConversationRead(convId);
            refreshDomInPlace();
        },

        toggleChatAi(convId, enabled) {
            window.WhatsAppBots.toggleConversationAi(convId, enabled);
            refreshDomInPlace();
            toast(enabled ? '🟢 IA activada para esta conversación.' : '🔴 IA pausada en esta conversación (control manual).', 'info');
        },

        changeConvAgent(convId, agentId) {
            window.WhatsAppBots.assignAgentToConversation(convId, agentId);
            refreshDomInPlace();
            toast('Agente IA asignado a la conversación.');
        },

        setManualDraft(val) {
            viewState.manualDraft = val;
        },

        async sendManual(event, convId, sendMode = 'auto') {
            if (event) event.preventDefault();
            const input = document.getElementById('spwa-manual-input');
            const txt = ((input && input.value.trim()) ? input.value : (viewState.manualDraft || '')).trim();
            if (!txt) {
                toast('Escribe un mensaje primero.', 'error');
                return;
            }
            const conv = window.WhatsAppBots.conversations.find(c => c.id === convId);
            viewState.manualDraft = '';

            if (sendMode === 'web') {
                await window.WhatsAppBots.sendManualMessage(convId, txt, { skipAutoSend: true });
                refreshDomInPlace();
                if (conv && conv.phoneDigits) {
                    const url = window.WhatsAppBots.buildDirectWhatsAppUrl(conv.phoneDigits, txt);
                    window.open(url, '_blank', 'noopener,noreferrer');
                }
                return;
            }

            const wantAuto = sendMode === 'auto' || sendMode === true;
            const sendPromise = window.WhatsAppBots.sendManualMessage(convId, txt, {
                forceAutoSend: wantAuto,
                skipAutoSend: !wantAuto
            });
            refreshDomInPlace();
            const sentMsg = await sendPromise;
            refreshDomInPlace();

            if (wantAuto) {
                if (sentMsg?.autoSent) {
                    toast('✅ Mensaje auto-enviado directamente al WhatsApp del jugador.');
                } else if (sentMsg?.deliveryError) {
                    viewState.showBridgeSetupGuide = true;
                    refreshDomInPlace();
                    toast(sentMsg.deliveryError, 'error');
                }
            } else {
                toast('💾 Mensaje registrado en el panel interno.');
            }
        },

        async approveDraft(convId, sendMode = 'auto') {
            const editor = document.getElementById('spwa-suggestion-editor');
            const edited = editor ? editor.value : null;
            const wantAuto = sendMode === 'auto' || sendMode === true;
            const approvePromise = window.WhatsAppBots.approveSuggestion(convId, edited, {
                forceAutoSend: wantAuto,
                skipAutoSend: !wantAuto
            });
            refreshDomInPlace();
            const sentMsg = await approvePromise;
            refreshDomInPlace();

            if (wantAuto) {
                if (sentMsg?.autoSent) {
                    toast('✅ Respuesta aprobada y auto-enviada sola al WhatsApp del jugador.');
                } else {
                    viewState.showBridgeSetupGuide = true;
                    refreshDomInPlace();
                    toast(sentMsg?.deliveryError || 'Guardada en chat. Activa el Puente Auto-Envío para que salga sola.', 'error');
                }
            } else {
                toast('✅ Respuesta aprobada y guardada solo en el panel.');
            }
        },

        discardDraft(convId) {
            window.WhatsAppBots.discardSuggestion(convId);
            refreshDomInPlace();
            toast('Propuesta descartada.', 'info');
        },

        async regenerateDraft(convId) {
            viewState.isGenerating = true;
            await window.WhatsAppBots.regenerateSuggestion(convId);
            viewState.isGenerating = false;
            refreshDomInPlace();
            toast('🤖 Propuesta generada por el Agente IA con datos reales de Firestore.');
        },

        toggleSimPanel(forceVal) {
            viewState.simPanelOpen = typeof forceVal === 'boolean' ? forceVal : !viewState.simPanelOpen;
            refreshDomInPlace();
        },

        setSimField(field, val) {
            viewState[field] = val;
        },

        async fireQuickSimulation(idx) {
            const msg = QUICK_SIM_MESSAGES[idx] || QUICK_SIM_MESSAGES[0];
            viewState.simMessageText = msg;
            const textEl = document.getElementById('spwa-sim-text');
            if (textEl) textEl.value = msg;
            await this.sendSimulatedInbound();
        },

        async sendSimulatedInbound() {
            const nameEl = document.getElementById('spwa-sim-name');
            const phoneEl = document.getElementById('spwa-sim-phone');
            const textEl = document.getElementById('spwa-sim-text');

            const name = ((nameEl && nameEl.value.trim()) ? nameEl.value : (viewState.simCustomName || 'Jugador Prueba')).trim();
            const phone = ((phoneEl && phoneEl.value.trim()) ? phoneEl.value : (viewState.simCustomPhone || '+34 612 34 51 01')).trim();
            const text = ((textEl && textEl.value.trim()) ? textEl.value : (viewState.simMessageText || '')).trim();
            if (!text) {
                toast('Escribe o pulsa una pregunta rápida para probar la IA.', 'error');
                return;
            }

            viewState.isGenerating = true;
            viewState.simMessageText = '';
            refreshDomInPlace();

            try {
                const isRealSelected = Boolean(viewState.simSelectedPlayerId);
                const res = await window.WhatsAppBots.receiveInboundMessage({
                    playerId: viewState.simSelectedPlayerId || null,
                    phone,
                    contactName: name,
                    text,
                    isSimulated: !isRealSelected
                });
                viewState.isGenerating = false;
                if (res?.conversation) {
                    viewState.selectedConvId = res.conversation.id;
                }
                refreshDomInPlace();
                if (res?.deduplicated) {
                    toast('🛡️ Mensaje duplicado bloqueado por protección anti-bucle.', 'info');
                } else if (res?.action === 'draft_prepared') {
                    toast('📝 Propuesta IA lista: pulsa "Aprobar y Auto-Enviar Solo" (o cambia arriba a Modo ⚡ Automático para no pedir confirmación).');
                } else if (res?.action === 'auto_replied' || res?.action === 'auto_replied_gdpr') {
                    const lastOut = [...(res.conversation?.messages || [])].reverse().find(m => m.direction === 'outbound');
                    if (lastOut?.autoSent) {
                        toast('✅ Agente IA respondió y AUTO-ENVIÓ el WhatsApp al jugador en segundo plano.');
                    } else if (lastOut?.deliveryError && isRealSelected) {
                        viewState.showBridgeSetupGuide = true;
                        refreshDomInPlace();
                        toast(`⚡ Respuesta IA generada. ${lastOut.deliveryError}`, 'info');
                    } else {
                        toast('⚡ Agente IA respondió con datos reales de la App.');
                    }
                }
            } catch (e) {
                viewState.isGenerating = false;
                refreshDomInPlace();
                toast(e?.message || 'Error procesando mensaje', 'error');
            }
        },

        // --- Agentes ---
        async toggleAutoRoute(checked) {
            await window.WhatsAppBots.updateConfig({ autoRouteByIntent: Boolean(checked) });
            toast(checked ? 'Enrutamiento automático entre agentes activado.' : 'Enrutamiento fijo por conversación.', 'info');
        },

        async toggleAgentEnabled(agentId, enabled) {
            const ag = window.WhatsAppBots.getAgentById(agentId);
            if (!ag) return;
            await window.WhatsAppBots.saveAgent({ ...ag, enabled: Boolean(enabled) });
            refreshDomInPlace();
            toast(enabled ? `${ag.shortName} activado.` : `${ag.shortName} pausado.`, 'info');
        },

        openAgentEditor(agentId) {
            if (!agentId) {
                viewState.editingAgent = {
                    id: '',
                    emoji: '🎾',
                    name: '',
                    shortName: '',
                    role: 'Atención especializada para eventos y jugadores de Somos Pádel',
                    temperature: 0.65,
                    autoTriggers: ['liga', 'empresas'],
                    handoffKeywords: ['hablar con alex'],
                    systemPrompt: 'Eres un asistente virtual oficial de Somos Pádel Barcelona. Responde con cercanía, naturalidad y rigor usando únicamente datos reales de la aplicación.'
                };
            } else {
                const ag = window.WhatsAppBots.getAgentById(agentId);
                viewState.editingAgent = ag ? JSON.parse(JSON.stringify(ag)) : null;
            }
            refreshDomInPlace();
        },

        closeAgentEditor() {
            viewState.editingAgent = null;
            refreshDomInPlace();
        },

        async saveAgentForm(e) {
            e.preventDefault();
            const fd = new FormData(e.target);
            const data = Object.fromEntries(fd.entries());
            await window.WhatsAppBots.saveAgent(data);
            viewState.editingAgent = null;
            refreshDomInPlace();
            toast('✅ Agente IA guardado correctamente.');
        },

        async deleteAgent(agentId) {
            try {
                await window.WhatsAppBots.deleteCustomAgent(agentId);
                refreshDomInPlace();
                toast('Agente eliminado.', 'info');
            } catch (e) {
                toast(e.message, 'error');
            }
        },

        testAgentInSandbox(agentId) {
            const ag = window.WhatsAppBots.getAgentById(agentId);
            const conv = window.WhatsAppBots.createNewSandboxConversation({
                name: `Test ${ag.shortName}`,
                agentId: ag.id
            });
            window.WhatsAppBots.assignAgentToConversation(conv.id, ag.id);
            viewState.selectedConvId = conv.id;
            viewState.subTab = 'inbox';
            viewState.simPanelOpen = true;
            refreshDomInPlace();
            toast(`🧪 Listo para probar ${ag.name}.`);
        },

        // --- Campañas & RGPD ---
        onCampaignPlayerSearchInput(val) {
            viewState.campaignPlayerSearch = val;
            const box = document.getElementById('spwa-campaign-audience-list');
            const countEl = document.getElementById('spwa-camp-eligible-count');
            if (box && window.WhatsAppBots) {
                box.innerHTML = buildCampaignAudienceRowsHtml(window.WhatsAppBots);
                if (countEl) {
                    const aud = window.WhatsAppBots.getCampaignAudience({
                        categoryFilter: viewState.campaignForm.categoryFilter,
                        activityFilter: viewState.campaignForm.activityFilter,
                        onlyWithConsent: true,
                        searchQuery: val
                    });
                    countEl.textContent = String(aud.length);
                }
            }
        },

        setCampField(field, val, rerender = false) {
            viewState.campaignForm[field] = val;
            if (rerender) refreshDomInPlace();
        },

        selectCampaignTemplate(tplId) {
            viewState.campaignForm.templateId = tplId;
            const tpl = window.WhatsAppBots.getOfficialTemplates().find(t => t.id === tplId);
            if (tpl) viewState.campaignForm.customBody = tpl.body;
            refreshDomInPlace();
        },

        setConsent(phoneDigits, status, name) {
            window.WhatsAppBots.setContactConsent(phoneDigits, status, 'admin_manual', name);
            refreshDomInPlace();
            toast(status === 'granted' ? '✅ Consentimiento RGPD activado.' : '🛑 Baja RGPD aplicada (excluido de campañas).', status === 'granted' ? 'success' : 'info');
        },

        async submitCampaign(e) {
            if (e) e.preventDefault();
            try {
                const camp = await window.WhatsAppBots.createOrRunCampaign({
                    ...viewState.campaignForm,
                    executeNowInSandbox: true
                });
                refreshDomInPlace();
                toast(`🧪 Campaña preparada para ${camp.recipientCount} jugadores con consentimiento.`);
            } catch (err) {
                toast(err.message || 'No se pudo ejecutar la campaña', 'error');
            }
        },

        async scheduleCampaignOnly() {
            try {
                const camp = await window.WhatsAppBots.createOrRunCampaign({
                    ...viewState.campaignForm,
                    scheduledAt: viewState.campaignForm.scheduledAt || new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                    executeNowInSandbox: false
                });
                refreshDomInPlace();
                toast(`📅 Campaña "${camp.name}" programada (${camp.recipientCount} jugadores autorizados).`);
            } catch (err) {
                toast(err.message || 'Error al programar campaña', 'error');
            }
        },

        // --- Configuración, Ollama & Meta Cloud API ---
        async testOllama() {
            const urlEl = document.getElementById('spwa-ollama-url');
            const modEl = document.getElementById('spwa-ollama-model');
            const res = await window.WhatsAppBots.testOllamaConnection(
                urlEl ? urlEl.value : null,
                modEl ? modEl.value : null
            );
            viewState.ollamaTestStatus = res;
            refreshDomInPlace();
            toast(res.ok ? '✅ Ollama local detectado y listo (0 €).' : 'Ollama no activo en localhost:11434.', res.ok ? 'success' : 'info');
        },

        async saveAiAndLimitsForm(e) {
            e.preventDefault();
            const fd = new FormData(e.target);
            const d = Object.fromEntries(fd.entries());
            await window.WhatsAppBots.updateConfig({
                aiProvider: d.aiProvider || 'auto',
                ollamaBaseUrl: (d.ollamaBaseUrl || 'http://localhost:11434').trim(),
                ollamaModel: (d.ollamaModel || 'llama3.1:8b').trim(),
                ollamaEnabled: d.aiProvider === 'ollama',
                limits: {
                    maxAiRepliesPerContactPerHour: Number(d.maxAiRepliesPerContactPerHour) || 8,
                    maxDailyOutboundMessages: Number(d.maxDailyOutboundMessages) || 250,
                    dedupeWindowSeconds: Number(d.dedupeWindowSeconds) || 15
                }
            });
            refreshDomInPlace();
            toast('✅ Motor IA y límites de seguridad actualizados.');
        },

        async saveMetaCredentialsForm(e) {
            e.preventDefault();
            const fd = new FormData(e.target);
            const d = Object.fromEntries(fd.entries());
            try {
                await window.WhatsAppBots.saveMetaCredentialsServerSide({
                    phoneNumberId: d.phoneNumberId,
                    wabaId: d.wabaId,
                    verifyToken: d.verifyToken,
                    accessToken: d.accessToken,
                    appSecret: d.appSecret
                });
                e.target.reset();
                refreshDomInPlace();
                toast('🔐 Configuración de Meta WhatsApp Cloud API guardada de forma segura en servidor.');
            } catch (err) {
                toast('Error guardando credenciales en servidor: ' + (err?.message || err), 'error');
            }
        }
    };
})();
