/**
 * admin-roles-permissions.js
 * Panel PRO de Gestión de Roles, Módulos Independientes por Persona/Jugador
 * y Modo Simulación ("Ver como rol o persona").
 * Exclusivo para Super Admin.
 */
(function () {
    'use strict';

    window.AdminViews = window.AdminViews || {};

    const state = {
        activeTab: 'people', // 'people' (principal) | 'roles'
        selectedRole: 'organizer',
        selectedModuleFilter: 'all', // 'all' o group.id
        collapsedModules: {}, // { [groupId]: true/false }
        mobilePeopleDrawerOpen: false,
        draftMatrix: null,
        dirtyRoles: false,
        players: [],
        playersLoaded: false,
        searchQuery: '',
        peopleFilter: 'staff_or_custom', // 'staff_or_custom' | 'captains' | 'custom_only' | 'players' | 'all'
        selectedPlayerId: null,
        draftPlayerRole: 'player',
        draftPlayerMode: 'custom', // 'custom' (solo módulos elegidos) | 'role' (hereda del rol)
        draftAllowed: [],
        draftGrant: [],
        draftRevoke: [],
        dirtyPlayer: false
    };

    function esc(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showToast(msg, type = 'success') {
        if (window.PremiumModal && typeof window.PremiumModal.alert === 'function' && type === 'error') {
            window.PremiumModal.alert({ title: 'Error', message: msg, type: 'error' });
            return;
        }
        const existing = document.getElementById('rbac-toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.id = 'rbac-toast';
        const bg = type === 'error' ? '#dc2626' : (type === 'info' ? '#0284c7' : '#0f172a');
        const border = type === 'error' ? '#f87171' : '#ccff00';
        toast.style.cssText = `
            position:fixed; top:20px; right:20px; z-index:999999;
            background:${bg}; color:#ffffff !important; border:2px solid ${border};
            padding:12px 18px; border-radius:12px; font-weight:800; font-size:0.85rem;
            box-shadow:0 14px 30px rgba(15,23,42,0.35); display:flex; align-items:center; gap:10px;
            font-family:Inter, sans-serif; max-width:90vw;
        `;
        toast.innerHTML = `<i class="fas ${type === 'error' ? 'fa-circle-exclamation' : 'fa-check-circle'}" style="color:${type === 'error' ? '#fecaca' : '#ccff00'};"></i><span>${esc(msg)}</span>`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3200);
    }

    function cloneMatrix(m) {
        const out = {};
        Object.keys(m || {}).forEach(k => {
            out[k] = Array.isArray(m[k]) ? [...m[k]] : [];
        });
        return out;
    }

    async function loadPlayersList(force = false) {
        if (state.playersLoaded && !force && state.players.length > 0) return state.players;
        try {
            if (Array.isArray(window.allUsersCache) && window.allUsersCache.length > 0 && !force) {
                state.players = [...window.allUsersCache];
            } else if (window.FirebaseDB && window.FirebaseDB.players && typeof window.FirebaseDB.players.getAll === 'function') {
                state.players = await window.FirebaseDB.players.getAll();
            } else if (window.db) {
                const snap = await window.db.collection('players').get();
                state.players = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            }
            state.players = (state.players || []).filter(p => !p.isSessionAdmin && !(p.name || '').startsWith('[Session]'));
            state.players.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es'));
            state.playersLoaded = true;
        } catch (err) {
            console.error('Error cargando jugadores para RBAC:', err);
            state.players = [];
        }
        return state.players;
    }

    function hasCustomOverrides(p) {
        const ov = window.AdminPermissions.getUserOverrides(p);
        return ov.mode === 'custom' || ov.grant.length > 0 || ov.revoke.length > 0;
    }

    function selectPlayer(playerId, shouldRender = true) {
        const p = state.players.find(u => u.id === playerId);
        if (!p) return;
        state.selectedPlayerId = p.id;
        state.draftPlayerRole = window.AdminPermissions.normalizeRole(p.role);
        const ov = window.AdminPermissions.getUserOverrides(p);
        state.draftPlayerMode = ov.mode;
        state.draftAllowed = ov.mode === 'custom'
            ? [...ov.allowed]
            : window.AdminPermissions.getEffectivePermissions(p).filter(k => k !== 'roles_permissions');
        state.draftGrant = [...ov.grant];
        state.draftRevoke = [...ov.revoke];
        state.dirtyPlayer = false;
        state.mobilePeopleDrawerOpen = false;
        if (shouldRender) renderView();
    }

    function injectStylesOnce() {
        const prev = document.getElementById('rbac-pro-styles');
        if (prev) prev.remove();
        const style = document.createElement('style');
        style.id = 'rbac-pro-styles';
        style.textContent = `
            .roles-rbac-root {
                display: flex;
                flex-direction: column;
                gap: 1.15rem;
                padding-bottom: 5.5rem;
            }
            .rbac-hero {
                background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%) !important;
                border-radius: 18px;
                padding: 1.25rem 1.5rem;
                border: 1px solid #334155;
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 1rem;
                box-shadow: 0 10px 26px rgba(15, 23, 42, 0.14);
            }
            .rbac-hero, .rbac-hero * { color: #ffffff !important; }
            .rbac-hero-badge {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: rgba(204, 255, 0, 0.16);
                border: 1px solid rgba(204, 255, 0, 0.45);
                color: #ccff00 !important;
                padding: 3px 10px;
                border-radius: 999px;
                font-size: 0.68rem;
                font-weight: 900;
                letter-spacing: 0.8px;
                margin-bottom: 5px;
            }
            .rbac-hero-badge i { color: #ccff00 !important; }
            .rbac-tabs {
                display: flex;
                gap: 6px;
                flex-wrap: wrap;
                background: #e2e8f0;
                padding: 5px;
                border-radius: 14px;
                width: fit-content;
            }
            .rbac-tab-btn {
                border: none;
                background: transparent;
                padding: 9px 16px;
                border-radius: 10px;
                font-weight: 800;
                font-size: 0.83rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                color: #475569 !important;
                transition: all 0.15s ease;
            }
            .rbac-tab-btn.active {
                background: #0f172a;
                color: #ccff00 !important;
                box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2);
            }
            .rbac-tab-btn.active * { color: #ccff00 !important; }

            /* Layout principal Personas */
            .rbac-people-layout {
                display: grid;
                grid-template-columns: 330px minmax(0, 1fr);
                gap: 1.25rem;
                align-items: start;
            }
            .rbac-people-panel {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 18px;
                padding: 1rem;
                display: flex;
                flex-direction: column;
                gap: 10px;
                position: sticky;
                top: 16px;
                box-shadow: 0 6px 20px rgba(15, 23, 42, 0.04);
            }
            .rbac-mobile-people-toggle {
                display: none;
            }
            @media (max-width: 1024px) {
                .rbac-people-layout { grid-template-columns: 1fr; gap: 0.9rem; }
                .rbac-people-panel { position: static; padding: 0.85rem; }
                .rbac-mobile-people-toggle {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    width: 100%;
                    background: #0f172a;
                    color: #ffffff !important;
                    border: none;
                    border-radius: 14px;
                    padding: 12px 14px;
                    font-weight: 800;
                    font-size: 0.84rem;
                    cursor: pointer;
                    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);
                }
                .rbac-mobile-people-toggle * { color: #ffffff !important; }
                .rbac-people-panel.mobile-collapsed { display: none; }
                .rbac-people-list { max-height: 360px; }
            }

            /* Buscador limpio sin solapar icono */
            .rbac-search-box {
                display: flex;
                align-items: center;
                gap: 9px;
                background: #f8fafc;
                border: 1.5px solid #cbd5e1;
                border-radius: 12px;
                padding: 0 12px;
                transition: border-color 0.15s ease, background 0.15s ease;
            }
            .rbac-search-box:focus-within {
                border-color: #0f172a;
                background: #ffffff;
            }
            .rbac-search-box input {
                border: none !important;
                background: transparent !important;
                outline: none !important;
                width: 100%;
                padding: 10px 0 !important;
                font-size: 0.84rem !important;
                font-weight: 600 !important;
                color: #0f172a !important;
                box-shadow: none !important;
            }

            .rbac-people-list {
                max-height: 640px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 7px;
                padding-right: 4px;
            }
            .rbac-person-card {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 13px;
                padding: 10px 12px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                transition: all 0.14s ease;
            }
            .rbac-person-card:hover {
                border-color: #94a3b8;
                background: #f8fafc;
            }
            .rbac-person-card.active {
                border-color: #0f172a;
                background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%);
                box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
            }

            /* Barra rápida de módulos (PC wrap + Móvil swipe horizontal) */
            .rbac-module-nav {
                display: flex;
                flex-wrap: wrap;
                gap: 7px;
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 16px;
                padding: 10px 12px;
                box-shadow: 0 4px 14px rgba(15, 23, 42, 0.03);
            }
            .rbac-module-chip {
                border: 1.5px solid #e2e8f0;
                background: #f8fafc;
                border-radius: 11px;
                padding: 7px 12px;
                font-size: 0.77rem;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
                color: #334155 !important;
                transition: all 0.15s ease;
                white-space: nowrap;
                flex-shrink: 0;
            }
            .rbac-module-chip:hover {
                border-color: #94a3b8;
                background: #ffffff;
                transform: translateY(-1px);
            }
            .rbac-module-chip.active {
                background: #0f172a;
                border-color: #0f172a;
                color: #ccff00 !important;
                box-shadow: 0 4px 12px rgba(15, 23, 42, 0.18);
            }
            .rbac-module-chip.active * { color: #ccff00 !important; }
            .rbac-chip-count {
                font-size: 0.68rem;
                font-weight: 900;
                padding: 2px 7px;
                border-radius: 999px;
                background: #e2e8f0;
                color: #334155 !important;
            }
            .rbac-module-chip.has-enabled .rbac-chip-count {
                background: #dcfce7;
                color: #15803d !important;
            }
            .rbac-module-chip.active .rbac-chip-count {
                background: rgba(204, 255, 0, 0.22);
                color: #ccff00 !important;
            }

            /* Grid de Módulos TOP */
            .rbac-modules-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 1.1rem;
            }
            .rbac-modules-grid.single-focus {
                grid-template-columns: 1fr;
            }
            @media (max-width: 1220px) {
                .rbac-modules-grid { grid-template-columns: 1fr; }
            }
            .rbac-module-card {
                background: #ffffff;
                border: 1.5px solid #e2e8f0;
                border-radius: 20px;
                overflow: hidden;
                box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
                display: flex;
                flex-direction: column;
                transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease;
            }
            .rbac-module-card:hover {
                box-shadow: 0 10px 26px rgba(15, 23, 42, 0.08);
            }
            .rbac-module-card.module-has-active {
                border-color: #cbd5e1;
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.07);
            }
            .rbac-module-card.module-empty {
                opacity: 0.84;
            }
            .rbac-module-card.module-empty:hover {
                opacity: 1;
            }
            .rbac-module-header {
                padding: 14px 16px;
                border-bottom: 1px solid #e2e8f0;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                user-select: none;
            }
            .rbac-module-title-zone {
                display: flex;
                align-items: center;
                gap: 11px;
                min-width: 0;
                flex: 1;
                cursor: pointer;
            }
            .rbac-module-icon-badge {
                width: 42px;
                height: 42px;
                border-radius: 13px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.08rem;
                flex-shrink: 0;
                box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.06);
            }
            .rbac-progress-track {
                height: 5px;
                width: 100%;
                background: #f1f5f9;
            }
            .rbac-progress-fill {
                height: 100%;
                transition: width 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                border-radius: 0 4px 4px 0;
            }
            .rbac-module-body {
                padding: 8px;
                display: flex;
                flex-direction: column;
                gap: 6px;
                background: #ffffff;
            }
            .rbac-module-body.collapsed {
                display: none;
            }
            .rbac-perm-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 11px 12px;
                border-radius: 13px;
                border: 1.5px solid #f1f5f9;
                background: #f8fafc;
                transition: all 0.14s ease;
                cursor: pointer;
            }
            .rbac-perm-row:hover {
                border-color: #cbd5e1;
                background: #ffffff;
            }
            .rbac-perm-row.is-on {
                background: #f0fdf4;
                border-color: #bbf7d0;
            }
            .rbac-perm-row.is-on:hover {
                border-color: #86efac;
            }
            .rbac-perm-icon-mini {
                width: 30px;
                height: 30px;
                border-radius: 9px;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                font-size: 0.82rem;
            }

            /* Switch táctil grande y ergonómico */
            .rbac-switch {
                position: relative;
                width: 48px;
                height: 28px;
                flex-shrink: 0;
                display: inline-block;
            }
            .rbac-switch input { opacity: 0; width: 0; height: 0; }
            .rbac-slider {
                position: absolute;
                inset: 0;
                cursor: pointer;
                background: #cbd5e1;
                border-radius: 999px;
                transition: 0.2s;
            }
            .rbac-slider:before {
                content: "";
                position: absolute;
                height: 22px;
                width: 22px;
                left: 3px;
                bottom: 3px;
                background: #ffffff;
                border-radius: 50%;
                transition: 0.2s;
                box-shadow: 0 2px 6px rgba(0,0,0,0.22);
            }
            .rbac-switch input:checked + .rbac-slider { background: #10b981; }
            .rbac-switch input:checked + .rbac-slider:before { transform: translateX(20px); }
            .rbac-switch input:disabled + .rbac-slider { opacity: 0.55; cursor: not-allowed; }

            /* Presets rápidos */
            .rbac-presets-bar {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px;
                padding: 10px 12px;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 13px;
            }
            .rbac-preset-btn {
                border: 1px solid #cbd5e1;
                background: #ffffff;
                border-radius: 9px;
                padding: 6px 11px;
                font-size: 0.74rem;
                font-weight: 800;
                cursor: pointer;
                color: #0f172a !important;
                display: inline-flex;
                align-items: center;
                gap: 5px;
                white-space: nowrap;
                flex-shrink: 0;
                transition: all 0.14s ease;
            }
            .rbac-preset-btn:hover {
                border-color: #0f172a;
                background: #f0fdf4;
            }

            /* Responsive Móvil TOP (<= 768px) */
            @media (max-width: 768px) {
                .roles-rbac-root { gap: 0.85rem; padding-bottom: 6.5rem; }
                .rbac-hero { padding: 1rem 1.1rem; border-radius: 16px; }
                .rbac-hero h2 { font-size: 1.12rem !important; }
                .rbac-tabs { width: 100%; }
                .rbac-tab-btn { flex: 1; justify-content: center; padding: 9px 10px; font-size: 0.78rem; }
                .rbac-module-nav {
                    flex-wrap: nowrap;
                    overflow-x: auto;
                    -webkit-overflow-scrolling: touch;
                    scroll-snap-type: x mandatory;
                    padding: 8px 10px;
                    gap: 6px;
                    scrollbar-width: none;
                }
                .rbac-module-nav::-webkit-scrollbar { display: none; }
                .rbac-module-chip { scroll-snap-align: start; padding: 8px 12px; font-size: 0.76rem; }
                .rbac-presets-bar {
                    flex-wrap: nowrap;
                    overflow-x: auto;
                    -webkit-overflow-scrolling: touch;
                    scrollbar-width: none;
                }
                .rbac-presets-bar::-webkit-scrollbar { display: none; }
                .rbac-module-card { border-radius: 16px; }
                .rbac-module-header { padding: 12px 13px; }
                .rbac-module-icon-badge { width: 38px; height: 38px; border-radius: 11px; }
                .rbac-perm-row { padding: 10px; gap: 10px; }
                .rbac-sticky-save {
                    left: 12px;
                    right: 12px;
                    bottom: 12px;
                    transform: none;
                    width: auto;
                    max-width: none;
                    justify-content: space-between;
                    padding: 10px 14px;
                }
            }

            .rbac-pill-on {
                font-size: 0.64rem;
                font-weight: 900;
                padding: 2px 7px;
                border-radius: 999px;
                background: #dcfce7;
                color: #15803d !important;
                border: 1px solid #86efac;
            }
            .rbac-pill-off {
                font-size: 0.64rem;
                font-weight: 800;
                padding: 2px 7px;
                border-radius: 999px;
                background: #f1f5f9;
                color: #64748b !important;
                border: 1px solid #e2e8f0;
            }
            .rbac-pill-revoke {
                font-size: 0.64rem;
                font-weight: 900;
                padding: 2px 7px;
                border-radius: 999px;
                background: #fee2e2;
                color: #b91c1c !important;
                border: 1px solid #fca5a5;
            }
            .rbac-pill-role {
                font-size: 0.64rem;
                font-weight: 800;
                padding: 2px 7px;
                border-radius: 999px;
                background: #e0f2fe;
                color: #0369a1 !important;
                border: 1px solid #bae6fd;
            }

            .rbac-role-pills {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
                gap: 10px;
            }
            .rbac-role-pill {
                background: #ffffff;
                border: 2px solid #e2e8f0;
                border-radius: 14px;
                padding: 12px 14px;
                text-align: left;
                cursor: pointer;
                transition: all 0.15s ease;
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .rbac-role-pill:hover { border-color: #94a3b8; }
            .rbac-role-pill.active {
                border-color: #0f172a;
                background: #f8fafc;
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08);
            }

            .rbac-btn-dark {
                background: #0f172a;
                color: #ccff00 !important;
                border: none;
                border-radius: 11px;
                padding: 10px 16px;
                font-weight: 900;
                font-size: 0.82rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                transition: transform 0.12s ease, opacity 0.12s ease;
            }
            .rbac-btn-dark * { color: #ccff00 !important; }
            .rbac-btn-dark:hover { transform: translateY(-1px); opacity: 0.94; }
            .rbac-btn-ghost {
                background: #ffffff;
                color: #0f172a !important;
                border: 1.5px solid #cbd5e1;
                border-radius: 10px;
                padding: 8px 13px;
                font-weight: 800;
                font-size: 0.78rem;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .rbac-btn-ghost:hover { background: #f8fafc; border-color: #94a3b8; }

            /* Barra flotante de guardado */
            .rbac-sticky-save {
                position: fixed;
                bottom: 18px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 99990;
                background: #0f172a;
                color: #ffffff !important;
                border: 2px solid #ccff00;
                border-radius: 16px;
                padding: 11px 18px;
                display: flex;
                align-items: center;
                gap: 14px;
                box-shadow: 0 18px 40px rgba(15, 23, 42, 0.45);
                max-width: calc(100vw - 32px);
                flex-wrap: wrap;
            }
            .rbac-sticky-save * { color: #ffffff !important; }
        `;
        document.head.appendChild(style);
    }

    function renderModuleFilterBar(groups, activeSet) {
        const visibleGroups = groups.filter(g => g.items.some(i => !i.superAdminOnly));
        return `
            <div class="rbac-module-nav">
                <button type="button" class="rbac-module-chip ${state.selectedModuleFilter === 'all' ? 'active' : ''}"
                    onclick="window.AdminRBAC.setModuleFilter('all')">
                    <i class="fas fa-th-large"></i>
                    <span>Todos los módulos</span>
                    <span class="rbac-chip-count">${visibleGroups.length}</span>
                </button>
                ${visibleGroups.map(g => {
                    const items = g.items.filter(i => !i.superAdminOnly);
                    const onCount = items.filter(i => activeSet.has(i.key)).length;
                    const isSelected = state.selectedModuleFilter === g.id;
                    return `
                        <button type="button"
                            class="rbac-module-chip ${isSelected ? 'active' : ''} ${onCount > 0 ? 'has-enabled' : ''}"
                            onclick="window.AdminRBAC.setModuleFilter('${g.id}')">
                            <i class="${g.icon}" style="${isSelected ? '' : `color:${g.color} !important;`}"></i>
                            <span>${esc(g.shortLabel || g.label)}</span>
                            <span class="rbac-chip-count">${onCount}/${items.length}</span>
                        </button>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderModuleCards({ groups, activeSet, mode, roleDef, baseRolePerms, grantSet, revokeSet, readOnly = false, target = 'player' }) {
        const visibleGroups = groups
            .filter(g => g.items.some(i => !i.superAdminOnly))
            .filter(g => state.selectedModuleFilter === 'all' || state.selectedModuleFilter === g.id);

        const singleClass = visibleGroups.length === 1 ? 'single-focus' : '';

        return `
            <div class="rbac-modules-grid ${singleClass}">
                ${visibleGroups.map(group => {
                    const items = group.items.filter(it => !it.superAdminOnly);
                    const onCount = items.filter(it => activeSet.has(it.key)).length;
                    const allOn = items.length > 0 && onCount === items.length;
                    const pct = items.length ? Math.round((onCount / items.length) * 100) : 0;

                    const masterHandler = target === 'role'
                        ? `window.AdminRBAC.toggleGroupForRole('${group.id}', this.checked)`
                        : `window.AdminRBAC.toggleGroupForPlayer('${group.id}', this.checked)`;

                    const isCollapsed = Boolean(state.collapsedModules[group.id]) && state.selectedModuleFilter === 'all';

                    return `
                        <div class="rbac-module-card ${onCount > 0 ? 'module-has-active' : 'module-empty'}" style="border-top: 4px solid ${group.color};">
                            <div class="rbac-module-header" style="background: linear-gradient(135deg, ${group.color}12 0%, #ffffff 70%);">
                                <div class="rbac-module-title-zone" onclick="window.AdminRBAC.toggleModuleCollapse('${group.id}')" title="Pulsa para contraer o expandir">
                                    <span class="rbac-module-icon-badge" style="background:${group.color}1f; color:${group.color} !important;">
                                        <i class="${group.icon}" style="color:${group.color} !important;"></i>
                                    </span>
                                    <div style="min-width:0; flex:1;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <span style="font-weight:900; font-size:0.92rem; color:#0f172a !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(group.label)}</span>
                                            <i class="fas fa-chevron-${isCollapsed ? 'down' : 'up'}" style="font-size:0.68rem; color:#94a3b8 !important;"></i>
                                        </div>
                                        <div style="font-size:0.73rem; font-weight:800; color:${onCount > 0 ? '#15803d' : '#64748b'} !important; margin-top:2px;">
                                            ${onCount} / ${items.length} ${items.length === 1 ? 'sección activa' : 'secciones activas'}
                                        </div>
                                    </div>
                                </div>
                                ${!readOnly ? `
                                    <div style="display:flex; align-items:center; gap:7px; flex-shrink:0;" title="Activar o desactivar todo este módulo">
                                        <span style="font-size:0.65rem; font-weight:900; color:#64748b !important; text-transform:uppercase;">Todo</span>
                                        <label class="rbac-switch">
                                            <input type="checkbox" ${allOn ? 'checked' : ''} onchange="${masterHandler}">
                                            <span class="rbac-slider"></span>
                                        </label>
                                    </div>
                                ` : `
                                    <span class="rbac-pill-on">100% ACTIVO</span>
                                `}
                            </div>
                            <div class="rbac-progress-track">
                                <div class="rbac-progress-fill" style="width:${pct}%; background:${group.color};"></div>
                            </div>
                            <div class="rbac-module-body ${isCollapsed ? 'collapsed' : ''}">
                                ${items.map(item => {
                                    const isOn = activeSet.has(item.key);
                                    let pill = isOn
                                        ? '<span class="rbac-pill-on">ACTIVO</span>'
                                        : '<span class="rbac-pill-off">OCULTO</span>';

                                    if (!readOnly && target === 'player' && mode === 'role') {
                                        const inRole = baseRolePerms && baseRolePerms.has(item.key);
                                        const isGranted = grantSet && grantSet.has(item.key);
                                        const isRevoked = revokeSet && revokeSet.has(item.key);
                                        if (isGranted && !inRole) pill = '<span class="rbac-pill-on">+ EXTRA</span>';
                                        else if (isRevoked && inRole) pill = '<span class="rbac-pill-revoke">− REVOCADO</span>';
                                        else if (inRole) pill = `<span class="rbac-pill-role">ROL (${esc(roleDef.label)})</span>`;
                                    }

                                    const itemHandler = target === 'role'
                                        ? `window.AdminRBAC.toggleRolePerm('${item.key}', this.checked)`
                                        : `window.AdminRBAC.togglePlayerPerm('${item.key}', this.checked)`;

                                    return `
                                        <label class="rbac-perm-row ${isOn ? 'is-on' : ''}">
                                            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                                                <span class="rbac-perm-icon-mini" style="background:${isOn ? `${group.color}1c` : '#e2e8f0'}; color:${isOn ? group.color : '#64748b'} !important;">
                                                    <i class="${item.icon}" style="color:${isOn ? group.color : '#64748b'} !important;"></i>
                                                </span>
                                                <div style="min-width:0;">
                                                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                                        <span style="font-weight:800; font-size:0.83rem; color:#0f172a !important;">${esc(item.label)}</span>
                                                        ${pill}
                                                    </div>
                                                    <div style="font-size:0.72rem; color:#64748b !important; margin-top:2px; line-height:1.3;">${esc(item.desc)}</div>
                                                </div>
                                            </div>
                                            <span class="rbac-switch">
                                                <input type="checkbox" ${isOn ? 'checked' : ''} ${readOnly ? 'disabled' : ''} onchange="${itemHandler}">
                                                <span class="rbac-slider"></span>
                                            </span>
                                        </label>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderRolesTab() {
        const permSvc = window.AdminPermissions;
        const groups = window.ADMIN_PERMISSION_GROUPS || [];
        const editableRoles = window.ADMIN_EDITABLE_ROLES || [];
        const currentRole = state.selectedRole;
        const roleDef = permSvc.getRoleDefinition(currentRole);
        const currentPerms = new Set((state.draftMatrix && state.draftMatrix[currentRole]) || []);
        const totalSections = (window.ADMIN_ALL_PERMISSIONS || []).filter(k => k !== 'roles_permissions').length;

        return `
            <div style="display:flex; flex-direction:column; gap:1rem;">
                <div class="rbac-role-pills">
                    ${editableRoles.map(roleId => {
                        const def = permSvc.getRoleDefinition(roleId);
                        const count = ((state.draftMatrix && state.draftMatrix[roleId]) || []).length;
                        const active = roleId === currentRole;
                        return `
                            <button type="button" class="rbac-role-pill ${active ? 'active' : ''}" onclick="window.AdminRBAC.selectRole('${roleId}')">
                                <div style="display:flex; align-items:center; justify-content:space-between; width:100%;">
                                    <span style="font-size:1.15rem;">${def.icon}</span>
                                    <span style="font-size:0.7rem; font-weight:900; padding:2px 8px; border-radius:999px; background:${def.bg}; color:${def.color} !important; border:1px solid ${def.border};">
                                        ${count}/${totalSections}
                                    </span>
                                </div>
                                <div style="font-weight:900; font-size:0.9rem; color:#0f172a !important; margin-top:4px;">${esc(def.label)}</div>
                                <div style="font-size:0.72rem; color:#64748b !important; line-height:1.3;">${esc(def.description)}</div>
                            </button>
                        `;
                    }).join('')}
                </div>

                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; padding:1rem 1.25rem; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:1rem;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:1.25rem;">${roleDef.icon}</span>
                            <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#0f172a !important;">Plantilla base de ${esc(roleDef.label)}</h3>
                        </div>
                        <div style="font-size:0.79rem; color:#64748b !important; margin-top:2px;">
                            Módulos por defecto para usuarios con rol <strong>${esc(roleDef.label)}</strong> (si no tienen modo "Solo módulos que yo elija").
                        </div>
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        <button type="button" class="rbac-btn-ghost" onclick="window.AdminRBAC.simulateRole('${currentRole}')">
                            <i class="fas fa-eye" style="color:#0284c7;"></i> Simular rol
                        </button>
                        <button type="button" class="rbac-btn-ghost" onclick="window.AdminRBAC.resetRoleDefaults('${currentRole}')">
                            <i class="fas fa-rotate-left"></i> Restaurar
                        </button>
                        <button type="button" class="rbac-btn-dark" onclick="window.AdminRBAC.saveRoleMatrix()">
                            <i class="fas fa-floppy-disk"></i> GUARDAR PLANTILLA
                        </button>
                    </div>
                </div>

                ${renderModuleFilterBar(groups, currentPerms)}
                ${renderModuleCards({ groups, activeSet: currentPerms, target: 'role' })}
            </div>
        `;
    }

    function renderPeopleTab() {
        const permSvc = window.AdminPermissions;
        const groups = window.ADMIN_PERMISSION_GROUPS || [];
        const q = (state.searchQuery || '').toLowerCase().trim();

        const counts = {
            staff_or_custom: state.players.filter(p => permSvc.canAccessAdmin(p) || hasCustomOverrides(p)).length,
            captains: state.players.filter(p => permSvc.normalizeRole(p.role) === 'captain').length,
            custom_only: state.players.filter(p => hasCustomOverrides(p)).length,
            players: state.players.filter(p => ['player', 'player_somospadel'].includes(permSvc.normalizeRole(p.role))).length,
            all: state.players.length
        };

        const filteredPlayers = state.players.filter(p => {
            const normRole = permSvc.normalizeRole(p.role);
            const custom = hasCustomOverrides(p);
            const hasAccess = permSvc.canAccessAdmin(p);

            if (state.peopleFilter === 'staff_or_custom' && !hasAccess && !custom) return false;
            if (state.peopleFilter === 'captains' && normRole !== 'captain') return false;
            if (state.peopleFilter === 'custom_only' && !custom) return false;
            if (state.peopleFilter === 'players' && (normRole !== 'player' && normRole !== 'player_somospadel')) return false;

            if (q) {
                const hay = `${p.name || ''} ${p.phone || ''} ${p.role || ''} ${normRole}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const selectedPlayer = state.players.find(p => p.id === state.selectedPlayerId) || null;

        let editorHtml = `
            <div style="background:#ffffff; border:1.5px dashed #cbd5e1; border-radius:18px; padding:3rem 2rem; text-align:center;">
                <div style="width:60px; height:60px; margin:0 auto 1rem; border-radius:16px; background:#f1f5f9; display:flex; align-items:center; justify-content:center; font-size:1.5rem; color:#64748b !important;">
                    <i class="fas fa-user-check"></i>
                </div>
                <h3 style="margin:0 0 6px; font-weight:900; color:#0f172a !important;">Elige una persona de la lista</h3>
                <p style="margin:0; font-size:0.85rem; color:#64748b !important;">
                    Selecciona a cualquier administrador, capitán, organizador o jugador para decidir exactamente qué módulos puede ver.
                </p>
            </div>
        `;

        if (selectedPlayer) {
            const draftRole = state.draftPlayerRole;
            const roleDef = permSvc.getRoleDefinition(draftRole);
            const isSuper = draftRole === 'super_admin';
            const isCustomMode = state.draftPlayerMode === 'custom';
            const baseRolePerms = new Set(permSvc.getRolePermissions(draftRole));
            const allowedSet = new Set(state.draftAllowed);
            const grantSet = new Set(state.draftGrant);
            const revokeSet = new Set(state.draftRevoke);

            const activeSet = isSuper
                ? new Set(window.ADMIN_ALL_PERMISSIONS || [])
                : (isCustomMode
                    ? allowedSet
                    : new Set(Array.from(new Set([...baseRolePerms, ...grantSet])).filter(k => !revokeSet.has(k))));

            const totalNonSuper = (window.ADMIN_ALL_PERMISSIONS || []).filter(k => k !== 'roles_permissions').length;
            const allRoleOptions = ['player', 'player_somospadel', 'staff_arbitro', 'captain', 'marketing_tienda', 'organizer', 'admin', 'super_admin'];

            editorHtml = `
                <div style="display:flex; flex-direction:column; gap:1rem;">
                    <!-- Cabecera persona -->
                    <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:16px; padding:1.15rem 1.35rem; display:flex; flex-direction:column; gap:0.95rem; box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:1rem;">
                            <div style="display:flex; align-items:center; gap:12px;">
                                <div style="width:48px; height:48px; border-radius:14px; background:#0f172a; color:#ccff00 !important; font-weight:900; font-size:1.2rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                                    ${esc((selectedPlayer.name || '?').charAt(0).toUpperCase())}
                                </div>
                                <div>
                                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                        <h3 style="margin:0; font-size:1.1rem; font-weight:900; color:#0f172a !important;">${esc(selectedPlayer.name || 'Sin nombre')}</h3>
                                        <span style="font-size:0.7rem; font-weight:900; padding:2px 9px; border-radius:999px; background:${roleDef.bg}; color:${roleDef.color} !important; border:1px solid ${roleDef.border};">
                                            ${roleDef.icon} ${esc(roleDef.label)}
                                        </span>
                                    </div>
                                    <div style="font-size:0.8rem; color:#475569 !important; margin-top:2px;">
                                        📱 ${esc(selectedPlayer.phone || 'Sin teléfono')} · <strong>${activeSet.size}</strong> de ${isSuper ? activeSet.size : totalNonSuper} secciones activas
                                    </div>
                                </div>
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:8px;">
                                ${!isSuper ? `
                                    <button type="button" class="rbac-btn-ghost" onclick="window.AdminRBAC.simulateSelectedPlayer()">
                                        <i class="fas fa-eye" style="color:#0284c7;"></i> Probar vista
                                    </button>
                                ` : ''}
                                <button type="button" class="rbac-btn-dark" onclick="window.AdminRBAC.saveSelectedPlayer()">
                                    <i class="fas fa-floppy-disk"></i> GUARDAR CAMBIOS
                                </button>
                            </div>
                        </div>

                        <!-- Selector de Rol y Modo -->
                        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap:12px; padding-top:10px; border-top:1px solid #f1f5f9;">
                            <div>
                                <label style="display:block; font-size:0.7rem; font-weight:900; color:#475569 !important; margin-bottom:5px; text-transform:uppercase;">Rol de Sistema</label>
                                <select onchange="window.AdminRBAC.changePlayerRole(this.value)" style="width:100%; padding:9px 12px; border:1.5px solid #cbd5e1; border-radius:10px; font-weight:700; font-size:0.84rem; background:#ffffff;">
                                    ${allRoleOptions.map(rId => {
                                        const def = permSvc.getRoleDefinition(rId);
                                        return `<option value="${rId}" ${rId === draftRole ? 'selected' : ''}>${def.icon} ${esc(def.label)}</option>`;
                                    }).join('')}
                                </select>
                            </div>

                            ${!isSuper ? `
                                <div>
                                    <label style="display:block; font-size:0.7rem; font-weight:900; color:#475569 !important; margin-bottom:5px; text-transform:uppercase;">Control de Módulos</label>
                                    <div style="display:flex; gap:5px; background:#f1f5f9; padding:4px; border-radius:11px; border:1px solid #cbd5e1;">
                                        <button type="button" onclick="window.AdminRBAC.setPlayerMode('custom')"
                                            style="flex:1; border:none; border-radius:8px; padding:7px 10px; font-size:0.75rem; font-weight:900; cursor:pointer; background:${isCustomMode ? '#0f172a' : 'transparent'}; color:${isCustomMode ? '#ccff00' : '#475569'} !important;">
                                            🔒 Solo módulos que elija
                                        </button>
                                        <button type="button" onclick="window.AdminRBAC.setPlayerMode('role')"
                                            style="flex:1; border:none; border-radius:8px; padding:7px 10px; font-size:0.75rem; font-weight:900; cursor:pointer; background:${!isCustomMode ? '#0f172a' : 'transparent'}; color:${!isCustomMode ? '#ccff00' : '#475569'} !important;">
                                            📋 Heredar del rol
                                        </button>
                                    </div>
                                </div>
                            ` : ''}
                        </div>

                        <!-- Barra de paquetes rápidos en modo A Medida -->
                        ${!isSuper && isCustomMode ? `
                            <div class="rbac-presets-bar">
                                <span style="font-size:0.72rem; font-weight:900; color:#475569 !important; margin-right:4px;">⚡ ACCESO RÁPIDO:</span>
                                <button type="button" class="rbac-preset-btn" onclick="window.AdminRBAC.applyPreset('americanas')">🏆 + Americanas</button>
                                <button type="button" class="rbac-preset-btn" onclick="window.AdminRBAC.applyPreset('entrenos')">🎓 + Entrenos</button>
                                <button type="button" class="rbac-preset-btn" onclick="window.AdminRBAC.applyPreset('open_matches')">🎾 + Partidas</button>
                                <button type="button" class="rbac-preset-btn" onclick="window.AdminRBAC.applyPreset('players')">👥 + Jugadores</button>
                                <button type="button" class="rbac-preset-btn" onclick="window.AdminRBAC.applyPreset('marketing_shop')">🛍️ + Tienda & Mkt</button>
                                <button type="button" class="rbac-preset-btn" onclick="window.AdminRBAC.copyRoleToCustom()">📋 Copiar su rol</button>
                                <button type="button" class="rbac-preset-btn" style="color:#dc2626 !important; border-color:#fecaca;" onclick="window.AdminRBAC.clearAllCustomPerms()">🚫 Limpiar (0)</button>
                            </div>
                        ` : ''}
                    </div>

                    ${isSuper ? `
                        <div style="background:#fef3c7; border:1.5px solid #f59e0b; border-radius:14px; padding:1rem 1.25rem; font-size:0.85rem; font-weight:700; color:#92400e !important;">
                            👑 <strong>Super Admin</strong> tiene acceso total garantizado a los 9 módulos, además de acceso exclusivo a <strong>Roles & Permisos</strong> y <strong>Modo Simulación</strong>. Para restringir a esta persona, cambia primero su Rol de Sistema arriba.
                        </div>
                    ` : ''}

                    <!-- Filtro rápido de los 9 Módulos -->
                    ${renderModuleFilterBar(groups, activeSet)}

                    <!-- Tarjetas de Módulos bien separadas -->
                    ${renderModuleCards({
                        groups,
                        activeSet,
                        mode: state.draftPlayerMode,
                        roleDef,
                        baseRolePerms,
                        grantSet,
                        revokeSet,
                        readOnly: isSuper,
                        target: 'player'
                    })}
                </div>
            `;
        }

        const mobileDrawerCollapsed = Boolean(selectedPlayer && !state.mobilePeopleDrawerOpen);

        return `
            <div class="rbac-people-layout">
                <!-- Botón selector rápido en móvil -->
                <button type="button" class="rbac-mobile-people-toggle" onclick="window.AdminRBAC.toggleMobilePeopleDrawer()">
                    <span style="display:flex; align-items:center; gap:9px; min-width:0;">
                        <i class="fas fa-users" style="color:#ccff00 !important;"></i>
                        <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${selectedPlayer ? `Persona: ${esc(selectedPlayer.name || 'Sin nombre')}` : 'Elegir persona...'}
                        </span>
                    </span>
                    <span style="display:inline-flex; align-items:center; gap:6px; background:rgba(204,255,0,0.16); color:#ccff00 !important; padding:4px 10px; border-radius:999px; font-size:0.72rem; flex-shrink:0;">
                        ${mobileDrawerCollapsed ? 'Cambiar' : 'Cerrar lista'}
                        <i class="fas fa-chevron-${mobileDrawerCollapsed ? 'down' : 'up'}" style="color:#ccff00 !important;"></i>
                    </span>
                </button>

                <!-- Columna izquierda: buscador y listado de personas -->
                <div class="rbac-people-panel ${mobileDrawerCollapsed ? 'mobile-collapsed' : ''}">
                    <div style="font-weight:900; font-size:0.86rem; color:#0f172a !important; display:flex; align-items:center; justify-content:space-between;">
                        <span><i class="fas fa-users" style="color:#65a30d; margin-right:6px;"></i>Personas & Accesos</span>
                        <span style="font-size:0.72rem; font-weight:800; color:#64748b !important;">${filteredPlayers.length}</span>
                    </div>

                    <div class="rbac-search-box">
                        <i class="fas fa-search" style="color:#64748b !important; font-size:0.85rem; flex-shrink:0;"></i>
                        <input type="text" id="rbac-people-search" value="${esc(state.searchQuery)}"
                            oninput="window.AdminRBAC.setSearch(this.value)"
                            placeholder="Buscar por nombre o teléfono...">
                        ${state.searchQuery ? `
                            <button type="button" onclick="window.AdminRBAC.setSearch('')" style="border:none; background:transparent; cursor:pointer; color:#64748b !important; padding:2px;">
                                <i class="fas fa-times"></i>
                            </button>
                        ` : ''}
                    </div>

                    <div style="display:flex; flex-wrap:wrap; gap:5px;">
                        ${[
                            { id: 'staff_or_custom', label: `Admin (${counts.staff_or_custom})` },
                            { id: 'captains', label: `🧢 Capitanes (${counts.captains})` },
                            { id: 'custom_only', label: `A medida (${counts.custom_only})` },
                            { id: 'players', label: `Jugadores (${counts.players})` },
                            { id: 'all', label: `Todos (${counts.all})` }
                        ].map(f => `
                            <button type="button" onclick="window.AdminRBAC.setPeopleFilter('${f.id}')"
                                style="border:1px solid ${state.peopleFilter === f.id ? '#0f172a' : '#cbd5e1'}; background:${state.peopleFilter === f.id ? '#0f172a' : '#ffffff'}; color:${state.peopleFilter === f.id ? '#ccff00' : '#475569'} !important; border-radius:999px; padding:4px 10px; font-size:0.71rem; font-weight:800; cursor:pointer;">
                                ${f.label}
                            </button>
                        `).join('')}
                    </div>

                    <div class="rbac-people-list">
                        ${filteredPlayers.length === 0 ? `
                            <div style="text-align:center; padding:2rem 1rem; color:#64748b !important; font-size:0.82rem;">
                                No se encontraron personas con ese filtro.
                            </div>
                        ` : filteredPlayers.slice(0, 100).map(p => {
                            const rDef = permSvc.getRoleDefinition(p.role);
                            const ov = permSvc.getUserOverrides(p);
                            const effLen = permSvc.getEffectivePermissions(p).length;
                            const isActive = p.id === state.selectedPlayerId;
                            return `
                                <div class="rbac-person-card ${isActive ? 'active' : ''}" onclick="window.AdminRBAC.selectPlayer('${p.id}')">
                                    <div style="min-width:0;">
                                        <div style="font-weight:800; font-size:0.84rem; color:#0f172a !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                            ${esc(p.name || 'Sin nombre')}
                                        </div>
                                        <div style="font-size:0.71rem; color:#64748b !important; margin-top:2px;">
                                            ${esc(p.phone || '—')} · ${effLen} módulos
                                        </div>
                                    </div>
                                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:3px; flex-shrink:0;">
                                        <span style="font-size:0.65rem; font-weight:900; padding:2px 7px; border-radius:999px; background:${rDef.bg}; color:${rDef.color} !important; border:1px solid ${rDef.border};">
                                            ${rDef.icon} ${esc(rDef.label)}
                                        </span>
                                        ${ov.mode === 'custom' ? `
                                            <span style="font-size:0.63rem; font-weight:900; color:#15803d !important;">🔒 A medida</span>
                                        ` : ''}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <!-- Columna derecha: editor por módulos -->
                <div>${editorHtml}</div>
            </div>
        `;
    }

    function renderStickySaveBar() {
        if (state.activeTab === 'people' && state.dirtyPlayer && state.selectedPlayerId) {
            return `
                <div class="rbac-sticky-save">
                    <span style="font-size:0.83rem; font-weight:800;">
                        <i class="fas fa-circle-dot" style="color:#ccff00 !important; margin-right:6px;"></i>
                        Tienes cambios sin guardar en esta persona
                    </span>
                    <button type="button" onclick="window.AdminRBAC.saveSelectedPlayer()" style="background:#ccff00; color:#0f172a !important; border:none; border-radius:10px; padding:8px 16px; font-weight:900; font-size:0.8rem; cursor:pointer;">
                        💾 GUARDAR AHORA
                    </button>
                </div>
            `;
        }
        if (state.activeTab === 'roles' && state.dirtyRoles) {
            return `
                <div class="rbac-sticky-save">
                    <span style="font-size:0.83rem; font-weight:800;">
                        <i class="fas fa-circle-dot" style="color:#ccff00 !important; margin-right:6px;"></i>
                        Tienes cambios sin guardar en la plantilla de roles
                    </span>
                    <button type="button" onclick="window.AdminRBAC.saveRoleMatrix()" style="background:#ccff00; color:#0f172a !important; border:none; border-radius:10px; padding:8px 16px; font-weight:900; font-size:0.8rem; cursor:pointer;">
                        💾 GUARDAR PLANTILLA
                    </button>
                </div>
            `;
        }
        return '';
    }

    function renderView() {
        const content = document.getElementById('content-area');
        if (!content) return;
        const permSvc = window.AdminPermissions;

        if (!permSvc || !permSvc.isRealSuperAdmin()) {
            permSvc && permSvc.renderNoAccessState('roles_permissions');
            return;
        }

        const editableRoles = window.ADMIN_EDITABLE_ROLES || [];

        content.innerHTML = `
            <div class="roles-rbac-root">
                <!-- Cabecera compacta + Simulador rápido -->
                <div class="rbac-hero">
                    <div>
                        <div class="rbac-hero-badge"><i class="fas fa-user-shield"></i> EXCLUSIVO SUPER ADMIN</div>
                        <h2 style="margin:0; font-size:1.35rem; font-weight:900;">Control de Módulos & Permisos</h2>
                        <p style="margin:3px 0 0; font-size:0.82rem; opacity:0.86;">
                            Elige una persona y activa exactamente los módulos que quieres que vea en su panel Admin.
                        </p>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <select id="rbac-quick-sim-select" style="background:#0f172a; color:#ffffff !important; border:1.5px solid #ccff00; border-radius:10px; padding:8px 12px; font-weight:700; font-size:0.8rem;">
                            ${editableRoles.map(rId => {
                                const d = permSvc.getRoleDefinition(rId);
                                return `<option value="${rId}" style="background:#0f172a; color:#fff;">${d.icon} Simular: ${esc(d.label)}</option>`;
                            }).join('')}
                        </select>
                        <button type="button" onclick="window.AdminRBAC.quickSimulateSelected()" style="background:#ccff00; color:#0f172a !important; border:none; border-radius:10px; padding:9px 14px; font-weight:900; font-size:0.8rem; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                            <i class="fas fa-eye" style="color:#0f172a !important;"></i> PROBAR
                        </button>
                    </div>
                </div>

                <!-- Pestañas + Sincronizar -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
                    <div class="rbac-tabs">
                        <button type="button" class="rbac-tab-btn ${state.activeTab === 'people' ? 'active' : ''}" onclick="window.AdminRBAC.setTab('people')">
                            <i class="fas fa-user-check"></i> Permisos por Persona
                        </button>
                        <button type="button" class="rbac-tab-btn ${state.activeTab === 'roles' ? 'active' : ''}" onclick="window.AdminRBAC.setTab('roles')">
                            <i class="fas fa-layer-group"></i> Plantillas por Rol
                        </button>
                    </div>
                    <button type="button" class="rbac-btn-ghost" onclick="window.AdminRBAC.refreshAll()">
                        <i class="fas fa-sync-alt"></i> Actualizar lista
                    </button>
                </div>

                <!-- Contenido -->
                <div>
                    ${state.activeTab === 'people' ? renderPeopleTab() : renderRolesTab()}
                </div>

                ${renderStickySaveBar()}
            </div>
        `;
    }

    // ========================================================
    // API DE ACCIONES DE UI
    // ========================================================
    window.AdminRBAC = {
        setTab(tab) {
            state.activeTab = tab;
            state.selectedModuleFilter = 'all';
            renderView();
        },
        setModuleFilter(groupId) {
            state.selectedModuleFilter = groupId || 'all';
            renderView();
        },
        toggleModuleCollapse(groupId) {
            state.collapsedModules[groupId] = !state.collapsedModules[groupId];
            renderView();
        },
        toggleMobilePeopleDrawer() {
            state.mobilePeopleDrawerOpen = !state.mobilePeopleDrawerOpen;
            renderView();
        },
        selectRole(roleId) {
            state.selectedRole = roleId;
            renderView();
        },
        toggleRolePerm(permKey, checked) {
            const list = new Set((state.draftMatrix && state.draftMatrix[state.selectedRole]) || []);
            if (checked) list.add(permKey);
            else list.delete(permKey);
            state.draftMatrix[state.selectedRole] = Array.from(list);
            state.dirtyRoles = true;
            renderView();
        },
        toggleGroupForRole(groupId, enable) {
            const group = (window.ADMIN_PERMISSION_GROUPS || []).find(g => g.id === groupId);
            if (!group) return;
            const list = new Set((state.draftMatrix && state.draftMatrix[state.selectedRole]) || []);
            group.items.filter(i => !i.superAdminOnly).forEach(i => {
                if (enable) list.add(i.key);
                else list.delete(i.key);
            });
            state.draftMatrix[state.selectedRole] = Array.from(list);
            state.dirtyRoles = true;
            renderView();
        },
        resetRoleDefaults(roleId) {
            const def = (window.ADMIN_DEFAULT_ROLE_MATRIX && window.ADMIN_DEFAULT_ROLE_MATRIX[roleId]) || [];
            state.draftMatrix[roleId] = [...def];
            state.dirtyRoles = true;
            renderView();
            showToast('Valores por defecto restaurados (pulsa Guardar para aplicar en Firestore).', 'info');
        },
        async saveRoleMatrix() {
            try {
                await window.AdminPermissions.saveRoleMatrixToDB(state.draftMatrix);
                state.draftMatrix = cloneMatrix(window.AdminPermissions.roleMatrix);
                state.dirtyRoles = false;
                renderView();
                showToast('Plantilla de roles guardada en Firestore.');
            } catch (err) {
                console.error(err);
                showToast('Error al guardar plantilla: ' + err.message, 'error');
            }
        },
        simulateRole(roleId) {
            if (state.dirtyRoles && state.draftMatrix && state.draftMatrix[roleId]) {
                window.AdminPermissions.roleMatrix[roleId] = [...state.draftMatrix[roleId]];
            }
            window.AdminPermissions.startSimulation({ type: 'role', role: roleId });
            showToast(`Simulando vista como ${window.AdminPermissions.getRoleDefinition(roleId).label}`, 'info');
        },
        quickSimulateSelected() {
            const sel = document.getElementById('rbac-quick-sim-select');
            if (sel && sel.value) this.simulateRole(sel.value);
        },
        setSearch(val) {
            state.searchQuery = val;
            renderView();
            const input = document.getElementById('rbac-people-search');
            if (input) {
                input.focus();
                input.setSelectionRange(val.length, val.length);
            }
        },
        setPeopleFilter(f) {
            state.peopleFilter = f;
            renderView();
        },
        selectPlayer(id) {
            selectPlayer(id, true);
        },
        changePlayerRole(newRole) {
            state.draftPlayerRole = window.AdminPermissions.normalizeRole(newRole);
            state.dirtyPlayer = true;
            renderView();
        },
        setPlayerMode(mode) {
            state.draftPlayerMode = mode === 'custom' ? 'custom' : 'role';
            state.dirtyPlayer = true;
            renderView();
        },
        applyPreset(presetId) {
            const groups = window.ADMIN_PERMISSION_GROUPS || [];
            const set = new Set(state.draftAllowed);
            const targetGroupIds = presetId === 'marketing_shop' ? ['tienda', 'marketing'] : [presetId];
            targetGroupIds.forEach(gId => {
                const g = groups.find(x => x.id === gId);
                if (g) g.items.filter(i => !i.superAdminOnly).forEach(i => set.add(i.key));
            });
            state.draftPlayerMode = 'custom';
            state.draftAllowed = Array.from(set);
            state.dirtyPlayer = true;
            renderView();
        },
        copyRoleToCustom() {
            state.draftPlayerMode = 'custom';
            state.draftAllowed = window.AdminPermissions
                .getRolePermissions(state.draftPlayerRole)
                .filter(k => k !== 'roles_permissions');
            state.dirtyPlayer = true;
            renderView();
            showToast('Plantilla del rol copiada. Activa o desactiva lo que quieras.', 'info');
        },
        clearAllCustomPerms() {
            state.draftPlayerMode = 'custom';
            state.draftAllowed = [];
            state.dirtyPlayer = true;
            renderView();
        },
        toggleGroupForPlayer(groupId, enable) {
            const group = (window.ADMIN_PERMISSION_GROUPS || []).find(g => g.id === groupId);
            if (!group) return;
            // Al tocar el switch maestro de un módulo en una persona, pasar automáticamente a modo A Medida para máxima claridad
            if (state.draftPlayerMode !== 'custom') {
                state.draftAllowed = Array.from(
                    new Set([
                        ...window.AdminPermissions.getRolePermissions(state.draftPlayerRole),
                        ...state.draftGrant
                    ])
                ).filter(k => !state.draftRevoke.includes(k) && k !== 'roles_permissions');
                state.draftPlayerMode = 'custom';
            }
            const set = new Set(state.draftAllowed);
            group.items.filter(i => !i.superAdminOnly).forEach(i => {
                if (enable) set.add(i.key);
                else set.delete(i.key);
            });
            state.draftAllowed = Array.from(set);
            state.dirtyPlayer = true;
            renderView();
        },
        togglePlayerPerm(permKey, checked) {
            if (state.draftPlayerMode === 'custom') {
                const set = new Set(state.draftAllowed);
                if (checked) set.add(permKey);
                else set.delete(permKey);
                state.draftAllowed = Array.from(set);
                state.dirtyPlayer = true;
                renderView();
                return;
            }

            const baseRolePerms = new Set(window.AdminPermissions.getRolePermissions(state.draftPlayerRole));
            const grantSet = new Set(state.draftGrant);
            const revokeSet = new Set(state.draftRevoke);
            const inRole = baseRolePerms.has(permKey);

            if (checked) {
                revokeSet.delete(permKey);
                if (!inRole) grantSet.add(permKey);
                else grantSet.delete(permKey);
            } else {
                grantSet.delete(permKey);
                if (inRole) revokeSet.add(permKey);
                else revokeSet.delete(permKey);
            }

            state.draftGrant = Array.from(grantSet);
            state.draftRevoke = Array.from(revokeSet);
            state.dirtyPlayer = true;
            renderView();
        },
        async saveSelectedPlayer() {
            if (!state.selectedPlayerId) return;
            try {
                const saved = await window.AdminPermissions.savePlayerPermissions(state.selectedPlayerId, {
                    role: state.draftPlayerRole,
                    mode: state.draftPlayerMode,
                    allowed: state.draftAllowed,
                    grant: state.draftGrant,
                    revoke: state.draftRevoke
                });
                const idx = state.players.findIndex(p => p.id === state.selectedPlayerId);
                if (idx !== -1) {
                    state.players[idx] = { ...state.players[idx], ...saved };
                }
                state.dirtyPlayer = false;
                renderView();
                showToast('Permisos guardados correctamente en Firestore.');
            } catch (err) {
                console.error(err);
                showToast('Error al guardar permisos: ' + err.message, 'error');
            }
        },
        simulateSelectedPlayer() {
            const p = state.players.find(u => u.id === state.selectedPlayerId);
            if (!p) return;
            const simUser = {
                ...p,
                role: state.draftPlayerRole,
                admin_permissions: {
                    mode: state.draftPlayerMode,
                    allowed: [...state.draftAllowed],
                    grant: [...state.draftGrant],
                    revoke: [...state.draftRevoke]
                }
            };
            window.AdminPermissions.startSimulation({ type: 'user', user: simUser });
            showToast(`Simulando vista como ${simUser.name}`, 'info');
        },
        async refreshAll() {
            await window.AdminPermissions.loadRoleMatrixFromDB(true);
            state.draftMatrix = cloneMatrix(window.AdminPermissions.roleMatrix);
            state.dirtyRoles = false;
            await loadPlayersList(true);
            if (state.selectedPlayerId) selectPlayer(state.selectedPlayerId, true);
            else renderView();
            showToast('Lista sincronizada con Firestore.', 'info');
        }
    };

    window.openUserPermissionsEditor = async function (playerId) {
        state.activeTab = 'people';
        state.peopleFilter = 'all';
        state.selectedPlayerId = playerId;
        state.selectedModuleFilter = 'all';
        if (window.loadAdminView) {
            await window.loadAdminView('roles_permissions');
        }
    };

    window.AdminViews.roles_permissions = async function () {
        const titleEl = document.getElementById('page-title');
        if (titleEl) titleEl.textContent = 'ROLES & PERMISOS (RBAC)';

        injectStylesOnce();
        await window.AdminPermissions.loadRoleMatrixFromDB();
        state.draftMatrix = cloneMatrix(window.AdminPermissions.roleMatrix);
        state.dirtyRoles = false;
        await loadPlayersList();

        // Auto-seleccionar el primer usuario no-SuperAdmin con acceso admin para mostrar los módulos de inmediato
        if (!state.selectedPlayerId && state.players.length > 0) {
            const firstEditable = state.players.find(p => {
                const r = window.AdminPermissions.normalizeRole(p.role);
                return r !== 'super_admin' && (window.AdminPermissions.canAccessAdmin(p) || hasCustomOverrides(p));
            }) || state.players[0];
            if (firstEditable) {
                selectPlayer(firstEditable.id, false);
            }
        } else if (state.selectedPlayerId) {
            selectPlayer(state.selectedPlayerId, false);
        }

        renderView();
    };
})();
