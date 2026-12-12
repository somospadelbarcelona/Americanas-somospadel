/**
 * TeamConvoHubView.js
 * Subsección dedicada CONVO (Centro de Convocatorias de Equipos Somos Pádel BCN).
 * Diseño Light Mode Pro (fondo blanco, letra negra), conectado en tiempo real a
 * TeamConvocatoriaService (Firestore + localStorage).
 */
(function () {
    'use strict';

    function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeText(str) {
        return String(str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    class TeamConvoHubViewClass {
        constructor() {
            this.containerId = 'content-area';
            this.selectedTeamId = null;
            this.selectedJornada = null;
            this.currentConvo = null;
            this._unsubscribe = null;
            this._stylesInjected = false;
        }

        injectStyles() {
            if (this._stylesInjected || document.getElementById('sp-convo-hub-styles')) {
                this._stylesInjected = true;
                return;
            }
            const style = document.createElement('style');
            style.id = 'sp-convo-hub-styles';
            style.textContent = `
                .sp-convo-page {
                    max-width: 960px;
                    margin: 0 auto;
                    padding: 14px 14px 104px;
                    font-family: 'Inter', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
                    color: #0f172a;
                    background: #f8fafc;
                    min-height: 82vh;
                    box-sizing: border-box;
                }
                .sp-convo-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    padding: 16px;
                    margin-bottom: 14px;
                    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
                }
                .sp-convo-header-top {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 10px;
                    margin-bottom: 12px;
                }
                .sp-convo-eyebrow {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    background: #eef2ff;
                    color: #4338ca;
                    border: 1px solid #c7d2fe;
                    font-size: 0.66rem;
                    font-weight: 900;
                    padding: 3px 9px;
                    border-radius: 999px;
                    text-transform: uppercase;
                    letter-spacing: 0.6px;
                }
                .sp-convo-title {
                    margin: 6px 0 2px;
                    font-family: 'Outfit', sans-serif;
                    font-size: 1.32rem;
                    font-weight: 950;
                    color: #0f172a;
                    line-height: 1.15;
                }
                .sp-convo-sub {
                    margin: 0;
                    font-size: 0.8rem;
                    color: #64748b;
                    font-weight: 500;
                }
                .sp-convo-status-pill {
                    padding: 5px 10px;
                    border-radius: 999px;
                    font-size: 0.68rem;
                    font-weight: 900;
                    text-transform: uppercase;
                    letter-spacing: 0.4px;
                    flex-shrink: 0;
                }
                .sp-convo-status-pill.is-open {
                    background: #dcfce7;
                    color: #166534;
                    border: 1px solid #86efac;
                }
                .sp-convo-status-pill.is-closed {
                    background: #fee2e2;
                    color: #b91c1c;
                    border: 1px solid #fecaca;
                }

                /* Chips de equipos y jornadas */
                .sp-convo-scroll-row {
                    display: flex;
                    gap: 7px;
                    overflow-x: auto;
                    scrollbar-width: none;
                    -webkit-overflow-scrolling: touch;
                    padding: 2px 0;
                }
                .sp-convo-scroll-row::-webkit-scrollbar { display: none; }

                .sp-convo-team-chip {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 12px;
                    border-radius: 12px;
                    border: 1.5px solid #e2e8f0;
                    background: #f8fafc;
                    color: #334155;
                    font-size: 0.76rem;
                    font-weight: 800;
                    white-space: nowrap;
                    cursor: pointer;
                    flex-shrink: 0;
                    transition: all 0.16s ease;
                }
                .sp-convo-team-chip.active {
                    background: #0f172a;
                    border-color: #0f172a;
                    color: #ffffff;
                    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
                }
                .sp-convo-my-tag {
                    background: #ccff00;
                    color: #0f172a;
                    font-size: 0.58rem;
                    font-weight: 950;
                    padding: 2px 6px;
                    border-radius: 6px;
                }

                .sp-convo-match-box {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    padding: 14px;
                    margin-top: 12px;
                }
                .sp-convo-match-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    flex-wrap: wrap;
                    margin-bottom: 6px;
                }
                .sp-convo-match-rival {
                    font-family: 'Outfit', sans-serif;
                    font-size: 1.12rem;
                    font-weight: 950;
                    color: #0f172a;
                    margin: 0 0 8px;
                }
                .sp-convo-match-meta {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
                    gap: 6px 12px;
                    font-size: 0.78rem;
                    color: #334155;
                    font-weight: 600;
                }
                .sp-convo-match-meta i {
                    width: 16px;
                    color: #4f46e5;
                }

                /* Botones RSVP 1-clic */
                .sp-convo-rsvp-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 8px;
                    margin-top: 10px;
                }
                .sp-convo-rsvp-btn {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 4px;
                    padding: 12px 6px;
                    border-radius: 14px;
                    border: 1.5px solid #e2e8f0;
                    background: #ffffff;
                    color: #334155;
                    cursor: pointer;
                    transition: all 0.16s ease;
                    font-family: 'Outfit', sans-serif;
                }
                .sp-convo-rsvp-btn i {
                    font-size: 1.25rem;
                }
                .sp-convo-rsvp-btn strong {
                    font-size: 0.78rem;
                    font-weight: 900;
                }
                .sp-convo-rsvp-btn span {
                    font-size: 0.64rem;
                    font-weight: 600;
                    color: #64748b;
                }
                .sp-convo-rsvp-btn.is-yes.active,
                .sp-convo-rsvp-btn.is-yes:hover {
                    background: #ecfdf5;
                    border-color: #16a34a;
                    color: #15803d;
                }
                .sp-convo-rsvp-btn.is-yes.active {
                    background: #16a34a;
                    color: #ffffff;
                    box-shadow: 0 6px 14px rgba(22, 163, 74, 0.28);
                }
                .sp-convo-rsvp-btn.is-yes.active span { color: #dcfce7; }

                .sp-convo-rsvp-btn.is-maybe.active,
                .sp-convo-rsvp-btn.is-maybe:hover {
                    background: #fffbeb;
                    border-color: #d97706;
                    color: #b45309;
                }
                .sp-convo-rsvp-btn.is-maybe.active {
                    background: #d97706;
                    color: #ffffff;
                    box-shadow: 0 6px 14px rgba(217, 119, 6, 0.25);
                }
                .sp-convo-rsvp-btn.is-maybe.active span { color: #fef3c7; }

                .sp-convo-rsvp-btn.is-no.active,
                .sp-convo-rsvp-btn.is-no:hover {
                    background: #fef2f2;
                    border-color: #dc2626;
                    color: #b91c1c;
                }
                .sp-convo-rsvp-btn.is-no.active {
                    background: #dc2626;
                    color: #ffffff;
                    box-shadow: 0 6px 14px rgba(220, 38, 38, 0.25);
                }
                .sp-convo-rsvp-btn.is-no.active span { color: #fee2e2; }

                .sp-convo-note-row {
                    display: flex;
                    gap: 8px;
                    margin-top: 10px;
                }
                .sp-convo-note-input {
                    flex: 1;
                    border: 1.5px solid #e2e8f0;
                    background: #f8fafc;
                    color: #0f172a;
                    border-radius: 12px;
                    padding: 9px 12px;
                    font-size: 0.8rem;
                    font-weight: 600;
                    outline: none;
                }
                .sp-convo-note-input:focus {
                    background: #ffffff;
                    border-color: #0f172a;
                }

                /* Barra de quórum (6 jugadores mínimo) */
                .sp-convo-quorum-bar {
                    width: 100%;
                    height: 10px;
                    border-radius: 999px;
                    background: #e2e8f0;
                    overflow: hidden;
                    margin: 8px 0 6px;
                }
                .sp-convo-quorum-fill {
                    height: 100%;
                    border-radius: 999px;
                    transition: width 0.35s ease;
                }

                /* Grid de listas de estado */
                .sp-convo-lists-grid {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 10px;
                    margin-top: 12px;
                }
                @media (min-width: 680px) {
                    .sp-convo-lists-grid {
                        grid-template-columns: 1fr 1fr;
                    }
                }
                .sp-convo-list-box {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 15px;
                    padding: 12px;
                }
                .sp-convo-list-head {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    font-size: 0.78rem;
                    font-weight: 900;
                    margin-bottom: 8px;
                }
                .sp-convo-player-item {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 7px 10px;
                    margin-bottom: 6px;
                    font-size: 0.8rem;
                    font-weight: 700;
                    color: #0f172a;
                }
                .sp-convo-player-item:last-child { margin-bottom: 0; }
                .sp-convo-player-note {
                    display: block;
                    font-size: 0.7rem;
                    font-weight: 500;
                    color: #64748b;
                    margin-top: 1px;
                }

                /* Acciones del capitán / compartir */
                .sp-convo-actions-bar {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 8px;
                }
                .sp-convo-btn-wa {
                    grid-column: 1 / -1;
                    background: #16a34a;
                    color: #ffffff;
                    border: none;
                    border-radius: 14px;
                    padding: 12px 14px;
                    font-size: 0.84rem;
                    font-weight: 900;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    box-shadow: 0 4px 12px rgba(22, 163, 74, 0.24);
                }
                .sp-convo-btn-sec {
                    background: #f1f5f9;
                    color: #0f172a;
                    border: 1px solid #cbd5e1;
                    border-radius: 12px;
                    padding: 10px 12px;
                    font-size: 0.76rem;
                    font-weight: 850;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                }
                .sp-convo-btn-dark {
                    background: #0f172a;
                    color: #ccff00;
                    border: none;
                    border-radius: 12px;
                    padding: 10px 12px;
                    font-size: 0.76rem;
                    font-weight: 850;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                }
            `;
            document.head.appendChild(style);
            this._stylesInjected = true;
        }

        getTeams() {
            if (window.TeamView && Array.isArray(window.TeamView.lastTeams) && window.TeamView.lastTeams.length > 0) {
                return window.TeamView.lastTeams;
            }
            if (Array.isArray(window.ClubTeamsData) && window.ClubTeamsData.length > 0) {
                return window.ClubTeamsData;
            }
            return [];
        }

        getCurrentUser() {
            try {
                return (window.Store && window.Store.getState && window.Store.getState('currentUser')) || window.currentUser || null;
            } catch (_) {
                return null;
            }
        }

        getUserName() {
            const u = this.getCurrentUser();
            if (!u) return '';
            return u.name || u.displayName || u.fullName || '';
        }

        isUserInTeam(team) {
            const name = normalizeText(this.getUserName());
            if (!name || !team) return false;
            const roster = Array.isArray(team.players) ? team.players : (Array.isArray(team.roster) ? team.roster : []);
            return roster.some(p => {
                const pName = normalizeText(typeof p === 'string' ? p : (p.name || p.fullName || ''));
                return pName && (pName === name || pName.includes(name) || name.includes(pName));
            });
        }

        isStaffOrCaptain(team) {
            const u = this.getCurrentUser();
            if (!u) return false;
            const role = String(u.role || '').toLowerCase();
            if (['admin', 'superadmin', 'captain', 'capitan', 'staff', 'organizer'].includes(role)) return true;
            if (u.isAdmin || u.isCaptain) return true;
            const name = normalizeText(this.getUserName());
            const cap = normalizeText(team && (team.captain || team.capitan || ''));
            return !!(name && cap && (cap.includes(name) || name.includes(cap)));
        }

        getTeamRosterNames(team) {
            const raw = Array.isArray(team?.players) ? team.players : (Array.isArray(team?.roster) ? team.roster : []);
            return raw.map(p => (typeof p === 'string' ? p : (p.name || p.fullName || ''))).filter(Boolean);
        }

        pickDefaultMatch(team) {
            const schedule = Array.isArray(team?.schedule) ? team.schedule : [];
            if (schedule.length === 0) return null;
            // Priorizar la primera jornada sin resultado (próxima)
            const upcoming = schedule.find(m => !m.result || String(m.result).trim() === '' || String(m.result).trim() === '-');
            return upcoming || schedule[schedule.length - 1];
        }

        getShortTeamName(name) {
            return String(name || 'Equipo')
                .replace(/SOMOS\s*P[AÁ]DEL\s*(BCN|BARCELONA)?/i, 'SP')
                .trim();
        }

        cleanup() {
            if (typeof this._unsubscribe === 'function') {
                try { this._unsubscribe(); } catch (_) {}
                this._unsubscribe = null;
            }
        }

        async render(containerId = 'content-area') {
            this.containerId = containerId;
            this.injectStyles();

            const teams = this.getTeams();
            if (teams.length === 0) {
                const root = document.getElementById(this.containerId);
                if (root) {
                    root.innerHTML = `
                        <div class="sp-convo-page">
                            <div class="sp-convo-card" style="text-align:center;padding:36px 20px;">
                                <i class="fas fa-users-slash" style="font-size:2rem;color:#94a3b8;margin-bottom:10px;"></i>
                                <h3 style="margin:0 0 6px;">No hay equipos cargados todavía</h3>
                                <p style="margin:0 0 14px;color:#64748b;font-size:0.84rem;">Entra en Equipos para cargar la temporada activa.</p>
                                <button type="button" class="sp-convo-btn-dark" onclick="window.Router && window.Router.navigate('equipos')">Ir a Equipos</button>
                            </div>
                        </div>
                    `;
                }
                return;
            }

            // Seleccionar equipo inicial (priorizando el equipo del usuario)
            if (!this.selectedTeamId || !teams.some(t => t.id === this.selectedTeamId)) {
                const myTeam = teams.find(t => this.isUserInTeam(t));
                this.selectedTeamId = myTeam ? myTeam.id : teams[0].id;
            }

            const team = teams.find(t => t.id === this.selectedTeamId) || teams[0];
            const schedule = Array.isArray(team.schedule) ? team.schedule : [];

            if (!this.selectedJornada || !schedule.some(m => String(m.j) === String(this.selectedJornada))) {
                const defMatch = this.pickDefaultMatch(team);
                this.selectedJornada = defMatch ? defMatch.j : 1;
            }

            // Pintar inmediatamente con estado actual y suscribir a tiempo real
            this._paint(teams, team);
            this._subscribeLive(teams, team, this.selectedJornada);
        }

        _subscribeLive(teams, team, jornada) {
            this.cleanup();
            const svc = window.TeamConvocatoriaService;
            if (!svc) return;

            if (typeof svc.listenConvocatoria === 'function') {
                this._unsubscribe = svc.listenConvocatoria(team.id, jornada, (convoData) => {
                    this.currentConvo = convoData;
                    if (!window.Router || window.Router.currentRoute === 'convo') {
                        this._paint(teams, team);
                    }
                });
            } else if (typeof svc.getConvocatoria === 'function') {
                svc.getConvocatoria(team.id, jornada).then((convoData) => {
                    this.currentConvo = convoData;
                    if (!window.Router || window.Router.currentRoute === 'convo') {
                        this._paint(teams, team);
                    }
                }).catch(() => {});
            }
        }

        selectTeam(teamId) {
            try { window.PlayerView?.haptic?.(14); } catch (_) {}
            this.selectedTeamId = teamId;
            this.selectedJornada = null;
            this.currentConvo = null;
            this.render(this.containerId);
        }

        selectJornada(j) {
            try { window.PlayerView?.haptic?.(12); } catch (_) {}
            this.selectedJornada = j;
            this.currentConvo = null;
            this.render(this.containerId);
        }

        async submitMyResponse(status) {
            const svc = window.TeamConvocatoriaService;
            const userName = this.getUserName();
            if (!userName) {
                alert('Inicia sesión con tu perfil de jugador para confirmar tu asistencia.');
                return;
            }
            if (!svc || typeof svc.submitPlayerResponse !== 'function') return;

            const noteInput = document.getElementById('sp-convo-my-note');
            const note = noteInput ? noteInput.value.trim() : '';

            try { window.PlayerView?.haptic?.(18); } catch (_) {}
            try {
                await svc.submitPlayerResponse(this.selectedTeamId, this.selectedJornada, userName, status, note);
                this._showFeedback(
                    status === 'available' ? '✅ ¡Confirmado! Ya estás en la convocatoria.'
                    : (status === 'conditional' ? '🤔 Apuntado como duda / reserva.' : '❌ Baja registrada. Gracias por avisar.')
                );
            } catch (e) {
                console.error('[TeamConvoHubView] Error guardando RSVP:', e);
                this._showFeedback('Error al guardar tu respuesta. Inténtalo de nuevo.', true);
            }
        }

        async clearMyResponse() {
            const svc = window.TeamConvocatoriaService;
            const userName = this.getUserName();
            if (!userName || !svc || typeof svc.clearPlayerResponse !== 'function') return;
            try {
                await svc.clearPlayerResponse(this.selectedTeamId, this.selectedJornada, userName);
                this._showFeedback('Respuesta borrada.');
            } catch (_) {}
        }

        async toggleConvoLock() {
            const svc = window.TeamConvocatoriaService;
            if (!svc || typeof svc.setConvocatoriaStatus !== 'function') return;
            const isClosed = this.currentConvo && this.currentConvo.status === 'closed';
            const nextStatus = isClosed ? 'open' : 'closed';
            try {
                await svc.setConvocatoriaStatus(this.selectedTeamId, this.selectedJornada, nextStatus);
                this._showFeedback(nextStatus === 'closed' ? '🔒 Convocatoria cerrada.' : '🔓 Convocatoria reabierta.');
            } catch (_) {}
        }

        shareWhatsApp() {
            const teams = this.getTeams();
            const team = teams.find(t => t.id === this.selectedTeamId);
            if (!team) return;
            const match = (team.schedule || []).find(m => String(m.j) === String(this.selectedJornada));
            const svc = window.TeamConvocatoriaService;
            let text = '';
            if (svc && typeof svc.generateWhatsAppConvocatoriaText === 'function') {
                text = svc.generateWhatsAppConvocatoriaText(team, match || { j: this.selectedJornada }, this.currentConvo);
            } else {
                text = `🎾 Convocatoria ${team.name} · Jornada ${this.selectedJornada}`;
            }
            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }

        copyShareLink() {
            const svc = window.TeamConvocatoriaService;
            const url = (svc && typeof svc.generateShareUrl === 'function')
                ? svc.generateShareUrl(this.selectedTeamId, this.selectedJornada)
                : window.location.href;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(() => {
                    this._showFeedback('🔗 Enlace directo de convocatoria copiado.');
                }).catch(() => this._showFeedback(url));
            } else {
                this._showFeedback(url);
            }
        }

        remindPendingWhatsApp() {
            const teams = this.getTeams();
            const team = teams.find(t => t.id === this.selectedTeamId);
            if (!team) return;
            const match = (team.schedule || []).find(m => String(m.j) === String(this.selectedJornada));
            const svc = window.TeamConvocatoriaService;
            const roster = this.getTeamRosterNames(team);
            const summary = svc && svc.getConvocatoriaSummary ? svc.getConvocatoriaSummary(this.currentConvo, roster) : { pending: [] };
            const pendingNames = (summary.pending || []).map(p => (typeof p === 'string' ? p : p.name)).filter(Boolean);
            const url = svc && svc.generateShareUrl ? svc.generateShareUrl(team.id, this.selectedJornada) : window.location.href;
            const msg = `⏳ *Recordatorio Convocatoria ${team.name} (J${this.selectedJornada})*\n🆚 ${match?.opponent || 'Rival'}\n📅 ${match?.date || ''} ${match?.time || ''}\n\nFaltáis por confirmar:\n${pendingNames.map(n => '• ' + n).join('\n')}\n\nConfirmad en 1 clic aquí:\n📲 ${url}`;
            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
        }

        _showFeedback(msg, isErr = false) {
            const el = document.getElementById('sp-convo-feedback');
            if (!el) return;
            el.textContent = msg;
            el.style.display = 'block';
            el.style.background = isErr ? '#fef2f2' : '#ecfdf5';
            el.style.color = isErr ? '#b91c1c' : '#166534';
            el.style.borderColor = isErr ? '#fecaca' : '#86efac';
            clearTimeout(this._fbTimer);
            this._fbTimer = setTimeout(() => {
                if (el) el.style.display = 'none';
            }, 3500);
        }

        _paint(teams, team) {
            const root = document.getElementById(this.containerId);
            if (!root) return;

            const svc = window.TeamConvocatoriaService;
            const schedule = Array.isArray(team.schedule) ? team.schedule : [];
            const match = schedule.find(m => String(m.j) === String(this.selectedJornada)) || schedule[0] || { j: this.selectedJornada, opponent: 'Por confirmar' };
            const roster = this.getTeamRosterNames(team);
            const summary = (svc && typeof svc.getConvocatoriaSummary === 'function')
                ? svc.getConvocatoriaSummary(this.currentConvo, roster)
                : { available: [], conditional: [], unavailable: [], pending: roster };

            const available = summary.available || [];
            const conditional = summary.conditional || [];
            const unavailable = summary.unavailable || [];
            const pending = summary.pending || [];

            const isClosed = this.currentConvo && this.currentConvo.status === 'closed';
            const userName = this.getUserName();
            const userNorm = normalizeText(userName);

            // Detectar mi respuesta actual
            let myStatus = null;
            let myNote = '';
            const checkList = (arr, st) => {
                const hit = arr.find(p => {
                    const pName = normalizeText(typeof p === 'string' ? p : (p.name || p.playerName || ''));
                    return pName && userNorm && (pName === userNorm || pName.includes(userNorm) || userNorm.includes(pName));
                });
                if (hit) {
                    myStatus = st;
                    if (typeof hit === 'object' && hit.note) myNote = hit.note;
                }
            };
            checkList(available, 'available');
            checkList(conditional, 'conditional');
            checkList(unavailable, 'unavailable');

            const confirmedCount = available.length;
            const minRequired = 6; // 3 parejas oficiales
            const quorumPct = Math.min(100, Math.round((confirmedCount / minRequired) * 100));
            const quorumOk = confirmedCount >= minRequired;
            const convoTime = (svc && typeof svc.getConvocatoriaTime === 'function' && match.time) ? svc.getConvocatoriaTime(match.time) : '';
            const venue = match.venue || match.club || (match.isHome !== false ? 'Barcelona Pádel el Prat (Casa)' : 'Club Visitante');
            const isStaff = this.isStaffOrCaptain(team);

            const renderPlayerList = (items, emptyText) => {
                if (!items || items.length === 0) {
                    return `<div style="font-size:0.75rem;color:#94a3b8;font-weight:600;padding:4px 2px;">${emptyText}</div>`;
                }
                return items.map(p => {
                    const pName = typeof p === 'string' ? p : (p.name || p.playerName || 'Jugador');
                    const pNote = (typeof p === 'object' && p.note) ? p.note : '';
                    return `
                        <div class="sp-convo-player-item">
                            <div>
                                <span>${escapeHtml(pName)}</span>
                                ${pNote ? `<span class="sp-convo-player-note">💬 ${escapeHtml(pNote)}</span>` : ''}
                            </div>
                        </div>
                    `;
                }).join('');
            };

            root.innerHTML = `
                <div class="sp-convo-page">
                    <!-- 1. CABECERA + SELECTOR DE EQUIPO Y JORNADA -->
                    <section class="sp-convo-card">
                        <div class="sp-convo-header-top">
                            <div>
                                <span class="sp-convo-eyebrow"><i class="fas fa-clipboard-check"></i> CENTRO DE CONVOCATORIAS</span>
                                <h2 class="sp-convo-title">${escapeHtml(team.name)}</h2>
                                <p class="sp-convo-sub">Confirma tu asistencia en 1 toque · Sincronizado en tiempo real</p>
                            </div>
                            <span class="sp-convo-status-pill ${isClosed ? 'is-closed' : 'is-open'}">
                                ${isClosed ? '🔒 Cerrada' : '🟢 Abierta'}
                            </span>
                        </div>

                        <!-- Selector horizontal de equipos -->
                        <div class="sp-convo-scroll-row" role="tablist" aria-label="Seleccionar equipo">
                            ${teams.map(t => {
                                const isMine = this.isUserInTeam(t);
                                const isActive = t.id === team.id;
                                return `
                                    <button type="button" class="sp-convo-team-chip ${isActive ? 'active' : ''}"
                                        onclick="window.TeamConvoHubView && window.TeamConvoHubView.selectTeam('${escapeHtml(t.id)}')">
                                        <span>${escapeHtml(this.getShortTeamName(t.name))}</span>
                                        ${isMine ? `<span class="sp-convo-my-tag">MI EQUIPO</span>` : ''}
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <!-- Tarjeta del Partido Seleccionado -->
                        <div class="sp-convo-match-box">
                            <div class="sp-convo-match-top">
                                <span style="font-size:0.74rem;font-weight:900;color:#0f172a;background:#ffffff;border:1px solid #cbd5e1;padding:3px 10px;border-radius:8px;">
                                    JORNADA ${escapeHtml(match.j)} · ${match.isHome !== false ? '🏠 CASA' : '✈️ FUERA'}
                                </span>
                                ${schedule.length > 1 ? `
                                    <select aria-label="Cambiar jornada" onchange="window.TeamConvoHubView && window.TeamConvoHubView.selectJornada(this.value)"
                                        style="border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;border-radius:8px;padding:4px 8px;font-size:0.74rem;font-weight:800;cursor:pointer;">
                                        ${schedule.map(m => `
                                            <option value="${escapeHtml(m.j)}" ${String(m.j) === String(match.j) ? 'selected' : ''}>
                                                J${escapeHtml(m.j)} · vs ${escapeHtml(m.opponent || 'Rival')}
                                            </option>
                                        `).join('')}
                                    </select>
                                ` : ''}
                            </div>

                            <h3 class="sp-convo-match-rival">vs ${escapeHtml(match.opponent || 'Rival por confirmar')}</h3>

                            <div class="sp-convo-match-meta">
                                <div><i class="far fa-calendar-alt"></i> ${escapeHtml(match.date || 'Fecha por confirmar')} ${match.time ? '· ' + escapeHtml(match.time) : ''}</div>
                                ${convoTime ? `<div><i class="far fa-clock"></i> Citación pistas: <strong>${escapeHtml(convoTime)}</strong></div>` : ''}
                                <div><i class="fas fa-map-marker-alt"></i> ${escapeHtml(venue)}</div>
                            </div>
                        </div>
                    </section>

                    <!-- 2. TU RESPUESTA EN 1 TOQUE -->
                    <section class="sp-convo-card" aria-label="Tu disponibilidad">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                            <div>
                                <div style="font-family:'Outfit',sans-serif;font-size:0.98rem;font-weight:900;color:#0f172a;">
                                    Tu disponibilidad ${userName ? `<span style="color:#4f46e5;">(${escapeHtml(userName)})</span>` : ''}
                                </div>
                                <div style="font-size:0.75rem;color:#64748b;">
                                    ${isClosed ? 'Esta convocatoria está cerrada por el capitán.' : 'Toca una opción para avisar al capitán y al equipo.'}
                                </div>
                            </div>
                            ${myStatus && !isClosed ? `
                                <button type="button" onclick="window.TeamConvoHubView && window.TeamConvoHubView.clearMyResponse()"
                                    style="background:none;border:none;color:#64748b;font-size:0.72rem;font-weight:800;cursor:pointer;text-decoration:underline;">
                                    Borrar
                                </button>
                            ` : ''}
                        </div>

                        <div class="sp-convo-rsvp-grid">
                            <button type="button" class="sp-convo-rsvp-btn is-yes ${myStatus === 'available' ? 'active' : ''}"
                                ${isClosed ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}
                                onclick="window.TeamConvoHubView && window.TeamConvoHubView.submitMyResponse('available')">
                                <i class="fas fa-check-circle"></i>
                                <strong>VOY</strong>
                                <span>Disponible</span>
                            </button>
                            <button type="button" class="sp-convo-rsvp-btn is-maybe ${myStatus === 'conditional' ? 'active' : ''}"
                                ${isClosed ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}
                                onclick="window.TeamConvoHubView && window.TeamConvoHubView.submitMyResponse('conditional')">
                                <i class="fas fa-question-circle"></i>
                                <strong>DUDA</strong>
                                <span>Si hace falta</span>
                            </button>
                            <button type="button" class="sp-convo-rsvp-btn is-no ${myStatus === 'unavailable' ? 'active' : ''}"
                                ${isClosed ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}
                                onclick="window.TeamConvoHubView && window.TeamConvoHubView.submitMyResponse('unavailable')">
                                <i class="fas fa-times-circle"></i>
                                <strong>NO PUEDO</strong>
                                <span>Baja</span>
                            </button>
                        </div>

                        ${!isClosed ? `
                            <div class="sp-convo-note-row">
                                <input type="text" id="sp-convo-my-note" class="sp-convo-note-input"
                                    placeholder="Nota opcional (ej: llevo coche, llego 5 min justo...)"
                                    value="${escapeHtml(myNote)}">
                            </div>
                        ` : ''}

                        <div id="sp-convo-feedback" style="display:none;margin-top:10px;padding:9px 12px;border-radius:11px;border:1px solid #86efac;font-size:0.78rem;font-weight:800;text-align:center;"></div>
                    </section>

                    <!-- 3. SEMÁFORO DE EQUIPO Y LISTAS EN TIEMPO REAL -->
                    <section class="sp-convo-card" aria-label="Estado de la convocatoria">
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                            <div style="font-family:'Outfit',sans-serif;font-size:0.98rem;font-weight:900;color:#0f172a;">
                                Estado del Equipo (${confirmedCount}/${minRequired} mínimo)
                            </div>
                            <span style="font-size:0.74rem;font-weight:850;color:${quorumOk ? '#15803d' : '#b45309'};background:${quorumOk ? '#dcfce7' : '#fef3c7'};padding:3px 10px;border-radius:999px;">
                                ${quorumOk ? '✅ 3 Parejas cubiertas' : `⚠️ Faltan ${Math.max(0, minRequired - confirmedCount)} para 3 parejas`}
                            </span>
                        </div>

                        <div class="sp-convo-quorum-bar">
                            <div class="sp-convo-quorum-fill" style="width:${quorumPct}%;background:${quorumOk ? '#16a34a' : '#f59e0b'};"></div>
                        </div>

                        <div class="sp-convo-lists-grid">
                            <div class="sp-convo-list-box">
                                <div class="sp-convo-list-head" style="color:#15803d;">
                                    <span><i class="fas fa-check-circle"></i> Confirmados</span>
                                    <span>${available.length}</span>
                                </div>
                                ${renderPlayerList(available, 'Aún no hay confirmados.')}
                            </div>

                            <div class="sp-convo-list-box">
                                <div class="sp-convo-list-head" style="color:#b45309;">
                                    <span><i class="fas fa-question-circle"></i> Dudas / Reserva</span>
                                    <span>${conditional.length}</span>
                                </div>
                                ${renderPlayerList(conditional, 'Sin dudas registradas.')}
                            </div>

                            <div class="sp-convo-list-box">
                                <div class="sp-convo-list-head" style="color:#b91c1c;">
                                    <span><i class="fas fa-times-circle"></i> Bajas</span>
                                    <span>${unavailable.length}</span>
                                </div>
                                ${renderPlayerList(unavailable, 'Ninguna baja.')}
                            </div>

                            <div class="sp-convo-list-box">
                                <div class="sp-convo-list-head" style="color:#475569;">
                                    <span><i class="fas fa-hourglass-half"></i> Sin responder</span>
                                    <span>${pending.length}</span>
                                </div>
                                ${renderPlayerList(pending, '¡Todo el equipo ha respondido! 🎉')}
                            </div>
                        </div>
                    </section>

                    <!-- 4. ACCIONES DE CAPITÁN Y WHATSAPP -->
                    <section class="sp-convo-card" aria-label="Compartir y gestión de convocatoria">
                        <div class="sp-convo-actions-bar">
                            <button type="button" class="sp-convo-btn-wa" onclick="window.TeamConvoHubView && window.TeamConvoHubView.shareWhatsApp()">
                                <i class="fab fa-whatsapp" style="font-size:1.15rem;"></i>
                                <span>Enviar Convocatoria por WhatsApp</span>
                            </button>

                            <button type="button" class="sp-convo-btn-sec" onclick="window.TeamConvoHubView && window.TeamConvoHubView.copyShareLink()">
                                <i class="fas fa-link"></i> Copiar enlace RSVP
                            </button>

                            ${pending.length > 0 ? `
                                <button type="button" class="sp-convo-btn-sec" onclick="window.TeamConvoHubView && window.TeamConvoHubView.remindPendingWhatsApp()">
                                    <i class="fas fa-bell"></i> Recordar pendientes (${pending.length})
                                </button>
                            ` : `
                                <button type="button" class="sp-convo-btn-sec" onclick="window.TeamView && window.TeamView.openNextMatchesSummaryModal()">
                                    <i class="fas fa-image"></i> Ver Cartel HD
                                </button>
                            `}

                            ${isStaff ? `
                                <button type="button" class="sp-convo-btn-dark" style="grid-column: 1 / -1;" onclick="window.TeamConvoHubView && window.TeamConvoHubView.toggleConvoLock()">
                                    <i class="fas ${isClosed ? 'fa-lock-open' : 'fa-lock'}"></i>
                                    <span>${isClosed ? 'Reabrir Convocatoria (Capitán)' : 'Cerrar Convocatoria (Capitán)'}</span>
                                </button>
                            ` : ''}
                        </div>
                    </section>
                </div>
            `;
        }
    }

    window.TeamConvoHubView = new TeamConvoHubViewClass();
})();
