/**
 * TeamPdfReportService.js
 * Motor Editorial A4 de Informes, Vista Previa e Impresión PDF para Equipos — SomosPádel BCN.
 *
 * Funcionalidades:
 * 1. Informe completo de 1 equipo o Dossier completo de toda la temporada del club.
 * 2. Modal interactivo con vista previa en vivo (escala A4) y secciones configurables:
 *    - Resumen & KPIs + Calculadora de Objetivo
 *    - Clasificación Oficial de Grupo
 *    - Resultados y Calendario de Jornadas
 *    - Plantilla Oficial y Puntos
 *    - Desglose de Eliminatorias y Rendimiento Casa/Fuera
 * 3. Impresión/Guardado a PDF mediante iframe oculto con @page A4 portrait,
 *    reglas anti-corte de filas/bloques y nombre de archivo sugerido automático.
 *
 * Expuesto globalmente en `window.TeamPdfReportService`.
 */
(function (global) {
    'use strict';

    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normStr(s) {
        return String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function canonicalName(s) {
        return normStr(s)
            .replace(/\balejandro\b/g, 'alex')
            .replace(/\bmiquel\b/g, 'miguel')
            .replace(/\bcristina\b/g, 'cris')
            .replace(/\bantonio\b/g, 'toni')
            .replace(/\bguasch\b/g, 'guash');
    }

    function namesMatch(a, b) {
        const ua = canonicalName(a);
        const ub = canonicalName(b);
        if (!ua || !ub || ua.length < 3 || ub.length < 3) return false;
        if (ua === ub || ua.includes(ub) || ub.includes(ua)) return true;
        const pa = ua.split(' ').filter(Boolean);
        const pb = ub.split(' ').filter(Boolean);
        return pa.length >= 2 && pb.length >= 2 && pa[0] === pb[0] && pa.includes(pb[1]);
    }

    function absAssetUrl(relPath) {
        try {
            if (typeof window !== 'undefined' && window.location && window.location.href) {
                return new URL(relPath, window.location.href).href;
            }
        } catch (e) {}
        return relPath;
    }

    class TeamPdfReportService {
        constructor() {
            this.state = {
                mode: 'team', // 'team' | 'club'
                teamId: null,
                seasonId: null,
                includeSummary: true,
                includeStandings: true,
                includeSchedule: true,
                includeRoster: true,
                includeStats: true
            };
        }

        _getTeams() {
            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            if (tv && Array.isArray(tv.lastTeams) && tv.lastTeams.length > 0) return tv.lastTeams;
            if (typeof window !== 'undefined' && Array.isArray(window.ClubTeamsData) && window.ClubTeamsData.length > 0) {
                return window.ClubTeamsData;
            }
            return [];
        }

        _getSeasonContext(seasonId = null) {
            const svc = typeof window !== 'undefined' ? window.TeamSeasonService : null;
            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            const sid = String(seasonId || (tv && tv.currentSeasonId) || (svc ? svc.getSelectedSeasonId() : '2026'));
            if (svc && typeof svc.getSeasonContext === 'function') {
                return svc.getSeasonContext(sid);
            }
            return {
                seasonId: sid,
                season: { id: sid, label: `Temporada ${sid}`, shortLabel: sid, leagueName: 'Lliga GuinotPrunera' },
                phase: sid === '2026' ? 'archived' : 'live',
                statusPill: sid === '2026' ? 'Histórico' : 'En curso',
                periodLabel: sid,
                yearNum: sid
            };
        }

        _getMetrics(team) {
            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            if (tv && typeof tv.computeTeamMetrics === 'function') {
                return tv.computeTeamMetrics(team);
            }
            const st = team.stats || {};
            const totalWins = Number(st.pg) || 0;
            const totalLosses = Number(st.pp) || 0;
            const totalPlayed = Number(st.pj) || (totalWins + totalLosses);
            return {
                winRate: totalPlayed > 0 ? Math.round((totalWins / totalPlayed) * 100) : 0,
                totalPlayed,
                totalWins,
                totalLosses,
                homeWins: 0,
                homePlayed: 0,
                homeWinRate: 0,
                awayWins: 0,
                awayPlayed: 0,
                awayWinRate: 0,
                streak: [],
                breakdown: { w30: 0, w21: 0, l12: 0, l03: 0 },
                pendingMatch: null,
                remainingMatches: 0,
                leaderPts: team.points || 0,
                diffToLeader: 0,
                totalGroupTeams: (team.groupStandings || []).length || 8,
                rank: parseInt(team.ranking || team.pos, 10) || 0,
                zone: 'mid',
                avgPts: totalPlayed > 0 ? ((team.points || 0) / totalPlayed).toFixed(1) : '0.0'
            };
        }

        _getPromo(team, metrics) {
            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            if (tv && typeof tv.computePromotionMath === 'function') {
                return tv.computePromotionMath(team, metrics);
            }
            return {
                headline: `Posición #${metrics.rank || '-'}`,
                detail: `${team.points || 0} pts (${metrics.totalWins}V-${metrics.totalLosses}D)`,
                tone: 'mid',
                progressPct: 100
            };
        }

        _getMatchResult(match) {
            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            if (tv && typeof tv.getMatchResult === 'function') {
                return tv.getMatchResult(match);
            }
            return { valid: false };
        }

        _getMatchVenue(match) {
            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            if (tv && typeof tv.getMatchVenue === 'function') {
                return tv.getMatchVenue(match);
            }
            return String(match?.location || match?.venue || 'Club por definir').trim() || 'Club por definir';
        }

        _shortName(name) {
            return String(name || 'Equipo').replace(/SOMOS\s+P[AÁ]DEL\s*(BCN)?/i, '').trim() || String(name || 'Equipo');
        }

        openTeamReport(teamId = null, seasonId = null) {
            const teams = this._getTeams();
            const targetId = teamId || (teams[0] ? teams[0].id : null);
            this.openPdfModal({ mode: 'team', teamId: targetId, seasonId });
        }

        openClubReport(seasonId = null) {
            const teams = this._getTeams();
            this.openPdfModal({ mode: 'club', teamId: teams[0] ? teams[0].id : null, seasonId });
        }

        openPdfModal({ mode = 'team', teamId = null, seasonId = null } = {}) {
            const teams = this._getTeams();
            const ctx = this._getSeasonContext(seasonId);

            this.state.mode = mode === 'club' ? 'club' : 'team';
            this.state.seasonId = ctx.seasonId;
            this.state.teamId = (teamId && teams.some(t => t.id === teamId))
                ? teamId
                : (teams[0] ? teams[0].id : null);

            if (typeof document === 'undefined') return;
            const existing = document.getElementById('tp-pdf-modal-overlay');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'tp-pdf-modal-overlay';
            overlay.className = 'tp-pdf-overlay';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.closePdfModal();
            });

            document.body.appendChild(overlay);
            document.body.style.overflow = 'hidden';

            if (window.PlayerView?.haptic) window.PlayerView.haptic(15);
            this._renderModalContent();
        }

        closePdfModal() {
            const existing = document.getElementById('tp-pdf-modal-overlay');
            if (existing) existing.remove();
            const sheet = document.getElementById('team-hub-sheet');
            if (!sheet) {
                document.body.style.overflow = '';
            }
        }

        setOption(key, value) {
            this.state[key] = value;
            if (key === 'mode' && value === 'team' && !this.state.teamId) {
                const teams = this._getTeams();
                if (teams[0]) this.state.teamId = teams[0].id;
            }
            this._renderModalContent();
        }

        _renderModalContent() {
            const overlay = document.getElementById('tp-pdf-modal-overlay');
            if (!overlay) return;

            const teams = this._getTeams();
            const ctx = this._getSeasonContext(this.state.seasonId);
            const selectedTeam = teams.find(t => t.id === this.state.teamId) || teams[0] || null;
            const previewBodyHtml = this.buildReportBodyHtml({
                mode: this.state.mode,
                teams,
                selectedTeam,
                ctx,
                options: this.state
            });

            overlay.innerHTML = `
                <div class="tp-pdf-modal">
                    <div class="tp-pdf-head">
                        <div style="min-width:0;">
                            <div class="tp-pdf-eyebrow"><i class="fas fa-file-pdf"></i> INFORME EDITORIAL A4 · TEMP. ${esc(ctx.yearNum)}</div>
                            <h2 class="tp-pdf-title">Imprimir / Exportar PDF</h2>
                        </div>
                        <button type="button" class="tp-pdf-close" onclick="window.TeamPdfReportService.closePdfModal()" aria-label="Cerrar">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <div class="tp-pdf-controls">
                        <div class="tp-pdf-scope-row">
                            <button type="button"
                                    class="tp-pdf-scope-btn ${this.state.mode === 'team' ? 'active' : ''}"
                                    onclick="window.TeamPdfReportService.setOption('mode', 'team')">
                                <i class="fas fa-shield-alt"></i> 1 Equipo
                            </button>
                            <button type="button"
                                    class="tp-pdf-scope-btn ${this.state.mode === 'club' ? 'active' : ''}"
                                    onclick="window.TeamPdfReportService.setOption('mode', 'club')">
                                <i class="fas fa-layer-group"></i> Todo el Club (${teams.length})
                            </button>
                        </div>

                        ${this.state.mode === 'team' && teams.length > 0 ? `
                            <select class="tp-pdf-select" onchange="window.TeamPdfReportService.setOption('teamId', this.value)">
                                ${teams.map(t => `<option value="${esc(t.id)}" ${selectedTeam && t.id === selectedTeam.id ? 'selected' : ''}>${esc(t.name)} (${esc(t.category)})</option>`).join('')}
                            </select>
                        ` : ''}

                        <div class="tp-pdf-checks">
                            <label class="tp-pdf-check">
                                <input type="checkbox" ${this.state.includeSummary ? 'checked' : ''} onchange="window.TeamPdfReportService.setOption('includeSummary', this.checked)">
                                <span>Resumen y KPIs</span>
                            </label>
                            <label class="tp-pdf-check">
                                <input type="checkbox" ${this.state.includeStandings ? 'checked' : ''} onchange="window.TeamPdfReportService.setOption('includeStandings', this.checked)">
                                <span>Clasificación</span>
                            </label>
                            <label class="tp-pdf-check">
                                <input type="checkbox" ${this.state.includeSchedule ? 'checked' : ''} onchange="window.TeamPdfReportService.setOption('includeSchedule', this.checked)">
                                <span>Resultados y Calendario</span>
                            </label>
                            <label class="tp-pdf-check">
                                <input type="checkbox" ${this.state.includeRoster ? 'checked' : ''} onchange="window.TeamPdfReportService.setOption('includeRoster', this.checked)">
                                <span>Plantilla</span>
                            </label>
                            <label class="tp-pdf-check">
                                <input type="checkbox" ${this.state.includeStats ? 'checked' : ''} onchange="window.TeamPdfReportService.setOption('includeStats', this.checked)">
                                <span>Estadísticas</span>
                            </label>
                        </div>
                    </div>

                    <div class="tp-pdf-preview-scroll">
                        <div class="tp-pdf-sheet-preview">
                            ${previewBodyHtml}
                        </div>
                    </div>

                    <div class="tp-pdf-actions">
                        <button type="button" class="tp-pdf-btn-cancel" onclick="window.TeamPdfReportService.closePdfModal()">
                            Cerrar
                        </button>
                        <button type="button" class="tp-pdf-btn-print" onclick="window.TeamPdfReportService.printCurrentReport()">
                            <i class="fas fa-print"></i> Imprimir / Guardar PDF
                        </button>
                    </div>
                </div>
            `;
        }

        _buildTeamSectionHtml(team, ctx, opts, pageBreakBefore = false) {
            const m = this._getMetrics(team);
            const promo = this._getPromo(team, m);
            const standings = Array.isArray(team.groupStandings) ? team.groupStandings : [];
            const schedule = Array.isArray(team.schedule)
                ? [...team.schedule].sort((a, b) => (parseInt(a.j, 10) || 0) - (parseInt(b.j, 10) || 0))
                : [];
            const roster = Array.isArray(team.roster)
                ? [...team.roster].sort((a, b) => (parseFloat(b.pts) || 0) - (parseFloat(a.pts) || 0))
                : [];
            const maxPts = roster.length > 0 ? Math.max(...roster.map(p => parseFloat(p.pts) || 0)) : 0;

            const cleanCap = (typeof window !== 'undefined' && window.getTeamCaptain) ? window.getTeamCaptain(team) : (team.captain || 'Por definir');
            const cleanSub = (typeof window !== 'undefined' && window.getTeamSubcaptain) ? window.getTeamSubcaptain(team) : (team.subcaptain || 'Por definir');
            const logoUrl = absAssetUrl(team.logo || 'img/logo_somospadel.png');
            const issuedStr = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const leaderPts = standings.length > 0 ? (parseInt(standings[0].pts, 10) || 0) : (team.points || 0);

            const tv = typeof window !== 'undefined' ? window.TeamView : null;
            const teamMov = (tv && tv.seasonMovements && tv.seasonMovements.hasPrevious && tv.seasonMovements.byTeam)
                ? tv.seasonMovements.byTeam[team.id]
                : null;
            const joinedSet = new Set((teamMov?.joined || []).map(x => normStr(x.name)));
            const switchedSet = new Set((teamMov?.switchedIn || []).map(x => normStr(x.name)));

            const summaryHtml = opts.includeSummary ? `
                <section class="pdf-section pdf-keep">
                    <div class="pdf-sec-title">RESUMEN DE SITUACIÓN Y OBJETIVO</div>
                    <div class="pdf-kpi-row">
                        <div class="pdf-kpi"><span>Posición</span><strong>#${m.rank || '-'}</strong></div>
                        <div class="pdf-kpi"><span>Puntos</span><strong>${team.points || 0}</strong></div>
                        <div class="pdf-kpi"><span>Balance G-P</span><strong class="c-green">${m.totalWins}-${m.totalLosses}</strong></div>
                        <div class="pdf-kpi"><span>% Victorias</span><strong>${m.winRate}%</strong></div>
                        <div class="pdf-kpi"><span>Media/J</span><strong>${m.avgPts}</strong></div>
                        <div class="pdf-kpi"><span>Casa / Fuera</span><strong>${m.homeWinRate}% / ${m.awayWinRate}%</strong></div>
                    </div>
                    <div class="pdf-promo-box tone-${esc(promo.tone)}">
                        <strong>${esc(promo.headline)}</strong>
                        <span>${esc(promo.detail)}</span>
                    </div>
                </section>
            ` : '';

            const standingsHtml = opts.includeStandings ? `
                <section class="pdf-section pdf-keep">
                    <div class="pdf-sec-title">CLASIFICACIÓN OFICIAL · ${esc(team.group || team.category || 'GRUPO')}</div>
                    ${standings.length > 0 ? `
                        <table class="pdf-table">
                            <thead>
                                <tr>
                                    <th class="col-pos">#</th>
                                    <th class="col-left">Equipo</th>
                                    <th>PJ</th>
                                    <th>G</th>
                                    <th>P</th>
                                    <th>PTS</th>
                                    <th>DIF</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${standings.map((s, idx) => {
                                    const pos = parseInt(s.pos, 10) || (idx + 1);
                                    const isMe = !!s.isCurrent;
                                    const pts = parseInt(s.pts, 10) || 0;
                                    const pp = s.pp !== undefined ? s.pp : Math.max(0, (s.pj || 0) - (s.pg || 0));
                                    const diff = idx === 0 ? 'Líder' : `${pts - leaderPts}`;
                                    const zoneCls = pos <= 2 ? 'zone-top' : (standings.length >= 5 && pos >= standings.length - 1 ? 'zone-low' : '');
                                    return `
                                        <tr class="${isMe ? 'row-me' : ''} ${zoneCls}">
                                            <td class="col-pos"><strong>${pos}</strong></td>
                                            <td class="col-left">${esc(s.team || '')}</td>
                                            <td>${s.pj ?? '-'}</td>
                                            <td>${s.pg ?? '-'}</td>
                                            <td>${pp}</td>
                                            <td><strong>${pts}</strong></td>
                                            <td>${esc(diff)}</td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    ` : `<div class="pdf-empty">Clasificación aún no publicada para esta temporada.</div>`}
                </section>
            ` : '';

            const scheduleHtml = opts.includeSchedule ? `
                <section class="pdf-section">
                    <div class="pdf-sec-title">RESULTADOS Y CALENDARIO DE JORNADAS (${schedule.length})</div>
                    ${schedule.length > 0 ? `
                        <table class="pdf-table pdf-table-sched">
                            <thead>
                                <tr>
                                    <th class="col-j">J</th>
                                    <th class="col-left">Fecha / Hora</th>
                                    <th class="col-left">Sede / Loc.</th>
                                    <th class="col-left">Rival</th>
                                    <th>Resultado</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${schedule.map(mt => {
                                    const isBye = String(mt.opponent || '').toUpperCase().includes('BYE');
                                    const res = this._getMatchResult(mt);
                                    const isHome = mt.isHome !== false;
                                    const venue = this._getMatchVenue(mt);
                                    let badgeCls = 'st-pend';
                                    let badgeTxt = isBye ? 'DESCANSO' : 'PENDIENTE';
                                    if (res.valid) {
                                        badgeCls = res.isWin ? 'st-win' : 'st-loss';
                                        badgeTxt = `${res.isWin ? 'V' : 'D'} ${res.displayScore}`;
                                    }
                                    return `
                                        <tr>
                                            <td class="col-j"><strong>J${esc(mt.j)}</strong></td>
                                            <td class="col-left">${esc(mt.date || 'TBD')}${mt.time ? ` · ${esc(mt.time)}` : ''}</td>
                                            <td class="col-left">${isBye ? '-' : `${isHome ? 'Casa' : 'Fuera'} · ${esc(venue)}`}</td>
                                            <td class="col-left"><strong>${isBye ? 'Jornada de Descanso (BYE)' : esc(mt.opponent || 'Por definir')}</strong></td>
                                            <td><span class="pdf-res-pill ${badgeCls}">${esc(badgeTxt)}</span></td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    ` : `<div class="pdf-empty">Calendario pendiente de asignación.</div>`}
                </section>
            ` : '';

            const rosterHtml = opts.includeRoster ? `
                <section class="pdf-section pdf-keep">
                    <div class="pdf-sec-title">PLANTILLA OFICIAL Y PUNTOS (${roster.length} JUGADORES)</div>
                    ${roster.length > 0 ? `
                        <div class="pdf-roster-grid">
                            ${roster.map((p, idx) => {
                                const pName = typeof p === 'string' ? p : (p.name || 'Jugador');
                                const pPts = Math.round(parseFloat(typeof p === 'object' ? p.pts : 0) || 0);
                                const isCap = cleanCap && !cleanCap.toLowerCase().includes('definir') && namesMatch(pName, cleanCap);
                                const isSub = !isCap && cleanSub && !cleanSub.toLowerCase().includes('definir') && !cleanSub.toLowerCase().includes('pendiente') && namesMatch(pName, cleanSub);
                                const isMvp = maxPts > 0 && pPts === Math.round(maxPts);
                                const pNorm = normStr(pName);
                                const movTag = joinedSet.has(pNorm) ? 'NUEVO' : (switchedSet.has(pNorm) ? 'CAMBIO' : '');
                                return `
                                    <div class="pdf-roster-item">
                                        <span class="pdf-r-rank">#${idx + 1}</span>
                                        <span class="pdf-r-name">${esc(pName)}</span>
                                        <span class="pdf-r-tags">
                                            ${isCap ? '<em class="tag-cap">CAP</em>' : ''}
                                            ${isSub ? '<em class="tag-sub">SUB</em>' : ''}
                                            ${isMvp ? '<em class="tag-mvp">MVP</em>' : ''}
                                            ${movTag ? `<em class="tag-mov">${movTag}</em>` : ''}
                                        </span>
                                        <strong class="pdf-r-pts">${pPts} pts</strong>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    ` : `<div class="pdf-empty">Sin jugadores registrados.</div>`}
                </section>
            ` : '';

            const statsHtml = opts.includeStats ? `
                <section class="pdf-section pdf-keep">
                    <div class="pdf-sec-title">DESGLOSE DE ELIMINATORIAS Y LOCALÍA</div>
                    <div class="pdf-stats-grid">
                        <div class="pdf-bd-card w30"><strong>${m.breakdown.w30}</strong><span>3-0 Victoria</span></div>
                        <div class="pdf-bd-card w21"><strong>${m.breakdown.w21}</strong><span>2-1 Victoria</span></div>
                        <div class="pdf-bd-card l12"><strong>${m.breakdown.l12}</strong><span>1-2 Derrota</span></div>
                        <div class="pdf-bd-card l03"><strong>${m.breakdown.l03}</strong><span>0-3 Derrota</span></div>
                    </div>
                    <div class="pdf-split-bars">
                        <div class="pdf-split-row">
                            <span>En Casa (${m.homeWins}V - ${Math.max(0, m.homePlayed - m.homeWins)}D)</span>
                            <div class="pdf-bar-track"><div class="pdf-bar-fill home" style="width:${m.homeWinRate}%;"></div></div>
                            <strong>${m.homeWinRate}%</strong>
                        </div>
                        <div class="pdf-split-row">
                            <span>Visitante (${m.awayWins}V - ${Math.max(0, m.awayPlayed - m.awayWins)}D)</span>
                            <div class="pdf-bar-track"><div class="pdf-bar-fill away" style="width:${m.awayWinRate}%;"></div></div>
                            <strong>${m.awayWinRate}%</strong>
                        </div>
                    </div>
                </section>
            ` : '';

            return `
                <article class="pdf-team-page ${pageBreakBefore ? 'pdf-page-break' : ''}">
                    <header class="pdf-header">
                        <div class="pdf-brand-left">
                            <img src="${esc(logoUrl)}" alt="SomosPádel BCN" class="pdf-logo" onerror="this.style.display='none';">
                            <div>
                                <div class="pdf-club-kicker">SOMOSPÁDEL BARCELONA · ${esc(ctx.season.leagueName || 'LLIGA GUINOTPRUNERA')}</div>
                                <h1 class="pdf-team-h1">${esc(team.name)}</h1>
                                <div class="pdf-team-meta">
                                    <span>${esc(team.category || '')}</span>
                                    <span>•</span>
                                    <span>${esc((team.division || '').replace(/\n/g, ' '))}</span>
                                    <span>•</span>
                                    <span>${esc(team.group || 'Grupo Oficial')}</span>
                                </div>
                                <div class="pdf-team-caps">
                                    <span>Capitán: <strong>${esc(cleanCap)}</strong></span>
                                    <span>•</span>
                                    <span>Subcapitán: <strong>${esc(cleanSub)}</strong></span>
                                </div>
                            </div>
                        </div>
                        <div class="pdf-brand-right">
                            <div class="pdf-season-pill">${esc(ctx.season.label || ('Temporada ' + ctx.yearNum))} · ${esc(ctx.statusPill)}</div>
                            <div class="pdf-rank-box">
                                <span class="lbl">POSICIÓN</span>
                                <strong>#${m.rank || '-'}</strong>
                                <span class="pts">${team.points || 0} PTS</span>
                            </div>
                            <div class="pdf-date">Emitido: ${esc(issuedStr)}</div>
                        </div>
                    </header>

                    ${summaryHtml}
                    ${standingsHtml}
                    ${scheduleHtml}
                    ${rosterHtml}
                    ${statsHtml}

                    <footer class="pdf-footer">
                        <span>SomosPádel Barcelona · Dossier Oficial de Equipos (${esc(ctx.season.label)})</span>
                        <span>${esc(this._shortName(team.name))}</span>
                    </footer>
                </article>
            `;
        }

        _buildClubCoverHtml(teams, ctx) {
            const logoUrl = absAssetUrl('img/logo_somospadel.png');
            const issuedStr = new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
            let totalPlayed = 0, totalWins = 0, totalPoints = 0, top2 = 0;

            const rows = teams.map(t => {
                const m = this._getMetrics(t);
                totalPlayed += m.totalPlayed;
                totalWins += m.totalWins;
                totalPoints += (Number(t.points) || 0);
                if (m.rank > 0 && m.rank <= 2) top2++;
                const cap = (typeof window !== 'undefined' && window.getTeamCaptain) ? window.getTeamCaptain(t) : (t.captain || 'Por definir');
                return { team: t, m, cap };
            });

            const clubWinRate = totalPlayed > 0 ? Math.round((totalWins / totalPlayed) * 100) : 0;

            return `
                <article class="pdf-team-page">
                    <header class="pdf-header">
                        <div class="pdf-brand-left">
                            <img src="${esc(logoUrl)}" alt="SomosPádel BCN" class="pdf-logo" onerror="this.style.display='none';">
                            <div>
                                <div class="pdf-club-kicker">DOSSIER GENERAL DEL CLUB · ${esc(ctx.season.leagueName || 'LLIGA GUINOTPRUNERA')}</div>
                                <h1 class="pdf-team-h1">Equipos SomosPádel · ${esc(ctx.yearNum)}</h1>
                                <div class="pdf-team-meta">
                                    <span>${esc(ctx.season.label)}</span>
                                    <span>•</span>
                                    <span>${esc(ctx.periodLabel)}</span>
                                    <span>•</span>
                                    <span>${esc(ctx.statusPill)}</span>
                                </div>
                            </div>
                        </div>
                        <div class="pdf-brand-right">
                            <div class="pdf-season-pill">${teams.length} EQUIPOS</div>
                            <div class="pdf-date">Emitido: ${esc(issuedStr)}</div>
                        </div>
                    </header>

                    <section class="pdf-section pdf-keep">
                        <div class="pdf-sec-title">BALANCE GLOBAL DEL CLUB</div>
                        <div class="pdf-kpi-row" style="grid-template-columns:repeat(4,1fr);">
                            <div class="pdf-kpi"><span>Equipos</span><strong>${teams.length}</strong></div>
                            <div class="pdf-kpi"><span>En Top 2</span><strong>${top2}</strong></div>
                            <div class="pdf-kpi"><span>% Victorias</span><strong class="c-green">${clubWinRate}%</strong></div>
                            <div class="pdf-kpi"><span>Puntos Totales</span><strong>${totalPoints}</strong></div>
                        </div>
                    </section>

                    <section class="pdf-section">
                        <div class="pdf-sec-title">CUADRO RESUMEN DE EQUIPOS</div>
                        <table class="pdf-table">
                            <thead>
                                <tr>
                                    <th class="col-pos">Pos</th>
                                    <th class="col-left">Equipo</th>
                                    <th class="col-left">Categoría</th>
                                    <th class="col-left">Capitán</th>
                                    <th>PJ</th>
                                    <th>G-P</th>
                                    <th>%</th>
                                    <th>PTS</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rows.map(({ team, m, cap }) => `
                                    <tr class="${m.rank > 0 && m.rank <= 2 ? 'row-me zone-top' : ''}">
                                        <td class="col-pos"><strong>#${m.rank || '-'}</strong></td>
                                        <td class="col-left"><strong>${esc(team.name)}</strong></td>
                                        <td class="col-left">${esc(team.category || '')} · ${esc((team.division || '').replace(/\n/g, ' '))}</td>
                                        <td class="col-left">${esc(cap)}</td>
                                        <td>${m.totalPlayed}</td>
                                        <td>${m.totalWins}-${m.totalLosses}</td>
                                        <td>${m.winRate}%</td>
                                        <td><strong>${team.points || 0}</strong></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </section>

                    <footer class="pdf-footer">
                        <span>SomosPádel Barcelona · Resumen Oficial de Temporada ${esc(ctx.yearNum)}</span>
                        <span>Portada</span>
                    </footer>
                </article>
            `;
        }

        buildReportBodyHtml({ mode, teams, selectedTeam, ctx, options }) {
            const list = Array.isArray(teams) ? teams : [];
            if (mode === 'club') {
                if (list.length === 0) return '<div class="pdf-empty">No hay equipos disponibles en esta temporada.</div>';
                const cover = this._buildClubCoverHtml(list, ctx);
                const pages = list.map(t => this._buildTeamSectionHtml(t, ctx, options, true)).join('');
                return cover + pages;
            }
            const target = selectedTeam || list[0];
            if (!target) return '<div class="pdf-empty">Selecciona un equipo para generar el informe.</div>';
            return this._buildTeamSectionHtml(target, ctx, options, false);
        }

        getPrintableCss() {
            return `
                @page { size: A4 portrait; margin: 11mm 12mm; }
                * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                body {
                    margin: 0;
                    padding: 0;
                    font-family: 'Outfit', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                    color: #0f172a;
                    background: #ffffff;
                    font-size: 11px;
                    line-height: 1.38;
                }
                .pdf-team-page {
                    background: #ffffff;
                    padding: 0;
                }
                .pdf-page-break {
                    page-break-before: always;
                    break-before: page;
                }
                .pdf-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 14px;
                    padding: 12px 14px;
                    border-radius: 12px;
                    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
                    color: #ffffff;
                    margin-bottom: 12px;
                    border-bottom: 3px solid #ccff00;
                    break-inside: avoid;
                    page-break-inside: avoid;
                }
                .pdf-brand-left { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; }
                .pdf-logo { width: 46px; height: 46px; border-radius: 10px; background: #fff; padding: 4px; object-fit: contain; flex-shrink: 0; }
                .pdf-club-kicker { font-size: 9px; font-weight: 900; letter-spacing: 0.7px; color: #ccff00; text-transform: uppercase; margin-bottom: 2px; }
                .pdf-team-h1 { margin: 0 0 3px; font-size: 17px; font-weight: 900; color: #ffffff; line-height: 1.15; }
                .pdf-team-meta, .pdf-team-caps { display: flex; flex-wrap: wrap; gap: 5px; font-size: 10px; color: #cbd5e1; font-weight: 600; }
                .pdf-team-caps strong { color: #ffffff; }
                .pdf-brand-right { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; flex-shrink: 0; }
                .pdf-season-pill { background: rgba(204,255,0,0.16); color: #ccff00; border: 1px solid rgba(204,255,0,0.45); border-radius: 999px; padding: 2px 9px; font-size: 9px; font-weight: 900; text-transform: uppercase; }
                .pdf-rank-box { background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); border-radius: 9px; padding: 4px 10px; text-align: center; }
                .pdf-rank-box .lbl { display: block; font-size: 7.5px; color: #cbd5e1; font-weight: 800; }
                .pdf-rank-box strong { display: block; font-size: 15px; font-weight: 950; color: #ccff00; line-height: 1.05; }
                .pdf-rank-box .pts { font-size: 8.5px; font-weight: 800; color: #ffffff; }
                .pdf-date { font-size: 8.5px; color: #94a3b8; font-weight: 700; }

                .pdf-section { margin-bottom: 11px; }
                .pdf-keep { break-inside: avoid; page-break-inside: avoid; }
                .pdf-sec-title {
                    font-size: 9.5px;
                    font-weight: 900;
                    letter-spacing: 0.6px;
                    text-transform: uppercase;
                    color: #0284c7;
                    border-bottom: 1.5px solid #e2e8f0;
                    padding-bottom: 3px;
                    margin-bottom: 7px;
                }

                .pdf-kpi-row {
                    display: grid;
                    grid-template-columns: repeat(6, 1fr);
                    gap: 6px;
                    margin-bottom: 7px;
                }
                .pdf-kpi {
                    background: #f8fafc;
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    padding: 6px 5px;
                    text-align: center;
                }
                .pdf-kpi span { display: block; font-size: 8px; font-weight: 800; color: #64748b; text-transform: uppercase; }
                .pdf-kpi strong { display: block; font-size: 13px; font-weight: 950; color: #0f172a; margin-top: 2px; }
                .pdf-kpi strong.c-green { color: #059669; }

                .pdf-promo-box {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    justify-content: space-between;
                    gap: 6px;
                    background: #f8fafc;
                    border: 1px solid #cbd5e1;
                    border-left: 4px solid #0284c7;
                    border-radius: 8px;
                    padding: 6px 10px;
                    font-size: 10px;
                }
                .pdf-promo-box.tone-top { background: #f0fdf4; border-left-color: #10b981; }
                .pdf-promo-box.tone-low { background: #fff7ed; border-left-color: #f59e0b; }

                .pdf-table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 10px;
                }
                .pdf-table thead { display: table-header-group; }
                .pdf-table th {
                    background: #0f172a;
                    color: #ffffff;
                    font-weight: 800;
                    font-size: 8.5px;
                    text-transform: uppercase;
                    padding: 5px 6px;
                    text-align: center;
                    border: 1px solid #0f172a;
                }
                .pdf-table td {
                    padding: 4.5px 6px;
                    border-bottom: 1px solid #e2e8f0;
                    text-align: center;
                    color: #0f172a;
                }
                .pdf-table tr { break-inside: avoid; page-break-inside: avoid; }
                .pdf-table .col-left { text-align: left; }
                .pdf-table .col-pos, .pdf-table .col-j { width: 32px; }
                .pdf-table tr.row-me { background: #ecfdf5 !important; font-weight: 800; }
                .pdf-table tr.zone-top td:first-child { border-left: 3px solid #10b981; }
                .pdf-table tr.zone-low td:first-child { border-left: 3px solid #ef4444; }

                .pdf-res-pill {
                    display: inline-block;
                    padding: 2px 7px;
                    border-radius: 999px;
                    font-size: 8.5px;
                    font-weight: 900;
                    white-space: nowrap;
                }
                .pdf-res-pill.st-win { background: #dcfce7; color: #15803d; border: 1px solid #86efac; }
                .pdf-res-pill.st-loss { background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; }
                .pdf-res-pill.st-pend { background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }

                .pdf-roster-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 4px 10px;
                }
                .pdf-roster-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 7px;
                    border: 1px solid #e2e8f0;
                    border-radius: 6px;
                    background: #f8fafc;
                    font-size: 9.5px;
                    break-inside: avoid;
                }
                .pdf-r-rank { font-weight: 900; color: #64748b; width: 22px; flex-shrink: 0; }
                .pdf-r-name { font-weight: 800; color: #0f172a; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
                .pdf-r-tags { display: inline-flex; gap: 3px; flex-shrink: 0; }
                .pdf-r-tags em { font-style: normal; font-size: 7.5px; font-weight: 900; padding: 1px 4px; border-radius: 4px; }
                .tag-cap { background: #0f172a; color: #ccff00; }
                .tag-sub { background: #e0f2fe; color: #0369a1; }
                .tag-mvp { background: #fef08a; color: #854d0e; }
                .tag-mov { background: #dcfce7; color: #15803d; }
                .pdf-r-pts { font-weight: 950; color: #059669; flex-shrink: 0; }

                .pdf-stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 6px;
                    margin-bottom: 7px;
                }
                .pdf-bd-card {
                    border: 1px solid #cbd5e1;
                    border-radius: 8px;
                    padding: 5px;
                    text-align: center;
                    background: #f8fafc;
                }
                .pdf-bd-card.w30 { background: #ecfdf5; border-color: #86efac; }
                .pdf-bd-card.w21 { background: #f0fdf4; border-color: #bbf7d0; }
                .pdf-bd-card.l12 { background: #fffbeb; border-color: #fde68a; }
                .pdf-bd-card.l03 { background: #fef2f2; border-color: #fecaca; }
                .pdf-bd-card strong { display: block; font-size: 13px; font-weight: 950; }
                .pdf-bd-card span { font-size: 8.5px; font-weight: 800; color: #475569; }

                .pdf-split-bars { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
                .pdf-split-row { display: flex; align-items: center; gap: 6px; font-size: 9.5px; font-weight: 700; }
                .pdf-split-row span { white-space: nowrap; }
                .pdf-bar-track { flex: 1; height: 7px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
                .pdf-bar-fill { height: 100%; border-radius: 999px; }
                .pdf-bar-fill.home { background: #10b981; }
                .pdf-bar-fill.away { background: #0284c7; }

                .pdf-footer {
                    display: flex;
                    justify-content: space-between;
                    font-size: 8.5px;
                    color: #64748b;
                    font-weight: 700;
                    border-top: 1px solid #e2e8f0;
                    padding-top: 5px;
                    margin-top: 8px;
                }
                .pdf-empty {
                    padding: 10px;
                    text-align: center;
                    background: #f8fafc;
                    border: 1px dashed #cbd5e1;
                    border-radius: 8px;
                    color: #64748b;
                    font-weight: 700;
                }
            `;
        }

        buildPrintableDocumentHtml(customOptions = null) {
            const opts = { ...this.state, ...(customOptions || {}) };
            const teams = this._getTeams();
            const ctx = this._getSeasonContext(opts.seasonId);
            const selectedTeam = teams.find(t => t.id === opts.teamId) || teams[0] || null;
            const titleText = opts.mode === 'club'
                ? `SomosPadel_Equipos_Temporada_${ctx.yearNum}`
                : `SomosPadel_${this._shortName(selectedTeam ? selectedTeam.name : 'Equipo').replace(/\s+/g, '_')}_Temp_${ctx.yearNum}`;

            const bodyHtml = this.buildReportBodyHtml({
                mode: opts.mode,
                teams,
                selectedTeam,
                ctx,
                options: opts
            });

            return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>${esc(titleText)}</title>
    <style>${this.getPrintableCss()}</style>
</head>
<body>
    ${bodyHtml}
</body>
</html>`;
        }

        printCurrentReport() {
            const docHtml = this.buildPrintableDocumentHtml(this.state);
            const teams = this._getTeams();
            const ctx = this._getSeasonContext(this.state.seasonId);
            const selectedTeam = teams.find(t => t.id === this.state.teamId) || teams[0] || null;
            const suggestedTitle = this.state.mode === 'club'
                ? `SomosPadel_Equipos_Temporada_${ctx.yearNum}`
                : `SomosPadel_${this._shortName(selectedTeam ? selectedTeam.name : 'Equipo').replace(/\s+/g, '_')}_Temp_${ctx.yearNum}`;

            const oldIframe = document.getElementById('tp-pdf-print-iframe');
            if (oldIframe) oldIframe.remove();

            const iframe = document.createElement('iframe');
            iframe.id = 'tp-pdf-print-iframe';
            iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(docHtml);
            doc.close();

            const origTitle = document.title;
            const doPrint = () => {
                try {
                    document.title = suggestedTitle;
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                } catch (err) {
                    console.error('❌ [TeamPdfReportService] Error al imprimir:', err);
                } finally {
                    setTimeout(() => {
                        document.title = origTitle;
                        if (iframe.parentNode) iframe.remove();
                    }, 1200);
                }
            };

            const imgs = Array.from(doc.images || []);
            if (imgs.length === 0 || imgs.every(img => img.complete)) {
                setTimeout(doPrint, 120);
            } else {
                let done = false;
                const trigger = () => {
                    if (done) return;
                    done = true;
                    setTimeout(doPrint, 100);
                };
                imgs.forEach(img => {
                    img.addEventListener('load', trigger, { once: true });
                    img.addEventListener('error', trigger, { once: true });
                });
                setTimeout(trigger, 600);
            }
        }
    }

    global.TeamPdfReportService = new TeamPdfReportService();
    console.log('📄 [TeamPdfReportService] Motor de Impresión/PDF inicializado.');
})(typeof window !== 'undefined' ? window : globalThis);
