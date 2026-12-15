/**
 * TeamView.js - Revolución Mobile-First (Broadcast Athletic Pro)
 * Hub Radar del Club + Carrusel Matchday + Top Jugadores Liga + Ficha Full-Screen con Swipe.
 */
(function () {
    class TeamView {
        constructor() {
            this.container = null;
            this.activeCategory = 'Todos';
            this.activeHubMode = 'teams'; // 'teams' | 'matchdays' | 'players' | 'movements'
            this.matchdaysFilter = 'upcoming'; // 'upcoming' | 'completed' | 'home' | 'away' | 'mine'
            this.searchQuery = '';
            this.searchOpen = false;
            this.lastTeams = [];
            this.chartsData = {};
            this.activeMyTeamIndex = 0;
            this.myHeroTabIdx = 0;
            this.myTeamSubTab = 'hoy'; // 'hoy' | 'clasif' | 'plantilla' | 'calendario' | 'datos'
            this.myTeamCalFilter = 'all'; // 'all' | 'pending' | 'completed'
            this.myTeamRosterQuery = '';
            this.currentSeasonId = null;
            this.currentSeasonContext = null;
            this.previousSeasonId = null;
            this.previousSeasonTeams = [];
            this.seasonMovements = null;

            // Estado de la Ficha Full-Screen
            this.activeSheetTeamId = null;
            this.activeSheetTab = 'resumen'; // 'resumen' | 'class' | 'sched' | 'rost' | 'stats'
            this.activeSchedFilter = 'all'; // 'all' | 'pending' | 'completed'
            this.rosterSearchQuery = '';
            this.activeChartInstance = null;
            this._touchStartX = 0;
            this._touchStartY = 0;
        }

        // ==================================================
        // 🧠 HELPERS DE DATOS Y ESTADÍSTICAS (BUGS CORREGIDOS)
        // ==================================================

        // ==================================================
        // 🧠 MOTOR MULTI-TEMPORADA, RÉCORDS Y UTILIDADES PRO
        // ==================================================

        _escHtml(str) {
            return String(str == null ? '' : str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        _normStr(s) {
            return String(s || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/\s+/g, ' ')
                .trim();
        }

        _canonicalName(s) {
            return this._normStr(s)
                .replace(/\balejandro\b/g, 'alex')
                .replace(/\bmiquel\b/g, 'miguel')
                .replace(/\bcristina\b/g, 'cris')
                .replace(/\bantonio\b/g, 'toni')
                .replace(/\bguasch\b/g, 'guash');
        }

        _namesMatch(a, b) {
            const ua = this._canonicalName(a);
            const ub = this._canonicalName(b);
            if (!ua || !ub || ua.length < 3 || ub.length < 3) return false;
            if (ua === ub || ua.includes(ub) || ub.includes(ua)) return true;
            const pa = ua.split(' ').filter(Boolean);
            const pb = ub.split(' ').filter(Boolean);
            return pa.length >= 2 && pb.length >= 2 && pa[0] === pb[0] && pa.includes(pb[1]);
        }

        getSelectedSeasonContext() {
            const svc = window.TeamSeasonService;
            const sid = String(this.currentSeasonId || (svc ? svc.getSelectedSeasonId() : '2026'));
            if (svc && typeof svc.getSeasonContext === 'function') {
                return svc.getSeasonContext(sid);
            }
            const yearMatch = sid.match(/\d{4}/);
            const yearNum = yearMatch ? parseInt(yearMatch[0], 10) : new Date().getFullYear();
            return {
                seasonId: sid,
                season: { id: sid, label: `Temporada ${sid}`, shortLabel: sid, leagueName: 'Lliga GuinotPrunera', status: sid === '2026' ? 'archived' : 'active' },
                phase: sid === '2026' ? 'archived' : 'live',
                badgeLabel: sid === '2026' ? 'HISTÓRICO OFICIAL SELLADO' : 'TEMPORADA EN CURSO',
                statusPill: sid === '2026' ? 'Histórico' : 'En curso',
                subtitle: 'Lliga GuinotPrunera',
                themeClass: sid === '2026' ? 'season-theme-archived' : 'season-theme-live',
                accentColor: sid === '2026' ? '#fbbf24' : '#ccff00',
                countdownDays: 0,
                isReadOnly: sid === '2026',
                isFuture: false,
                isLive: sid !== '2026',
                periodLabel: String(yearNum),
                yearNum
            };
        }

        getFavoriteTeamId(seasonId = null) {
            const sid = String(seasonId || this.currentSeasonId || (window.TeamSeasonService ? window.TeamSeasonService.getSelectedSeasonId() : '2026'));
            const scoped = localStorage.getItem(`favTeam_somospadel_s${sid}`);
            if (scoped) return scoped;
            const legacy = localStorage.getItem('favTeam_somospadel');
            if (legacy && (this.lastTeams || []).some(t => t.id === legacy)) return legacy;
            return null;
        }

        getCurrentAuthUser() {
            let authUser = null;
            try {
                if (window.Store && typeof window.Store.getState === 'function') authUser = window.Store.getState('currentUser');
                if (!authUser && window.currentUser) authUser = window.currentUser;
                if (!authUser) {
                    const raw = localStorage.getItem('currentUser');
                    if (raw) authUser = JSON.parse(raw);
                }
            } catch (e) {}
            return authUser;
        }

        findPlayerInTeamRoster(team, rawName) {
            if (!team || !rawName) return { found: false, player: null, index: -1, pts: 0, totalPlayers: 0, maxPts: 0 };
            const roster = Array.isArray(team.roster) ? team.roster : [];
            const sorted = [...roster].sort((a, b) => (parseFloat(b.pts) || 0) - (parseFloat(a.pts) || 0));
            const idx = sorted.findIndex(p => this._namesMatch(rawName, typeof p === 'string' ? p : p.name));
            const maxPts = sorted.length > 0 ? (parseFloat(sorted[0].pts) || 0) : 0;
            if (idx === -1) {
                return { found: false, player: null, index: -1, pts: 0, totalPlayers: sorted.length, maxPts };
            }
            const pl = sorted[idx];
            return {
                found: true,
                player: pl,
                index: idx + 1,
                pts: Math.round(parseFloat(pl.pts) || 0),
                totalPlayers: sorted.length,
                maxPts: Math.round(maxPts)
            };
        }

        parseMatchDateInfo(match, seasonYear = null) {
            if (!match || !match.date) return null;
            const raw = String(match.date).toLowerCase().trim();
            if (!raw || raw === 'tbd' || raw.includes('definir')) return null;

            const monthMap = {
                ene: 0, gen: 0, jan: 0,
                feb: 1,
                mar: 2,
                abr: 3, apr: 3,
                may: 4, mai: 4,
                jun: 5,
                jul: 6,
                ago: 7, aug: 7,
                sep: 8, set: 8,
                oct: 9,
                nov: 10,
                dic: 11, des: 11, dec: 11
            };
            const dayMatch = raw.match(/\b(\d{1,2})\b/);
            if (!dayMatch) return null;
            const day = parseInt(dayMatch[1], 10);
            let monthIdx = -1;
            const tokens = raw.split(/[\s\/\-]+/);
            for (const tk of tokens) {
                const key = tk.slice(0, 3);
                if (Object.prototype.hasOwnProperty.call(monthMap, key)) {
                    monthIdx = monthMap[key];
                    break;
                }
            }
            if (monthIdx === -1) return null;

            const yr = parseInt(seasonYear, 10) || this.getSelectedSeasonContext().yearNum || new Date().getFullYear();
            let hour = 12, min = 0;
            const timeMatch = String(match.time || '').match(/(\d{1,2}):(\d{2})/);
            if (timeMatch) {
                hour = parseInt(timeMatch[1], 10);
                min = parseInt(timeMatch[2], 10);
            }
            const dateObj = new Date(yr, monthIdx, day, hour, min, 0);
            if (isNaN(dateObj.getTime())) return null;
            return dateObj;
        }

        getCountdownBadge(match, seasonYear = null) {
            const dt = this.parseMatchDateInfo(match, seasonYear);
            if (!dt) return { text: `Jornada ${match?.j || '?'}`, tone: 'neutral', days: null };
            const now = new Date();
            const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startMatch = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
            const diffDays = Math.round((startMatch.getTime() - startNow.getTime()) / 86400000);

            if (diffDays === 0) return { text: '🔥 ¡HOY!', tone: 'hot', days: 0 };
            if (diffDays === 1) return { text: '⚡ MAÑANA', tone: 'soon', days: 1 };
            if (diffDays > 1 && diffDays <= 7) return { text: `⏳ En ${diffDays} días`, tone: 'week', days: diffDays };
            if (diffDays > 7) return { text: `📅 En ${diffDays} días`, tone: 'future', days: diffDays };
            return { text: `Jornada ${match?.j || '?'}`, tone: 'neutral', days: diffDays };
        }

        computeSeasonRecords(teams) {
            const list = Array.isArray(teams) ? teams : [];
            const enriched = list.map(t => {
                const m = this.computeTeamMetrics(t);
                const sortedSched = [...(t.schedule || [])].sort((a, b) => (parseInt(a.j, 10) || 0) - (parseInt(b.j, 10) || 0));
                let curStreak = 0, maxStreak = 0;
                sortedSched.forEach(mt => {
                    const res = this.getMatchResult(mt);
                    if (!res.valid) return;
                    if (res.isWin) {
                        curStreak++;
                        if (curStreak > maxStreak) maxStreak = curStreak;
                    } else {
                        curStreak = 0;
                    }
                });
                return { team: t, metrics: m, maxStreak };
            });

            const podiumTeams = [...enriched].sort((a, b) => {
                const ra = a.metrics.rank || 99;
                const rb = b.metrics.rank || 99;
                if (ra !== rb) return ra - rb;
                if ((b.team.points || 0) !== (a.team.points || 0)) return (b.team.points || 0) - (a.team.points || 0);
                return b.metrics.winRate - a.metrics.winRate;
            }).slice(0, 3);

            const playerMap = new Map();
            list.forEach(t => {
                (t.roster || []).forEach(p => {
                    const name = String(typeof p === 'string' ? p : p.name || '').trim();
                    if (!name) return;
                    const key = this._normStr(name);
                    const pts = parseFloat(typeof p === 'object' ? p.pts : 0) || 0;
                    if (!playerMap.has(key)) {
                        playerMap.set(key, { name, pts, teamName: this.getShortTeamName(t.name), teamId: t.id });
                    } else {
                        const prev = playerMap.get(key);
                        if (pts > prev.pts) {
                            prev.pts = pts;
                            prev.teamName = this.getShortTeamName(t.name);
                            prev.teamId = t.id;
                        }
                    }
                });
            });
            const topPlayers = Array.from(playerMap.values()).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name, 'es'));

            const bestStreak = [...enriched].sort((a, b) => b.maxStreak - a.maxStreak || b.metrics.winRate - a.metrics.winRate)[0] || null;
            const mostDominant = [...enriched].filter(x => x.metrics.totalPlayed > 0).sort((a, b) => b.metrics.winRate - a.metrics.winRate || b.metrics.breakdown.w30 - a.metrics.breakdown.w30)[0] || null;
            const bestHome = [...enriched].filter(x => x.metrics.homePlayed > 0).sort((a, b) => b.metrics.homeWinRate - a.metrics.homeWinRate || b.metrics.homeWins - a.metrics.homeWins)[0] || null;
            const bestAway = [...enriched].filter(x => x.metrics.awayPlayed > 0).sort((a, b) => b.metrics.awayWinRate - a.metrics.awayWinRate || b.metrics.awayWins - a.metrics.awayWins)[0] || null;

            return {
                podiumTeams,
                mvpPlayer: topPlayers[0] || null,
                top3Players: topPlayers.slice(0, 3),
                bestStreak,
                mostDominant,
                bestHome,
                bestAway
            };
        }

        computePromotionMath(team, m) {
            const standings = Array.isArray(team.groupStandings) ? team.groupStandings : [];
            const pts = Number(team.points) || 0;
            const ptsInPlay = (m.remainingMatches || 0) * 3;
            const secondPts = standings.length > 1 ? (parseInt(standings[1].pts, 10) || 0) : pts;
            const leaderPts = m.leaderPts || pts;
            const totalRounds = m.totalPlayed + m.remainingMatches;
            const progressPct = totalRounds > 0 ? Math.round((m.totalPlayed / totalRounds) * 100) : 0;

            let headline = '';
            let detail = '';
            let tone = 'mid';

            if (m.remainingMatches === 0) {
                if (m.rank === 1) {
                    headline = '🏆 ¡Campeones de grupo!';
                    detail = `Cerrado con ${pts} pts (${m.totalWins}V-${m.totalLosses}D · ${m.winRate}%).`;
                    tone = 'top';
                } else if (m.rank === 2) {
                    headline = '🥈 Subcampeones · Zona Ascenso';
                    detail = `Finalizado a ${Math.abs(pts - leaderPts)} pts del líder con ${pts} pts.`;
                    tone = 'top';
                } else {
                    headline = `🏁 Posición final #${m.rank || '-'}`;
                    detail = `Balance cerrado de ${m.totalWins} victorias y ${m.totalLosses} derrotas.`;
                    tone = m.zone === 'low' ? 'low' : 'mid';
                }
            } else if (m.rank === 1) {
                const gap = Math.max(0, pts - secondPts);
                headline = gap > 0 ? `👑 Líder con +${gap} pts de colchón` : '👑 Colíder del grupo';
                detail = `Quedan ${ptsInPlay} pts en juego (${m.remainingMatches} jorn.).`;
                tone = 'top';
            } else if (m.rank === 2) {
                const gapToTop = Math.max(0, leaderPts - pts);
                headline = `🚀 En Zona Ascenso · a ${gapToTop} pts del #1`;
                detail = `Quedan ${ptsInPlay} pts en juego para asaltar el liderato.`;
                tone = 'top';
            } else {
                const gapToTop2 = Math.max(0, secondPts - pts);
                const reachable = pts + ptsInPlay >= secondPts;
                headline = reachable
                    ? `🎯 A ${gapToTop2} pts del Top 2 (Ascenso)`
                    : `💪 Objetivo cerrar Top en ${m.remainingMatches} jorn.`;
                detail = `En juego: ${ptsInPlay} pts máximos (${m.remainingMatches} partidos).`;
                tone = reachable ? 'mid' : 'low';
            }

            return { headline, detail, tone, ptsInPlay, progressPct, totalRounds };
        }

        async openQuickMatchWeather(venue) {
            const cleanVenue = this.getMatchVenue({ venue });
            let summaryHtml = '<div style="font-weight:700;color:#475569;">Consultando previsión de pista...</div>';
            try {
                if (window.WeatherService && typeof window.WeatherService.getDashboardWeather === 'function') {
                    const list = await window.WeatherService.getDashboardWeather();
                    const w = Array.isArray(list) && list.length > 0 ? list[0] : null;
                    if (w && w.current) {
                        const temp = Math.round(w.current.temperature_2m ?? w.current.temp ?? 18);
                        const wind = Math.round(w.current.wind_speed_10m ?? w.current.wind ?? 8);
                        const rain = w.current.precipitation_probability ?? w.current.rainProb ?? 0;
                        summaryHtml = `
                            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;">
                                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;">
                                    <div style="font-size:1.2rem;font-weight:950;color:#0f172a;">${temp}°C</div>
                                    <div style="font-size:0.65rem;color:#64748b;font-weight:800;">Temp.</div>
                                </div>
                                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;">
                                    <div style="font-size:1.2rem;font-weight:950;color:#0284c7;">${wind} km/h</div>
                                    <div style="font-size:0.65rem;color:#64748b;font-weight:800;">Viento</div>
                                </div>
                                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;">
                                    <div style="font-size:1.2rem;font-weight:950;color:${rain > 35 ? '#dc2626' : '#059669'};">${rain}%</div>
                                    <div style="font-size:0.65rem;color:#64748b;font-weight:800;">Lluvia</div>
                                </div>
                            </div>
                        `;
                    }
                }
            } catch (e) {}

            if (window.PremiumModal && typeof window.PremiumModal.alert === 'function') {
                window.PremiumModal.alert({
                    title: '🌤️ PREVISIÓN METEO PISTA',
                    message: `<div style="text-align:left;"><div style="font-weight:900;color:#0f172a;margin-bottom:4px;">📍 ${this._escHtml(cleanVenue)}</div><div style="font-size:0.78rem;color:#64748b;">Condiciones actuales en el área metropolitana de Barcelona para preparar el partido.</div>${summaryHtml}</div>`
                });
            } else {
                this.openMapsForVenue(cleanVenue);
            }
        }

        openFavoritePickerModal() {
            const teams = this.lastTeams || window.ClubTeamsData || [];
            if (!teams.length) return;
            const ctx = this.getSelectedSeasonContext();
            const currentFav = this.getFavoriteTeamId(ctx.seasonId) || '';

            const html = `
                <div style="text-align:left;padding:4px;">
                    <p style="font-size:0.82rem;color:#475569;margin:0 0 12px;line-height:1.45;">
                        Elige tu equipo en <strong>${this._escHtml(ctx.season.label)}</strong> para tener arriba tu próximo partido, tabla, convocatoria y scouting en 1 toque:
                    </p>
                    <select id="tp-fav-picker-select" style="width:100%;padding:11px 12px;border-radius:12px;border:1.5px solid #cbd5e1;font-weight:800;font-size:0.84rem;color:#0f172a;">
                        ${teams.map(t => `<option value="${t.id}" ${t.id === currentFav ? 'selected' : ''}>${this._escHtml(t.name)} (${this._escHtml(t.category)})</option>`).join('')}
                    </select>
                </div>
            `;

            if (window.PremiumModal && typeof window.PremiumModal.confirm === 'function') {
                window.PremiumModal.confirm({
                    title: '🎯 ELEGIR MI EQUIPO',
                    message: html,
                    confirmText: 'GUARDAR',
                    cancelText: 'CANCELAR',
                    onConfirm: () => {
                        const sel = document.getElementById('tp-fav-picker-select')?.value;
                        if (sel) {
                            const scopedKey = `favTeam_somospadel_s${ctx.seasonId}`;
                            localStorage.setItem(scopedKey, sel);
                            localStorage.setItem('favTeam_somospadel', sel);
                            this.render(this.lastTeams);
                        }
                    }
                });
            }
        }

        getMatchVenue(match) {
            if (!match) return 'Club por definir';
            const raw = match.location || match.venue || '';
            const clean = String(raw).replace(/\s+\.$/, '').trim();
            return clean || 'Club por definir';
        }

        getMatchResult(match) {
            if (!match || match.status !== 'completed') {
                return { valid: false };
            }

            const scoreStr = match.score;
            if (!scoreStr || typeof scoreStr !== 'string') {
                return { valid: false };
            }

            const parts = scoreStr.split('-');
            if (parts.length !== 2) {
                return { valid: false };
            }

            const score1 = parseInt(parts[0].trim(), 10);
            const score2 = parseInt(parts[1].trim(), 10);
            if (isNaN(score1) || isNaN(score2)) {
                return { valid: false };
            }

            const isHome = match.isHome !== false;
            let teamScore = isHome ? score1 : score2;
            let oppScore = isHome ? score2 : score1;

            let isWin;
            let isLoss;
            const resFlag = String(match.result || '').toUpperCase().trim();
            if (resFlag === 'W' || resFlag === 'V') {
                isWin = true;
                isLoss = false;
                if (teamScore < oppScore) {
                    const tmp = teamScore;
                    teamScore = oppScore;
                    oppScore = tmp;
                }
            } else if (resFlag === 'L' || resFlag === 'D') {
                isWin = false;
                isLoss = true;
                if (teamScore > oppScore) {
                    const tmp = teamScore;
                    teamScore = oppScore;
                    oppScore = tmp;
                }
            } else {
                isWin = teamScore > oppScore;
                isLoss = teamScore < oppScore;
            }

            return {
                valid: true,
                score1,
                score2,
                teamScore,
                oppScore,
                isWin,
                isLoss,
                displayScore: `${teamScore} - ${oppScore}`
            };
        }

        getShortTeamName(name) {
            if (!name) return 'Equipo';
            return String(name).replace(/SOMOS\s+P[AÁ]DEL\s*(BCN)?/i, '').trim() || name;
        }

        getCategoryStyle(category) {
            const c = String(category || '').toLowerCase();
            if (c.includes('masc')) {
                return { accent: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)', text: '#0369a1', label: 'Masculina' };
            }
            if (c.includes('fem')) {
                return { accent: '#db2777', bg: 'rgba(219, 39, 119, 0.12)', text: '#be185d', label: 'Femenina' };
            }
            if (c.includes('mixt')) {
                return { accent: '#9333ea', bg: 'rgba(147, 51, 234, 0.12)', text: '#7e22ce', label: 'Mixta' };
            }
            return { accent: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', text: '#047857', label: category || 'Club' };
        }

        computeTeamMetrics(team) {
            const schedule = Array.isArray(team.schedule) ? team.schedule : [];
            const standings = Array.isArray(team.groupStandings) ? team.groupStandings : [];
            const sortedMatches = [...schedule].sort((a, b) => (parseInt(a.j, 10) || 0) - (parseInt(b.j, 10) || 0));

            const completedMatches = sortedMatches.filter(m => m.status === 'completed' && m.score);
            const pendingMatches = sortedMatches.filter(m =>
                (m.status === 'pending' || m.status === 'scheduled' || m.status === 'upcoming') &&
                m.opponent && !String(m.opponent).toUpperCase().includes('BYE')
            );

            let homeWins = 0, homePlayed = 0;
            let awayWins = 0, awayPlayed = 0;
            const streak = [];
            const chartLabels = ['J0'];
            const chartPoints = [0];
            let accPoints = 0;
            const breakdown = { w30: 0, w21: 0, l12: 0, l03: 0 };

            completedMatches.forEach(m => {
                const res = this.getMatchResult(m);
                if (!res.valid) return;

                accPoints += res.teamScore;
                chartLabels.push('J' + m.j);
                chartPoints.push(accPoints);

                if (m.isHome !== false) {
                    homePlayed++;
                    if (res.isWin) homeWins++;
                } else {
                    awayPlayed++;
                    if (res.isWin) awayWins++;
                }

                streak.push(res.isWin ? 'W' : 'L');

                if (res.teamScore >= 3 && res.oppScore === 0) breakdown.w30++;
                else if (res.isWin) breakdown.w21++;
                else if (res.teamScore >= 1) breakdown.l12++;
                else breakdown.l03++;
            });

            const totalPlayed = (team.stats && team.stats.pj) ? team.stats.pj : (homePlayed + awayPlayed);
            const totalWins = (team.stats && team.stats.pg !== undefined) ? team.stats.pg : (homeWins + awayWins);
            const totalLosses = (team.stats && team.stats.pp !== undefined) ? team.stats.pp : Math.max(0, totalPlayed - totalWins);
            const winRate = totalPlayed > 0 ? Math.round((totalWins / totalPlayed) * 100) : 0;

            const homeWinRate = homePlayed > 0 ? Math.round((homeWins / homePlayed) * 100) : 0;
            const awayWinRate = awayPlayed > 0 ? Math.round((awayWins / awayPlayed) * 100) : 0;

            const pts = team.points || 0;
            const leaderPts = standings.length > 0 ? (parseInt(standings[0].pts, 10) || 0) : pts;
            const secondPts = standings.length > 1 ? (parseInt(standings[1].pts, 10) || 0) : pts;
            const rank = parseInt(team.ranking || team.pos, 10) || 0;
            const totalGroupTeams = standings.length || 8;
            const diffToLeader = rank === 1 ? (pts - secondPts) : (pts - leaderPts);
            const avgPts = totalPlayed > 0 ? (pts / totalPlayed).toFixed(1) : '0.0';

            let zone = 'mid';
            if (rank > 0 && rank <= 2) zone = 'top';
            else if (rank > 0 && totalGroupTeams >= 5 && rank >= totalGroupTeams - 1) zone = 'low';

            this.chartsData[team.id] = { labels: chartLabels, data: chartPoints };

            return {
                winRate,
                totalPlayed,
                totalWins,
                totalLosses,
                homeWins,
                homePlayed,
                homeWinRate,
                awayWins,
                awayPlayed,
                awayWinRate,
                streak: streak.slice(-5),
                breakdown,
                pendingMatch: pendingMatches[0] || null,
                remainingMatches: pendingMatches.length,
                leaderPts,
                diffToLeader,
                totalGroupTeams,
                rank,
                zone,
                avgPts
            };
        }

        detectUserHeroTeams(teams) {
            if (!teams || teams.length === 0) return [];
            const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

            let authUser = null;
            try {
                if (window.Store && typeof window.Store.getState === 'function') authUser = window.Store.getState('currentUser');
                if (!authUser && window.currentUser) authUser = window.currentUser;
                if (!authUser) {
                    const raw = localStorage.getItem('currentUser');
                    if (raw) authUser = JSON.parse(raw);
                }
            } catch (e) {}

            const results = [];
            const seenIds = new Set();
            const addMatch = (team, reason, isCaptain = false) => {
                if (!team || seenIds.has(team.id)) return;
                seenIds.add(team.id);
                results.push({ team, reason, isCaptain });
            };

            const rawName = String(authUser?.name || authUser?.displayName || '').trim();
            const userNorm = norm(rawName);
            const parts = userNorm.split(/\s+/).filter(Boolean);

            const isCaptainOf = (t) => {
                if (window.TeamConvocatoriaProUI && typeof window.TeamConvocatoriaProUI.isCaptainOf === 'function') {
                    return window.TeamConvocatoriaProUI.isCaptainOf(t);
                }
                if (userNorm.length < 3) return false;
                return this._namesMatch(rawName, t.captain || '') || this._namesMatch(rawName, t.subcaptain || '');
            };

            // 1. Detectar por todos los rosters de la temporada actual
            if (userNorm.length >= 3) {
                teams.forEach(t => {
                    const inRoster = (t.roster || []).some(p => {
                        const pName = typeof p === 'string' ? p : (p.name || '');
                        return this._namesMatch(rawName, pName);
                    });
                    if (inRoster || isCaptainOf(t)) {
                        addMatch(t, 'roster', isCaptainOf(t));
                    }
                });
            }

            // 2. Detectar por perfil del jugador (teams_somospadel / teamHistory de la temporada seleccionada)
            const selectedSeasonId = window.TeamSeasonService ? window.TeamSeasonService.getSelectedSeasonId() : '2026';
            const historyTeams = authUser?.teamHistory?.[selectedSeasonId]?.teams || [];
            const profileTeams = [
                ...(Array.isArray(historyTeams) ? historyTeams : []),
                ...(Array.isArray(authUser?.teams_somospadel) ? authUser.teams_somospadel : []),
                ...(authUser?.team_somospadel ? [authUser.team_somospadel] : [])
            ].map(x => norm(x)).filter(Boolean);

            if (profileTeams.length > 0) {
                teams.forEach(t => {
                    const tid = norm(t.id);
                    const tname = norm(t.name);
                    const tshort = norm(this.getShortTeamName(t.name));
                    const matched = profileTeams.some(pt => pt === tid || pt === tname || pt === tshort || tname.endsWith(' ' + pt));
                    if (matched) {
                        addMatch(t, 'profile', isCaptainOf(t));
                    }
                });
            }

            // 3. Fallback a equipo favorito si no se detectó ninguno por roster/perfil
            const favId = this.getFavoriteTeamId(selectedSeasonId);
            if (results.length === 0 && favId) {
                const favTeam = teams.find(t => t.id === favId);
                if (favTeam) addMatch(favTeam, 'fav', isCaptainOf(favTeam));
            }

            return results;
        }

        detectUserHeroTeam(teams) {
            const all = this.detectUserHeroTeams(teams);
            return all.length > 0 ? all[0] : null;
        }

        // ==================================================
        // ⚡ ACCIONES Y CONTROLES DEL HUB
        // ==================================================

        toggleFavorite(teamId) {
            const ctx = this.getSelectedSeasonContext();
            const scopedKey = `favTeam_somospadel_s${ctx.seasonId}`;
            const currentFav = this.getFavoriteTeamId(ctx.seasonId);
            if (currentFav === teamId) {
                localStorage.removeItem(scopedKey);
                localStorage.removeItem('favTeam_somospadel');
            } else {
                localStorage.setItem(scopedKey, teamId);
                localStorage.setItem('favTeam_somospadel', teamId);
            }
            if (window.navigator.vibrate) window.navigator.vibrate(20);
            this.render(this.lastTeams);
            if (this.activeSheetTeamId === teamId) {
                this.renderTeamSheet(teamId, this.activeSheetTab);
            }
        }

        syncData(btn) {
            if (btn) {
                btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Limpiando...`;
                btn.disabled = true;
            }
            if (window.db && window.db.clearPersistence) {
                window.db.clearPersistence()
                    .then(() => window.location.reload(true))
                    .catch(() => window.location.reload(true));
            } else {
                window.location.reload(true);
            }
        }

        setCategory(category) {
            this.activeCategory = category;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(15);
            if (window.TeamController && window.TeamController.teams && window.TeamController.teams.length > 0) {
                window.TeamController.render();
            } else {
                this.render(this.lastTeams);
            }
        }

        setHubMode(mode) {
            this.activeHubMode = mode;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(15);
            this.render(this.lastTeams);
        }

        toggleSearchBar() {
            this.searchOpen = !this.searchOpen;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(10);
            const wrap = document.getElementById('tp-search-wrap');
            const btn = document.getElementById('tp-search-toggle-btn');
            if (wrap) wrap.classList.toggle('open', this.searchOpen);
            if (btn) btn.classList.toggle('active', this.searchOpen);
            if (this.searchOpen) {
                const input = document.getElementById('team-search-input');
                if (input) setTimeout(() => input.focus(), 80);
            } else if (this.searchQuery) {
                this.clearSearch();
            }
        }

        handleSearch(query) {
            this.searchQuery = query;
            this.filterDOM();
        }

        clearSearch() {
            const input = document.getElementById('team-search-input');
            if (input) input.value = '';
            this.searchQuery = '';
            this.filterDOM();
            if (window.TeamController) {
                window.TeamController.searchQuery = '';
            }
        }

        // Compatibilidad con llamadas antiguas
        scrollCategories() {}
        updateCategoryScrollButtons() {}
        initCategoryScroll() {}
        scrollToActiveCategory() {}

        focusTeam(teamId) {
            this.openTeamSheet(teamId, 'resumen');
        }

        toggleCard(teamId) {
            this.openTeamSheet(teamId, 'resumen');
        }

        focusPlayer(teamId, playerName) {
            if (window.PlayerView?.haptic) window.PlayerView.haptic(15);
            this.openTeamSheet(teamId, 'rost', playerName);
        }

        switchCardTab(teamId, tabName) {
            if (this.activeSheetTeamId === teamId) {
                this.switchSheetTab(tabName);
            } else {
                this.openTeamSheet(teamId, tabName);
            }
        }

        openMapsForVenue(venue) {
            const q = encodeURIComponent(venue || 'Padel Barcelona');
            window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, '_blank', 'noopener');
        }

        // ==================================================
        // 🎨 RENDER PRINCIPAL: RADAR DEL CLUB (MOBILE-FIRST)
        // ==================================================

        render(teams) {
            if (teams && teams.length > 0) {
                this.lastTeams = teams;
            } else if (!this.lastTeams) {
                this.lastTeams = [];
            }

            const allTeams = this.lastTeams;
            this.container = document.getElementById('content-area');
            if (!this.container) return;

            const seasonSvc = window.TeamSeasonService;
            const seasonsList = seasonSvc ? seasonSvc.getSeasonsSync() : [{ id: '2026', label: 'Temporada 2026', shortLabel: '2026', period: 'Ene 2026 – Nov 2026', leagueName: 'Lliga GuinotPrunera', status: 'archived' }];
            const selectedSeasonId = String(this.currentSeasonId || (seasonSvc ? seasonSvc.getSelectedSeasonId() : '2026'));
            const ctx = this.getSelectedSeasonContext();
            const currentSeason = ctx.season || seasonsList.find(s => String(s.id) === selectedSeasonId) || seasonsList[0];
            const isArchivedSeason = ctx.isReadOnly;
            const seasonYearLabel = (currentSeason && (currentSeason.shortLabel || currentSeason.id)) || selectedSeasonId;
            const leagueLabel = (currentSeason && currentSeason.leagueName) || 'Lliga GuinotPrunera';

            // Filtrar por categoría
            let filteredTeams = this.activeCategory === 'Todos'
                ? [...allTeams]
                : allTeams.filter(t => t.category === this.activeCategory);

            const favId = this.getFavoriteTeamId(selectedSeasonId);
            filteredTeams.sort((a, b) => {
                if (a.id === favId) return -1;
                if (b.id === favId) return 1;
                return (parseInt(a.ranking || a.pos, 10) || 99) - (parseInt(b.ranking || b.pos, 10) || 99);
            });

            // KPIs globales reales del club + progreso temporada
            const totalTeamsCount = allTeams.length;
            let clubPlayed = 0;
            let clubTotalScheduled = 0;
            let clubWins = 0;
            let top2Count = 0;
            let totalPointsCount = 0;
            const upcomingMatches = [];

            allTeams.forEach(t => {
                const m = this.computeTeamMetrics(t);
                clubPlayed += m.totalPlayed;
                clubTotalScheduled += (m.totalPlayed + m.remainingMatches);
                clubWins += m.totalWins;
                totalPointsCount += (t.points || 0);
                if (m.rank > 0 && m.rank <= 2) top2Count++;
                if (m.pendingMatch) {
                    upcomingMatches.push({ team: t, match: m.pendingMatch, metrics: m });
                }
            });

            const clubWinRate = clubPlayed > 0 ? Math.round((clubWins / clubPlayed) * 100) : 0;
            const seasonProgressPct = clubTotalScheduled > 0
                ? Math.min(100, Math.round((clubPlayed / clubTotalScheduled) * 100))
                : (isArchivedSeason ? 100 : 0);

            // Conteos categorías
            const countTodos = allTeams.length;
            const countMasc = allTeams.filter(t => (t.category || '').toLowerCase().includes('masc')).length;
            const countFem = allTeams.filter(t => (t.category || '').toLowerCase().includes('fem')).length;
            const countMixt = allTeams.filter(t => (t.category || '').toLowerCase().includes('mixt')).length;

            const categoryFilters = [
                { key: 'Todos', label: `Todos (${countTodos})` },
                { key: 'Masculina', label: `Masc (${countMasc})` },
                { key: 'Femenina', label: `Fem (${countFem})` },
                { key: 'Mixta', label: `Mixta (${countMixt})` }
            ];

            const heroTeams = this.detectUserHeroTeams(allTeams);
            const nonArchivedTarget = seasonsList.find(s => String(s.id) !== selectedSeasonId && (!seasonSvc || seasonSvc.resolveSeasonPhase(s) !== 'archived'));

            this.container.innerHTML = `
                <div class="tp-hub ${ctx.themeClass} animate-fade-in">

                    <!-- 🏆 CLUB HERO ADAPTATIVO POR TEMPORADA -->
                    <div class="tp-club-hero ${ctx.themeClass}">
                        <div class="tp-club-hero-top">
                            <div class="tp-club-brand">
                                <img src="img/logo_somospadel.png" alt="SomosPádel" class="tp-club-logo"
                                     onerror="this.onerror=null; this.src='img/official_ball_logo.png';">
                                <div style="min-width:0;">
                                    <div class="tp-league-pill">
                                        <span class="tp-league-dot"></span>
                                        <span>${this._escHtml(ctx.badgeLabel)}</span>
                                    </div>
                                    <h1 class="tp-club-title">Equipos del Club</h1>
                                    <div class="tp-club-sub">${this._escHtml(leagueLabel)} • ${this._escHtml(ctx.periodLabel)}</div>
                                </div>
                            </div>
                            <div class="tp-hero-actions">
                                ${!isArchivedSeason ? `
                                    <button type="button" class="tp-jornada-cta" onclick="window.TeamView.openNextMatchesSummaryModal()">
                                        <i class="fas fa-bolt"></i> Jornada
                                    </button>
                                ` : `
                                    <button type="button" class="tp-archived-pill tp-archived-btn" onclick="window.TeamView.setHubMode('movements')">
                                        <i class="fas fa-scale-balanced"></i> Comparar
                                    </button>
                                `}
                                <button type="button" class="tp-pdf-hero-btn" onclick="window.TeamPdfReportService && window.TeamPdfReportService.openClubReport()" title="Imprimir o guardar dossier del club en PDF">
                                    <i class="fas fa-file-pdf"></i> PDF
                                </button>
                            </div>
                        </div>

                        <!-- 📅 RAIL MULTI-TEMPORADA AUTOMÁTICO -->
                        <div class="tp-season-bar" role="tablist" aria-label="Selector de temporadas">
                            ${seasonsList.map(s => {
                                const sid = String(s.id);
                                const activeSel = sid === selectedSeasonId;
                                const sTheme = seasonSvc ? seasonSvc.getSeasonTheme(s) : { phase: s.status === 'archived' ? 'archived' : 'live', statusPill: s.status === 'archived' ? 'Histórico' : 'En curso', yearNum: sid };
                                const sCount = (s.summary && s.summary.teamsCount) || (activeSel ? totalTeamsCount : 0);
                                return `
                                    <button type="button"
                                            class="tp-season-card ${activeSel ? 'active' : ''} phase-${sTheme.phase}"
                                            onclick="window.TeamController && window.TeamController.switchSeason('${sid}')">
                                        <div class="tp-sc-top">
                                            <span class="tp-season-dot ${sTheme.phase === 'archived' ? 'archived' : (sTheme.phase === 'preseason' ? 'draft' : 'live')}"></span>
                                            <span class="tp-sc-year">${this._escHtml(s.shortLabel || sid)}</span>
                                            <span class="tp-season-tag">${this._escHtml(sTheme.statusPill)}</span>
                                        </div>
                                        <div class="tp-sc-meta">
                                            <span>${sCount > 0 ? `${sCount} equipos` : 'Preparando'}</span>
                                            ${sTheme.phase === 'preseason' && sTheme.countdownDays > 0 ? `<span>• -${sTheme.countdownDays}d</span>` : ''}
                                        </div>
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <div class="tp-kpi-grid">
                            <div class="tp-kpi-box">
                                <div class="tp-kpi-val" id="header-teams-count">${totalTeamsCount}</div>
                                <div class="tp-kpi-lbl">Equipos</div>
                            </div>
                            <div class="tp-kpi-box">
                                <div class="tp-kpi-val accent-amber">${top2Count}</div>
                                <div class="tp-kpi-lbl">En Top 2</div>
                            </div>
                            <div class="tp-kpi-box">
                                <div class="tp-kpi-val accent-emerald">${clubWinRate}%</div>
                                <div class="tp-kpi-lbl">Victorias</div>
                            </div>
                            <div class="tp-kpi-box">
                                <div class="tp-kpi-val accent-lime">${totalPointsCount}</div>
                                <div class="tp-kpi-lbl">Pts Club</div>
                            </div>
                        </div>

                        <!-- 📊 PROGRESO AUTOMÁTICO DE LA TEMPORADA -->
                        <div class="tp-season-progress">
                            <div class="tp-sp-row">
                                <span>
                                    ${ctx.phase === 'preseason' && ctx.countdownDays > 0
                                        ? `🚀 Inicio de temporada en <strong>${ctx.countdownDays} días</strong>`
                                        : (isArchivedSeason
                                            ? `🏁 Temporada completada (${clubPlayed} eliminatorias oficiales)`
                                            : `⚡ Progreso de liga: <strong>${clubPlayed}</strong> de ${clubTotalScheduled || clubPlayed} eliminatorias`)}
                                </span>
                                <span class="tp-sp-pct">${seasonProgressPct}%</span>
                            </div>
                            <div class="tp-sp-track"><div class="tp-sp-fill" style="width:${seasonProgressPct}%;"></div></div>
                        </div>
                    </div>

                    ${isArchivedSeason ? `
                        <div class="tp-archived-banner">
                            <div style="display:flex;align-items:center;gap:9px;min-width:0;flex:1;">
                                <i class="fas fa-award"></i>
                                <span>Archivo histórico oficial de <strong>${this._escHtml(currentSeason.label)}</strong>${currentSeason.period ? ` (${this._escHtml(currentSeason.period)})` : ''}.</span>
                            </div>
                            ${nonArchivedTarget ? `
                                <button type="button" class="tp-arch-jump" onclick="window.TeamController && window.TeamController.switchSeason('${nonArchivedTarget.id}')">
                                    Ir a ${this._escHtml(nonArchivedTarget.shortLabel || nonArchivedTarget.id)} →
                                </button>
                            ` : ''}
                        </div>
                    ` : ''}

                    <!-- 🎯 CENTRO DE MANDO PERSONAL DEL JUGADOR -->
                    ${this.renderUserCommandCenter(heroTeams, allTeams, ctx, nonArchivedTarget)}

                    <!-- 🔥 BLOQUE DESTACADO AUTOMÁTICO SEGÚN FASE (RADAR MATCHDAY vs SALÓN DE LA FAMA) -->
                    ${isArchivedSeason
                        ? this.renderSeasonHallOfFame(allTeams, ctx)
                        : (upcomingMatches.length > 0 ? `
                        <div class="tp-section-head">
                            <span class="tp-section-title"><i class="fas fa-fire" style="color:#f97316;"></i> Próximos Partidos (${upcomingMatches.length})</span>
                            <div style="display:flex;gap:10px;align-items:center;">
                                <button type="button" class="tp-section-link" onclick="window.TeamView.setHubMode('matchdays')">Ver Jornadas →</button>
                                <button type="button" class="tp-section-link" onclick="window.TeamView.openNextMatchesSummaryModal()">Cartel HD</button>
                            </div>
                        </div>
                        <div class="tp-matchday-strip">
                            ${upcomingMatches.map(({ team, match }) => {
                                const isHome = match.isHome !== false;
                                const venue = this.getMatchVenue(match);
                                const safeVenue = venue.replace(/'/g, "\\'");
                                const safeOpp = String(match.opponent || '').replace(/'/g, "\\'");
                                const cd = this.getCountdownBadge(match, ctx.yearNum);
                                return `
                                    <div class="tp-md-card ${isHome ? 'home' : 'away'}" onclick="window.TeamView.openTeamSheet('${team.id}', 'resumen')">
                                        <div class="tp-md-top">
                                            <span class="tp-md-team">${this._escHtml(this.getShortTeamName(team.name))} • J${match.j}</span>
                                            <span class="tp-loc-pill ${isHome ? 'home' : 'away'}">${isHome ? '🏠 Casa' : '✈️ Fuera'}</span>
                                        </div>
                                        <div class="tp-md-countdown tone-${cd.tone}">${cd.text}</div>
                                        <div class="tp-md-opp">vs ${this._escHtml(match.opponent)}</div>
                                        <div class="tp-md-meta">
                                            <span><i class="far fa-calendar"></i> ${this._escHtml(match.date || 'TBD')} • ${this._escHtml(match.time || '')}</span>
                                        </div>
                                        <div class="tp-md-meta" style="color:#475569;">
                                            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><i class="fas fa-map-marker-alt" style="color:${isHome ? '#10b981' : '#3b82f6'};"></i> ${this._escHtml(venue)}</span>
                                        </div>
                                        <div class="tp-md-actions">
                                            <button type="button" class="tp-md-mini-btn" onclick="event.stopPropagation(); window.TeamView.openMapsForVenue('${safeVenue}')">
                                                <i class="fas fa-location-dot"></i> Mapa
                                            </button>
                                            <button type="button" class="tp-md-mini-btn scout" onclick="event.stopPropagation(); window.TeamController && window.TeamController.showRivalScouting('${team.id}', '${safeOpp}')">
                                                <i class="fas fa-binoculars"></i> Scouting
                                            </button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                        ` : '')}

                    <!-- 🎛️ BARRA STICKY COMPACTA: 4 MODOS + CATEGORÍAS + LUPA -->
                    <div class="tp-controls-sticky">
                        <div class="tp-mode-row">
                            <div class="tp-segmented tp-segmented-4">
                                <button type="button" class="tp-seg-btn ${this.activeHubMode === 'teams' ? 'active' : ''}" onclick="window.TeamView.setHubMode('teams')">
                                    <i class="fas fa-shield-alt"></i> Equipos (${filteredTeams.length})
                                </button>
                                <button type="button" class="tp-seg-btn ${this.activeHubMode === 'matchdays' ? 'active' : ''}" onclick="window.TeamView.setHubMode('matchdays')">
                                    <i class="fas fa-calendar-day"></i> Jornadas
                                </button>
                                <button type="button" class="tp-seg-btn ${this.activeHubMode === 'players' ? 'active' : ''}" onclick="window.TeamView.setHubMode('players')">
                                    <i class="fas fa-medal"></i> Ranking
                                </button>
                                <button type="button" class="tp-seg-btn ${this.activeHubMode === 'movements' ? 'active' : ''}" onclick="window.TeamView.setHubMode('movements')">
                                    <i class="fas fa-right-left"></i> Temporadas
                                </button>
                            </div>
                            <button type="button" id="tp-search-toggle-btn" class="tp-search-toggle ${this.searchOpen || this.searchQuery ? 'active' : ''}" onclick="window.TeamView.toggleSearchBar()" aria-label="Buscar">
                                <i class="fas fa-search"></i>
                            </button>
                        </div>

                        <div id="tp-search-wrap" class="tp-search-wrap ${this.searchOpen || this.searchQuery ? 'open' : ''}">
                            <i class="fas fa-search" style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#94a3b8;font-size:0.85rem;pointer-events:none;"></i>
                            <input type="text"
                                   id="team-search-input"
                                   class="tp-search-input"
                                   value="${this._escHtml(this.searchQuery || '')}"
                                   oninput="window.TeamView.handleSearch(this.value)"
                                   placeholder="${this.activeHubMode === 'players' ? 'Buscar jugador de liga...' : (this.activeHubMode === 'matchdays' ? 'Buscar rival, club o equipo...' : 'Buscar equipo o jugador (ej: 3MA, Alex, Rosell)...')}">
                            <button id="clear-search-btn"
                                    type="button"
                                    onclick="window.TeamView.clearSearch()"
                                    style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;color:#94a3b8;cursor:pointer;display:${this.searchQuery ? 'block' : 'none'};padding:6px;">
                                <i class="fas fa-times-circle"></i>
                            </button>
                        </div>

                        <div class="tp-cat-strip">
                            ${categoryFilters.map(f => `
                                <button type="button"
                                        class="tp-cat-chip ${this.activeCategory === f.key ? 'active' : ''}"
                                        onclick="window.TeamController ? window.TeamController.setCategory('${f.key}') : window.TeamView.setCategory('${f.key}')">
                                    ${f.label}
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <!-- 👥 RESULTADOS RÁPIDOS DE JUGADORES EN BÚSQUEDA -->
                    <div id="team-search-results-panel" style="display:none;margin-bottom:12px;"></div>

                    <!-- 🚀 CONTENIDO PRINCIPAL -->
                    ${this.activeHubMode === 'teams' ? `
                        <div id="teams-list-grid" class="tp-teams-grid">
                            ${filteredTeams.map(team => this.renderTeamCard(team, ctx)).join('')}
                        </div>
                    ` : (this.activeHubMode === 'matchdays'
                        ? this.renderMatchdaysHub(filteredTeams, ctx, heroTeams)
                        : (this.activeHubMode === 'movements'
                            ? this.renderSeasonMovementsHub(allTeams, currentSeason)
                            : this.renderClubPlayersLeaderboard(filteredTeams, ctx)))}

                    <div id="no-results-message" style="display:none;padding:42px 20px;text-align:center;background:#ffffff;border-radius:20px;border:1px dashed #cbd5e1;margin-top:10px;">
                        <i class="fas fa-search-minus" style="font-size:2rem;color:#cbd5e1;margin-bottom:10px;"></i>
                        <p style="color:#0f172a;font-weight:900;font-size:0.95rem;margin:0 0 4px;">Sin resultados</p>
                        <p style="color:#64748b;font-weight:700;font-size:0.78rem;margin:0;">Prueba con otro equipo, rival o nombre de jugador.</p>
                    </div>
                </div>
            `;

            if (this.searchQuery) {
                this.filterDOM();
            }

            if (window.TeamConvocatoriaProUI) {
                if (!isArchivedSeason && heroTeams.length > 0) {
                    window.TeamConvocatoriaProUI.mountForTeams(heroTeams);
                } else {
                    window.TeamConvocatoriaProUI.cleanup();
                }
            }

            if (window.Router && typeof window.Router.attachCommunitySubmenu === 'function') {
                window.Router.attachCommunitySubmenu('teams');
            }
            try {
                const teamsSubnavBadge = document.querySelector('#subnav-app-bar button[data-tab-id="teams"] .subnav-micro-badge');
                if (teamsSubnavBadge) {
                    teamsSubnavBadge.textContent = `${totalTeamsCount} EQ · ${seasonYearLabel}`;
                }
            } catch (e) {}
        }

        switchMyHeroTab(idx) {
            this.myHeroTabIdx = idx;
            document.querySelectorAll('.tp-cmd-tab-btn').forEach((btn, i) => {
                btn.classList.toggle('active', i === idx);
            });
            document.querySelectorAll('.tp-cmd-pane').forEach((pane, i) => {
                pane.style.display = i === idx ? 'block' : 'none';
            });
            if (window.PlayerView?.haptic) window.PlayerView.haptic(10);
        }

        renderUserCommandCenter(heroTeams, allTeams, ctx, nonArchivedTarget = null) {
            const authUser = this.getCurrentAuthUser();
            const rawName = String(authUser?.name || authUser?.displayName || '').trim();
            const userPhoto = authUser?.photoURL || authUser?.photo || authUser?.avatar || '';
            const svc = window.TeamSeasonService;
            const multiProfile = (svc && rawName && typeof svc.getPlayerMultiSeasonProfile === 'function')
                ? svc.getPlayerMultiSeasonProfile(rawName)
                : [];
            const prevSeasonEntry = this.previousSeasonId
                ? multiProfile.find(entry => String(entry.seasonId) === String(this.previousSeasonId))
                : null;
            const prevPtsMax = prevSeasonEntry
                ? Math.max(0, ...prevSeasonEntry.teams.map(x => Number(x.pts) || 0))
                : 0;

            if (!Array.isArray(heroTeams) || heroTeams.length === 0) {
                return `
                    <div class="tp-cmd-empty">
                        <div class="tp-cmd-empty-icon"><i class="fas fa-crosshairs"></i></div>
                        <div style="flex:1;min-width:0;">
                            <div class="tp-cmd-empty-title">Personaliza tu Centro de Mando (${this._escHtml(ctx.yearNum)})</div>
                            <div class="tp-cmd-empty-sub">Fija tu equipo para ver al instante tu próximo partido, mapa, scouting y convocatoria.</div>
                        </div>
                        <div class="tp-cmd-empty-actions">
                            <button type="button" class="tp-btn-rsvp" onclick="window.TeamView.openFavoritePickerModal()">
                                <i class="fas fa-star"></i> Elegir Equipo
                            </button>
                            <button type="button" class="tp-btn-outline" onclick="window.TeamView.setHubMode('matchdays')">
                                Jornadas
                            </button>
                        </div>
                    </div>
                `;
            }

            if (this.myHeroTabIdx >= heroTeams.length) this.myHeroTabIdx = 0;

            return `
                <div class="tp-cmd-center">
                    <div class="tp-cmd-top">
                        <div class="tp-cmd-user">
                            <div class="tp-cmd-avatar">
                                ${userPhoto
                                    ? `<img src="${this._escHtml(userPhoto)}" alt="${this._escHtml(rawName || 'Jugador')}" onerror="this.remove();">`
                                    : this._escHtml((rawName || 'S').charAt(0).toUpperCase())}
                            </div>
                            <div style="min-width:0;">
                                <div class="tp-cmd-kicker">
                                    <span><i class="fas fa-bolt"></i> Mi Centro de Mando</span>
                                    ${prevSeasonEntry ? `<span class="tp-cmd-hist-pill">Temp. ${this._escHtml(prevSeasonEntry.seasonId)}: ${prevPtsMax} pts</span>` : ''}
                                </div>
                                <div class="tp-cmd-username">${this._escHtml(rawName || 'Jugador SomosPádel')}</div>
                            </div>
                        </div>
                        <button type="button" class="tp-cmd-fav-swap" onclick="window.TeamView.openFavoritePickerModal()" title="Cambiar equipo fijado">
                            <i class="fas fa-sliders"></i>
                        </button>
                    </div>

                    ${heroTeams.length > 1 ? `
                        <div class="tp-cmd-tabs">
                            ${heroTeams.map((h, idx) => `
                                <button type="button"
                                        class="tp-cmd-tab-btn ${idx === this.myHeroTabIdx ? 'active' : ''}"
                                        onclick="window.TeamView.switchMyHeroTab(${idx})">
                                    <span>${this._escHtml(this.getShortTeamName(h.team.name))}</span>
                                    <span class="tp-cmd-tab-cat">${this._escHtml(h.team.category)}</span>
                                    ${h.isCaptain ? '<i class="fas fa-crown" style="color:#f59e0b;font-size:0.65rem;"></i>' : ''}
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}

                    ${heroTeams.map((h, idx) => {
                        const team = h.team;
                        const m = this.computeTeamMetrics(team);
                        const catStyle = this.getCategoryStyle(team.category);
                        const rosterInfo = this.findPlayerInTeamRoster(team, rawName);
                        const promo = this.computePromotionMath(team, m);
                        const next = m.pendingMatch;
                        const nextVenue = next ? this.getMatchVenue(next) : '';
                        const safeVenue = nextVenue.replace(/'/g, "\\'");
                        const safeOpp = next ? String(next.opponent || '').replace(/'/g, "\\'") : '';
                        const countdown = next ? this.getCountdownBadge(next, ctx.yearNum) : null;
                        const gapToMvp = Math.max(0, rosterInfo.maxPts - rosterInfo.pts);

                        return `
                            <div class="tp-cmd-pane" style="display:${idx === this.myHeroTabIdx ? 'block' : 'none'};">
                                <div class="tp-cmd-team-head">
                                    <div style="min-width:0;flex:1;">
                                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                                            <span class="tp-myteam-badge">
                                                <i class="fas ${h.reason === 'fav' ? 'fa-star' : 'fa-user-check'}"></i>
                                                ${h.reason === 'fav' ? 'Equipo Fijado' : 'Tu Equipo Oficial'}
                                            </span>
                                            <span style="background:${catStyle.bg};color:${catStyle.text};font-size:0.6rem;font-weight:900;padding:2px 7px;border-radius:6px;text-transform:uppercase;">${catStyle.label}</span>
                                            ${h.isCaptain ? '<span style="background:#0f172a;color:#ccff00;font-size:0.6rem;font-weight:950;padding:2px 7px;border-radius:6px;text-transform:uppercase;"><i class="fas fa-crown"></i> Capitán</span>' : ''}
                                        </div>
                                        <div class="tp-cmd-team-name">${this._escHtml(team.name)}</div>
                                        <div class="tp-cmd-team-meta">
                                            Pos <strong>#${m.rank || '-'}</strong> • ${team.points || 0} pts • ${m.totalWins}V-${m.totalLosses}D (${m.winRate}%)
                                        </div>
                                    </div>
                                    <div class="tp-streak-dots">
                                        ${m.streak.length > 0
                                            ? m.streak.map(r => `<span class="tp-dot ${r === 'W' ? 'w' : 'l'}">${r === 'W' ? 'V' : 'D'}</span>`).join('')
                                            : '<span class="tp-dot empty">-</span>'}
                                    </div>
                                </div>

                                <!-- Pulso Personal + Objetivo Equipo -->
                                <div class="tp-cmd-pulse-grid">
                                    <div class="tp-cmd-pulse-box">
                                        <span class="tp-cmd-plbl">Tu Posición Roster</span>
                                        <strong class="tp-cmd-pval">${rosterInfo.found ? `#${rosterInfo.index} de ${rosterInfo.totalPlayers}` : 'Plantilla'}</strong>
                                        <span class="tp-cmd-psub">${rosterInfo.found ? `${rosterInfo.pts} pts${gapToMvp === 0 && rosterInfo.pts > 0 ? ' · ¡MVP!' : ` · a ${gapToMvp} del #1`}` : `${(team.roster || []).length} jugadores`}</span>
                                    </div>
                                    <div class="tp-cmd-pulse-box tone-${promo.tone}">
                                        <span class="tp-cmd-plbl">Pulso Clasificación</span>
                                        <strong class="tp-cmd-pval">${this._escHtml(promo.headline)}</strong>
                                        <span class="tp-cmd-psub">${this._escHtml(promo.detail)}</span>
                                    </div>
                                </div>

                                ${!ctx.isReadOnly ? `
                                    ${next ? `
                                        <div class="tp-cmd-next-card">
                                            <div class="tp-cmd-next-top">
                                                <span class="tp-md-countdown tone-${countdown.tone}">${countdown.text}</span>
                                                <span class="tp-loc-pill ${next.isHome !== false ? 'home' : 'away'}">${next.isHome !== false ? '🏠 En Casa' : '✈️ Fuera'}</span>
                                            </div>
                                            <div class="tp-cmd-next-opp">J${next.j} vs ${this._escHtml(next.opponent)}</div>
                                            <div class="tp-cmd-next-meta">
                                                <span><i class="far fa-calendar"></i> ${this._escHtml(next.date || 'Por definir')} • ${this._escHtml(next.time || 'TBD')}</span>
                                                <span><i class="fas fa-map-marker-alt"></i> ${this._escHtml(nextVenue)}</span>
                                            </div>
                                            <div class="tp-cmd-quick-actions">
                                                <button type="button" class="tp-qact-btn" onclick="window.TeamView.openMapsForVenue('${safeVenue}')">
                                                    <i class="fas fa-map-marked-alt"></i><span>Mapa</span>
                                                </button>
                                                <button type="button" class="tp-qact-btn" onclick="window.TeamController && window.TeamController.showRivalScouting('${team.id}', '${safeOpp}')">
                                                    <i class="fas fa-binoculars"></i><span>Scouting</span>
                                                </button>
                                                <button type="button" class="tp-qact-btn" onclick="window.TeamView.openQuickMatchWeather('${safeVenue}')">
                                                    <i class="fas fa-cloud-sun"></i><span>Clima</span>
                                                </button>
                                                <button type="button" class="tp-qact-btn" onclick="window.TeamView.openShareCardModal('match', '${team.id}')">
                                                    <i class="fas fa-camera"></i><span>Story HD</span>
                                                </button>
                                            </div>
                                        </div>
                                    ` : ''}
                                    <div id="tp-convo-pro-${team.id}" class="tp-convo-pro-slot"></div>
                                ` : `
                                    <div class="tp-cmd-archived-box">
                                        <div>
                                            <div class="tp-cmd-arch-title">🏆 Tu Balance Oficial ${this._escHtml(ctx.yearNum)}</div>
                                            <div class="tp-cmd-arch-sub">Posición final <strong>#${m.rank || '-'}</strong> • ${m.totalWins}V-${m.totalLosses}D (${team.points || 0} pts)${rosterInfo.found ? ` • Tu aporte: <strong>${rosterInfo.pts} pts</strong>` : ''}</div>
                                        </div>
                                        <div class="tp-cmd-arch-actions">
                                            <button type="button" class="tp-btn-outline" onclick="window.TeamView.openShareCardModal('player', '${team.id}')">
                                                <i class="fas fa-id-card"></i> Recuerdo HD
                                            </button>
                                            ${nonArchivedTarget ? `
                                                <button type="button" class="tp-btn-rsvp" onclick="window.TeamController && window.TeamController.switchSeason('${nonArchivedTarget.id}')">
                                                    <i class="fas fa-rocket"></i> Temp. ${this._escHtml(nonArchivedTarget.shortLabel || nonArchivedTarget.id)}
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `}

                                <div class="tp-myteam-actions">
                                    <button type="button" class="tp-btn-outline" style="flex:1;" onclick="window.TeamView.openTeamSheet('${team.id}', 'resumen')">
                                        Abrir Ficha Completa →
                                    </button>
                                    <button type="button" class="tp-btn-outline" onclick="window.TeamView.openTeamSheet('${team.id}', 'class')" title="Ver Clasificación">
                                        <i class="fas fa-trophy" style="color:#eab308;"></i> Tabla
                                    </button>
                                    <button type="button" class="tp-btn-outline tp-btn-pdf-soft" onclick="window.TeamPdfReportService && window.TeamPdfReportService.openTeamReport('${team.id}')" title="Imprimir o guardar ficha en PDF">
                                        <i class="fas fa-file-pdf"></i> PDF
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        renderUserHeroTeamsSection(heroTeams, isArchivedSeason = false) {
            return this.renderUserCommandCenter(heroTeams, this.lastTeams || [], this.getSelectedSeasonContext());
        }

        renderSeasonHallOfFame(allTeams, ctx) {
            if (!Array.isArray(allTeams) || allTeams.length === 0) return '';
            const rec = this.computeSeasonRecords(allTeams);
            const medals = ['🥇', '🥈', '🥉'];

            return `
                <div class="tp-hof-wrap">
                    <div class="tp-section-head">
                        <span class="tp-section-title"><i class="fas fa-crown" style="color:#f59e0b;"></i> Salón de la Fama • ${this._escHtml(ctx.season.label)}</span>
                        <button type="button" class="tp-section-link" onclick="window.TeamView.setHubMode('players')">Ver MVP Ranking →</button>
                    </div>

                    ${rec.podiumTeams.length > 0 ? `
                        <div class="tp-hof-podium">
                            ${rec.podiumTeams.map((item, idx) => `
                                <div class="tp-hof-pod-card pod-${idx + 1}" onclick="window.TeamView.openTeamSheet('${item.team.id}', 'resumen')">
                                    <div class="tp-hof-medal">${medals[idx] || '🏅'}</div>
                                    <div class="tp-hof-team">${this._escHtml(this.getShortTeamName(item.team.name))}</div>
                                    <div class="tp-hof-pos">Pos #${item.metrics.rank || '-'} · ${item.team.points || 0} pts</div>
                                    <div class="tp-hof-wr">${item.metrics.totalWins}V-${item.metrics.totalLosses}D (${item.metrics.winRate}%)</div>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}

                    <div class="tp-hof-records">
                        ${rec.mvpPlayer ? `
                            <div class="tp-hof-rec-card" onclick="window.TeamView.focusPlayer('${rec.mvpPlayer.teamId}', '${rec.mvpPlayer.name.replace(/'/g, "\\'")}')">
                                <span class="tp-hof-rec-tag">🌟 MVP DEL CLUB</span>
                                <strong class="tp-hof-rec-val">${this._escHtml(rec.mvpPlayer.name)}</strong>
                                <span class="tp-hof-rec-sub">${Math.round(rec.mvpPlayer.pts)} pts · ${this._escHtml(rec.mvpPlayer.teamName)}</span>
                            </div>
                        ` : ''}
                        ${rec.bestStreak ? `
                            <div class="tp-hof-rec-card" onclick="window.TeamView.openTeamSheet('${rec.bestStreak.team.id}', 'stats')">
                                <span class="tp-hof-rec-tag">🔥 MEJOR RACHA</span>
                                <strong class="tp-hof-rec-val">${this._escHtml(this.getShortTeamName(rec.bestStreak.team.name))}</strong>
                                <span class="tp-hof-rec-sub">${rec.bestStreak.maxStreak} victorias seguidas</span>
                            </div>
                        ` : ''}
                        ${rec.bestHome ? `
                            <div class="tp-hof-rec-card" onclick="window.TeamView.openTeamSheet('${rec.bestHome.team.id}', 'stats')">
                                <span class="tp-hof-rec-tag">🏰 FORTÍN EN CASA</span>
                                <strong class="tp-hof-rec-val">${this._escHtml(this.getShortTeamName(rec.bestHome.team.name))}</strong>
                                <span class="tp-hof-rec-sub">${rec.bestHome.metrics.homeWinRate}% victorias (${rec.bestHome.metrics.homeWins}/${rec.bestHome.metrics.homePlayed})</span>
                            </div>
                        ` : ''}
                        ${rec.bestAway ? `
                            <div class="tp-hof-rec-card" onclick="window.TeamView.openTeamSheet('${rec.bestAway.team.id}', 'stats')">
                                <span class="tp-hof-rec-tag">✈️ MEJOR VISITANTE</span>
                                <strong class="tp-hof-rec-val">${this._escHtml(this.getShortTeamName(rec.bestAway.team.name))}</strong>
                                <span class="tp-hof-rec-sub">${rec.bestAway.metrics.awayWinRate}% victorias (${rec.bestAway.metrics.awayWins}/${rec.bestAway.metrics.awayPlayed})</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        setMatchdaysFilter(filter) {
            this.matchdaysFilter = filter;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(10);
            this.render(this.lastTeams);
        }

        renderMatchdaysHub(teams, ctx, heroTeams = []) {
            const myIds = new Set((heroTeams || []).map(h => h.team.id));
            const allEntries = [];
            (teams || []).forEach(t => {
                (t.schedule || []).forEach(m => {
                    if (!m || String(m.opponent || '').toUpperCase().includes('BYE')) return;
                    allEntries.push({
                        team: t,
                        match: m,
                        jNum: parseInt(m.j, 10) || 0,
                        isMine: myIds.has(t.id),
                        isCompleted: m.status === 'completed',
                        isHome: m.isHome !== false
                    });
                });
            });

            let filter = this.matchdaysFilter || 'upcoming';
            if (ctx.isReadOnly && filter === 'upcoming') {
                filter = 'completed';
            }

            const q = this._normStr(this.searchQuery || '');
            const list = allEntries.filter(e => {
                if (filter === 'upcoming' && e.isCompleted) return false;
                if (filter === 'completed' && !e.isCompleted) return false;
                if (filter === 'home' && !e.isHome) return false;
                if (filter === 'away' && e.isHome) return false;
                if (filter === 'mine' && !e.isMine) return false;
                if (q) {
                    const hay = this._normStr(`${e.team.name} ${e.match.opponent} ${this.getMatchVenue(e.match)} J${e.jNum}`);
                    if (!hay.includes(q)) return false;
                }
                return true;
            });

            list.sort((a, b) => {
                if (filter === 'completed') return b.jNum - a.jNum || (a.isMine === b.isMine ? 0 : (a.isMine ? -1 : 1));
                return a.jNum - b.jNum || (a.isMine === b.isMine ? 0 : (a.isMine ? -1 : 1));
            });

            const upcomingCount = allEntries.filter(e => !e.isCompleted).length;
            const completedCount = allEntries.filter(e => e.isCompleted).length;
            const filterChips = [
                ...(ctx.isReadOnly ? [] : [{ k: 'upcoming', l: `Próximos (${upcomingCount})` }]),
                { k: 'completed', l: `Jugados (${completedCount})` },
                { k: 'home', l: '🏠 En Casa' },
                { k: 'away', l: '✈️ Fuera' },
                ...(myIds.size > 0 ? [{ k: 'mine', l: '⭐ Mis Equipos' }] : [])
            ];

            return `
                <div class="tp-matchdays-hub" id="tp-matchdays-hub">
                    <div class="tp-mdhub-head">
                        <div>
                            <div style="font-size:0.68rem;font-weight:900;color:#0284c7;text-transform:uppercase;letter-spacing:0.6px;">
                                CALENDARIO GLOBAL • ${this._escHtml(ctx.season.label)}
                            </div>
                            <div style="font-size:1rem;font-weight:950;color:#0f172a;margin-top:2px;">
                                Centro de Jornadas del Club (${list.length})
                            </div>
                        </div>
                        <button type="button" class="tp-section-link" onclick="window.TeamView.openNextMatchesSummaryModal()">
                            <i class="fas fa-image"></i> Cartel HD
                        </button>
                    </div>

                    <div class="tp-cat-strip" style="margin-bottom:10px;">
                        ${filterChips.map(c => `
                            <button type="button" class="tp-cat-chip ${filter === c.k ? 'active' : ''}" onclick="window.TeamView.setMatchdaysFilter('${c.k}')">
                                ${c.l}
                            </button>
                        `).join('')}
                    </div>

                    ${list.length === 0 ? `
                        <div style="padding:32px 16px;text-align:center;background:#fff;border-radius:18px;border:1px dashed #cbd5e1;color:#64748b;font-weight:750;font-size:0.84rem;">
                            No hay partidos en este filtro.
                        </div>
                    ` : `
                        <div class="tp-mdhub-list">
                            ${list.map(e => {
                                const m = e.match;
                                const res = this.getMatchResult(m);
                                const venue = this.getMatchVenue(m);
                                const safeVenue = venue.replace(/'/g, "\\'");
                                const safeOpp = String(m.opponent || '').replace(/'/g, "\\'");
                                const cd = !e.isCompleted ? this.getCountdownBadge(m, ctx.yearNum) : null;
                                const catStyle = this.getCategoryStyle(e.team.category);
                                return `
                                    <div class="tp-mdhub-card ${e.isMine ? 'is-mine' : ''}" data-search-match="${this._escHtml(this._normStr(e.team.name + ' ' + m.opponent + ' ' + venue))}" onclick="window.TeamView.openTeamSheet('${e.team.id}', 'sched')">
                                        <div class="tp-mdhub-top">
                                            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                                <span class="tp-mdhub-j">J${m.j}</span>
                                                <span class="tp-mdhub-team" style="color:${catStyle.text};background:${catStyle.bg};">${this._escHtml(this.getShortTeamName(e.team.name))}</span>
                                                <span class="tp-loc-pill ${e.isHome ? 'home' : 'away'}">${e.isHome ? '🏠 Casa' : '✈️ Fuera'}</span>
                                                ${e.isMine ? '<span class="tp-mine-tag">TU EQUIPO</span>' : ''}
                                            </div>
                                            ${res.valid
                                                ? `<span class="tp-match-score ${res.isWin ? 'win' : 'loss'}">${res.isWin ? 'V' : 'D'} ${res.displayScore}</span>`
                                                : `<span class="tp-md-countdown tone-${cd.tone}">${cd.text}</span>`}
                                        </div>
                                        <div class="tp-mdhub-opp">vs ${this._escHtml(m.opponent)}</div>
                                        <div class="tp-mdhub-meta">
                                            <span><i class="far fa-calendar"></i> ${this._escHtml(m.date || 'Por definir')} ${m.time ? '• ' + this._escHtml(m.time) : ''}</span>
                                            <span><i class="fas fa-map-marker-alt"></i> ${this._escHtml(venue)}</span>
                                        </div>
                                        <div class="tp-mdhub-actions">
                                            <button type="button" class="tp-md-mini-btn" onclick="event.stopPropagation(); window.TeamView.openMapsForVenue('${safeVenue}')">
                                                <i class="fas fa-location-dot"></i> Cómo llegar
                                            </button>
                                            <button type="button" class="tp-md-mini-btn scout" onclick="event.stopPropagation(); window.TeamController && window.TeamController.showRivalScouting('${e.team.id}', '${safeOpp}')">
                                                <i class="fas fa-binoculars"></i> Scouting
                                            </button>
                                            <button type="button" class="tp-md-mini-btn wa" onclick="event.stopPropagation(); window.TeamView.shareSingleMatchWhatsApp('${e.team.id}', '${m.j}')">
                                                <i class="fab fa-whatsapp"></i>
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

        renderSeasonMovementsHub(allTeams, currentSeason) {
            const svc = window.TeamSeasonService;
            const m = this.seasonMovements || (svc ? svc.computeSeasonMovements(allTeams, []) : { hasPrevious: false, global: { totalCurrent: 0, stayedCount: 0, joinedCount: 0, switchedCount: 0, leftCount: 0, retentionRate: 100 }, players: [] });
            const g = m.global || {};
            const filter = this.movementStatusFilter || 'all';
            const q = this._normStr(this.searchQuery || '');

            const list = (m.players || []).filter(p => {
                if (filter !== 'all' && p.status !== filter) return false;
                if (q) {
                    const hay = this._normStr(`${p.name} ${(p.currentTeams || []).join(' ')} ${(p.previousTeams || []).join(' ')}`);
                    if (!hay.includes(q)) return false;
                }
                return true;
            });

            const currSummary = svc ? svc.computeSummary(allTeams) : { teamsCount: allTeams.length, winRate: 0, clubPoints: 0, playersCount: g.totalCurrent || 0 };
            const prevTeams = Array.isArray(this.previousSeasonTeams) ? this.previousSeasonTeams : [];
            const prevSummary = (svc && prevTeams.length > 0) ? svc.computeSummary(prevTeams) : null;

            const badgeInfo = {
                renovado: { label: 'Renovado', cls: 'st-renovado' },
                fichaje: { label: 'Nuevo Fichaje', cls: 'st-fichaje' },
                cambio_equipo: { label: 'Cambio Equipo', cls: 'st-cambio' },
                baja: { label: 'Baja', cls: 'st-baja' },
                participante: { label: 'Participante', cls: 'st-part' }
            };

            const chips = m.hasPrevious
                ? [
                    { k: 'all', l: `Todos (${m.players.length})` },
                    { k: 'renovado', l: `Renovados (${g.stayedCount || 0})` },
                    { k: 'fichaje', l: `Nuevos (${g.joinedCount || 0})` },
                    { k: 'cambio_equipo', l: `Cambios (${g.switchedCount || 0})` },
                    { k: 'baja', l: `Bajas (${g.leftCount || 0})` }
                ]
                : [{ k: 'all', l: `Participantes (${m.players.length})` }];

            return `
                <div class="tp-mov-hub" id="tp-mov-hub">
                    ${prevSummary ? `
                        <div class="tp-compare-card">
                            <div class="tp-compare-head">
                                <span><i class="fas fa-scale-balanced" style="color:#0284c7;"></i> Comparativa Multi-Temporada</span>
                                <span class="tp-ret-pill">${this._escHtml(currentSeason ? currentSeason.shortLabel : '')} vs ${this._escHtml(this.previousSeasonId || '')}</span>
                            </div>
                            <div class="tp-compare-grid">
                                <div class="tp-compare-item">
                                    <span>Equipos</span>
                                    <strong>${currSummary.teamsCount} <em>vs ${prevSummary.teamsCount}</em></strong>
                                </div>
                                <div class="tp-compare-item">
                                    <span>Jugadores</span>
                                    <strong>${currSummary.playersCount} <em>vs ${prevSummary.playersCount}</em></strong>
                                </div>
                                <div class="tp-compare-item">
                                    <span>% Victorias</span>
                                    <strong>${currSummary.winRate}% <em>vs ${prevSummary.winRate}%</em></strong>
                                </div>
                                <div class="tp-compare-item">
                                    <span>Puntos Club</span>
                                    <strong>${currSummary.clubPoints} <em>vs ${prevSummary.clubPoints}</em></strong>
                                </div>
                            </div>
                        </div>
                    ` : ''}

                    <div class="tp-mov-summary">
                        <div class="tp-mov-head">
                            <div>
                                <div style="font-size:0.68rem;font-weight:900;color:#059669;text-transform:uppercase;letter-spacing:0.6px;">
                                    REGISTRO OFICIAL • ${this._escHtml(currentSeason ? currentSeason.label : 'TEMPORADA')}
                                </div>
                                <div style="font-size:1rem;font-weight:950;color:#0f172a;margin-top:2px;">
                                    Plantillas y Movimientos ${m.hasPrevious && this.previousSeasonId ? `(vs Temp. ${this._escHtml(this.previousSeasonId)})` : ''}
                                </div>
                            </div>
                            ${m.hasPrevious ? `<span class="tp-ret-pill">${g.retentionRate || 0}% retención</span>` : ''}
                        </div>

                        <div class="tp-mov-kpis">
                            <div class="tp-mov-kpi"><strong>${g.totalCurrent || 0}</strong><span>Activos</span></div>
                            <div class="tp-mov-kpi k-green"><strong>${g.stayedCount || 0}</strong><span>${m.hasPrevious ? 'Siguen' : 'Plantilla'}</span></div>
                            <div class="tp-mov-kpi k-blue"><strong>${g.joinedCount || 0}</strong><span>Nuevos</span></div>
                            <div class="tp-mov-kpi k-red"><strong>${g.leftCount || 0}</strong><span>Bajas</span></div>
                        </div>

                        <div class="tp-cat-strip" style="margin-top:10px;">
                            ${chips.map(c => `
                                <button type="button" class="tp-cat-chip ${filter === c.k ? 'active' : ''}"
                                        onclick="window.TeamView.movementStatusFilter='${c.k}'; window.TeamView.render(window.TeamView.lastTeams);">
                                    ${c.l}
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
                        ${list.length === 0 ? `
                            <div style="padding:28px 16px;text-align:center;background:#fff;border-radius:16px;border:1px dashed #cbd5e1;color:#64748b;font-weight:700;font-size:0.82rem;">
                                No hay jugadores en este filtro.
                            </div>
                        ` : list.map(p => {
                            const bi = badgeInfo[p.status] || badgeInfo.participante;
                            const currTxt = (p.currentTeams || []).map(n => this.getShortTeamName(n)).join(', ');
                            const prevTxt = (p.previousTeams || []).map(n => this.getShortTeamName(n)).join(', ');
                            return `
                                <div class="tp-player-card tp-mov-row" data-search-mov="${this._escHtml(this._normStr(p.name + ' ' + currTxt + ' ' + prevTxt))}" style="cursor:default;">
                                    <div class="tp-avatar" style="background:#0f172a;color:#ccff00;">${this._escHtml((p.name || 'J').charAt(0).toUpperCase())}</div>
                                    <div style="flex:1;min-width:0;">
                                        <div style="font-size:0.88rem;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this._escHtml(p.name)}</div>
                                        <div style="font-size:0.72rem;color:#64748b;font-weight:700;margin-top:2px;">
                                            ${currTxt ? `<span>Equipo: <strong style="color:#0f172a;">${this._escHtml(currTxt)}</strong></span>` : ''}
                                            ${prevTxt && p.status !== 'renovado' ? `<span>${currTxt ? ' • ' : ''}Antes: <strong>${this._escHtml(prevTxt)}</strong></span>` : ''}
                                        </div>
                                    </div>
                                    <span class="tp-mov-badge ${bi.cls}">${bi.label}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        renderTeamCard(team, ctx = null) {
            const seasonCtx = ctx || this.getSelectedSeasonContext();
            const favId = this.getFavoriteTeamId(seasonCtx.seasonId);
            const isFav = team.id === favId;
            const m = this.computeTeamMetrics(team);
            const catStyle = this.getCategoryStyle(team.category);
            const cleanCap = window.getTeamCaptain ? window.getTeamCaptain(team) : (team.captain || 'Por definir');
            const shortName = this.getShortTeamName(team.name);
            const posClass = m.rank === 1 ? 'pos-1' : (m.rank === 2 ? 'pos-2' : (m.rank === 3 ? 'pos-3' : ''));
            const totalRounds = m.totalPlayed + m.remainingMatches;
            const progressPct = totalRounds > 0 ? Math.round((m.totalPlayed / totalRounds) * 100) : (seasonCtx.isReadOnly ? 100 : 0);
            const teamMov = (this.seasonMovements && this.seasonMovements.hasPrevious && this.seasonMovements.byTeam)
                ? this.seasonMovements.byTeam[team.id]
                : null;
            const newCount = teamMov ? ((teamMov.joined?.length || 0) + (teamMov.switchedIn?.length || 0)) : 0;

            let nextText = `Final: ${m.totalWins}V - ${m.totalLosses}D (${m.winRate}%)`;
            let safeOpp = '';
            if (m.pendingMatch) {
                nextText = `${m.pendingMatch.isHome !== false ? '🏠' : '✈️'} J${m.pendingMatch.j} vs ${m.pendingMatch.opponent}`;
                safeOpp = String(m.pendingMatch.opponent || '').replace(/'/g, "\\'");
            }

            return `
                <div class="tp-team-card team-card ${isFav ? 'is-fav' : ''}"
                     id="team-${team.id}"
                     data-team-id="${team.id}"
                     onclick="window.TeamView.openTeamSheet('${team.id}', 'resumen')">
                    <div class="tp-zone-bar zone-${m.zone}"></div>

                    <div class="tp-card-main">
                        <div class="tp-rank-badge ${posClass}">
                            <span class="tp-rank-num">#${m.rank || '-'}</span>
                            <span class="tp-rank-sub">POS</span>
                        </div>

                        <div class="tp-card-info">
                            <div class="tp-card-title-row">
                                <h3 class="tp-card-name">${this._escHtml(shortName)}</h3>
                                <span class="tp-cat-tag" style="background:${catStyle.bg};color:${catStyle.text};">${catStyle.label}</span>
                                ${newCount > 0 ? `<span class="tp-new-pill">+${newCount} altas</span>` : ''}
                            </div>
                            <div class="tp-card-sub">
                                ${this._escHtml((team.division || '').replace(/\n/g, ' '))} • <i class="fas fa-crown" style="color:#f59e0b;font-size:0.65rem;"></i> ${this._escHtml(cleanCap)}
                            </div>
                        </div>

                        <div class="tp-card-pts">
                            <div class="tp-pts-big">${team.points || 0}<span style="font-size:0.65rem;color:#64748b;font-weight:800;"> pts</span></div>
                            <div class="tp-pts-sub">${m.totalWins}V-${m.totalLosses}D • ${m.winRate}%</div>
                        </div>
                    </div>

                    <div class="tp-card-progress-row">
                        <div class="tp-card-prog-track"><div class="tp-card-prog-fill" style="width:${progressPct}%;"></div></div>
                        <span class="tp-card-split">🏠 ${m.homeWinRate}% · ✈️ ${m.awayWinRate}% · ${(team.roster || []).length} jug.</span>
                    </div>

                    <div class="tp-card-foot">
                        <div class="tp-streak-dots" title="Últimos 5 partidos">
                            ${m.streak.length > 0
                                ? m.streak.map(r => `<span class="tp-dot ${r === 'W' ? 'w' : 'l'}">${r === 'W' ? 'V' : 'D'}</span>`).join('')
                                : '<span class="tp-dot empty">-</span>'}
                        </div>

                        <div class="tp-next-mini">${this._escHtml(nextText)}</div>

                        ${safeOpp ? `
                            <button type="button"
                                    class="tp-card-scout-btn"
                                    onclick="event.stopPropagation(); window.TeamController && window.TeamController.showRivalScouting('${team.id}', '${safeOpp}')"
                                    title="Scouting próximo rival"
                                    aria-label="Scouting">
                                <i class="fas fa-binoculars"></i>
                            </button>
                        ` : ''}

                        <button type="button"
                                class="tp-fav-btn ${isFav ? 'active' : ''}"
                                onclick="event.stopPropagation(); window.TeamView.toggleFavorite('${team.id}')"
                                aria-label="Favorito">
                            <i class="fas fa-star"></i>
                        </button>
                    </div>

                    <div class="tp-card-quick-nav" onclick="event.stopPropagation();">
                        <button type="button" class="tp-cqn-btn" onclick="event.stopPropagation(); window.TeamView.openTeamSheet('${team.id}', 'class')">
                            <i class="fas fa-trophy"></i> Tabla
                        </button>
                        <button type="button" class="tp-cqn-btn" onclick="event.stopPropagation(); window.TeamView.openTeamSheet('${team.id}', 'sched')">
                            <i class="fas fa-calendar-alt"></i> Resultados
                        </button>
                        <button type="button" class="tp-cqn-btn" onclick="event.stopPropagation(); window.TeamView.openTeamSheet('${team.id}', 'rost')">
                            <i class="fas fa-users"></i> Plantilla
                        </button>
                        <button type="button" class="tp-cqn-btn is-pdf" onclick="event.stopPropagation(); window.TeamPdfReportService && window.TeamPdfReportService.openTeamReport('${team.id}')">
                            <i class="fas fa-file-pdf"></i> PDF
                        </button>
                    </div>
                </div>
            `;
        }

        renderClubPlayersLeaderboard(teams, ctx = null) {
            const authUser = this.getCurrentAuthUser();
            const rawAuthName = String(authUser?.name || authUser?.displayName || '').trim();
            const prevPtsByNorm = {};
            (this.previousSeasonTeams || []).forEach(pt => {
                (pt.roster || []).forEach(pp => {
                    const nm = this._normStr(typeof pp === 'string' ? pp : pp.name);
                    const pts = parseFloat(typeof pp === 'object' ? pp.pts : 0) || 0;
                    if (nm) prevPtsByNorm[nm] = Math.max(prevPtsByNorm[nm] || 0, pts);
                });
            });

            const movByNorm = {};
            if (this.seasonMovements && Array.isArray(this.seasonMovements.players)) {
                this.seasonMovements.players.forEach(mp => {
                    movByNorm[this._normStr(mp.name)] = mp.status;
                });
            }

            const playerMap = new Map();
            teams.forEach(t => {
                const shortT = this.getShortTeamName(t.name);
                (t.roster || []).forEach(p => {
                    const name = String(typeof p === 'string' ? p : p.name || '').trim();
                    if (!name) return;
                    const key = this._normStr(name);
                    const pts = parseFloat(typeof p === 'object' ? p.pts : 0) || 0;
                    if (!playerMap.has(key)) {
                        playerMap.set(key, {
                            name,
                            pts,
                            prevPts: prevPtsByNorm[key] || 0,
                            movStatus: movByNorm[key] || '',
                            isMe: rawAuthName ? this._namesMatch(rawAuthName, name) : false,
                            teams: [{ id: t.id, shortName: shortT, category: t.category }]
                        });
                    } else {
                        const existing = playerMap.get(key);
                        existing.pts = Math.max(existing.pts, pts);
                        if (!existing.teams.some(x => x.id === t.id)) {
                            existing.teams.push({ id: t.id, shortName: shortT, category: t.category });
                        }
                    }
                });
            });

            const list = Array.from(playerMap.values()).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name, 'es'));
            const bgColors = ['#0284c7', '#7c3aed', '#db2777', '#d97706', '#059669', '#4f46e5'];
            const top3 = list.slice(0, 3);
            const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
            const podiumRanks = top3.length >= 3 ? [2, 1, 3] : top3.map((_, i) => i + 1);

            return `
                ${top3.length > 0 && top3[0].pts > 0 ? `
                    <div class="tp-podium-players">
                        ${podiumOrder.map((p, idx) => {
                            const rk = podiumRanks[idx];
                            const safeName = p.name.replace(/'/g, "\\'");
                            return `
                                <div class="tp-ppod-card rk-${rk}" onclick="window.TeamView.focusPlayer('${p.teams[0].id}', '${safeName}')">
                                    <div class="tp-ppod-crown">${rk === 1 ? '🥇' : (rk === 2 ? '🥈' : '🥉')}</div>
                                    <div class="tp-ppod-ava">${this._escHtml(p.name.charAt(0).toUpperCase())}</div>
                                    <div class="tp-ppod-name">${this._escHtml(p.name.split(' ').slice(0, 2).join(' '))}</div>
                                    <div class="tp-ppod-team">${this._escHtml(p.teams[0].shortName)}</div>
                                    <div class="tp-ppod-pts">${Math.round(p.pts)} pts</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                ` : ''}

                <div id="tp-players-leaderboard" class="tp-players-list">
                    ${list.map((p, idx) => {
                        const rank = idx + 1;
                        const rCls = rank === 1 ? 'top1' : (rank === 2 ? 'top2' : (rank === 3 ? 'top3' : ''));
                        const initial = p.name.charAt(0).toUpperCase();
                        const bg = bgColors[p.name.length % bgColors.length];
                        const primaryTeamId = p.teams[0].id;
                        const safeName = p.name.replace(/'/g, "\\'");
                        const movBadge = p.movStatus === 'fichaje'
                            ? '<span class="tp-mov-badge st-fichaje" style="font-size:0.54rem;padding:1px 5px;">NUEVO</span>'
                            : (p.movStatus === 'cambio_equipo'
                                ? '<span class="tp-mov-badge st-cambio" style="font-size:0.54rem;padding:1px 5px;">CAMBIO</span>'
                                : '');
                        return `
                            <div class="tp-player-card tp-leaderboard-row ${p.isMe ? 'is-me-row' : ''}"
                                 data-search-name="${this._escHtml(this._normStr(p.name))}"
                                 onclick="window.TeamView.focusPlayer('${primaryTeamId}', '${safeName}')">
                                <div class="tp-player-rank ${rCls}">#${rank}</div>
                                <div class="tp-avatar" style="background:${bg};">${this._escHtml(initial)}</div>
                                <div style="flex:1;min-width:0;">
                                    <div style="font-size:0.9rem;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:5px;">
                                        <span style="overflow:hidden;text-overflow:ellipsis;">${this._escHtml(p.name)}</span>
                                        ${p.isMe ? '<span class="tp-mine-tag">TÚ</span>' : ''}
                                        ${movBadge}
                                    </div>
                                    <div class="tp-player-badges">
                                        ${p.teams.map(tm => `<span class="tp-team-pill">${this._escHtml(tm.shortName)}</span>`).join('')}
                                        ${p.prevPts > 0 && this.previousSeasonId ? `<span class="tp-prev-pts-pill">${this._escHtml(this.previousSeasonId)}: ${Math.round(p.prevPts)} pts</span>` : ''}
                                    </div>
                                </div>
                                <div class="tp-pts-pill">${Math.round(p.pts)} pts</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        // ==================================================
        // 📱 FICHA FULL-SCREEN DE EQUIPO (ESTILO FOTMOB / SOFASCORE)
        // ==================================================

        openTeamSheet(teamId, initialTab = 'resumen', highlightPlayer = null) {
            const team = this.lastTeams.find(t => t.id === teamId) || (window.ClubTeamsData || []).find(t => t.id === teamId);
            if (!team) return;

            this.activeSheetTeamId = team.id;
            this.activeSheetTab = initialTab || 'resumen';
            this.activeSchedFilter = 'all';
            this.rosterSearchQuery = '';

            if (window.PlayerView?.haptic) window.PlayerView.haptic(15);
            this.renderTeamSheet(team.id, this.activeSheetTab, highlightPlayer);
        }

        closeTeamSheet() {
            const existing = document.getElementById('team-hub-sheet');
            if (existing) existing.remove();
            if (this.activeChartInstance) {
                try { this.activeChartInstance.destroy(); } catch (e) {}
                this.activeChartInstance = null;
            }
            this.activeSheetTeamId = null;
            document.body.style.overflow = '';
            if (window.PlayerView?.haptic) window.PlayerView.haptic(10);
        }

        navigateSheetTeam(delta) {
            const list = this.activeCategory === 'Todos'
                ? this.lastTeams
                : this.lastTeams.filter(t => t.category === this.activeCategory);
            if (!list || list.length <= 1) return;

            const idx = list.findIndex(t => t.id === this.activeSheetTeamId);
            const nextIdx = (idx + delta + list.length) % list.length;
            this.openTeamSheet(list[nextIdx].id, this.activeSheetTab);
        }

        switchSheetTab(tabName) {
            this.activeSheetTab = tabName;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(10);
            this.renderTeamSheet(this.activeSheetTeamId, tabName);
        }

        setSheetSchedFilter(filter) {
            this.activeSchedFilter = filter;
            this.renderTeamSheet(this.activeSheetTeamId, 'sched');
        }

        filterSheetRoster(val) {
            this.rosterSearchQuery = val || '';
            const norm = this.rosterSearchQuery.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            document.querySelectorAll('#tp-sheet-roster-list .player-roster-row').forEach(row => {
                const rn = (row.getAttribute('data-player-name') || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                row.style.display = (!norm || rn.includes(norm)) ? 'flex' : 'none';
            });
        }

        renderTeamSheet(teamId, activeTab = 'resumen', highlightPlayer = null) {
            const team = this.lastTeams.find(t => t.id === teamId) || (window.ClubTeamsData || []).find(t => t.id === teamId);
            if (!team) return;

            const m = this.computeTeamMetrics(team);
            const ctx = this.getSelectedSeasonContext();
            const favId = this.getFavoriteTeamId(ctx.seasonId);
            const isFav = team.id === favId;
            const shortName = this.getShortTeamName(team.name);
            const cleanCap = window.getTeamCaptain ? window.getTeamCaptain(team) : (team.captain || 'Por definir');
            const officialLink = (team.link && team.link.startsWith('http') && team.link !== 'about:blank') ? team.link : 'https://summapadel.com/event/151';

            let sheet = document.getElementById('team-hub-sheet');
            if (!sheet) {
                sheet = document.createElement('div');
                sheet.id = 'team-hub-sheet';
                sheet.className = 'tp-sheet-overlay tp-sheet';
                document.body.appendChild(sheet);
                document.body.style.overflow = 'hidden';

                // Swipe lateral táctil entre equipos
                sheet.addEventListener('touchstart', (e) => {
                    if (e.touches && e.touches.length === 1) {
                        this._touchStartX = e.touches[0].clientX;
                        this._touchStartY = e.touches[0].clientY;
                    }
                }, { passive: true });
                sheet.addEventListener('touchend', (e) => {
                    if (!e.changedTouches || e.changedTouches.length !== 1) return;
                    if (e.target && e.target.closest('.tp-sheet-tabs, table')) return;
                    const dx = e.changedTouches[0].clientX - this._touchStartX;
                    const dy = e.changedTouches[0].clientY - this._touchStartY;
                    if (Math.abs(dx) > 75 && Math.abs(dy) < 45) {
                        this.navigateSheetTeam(dx < 0 ? 1 : -1);
                    }
                }, { passive: true });
            }

            const tabs = [
                { id: 'resumen', icon: 'fa-bolt', label: 'Resumen' },
                { id: 'class', icon: 'fa-trophy', label: 'Tabla' },
                { id: 'sched', icon: 'fa-calendar-alt', label: 'Partidos' },
                { id: 'rost', icon: 'fa-users', label: `Plantilla (${(team.roster || []).length})` },
                { id: 'stats', icon: 'fa-chart-line', label: 'Stats' }
            ];

            const shareTabParam = activeTab === 'resumen' ? 'class' : activeTab;

            let bodyHtml = '';
            if (activeTab === 'resumen') bodyHtml = this.renderSheetResumen(team, m, cleanCap);
            else if (activeTab === 'class') bodyHtml = this.renderSheetStandings(team, m);
            else if (activeTab === 'sched') bodyHtml = this.renderSheetSchedule(team, m);
            else if (activeTab === 'rost') bodyHtml = this.renderSheetRoster(team, cleanCap);
            else if (activeTab === 'stats') bodyHtml = this.renderSheetStats(team, m);

            sheet.innerHTML = `
                <div class="tp-sheet-header">
                    <div class="tp-sheet-nav">
                        <button type="button" class="tp-icon-btn" onclick="window.TeamView.closeTeamSheet()" aria-label="Volver">
                            <i class="fas fa-arrow-left"></i>
                        </button>

                        <div class="tp-switcher">
                            <button type="button" onclick="window.TeamView.navigateSheetTeam(-1)" aria-label="Equipo anterior"><i class="fas fa-chevron-left"></i></button>
                            <span>${shortName}</span>
                            <button type="button" onclick="window.TeamView.navigateSheetTeam(1)" aria-label="Equipo siguiente"><i class="fas fa-chevron-right"></i></button>
                        </div>

                        <div style="display:flex;gap:6px;">
                            <button type="button" class="tp-icon-btn" onclick="window.TeamPdfReportService && window.TeamPdfReportService.openTeamReport('${team.id}')" aria-label="Imprimir o guardar PDF" title="Imprimir / Guardar PDF">
                                <i class="fas fa-print"></i>
                            </button>
                            <button type="button" class="tp-icon-btn" onclick="window.TeamView.openShareCardModal('team', '${team.id}')" aria-label="Compartir Story HD" title="Compartir Story HD">
                                <i class="fas fa-share-alt"></i>
                            </button>
                            <button type="button" class="tp-icon-btn ${isFav ? 'fav-on' : ''}" onclick="window.TeamView.toggleFavorite('${team.id}')" aria-label="Favorito">
                                <i class="fas fa-star"></i>
                            </button>
                            <a href="${officialLink}" target="_blank" rel="noopener" class="tp-icon-btn" title="Web Oficial SummaPádel">
                                <i class="fas fa-external-link-alt"></i>
                            </a>
                        </div>
                    </div>

                    <div class="tp-sheet-title-block">
                        <div style="min-width:0;">
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
                                <span style="font-size:0.6rem;font-weight:950;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.12);color:${ctx.accentColor};text-transform:uppercase;letter-spacing:0.6px;">Temp. ${this._escHtml(ctx.yearNum)} · ${this._escHtml(ctx.statusPill)}</span>
                            </div>
                            <h2 class="tp-sheet-team-name">${this._escHtml(team.name)}</h2>
                            <div class="tp-sheet-sub">${this._escHtml((team.division || '').replace(/\n/g, ' '))} • ${this._escHtml(team.group || team.category)} • 👑 ${this._escHtml(cleanCap)}</div>
                        </div>
                        <div class="tp-sheet-pos-pill">
                            <div style="font-size:1.1rem;font-weight:950;line-height:1;">#${m.rank || '-'}</div>
                            <div style="font-size:0.62rem;font-weight:900;margin-top:2px;">${team.points || 0} PTS</div>
                        </div>
                    </div>

                    <div class="tp-sheet-tabs">
                        ${tabs.map(t => `
                            <button type="button" class="tp-sheet-tab ${activeTab === t.id ? 'active' : ''}" onclick="window.TeamView.switchSheetTab('${t.id}')">
                                <i class="fas ${t.icon}"></i> ${t.label}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <div class="tp-sheet-body" id="tp-sheet-scroll-body">
                    ${bodyHtml}
                </div>

                <div class="tp-sheet-footer">
                    <button type="button" class="tp-foot-btn pdf" onclick="window.TeamPdfReportService && window.TeamPdfReportService.openTeamReport('${team.id}')" aria-label="Imprimir o guardar PDF">
                        <i class="fas fa-file-pdf" style="font-size:1.05rem;"></i> PDF / Imprimir
                    </button>
                    <button type="button" class="tp-foot-btn whatsapp" style="flex:1;" onclick="window.TeamView.openShareModal('${team.id}', '${shareTabParam}')" aria-label="Compartir por WhatsApp">
                        <i class="fab fa-whatsapp" style="font-size:1.15rem;"></i> WhatsApp
                    </button>
                </div>
            `;

            if (activeTab === 'stats') {
                setTimeout(() => this.renderSheetChart(team.id), 60);
            }

            if (activeTab === 'rost' && highlightPlayer) {
                setTimeout(() => {
                    const normTarget = highlightPlayer.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                    const rows = document.querySelectorAll('#tp-sheet-roster-list .player-roster-row');
                    rows.forEach(row => {
                        const rn = (row.getAttribute('data-player-name') || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                        if (rn && (rn.includes(normTarget) || normTarget.includes(rn))) {
                            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            row.style.background = '#fef08a';
                            row.style.borderColor = '#eab308';
                            setTimeout(() => {
                                row.style.background = '#ecfdf5';
                                row.style.borderColor = '#10b981';
                            }, 2200);
                        }
                    });
                }, 120);
            }
        }

        renderSheetResumen(team, m, cleanCap) {
            const topPlayers = [...(team.roster || [])].sort((a, b) => (parseFloat(b.pts) || 0) - (parseFloat(a.pts) || 0)).slice(0, 3);
            const diffLabel = m.rank === 1
                ? (m.diffToLeader > 0 ? `+${m.diffToLeader} al 2º` : 'Empate líder')
                : `${m.diffToLeader} del 1º`;

            const next = m.pendingMatch;
            const nextVenue = next ? this.getMatchVenue(next) : '';
            const safeVenue = nextVenue.replace(/'/g, "\\'");
            const promo = this.computePromotionMath(team, m);

            return `
                <!-- KPIs rápidos del equipo -->
                <div class="tp-panel-card">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-tachometer-alt"></i> Situación en Liga</span>
                        <span style="color:${m.rank === 1 ? '#059669' : '#0284c7'};">${diffLabel}</span>
                    </div>
                    <div class="tp-stat-grid-4">
                        <div class="tp-stat-mini">
                            <strong>${team.points || 0}</strong>
                            <span>Puntos</span>
                        </div>
                        <div class="tp-stat-mini">
                            <strong style="color:#059669;">${m.totalWins}-${m.totalLosses}</strong>
                            <span>Bal. G-P</span>
                        </div>
                        <div class="tp-stat-mini">
                            <strong>${m.winRate}%</strong>
                            <span>Win Rate</span>
                        </div>
                        <div class="tp-stat-mini">
                            <strong>${m.remainingMatches}</strong>
                            <span>Quedan</span>
                        </div>
                    </div>
                </div>

                <!-- Calculadora de Objetivos / Ascenso -->
                <div class="tp-panel-card tp-promo-math tone-${promo.tone}">
                    <div class="tp-panel-title" style="margin-bottom:6px;">
                        <span><i class="fas fa-calculator"></i> Calculadora de Objetivo</span>
                        <span>${promo.progressPct}% jugado</span>
                    </div>
                    <div style="font-size:0.92rem;font-weight:950;color:#0f172a;margin-bottom:3px;">${this._escHtml(promo.headline)}</div>
                    <div style="font-size:0.75rem;color:#475569;font-weight:750;">${this._escHtml(promo.detail)}</div>
                </div>

                <!-- Próximo partido o Estado de temporada -->
                ${next ? `
                <div class="tp-panel-card" style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#ffffff;border:none;">
                    <div class="tp-panel-title" style="color:#94a3b8;">
                        <span>🎾 Próximo Partido • Jornada ${next.j}</span>
                        <span class="tp-loc-pill ${next.isHome !== false ? 'home' : 'away'}">${next.isHome !== false ? '🏠 Casa' : '✈️ Fuera'}</span>
                    </div>
                    <div style="font-size:1.12rem;font-weight:950;margin-bottom:8px;">vs ${this._escHtml(next.opponent)}</div>
                    <div style="font-size:0.78rem;color:#cbd5e1;font-weight:700;display:flex;flex-direction:column;gap:4px;margin-bottom:12px;">
                        <div><i class="far fa-calendar-alt" style="color:#ccff00;width:18px;"></i> ${this._escHtml(next.date || 'Por definir')} • ${this._escHtml(next.time || 'TBD')}</div>
                        <div><i class="fas fa-map-marker-alt" style="color:#ccff00;width:18px;"></i> ${this._escHtml(nextVenue)}</div>
                    </div>
                    <div style="display:flex;gap:8px;">
                        <button type="button" class="tp-btn-outline" style="flex:1;background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.2);" onclick="window.TeamView.openMapsForVenue('${safeVenue}')">
                            <i class="fas fa-directions"></i> Mapa
                        </button>
                        <button type="button" class="tp-btn-outline" style="background:rgba(255,255,255,0.1);color:#38bdf8;border-color:rgba(56,189,248,0.35);" onclick="window.TeamView.openQuickMatchWeather('${safeVenue}')" title="Previsión meteo">
                            <i class="fas fa-cloud-sun"></i> Clima
                        </button>
                        <button type="button" class="tp-btn-outline" style="background:rgba(255,255,255,0.1);color:#ccff00;border-color:rgba(204,255,0,0.35);" onclick="window.TeamController.showRivalScouting('${team.id}', '${String(next.opponent || '').replace(/'/g, "\\'")}')">
                            <i class="fas fa-binoculars"></i>
                        </button>
                    </div>
                </div>
                ` : `
                <div class="tp-panel-card" style="background:#f0fdf4;border-color:#bbf7d0;">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <span style="font-size:1.5rem;">🏁</span>
                        <div>
                            <div style="font-size:0.9rem;font-weight:950;color:#065f46;">Fase Regular Completada</div>
                            <div style="font-size:0.75rem;color:#047857;font-weight:700;">Balance final: ${m.totalWins} victorias y ${m.totalLosses} derrotas (${team.points || 0} pts).</div>
                        </div>
                    </div>
                </div>
                `}

                <!-- Racha últimos 5 -->
                <div class="tp-panel-card">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-fire" style="color:#f97316;"></i> Racha Reciente (Últimos 5)</span>
                        <span>Media: ${m.avgPts} pts/j</span>
                    </div>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <div class="tp-streak-dots" style="gap:7px;">
                            ${m.streak.length > 0
                                ? m.streak.map(r => `<span class="tp-dot ${r === 'W' ? 'w' : 'l'}" style="width:30px;height:30px;font-size:0.78rem;border-radius:9px;">${r === 'W' ? 'V' : 'D'}</span>`).join('')
                                : '<span style="font-size:0.78rem;color:#64748b;font-weight:700;">Sin partidos completados</span>'}
                        </div>
                        <button type="button" class="tp-section-link" onclick="window.TeamView.switchSheetTab('stats')">Ver Stats →</button>
                    </div>
                </div>

                <!-- Top 3 Jugadores MVP del equipo -->
                ${topPlayers.length > 0 ? `
                <div class="tp-panel-card">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-medal" style="color:#eab308;"></i> Top Jugadores del Equipo</span>
                        <button type="button" class="tp-section-link" onclick="window.TeamView.switchSheetTab('rost')">Ver todos (${(team.roster || []).length}) →</button>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;">
                        ${topPlayers.map((p, i) => `
                            <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 11px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
                                <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                                    <span style="font-weight:950;font-size:0.85rem;color:${i === 0 ? '#eab308' : '#64748b'};width:22px;">#${i + 1}</span>
                                    <span style="font-size:0.85rem;font-weight:850;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${p.name}</span>
                                </div>
                                <span class="tp-pts-pill">${Math.round(parseFloat(p.pts) || 0)} pts</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
            `;
        }

        renderSheetStandings(team, m) {
            const standings = team.groupStandings || [];
            if (standings.length === 0) {
                return `
                    <div class="tp-panel-card" style="text-align:center;padding:32px 16px;">
                        <i class="fas fa-trophy" style="font-size:2rem;color:#cbd5e1;margin-bottom:8px;"></i>
                        <div style="font-weight:900;color:#0f172a;">Clasificación sincronizándose</div>
                        <div style="font-size:0.78rem;color:#64748b;margin-top:4px;">Pronto verás la tabla actualizada de SummaPádel.</div>
                    </div>
                `;
            }

            const leaderPts = parseInt(standings[0].pts, 10) || 0;
            const totalRows = standings.length;

            return `
                <div class="tp-panel-card" style="padding:12px 10px;">
                    <div class="tp-panel-title" style="padding:0 4px;">
                        <span><i class="fas fa-list-ol"></i> ${team.group || 'Clasificación de Grupo'}</span>
                        <span style="font-size:0.62rem;color:#0284c7;">Toca un rival para Scouting</span>
                    </div>
                    <table class="tp-standings-table">
                        <thead>
                            <tr>
                                <th>Equipo</th>
                                <th>PJ</th>
                                <th>G-P</th>
                                <th>PTS</th>
                                <th>DIF</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${standings.map((s, idx) => {
                                const pos = parseInt(s.pos, 10) || (idx + 1);
                                const isMe = !!s.isCurrent;
                                const pts = parseInt(s.pts, 10) || 0;
                                const diff = idx === 0 ? 'Líder' : `${pts - leaderPts}`;
                                const zoneColor = pos <= 2 ? '#10b981' : (totalRows >= 5 && pos >= totalRows - 1 ? '#ef4444' : 'transparent');
                                const safeRival = String(s.team || '').replace(/'/g, "\\'");
                                return `
                                    <tr class="tp-standings-row ${isMe ? 'is-me' : ''}"
                                        onclick="${isMe ? '' : `window.TeamController.showRivalScouting('${team.id}', '${safeRival}')`}">
                                        <td style="border-left:4px solid ${zoneColor};">
                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <span style="font-weight:950;color:${pos === 1 ? '#ca8a04' : '#64748b'};min-width:18px;">${pos}</span>
                                                <span style="font-weight:${isMe ? '950' : '800'};color:${isMe ? '#047857' : '#0f172a'};line-height:1.2;">${s.team}</span>
                                            </div>
                                        </td>
                                        <td>${s.pj}</td>
                                        <td style="white-space:nowrap;">${s.pg}-${s.pp !== undefined ? s.pp : Math.max(0, (s.pj || 0) - (s.pg || 0))}</td>
                                        <td><strong style="color:${isMe ? '#059669' : '#0f172a'};font-size:0.92rem;">${pts}</strong></td>
                                        <td style="font-size:0.7rem;color:${idx === 0 ? '#059669' : '#64748b'};font-weight:900;">${diff}</td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                    <div style="display:flex;gap:12px;margin-top:10px;padding:0 4px;font-size:0.65rem;font-weight:800;color:#64748b;">
                        <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#10b981;margin-right:4px;"></span>Zona Top / Ascenso</span>
                        <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:#ef4444;margin-right:4px;"></span>Zona Baja</span>
                    </div>
                </div>
            `;
        }

        renderSheetSchedule(team) {
            const schedule = Array.isArray(team.schedule) ? [...team.schedule].sort((a, b) => (parseInt(a.j, 10) || 0) - (parseInt(b.j, 10) || 0)) : [];
            const filtered = schedule.filter(m => {
                if (this.activeSchedFilter === 'pending') return m.status !== 'completed';
                if (this.activeSchedFilter === 'completed') return m.status === 'completed';
                return true;
            });

            return `
                <div style="display:flex;gap:6px;margin-bottom:12px;">
                    <button type="button" class="tp-cat-chip ${this.activeSchedFilter === 'all' ? 'active' : ''}" onclick="window.TeamView.setSheetSchedFilter('all')">Todos (${schedule.length})</button>
                    <button type="button" class="tp-cat-chip ${this.activeSchedFilter === 'pending' ? 'active' : ''}" onclick="window.TeamView.setSheetSchedFilter('pending')">Pendientes</button>
                    <button type="button" class="tp-cat-chip ${this.activeSchedFilter === 'completed' ? 'active' : ''}" onclick="window.TeamView.setSheetSchedFilter('completed')">Jugados</button>
                </div>

                ${filtered.length > 0 ? filtered.map(m => {
                    const isBye = String(m.opponent || '').toUpperCase().includes('BYE');
                    const res = this.getMatchResult(m);
                    const isHome = m.isHome !== false;
                    const venue = this.getMatchVenue(m);
                    const scoreCls = res.valid ? (res.isWin ? 'win' : 'loss') : 'pending';
                    const scoreTxt = res.valid ? `${res.isWin ? 'V' : 'D'} ${res.displayScore}` : (isBye ? 'DESCANSO' : 'PENDIENTE');
                    const safeOpp = String(m.opponent || '').replace(/'/g, "\\'");

                    return `
                        <div class="tp-match-row">
                            <div style="min-width:0;flex:1;">
                                <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap;">
                                    <span style="font-size:0.65rem;font-weight:950;background:#0f172a;color:#ccff00;padding:2px 6px;border-radius:6px;">J${m.j}</span>
                                    ${!isBye ? `<span class="tp-loc-pill ${isHome ? 'home' : 'away'}">${isHome ? 'Casa' : 'Fuera'}</span>` : ''}
                                    <span style="font-size:0.7rem;color:#64748b;font-weight:750;">${m.date || ''} ${m.time ? '• ' + m.time : ''}</span>
                                </div>
                                <div style="font-size:0.9rem;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                    ${isBye ? 'Jornada de Descanso (BYE)' : `vs ${m.opponent}`}
                                </div>
                                ${!isBye ? `
                                <div style="font-size:0.72rem;color:#64748b;font-weight:700;margin-top:2px;display:flex;align-items:center;gap:8px;">
                                    <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><i class="fas fa-map-marker-alt" style="font-size:0.65rem;"></i> ${venue}</span>
                                    <button type="button" onclick="window.TeamController.showRivalScouting('${team.id}', '${safeOpp}')" style="background:none;border:none;color:#0284c7;font-weight:850;font-size:0.68rem;padding:0;cursor:pointer;flex-shrink:0;">Scouting</button>
                                </div>
                                ` : ''}
                            </div>
                            <div class="tp-match-score ${scoreCls}">${scoreTxt}</div>
                        </div>
                    `;
                }).join('') : `
                    <div class="tp-panel-card" style="text-align:center;padding:28px;color:#64748b;font-weight:700;">
                        No hay partidos en este filtro.
                    </div>
                `}
            `;
        }

        renderSheetRoster(team, cleanCap) {
            const roster = [...(team.roster || [])].sort((a, b) => (parseFloat(b.pts) || 0) - (parseFloat(a.pts) || 0));
            const maxPts = roster.length > 0 ? Math.max(...roster.map(p => parseFloat(p.pts) || 0)) : 0;
            const cleanCapLower = cleanCap.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const cleanSub = window.getTeamSubcaptain ? window.getTeamSubcaptain(team) : (team.subcaptain || '');
            const cleanSubLower = this._normStr(cleanSub);
            const authUser = this.getCurrentAuthUser();
            const rawAuthName = String(authUser?.name || authUser?.displayName || '').trim();
            const bgColors = ['#0284c7', '#7c3aed', '#db2777', '#d97706', '#059669', '#4f46e5'];
            const teamMov = (this.seasonMovements && this.seasonMovements.hasPrevious && this.seasonMovements.byTeam)
                ? this.seasonMovements.byTeam[team.id]
                : null;
            const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
            const joinedSet = new Set((teamMov?.joined || []).map(x => norm(x.name)));
            const switchedInSet = new Set((teamMov?.switchedIn || []).map(x => norm(x.name)));
            const stayedSet = new Set((teamMov?.stayed || []).map(x => norm(x.name)));
            const departures = [...(teamMov?.left || []), ...(teamMov?.switchedOut || [])];

            const prevPtsByNorm = {};
            (this.previousSeasonTeams || []).forEach(pt => {
                (pt.roster || []).forEach(pp => {
                    const nm = norm(typeof pp === 'string' ? pp : pp.name);
                    const pts = parseFloat(typeof pp === 'object' ? pp.pts : 0) || 0;
                    if (nm) prevPtsByNorm[nm] = Math.max(prevPtsByNorm[nm] || 0, pts);
                });
            });

            return `
                <div style="position:relative;margin-bottom:12px;">
                    <i class="fas fa-search" style="position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#94a3b8;font-size:0.8rem;"></i>
                    <input type="text" class="tp-search-input" value="${this._escHtml(this.rosterSearchQuery)}" oninput="window.TeamView.filterSheetRoster(this.value)" placeholder="Filtrar jugador de ${this._escHtml(this.getShortTeamName(team.name))}...">
                </div>

                <div id="tp-sheet-roster-list" style="display:flex;flex-direction:column;gap:8px;">
                    ${roster.map((p, idx) => {
                        const pName = p.name || 'Jugador';
                        const pPts = Math.round(parseFloat(p.pts) || 0);
                        const pct = maxPts > 0 ? Math.round((pPts / maxPts) * 100) : 0;
                        const pNorm = norm(pName);
                        const isCap = cleanCapLower.length > 3 && this._namesMatch(pName, cleanCap);
                        const isSub = !isCap && cleanSubLower.length > 3 && !cleanSubLower.includes('definir') && !cleanSubLower.includes('pendiente') && this._namesMatch(pName, cleanSub);
                        const isMe = rawAuthName ? this._namesMatch(rawAuthName, pName) : false;
                        const isMVP = maxPts > 0 && pPts === Math.round(maxPts);
                        const prevPts = prevPtsByNorm[pNorm] || 0;
                        const bg = bgColors[pName.length % bgColors.length];
                        const movTag = teamMov
                            ? (joinedSet.has(pNorm) ? '<span class="tp-mov-badge st-fichaje" style="font-size:0.55rem;padding:1px 6px;">NUEVO</span>'
                                : (switchedInSet.has(pNorm) ? '<span class="tp-mov-badge st-cambio" style="font-size:0.55rem;padding:1px 6px;">CAMBIO</span>'
                                    : (stayedSet.has(pNorm) ? '<span class="tp-mov-badge st-renovado" style="font-size:0.55rem;padding:1px 6px;">RENOVADO</span>' : '')))
                            : '';

                        return `
                            <div class="tp-player-card player-roster-row ${isMe ? 'is-me-row' : ''}" data-player-name="${this._escHtml(pName)}" style="cursor:default;">
                                <div class="tp-player-rank ${idx === 0 ? 'top1' : ''}">#${idx + 1}</div>
                                <div class="tp-avatar" style="background:${bg};">${this._escHtml(pName.charAt(0).toUpperCase())}</div>
                                <div style="flex:1;min-width:0;">
                                    <div style="font-size:0.9rem;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:5px;">
                                        <span style="overflow:hidden;text-overflow:ellipsis;">${this._escHtml(pName)}</span>
                                        ${isMe ? '<span class="tp-mine-tag">TÚ</span>' : ''}
                                    </div>
                                    <div style="display:flex;align-items:center;gap:5px;margin-top:3px;flex-wrap:wrap;">
                                        ${isCap ? '<span style="background:#0f172a;color:#ccff00;font-size:0.56rem;font-weight:950;padding:1px 6px;border-radius:5px;">CAPITÁN</span>' : ''}
                                        ${isSub ? '<span style="background:#e0f2fe;color:#0369a1;font-size:0.56rem;font-weight:950;padding:1px 6px;border-radius:5px;">SUBCAP</span>' : ''}
                                        ${isMVP ? '<span style="background:#eab308;color:#fff;font-size:0.56rem;font-weight:950;padding:1px 6px;border-radius:5px;">MVP</span>' : ''}
                                        ${movTag}
                                        ${prevPts > 0 && this.previousSeasonId ? `<span class="tp-prev-pts-pill">${this._escHtml(this.previousSeasonId)}: ${Math.round(prevPts)}</span>` : ''}
                                        <div style="flex:1;height:5px;background:#e2e8f0;border-radius:4px;overflow:hidden;max-width:90px;">
                                            <div style="width:${pct}%;height:100%;background:#10b981;"></div>
                                        </div>
                                    </div>
                                </div>
                                <div class="tp-pts-pill">${pPts} pts</div>
                            </div>
                        `;
                    }).join('')}
                </div>

                ${departures.length > 0 ? `
                    <div style="margin-top:16px;padding:12px;background:#fff1f2;border:1px solid #fecdd3;border-radius:14px;">
                        <div style="font-size:0.72rem;font-weight:900;color:#be123c;text-transform:uppercase;margin-bottom:8px;">
                            <i class="fas fa-user-minus"></i> Bajas / Salidas respecto a Temporada ${this.previousSeasonId || 'anterior'} (${departures.length})
                        </div>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;">
                            ${departures.map(d => `
                                <span style="background:#ffffff;border:1px solid #fda4af;color:#9f1239;font-size:0.72rem;font-weight:800;padding:4px 9px;border-radius:8px;">
                                    ${d.name}${d.toTeams && d.toTeams.length ? ` → ${this.getShortTeamName(d.toTeams[0])}` : ''}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            `;
        }

        renderSheetStats(team, m) {
            const prevTeam = (this.previousSeasonTeams || []).find(pt => pt.id === team.id);
            const prevMetrics = prevTeam ? this.computeTeamMetrics(prevTeam) : null;

            return `
                ${prevTeam && prevMetrics ? `
                <div class="tp-panel-card tp-compare-card" style="margin-bottom:12px;">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-clock-rotate-left" style="color:#0284c7;"></i> Este equipo vs Temp. ${this._escHtml(this.previousSeasonId || '')}</span>
                    </div>
                    <div class="tp-compare-grid">
                        <div class="tp-compare-item">
                            <span>Posición</span>
                            <strong>#${m.rank || '-'} <em>vs #${prevMetrics.rank || '-'}</em></strong>
                        </div>
                        <div class="tp-compare-item">
                            <span>Puntos</span>
                            <strong>${team.points || 0} <em>vs ${prevTeam.points || 0}</em></strong>
                        </div>
                        <div class="tp-compare-item">
                            <span>Win Rate</span>
                            <strong>${m.winRate}% <em>vs ${prevMetrics.winRate}%</em></strong>
                        </div>
                        <div class="tp-compare-item">
                            <span>Plantilla</span>
                            <strong>${(team.roster || []).length} <em>vs ${(prevTeam.roster || []).length}</em></strong>
                        </div>
                    </div>
                </div>
                ` : ''}

                <!-- Evolución de puntos -->
                <div class="tp-panel-card">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-chart-area" style="color:#10b981;"></i> Evolución de Puntos por Jornada</span>
                        <span>Media: ${m.avgPts} pts/j</span>
                    </div>
                    <div style="height:155px;width:100%;">
                        <canvas id="tp-sheet-chart-${team.id}"></canvas>
                    </div>
                </div>

                <!-- Desglose de marcadores -->
                <div class="tp-panel-card">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-layer-group"></i> Desglose de Eliminatorias</span>
                        <span>${m.totalPlayed} jugadas</span>
                    </div>
                    <div class="tp-breakdown-grid">
                        <div class="tp-bd-box w30">
                            <div style="font-size:1.25rem;font-weight:950;">${m.breakdown.w30}</div>
                            <div style="font-size:0.64rem;font-weight:900;">3-0 Win</div>
                        </div>
                        <div class="tp-bd-box w21">
                            <div style="font-size:1.25rem;font-weight:950;">${m.breakdown.w21}</div>
                            <div style="font-size:0.64rem;font-weight:900;">2-1 Win</div>
                        </div>
                        <div class="tp-bd-box l12">
                            <div style="font-size:1.25rem;font-weight:950;">${m.breakdown.l12}</div>
                            <div style="font-size:0.64rem;font-weight:900;">1-2 Loss</div>
                        </div>
                        <div class="tp-bd-box l03">
                            <div style="font-size:1.25rem;font-weight:950;">${m.breakdown.l03}</div>
                            <div style="font-size:0.64rem;font-weight:900;">0-3 Loss</div>
                        </div>
                    </div>
                </div>

                <!-- Local vs Visitante -->
                <div class="tp-panel-card">
                    <div class="tp-panel-title">
                        <span><i class="fas fa-balance-scale"></i> Rendimiento Casa vs Fuera</span>
                        <span>Win Rate: ${m.winRate}%</span>
                    </div>

                    <div style="margin-bottom:14px;">
                        <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:850;margin-bottom:6px;">
                            <span>🏠 En Casa</span>
                            <span style="color:#059669;">${m.homeWinRate}% <span style="color:#64748b;font-size:0.72rem;">(${m.homeWins}V - ${m.homePlayed - m.homeWins}D)</span></span>
                        </div>
                        <div style="height:9px;background:#e2e8f0;border-radius:6px;overflow:hidden;">
                            <div style="width:${m.homeWinRate}%;height:100%;background:linear-gradient(90deg,#10b981,#34d399);"></div>
                        </div>
                    </div>

                    <div>
                        <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:850;margin-bottom:6px;">
                            <span>✈️ Visitante</span>
                            <span style="color:${m.awayWinRate >= 50 ? '#059669' : '#dc2626'};">${m.awayWinRate}% <span style="color:#64748b;font-size:0.72rem;">(${m.awayWins}V - ${m.awayPlayed - m.awayWins}D)</span></span>
                        </div>
                        <div style="height:9px;background:#e2e8f0;border-radius:6px;overflow:hidden;">
                            <div style="width:${m.awayWinRate}%;height:100%;background:${m.awayWinRate >= 50 ? 'linear-gradient(90deg,#0284c7,#38bdf8)' : 'linear-gradient(90deg,#ef4444,#f87171)'};"></div>
                        </div>
                    </div>
                </div>
            `;
        }

        renderSheetChart(teamId) {
            const ctx = document.getElementById(`tp-sheet-chart-${teamId}`);
            if (!ctx) return;

            const draw = () => {
                if (typeof Chart === 'undefined') return;
                if (this.activeChartInstance) {
                    try { this.activeChartInstance.destroy(); } catch (e) {}
                }
                const chartData = this.chartsData[teamId];
                if (!chartData || chartData.labels.length < 2) {
                    ctx.parentNode.innerHTML = '<div style="height:120px;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:0.78rem;font-weight:700;">Aún no hay suficientes jornadas completadas</div>';
                    return;
                }
                this.activeChartInstance = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: chartData.labels,
                        datasets: [{
                            label: 'Puntos Acumulados',
                            data: chartData.data,
                            borderColor: '#10b981',
                            backgroundColor: 'rgba(16, 185, 129, 0.14)',
                            borderWidth: 3,
                            pointBackgroundColor: '#0f172a',
                            pointBorderColor: '#ccff00',
                            pointBorderWidth: 2,
                            pointRadius: 4,
                            tension: 0.32,
                            fill: true
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                            y: { beginAtZero: true, ticks: { precision: 0, font: { size: 10, family: 'Outfit' } }, grid: { color: '#f1f5f9' } },
                            x: { ticks: { font: { size: 10, family: 'Outfit' } }, grid: { display: false } }
                        }
                    }
                });
            };

            if (typeof Chart === 'undefined' && window.loadExternalScript) {
                window.loadExternalScript('https://cdn.jsdelivr.net/npm/chart.js', 'Chart').then(draw).catch(() => {});
            } else {
                draw();
            }
        }

        // ==================================================
        // 🔍 FILTRADO INSTANTÁNEO (EQUIPOS Y JUGADORES)
        // ==================================================

        filterDOM() {
            const queryRaw = (this.searchQuery || '').trim();
            const query = queryRaw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

            const clearBtn = document.getElementById('clear-search-btn');
            if (clearBtn) clearBtn.style.display = query ? 'block' : 'none';

            const resultsPanel = document.getElementById('team-search-results-panel');
            const noResultsMsg = document.getElementById('no-results-message');

            // Modo Top Jugadores
            if (this.activeHubMode === 'players') {
                if (resultsPanel) resultsPanel.style.display = 'none';
                const rows = document.querySelectorAll('.tp-leaderboard-row');
                let visible = 0;
                rows.forEach(row => {
                    const name = row.getAttribute('data-search-name') || '';
                    const show = !query || name.includes(query);
                    row.style.display = show ? 'flex' : 'none';
                    if (show) visible++;
                });
                if (noResultsMsg) noResultsMsg.style.display = visible === 0 ? 'block' : 'none';
                return;
            }

            // Modo Jornadas
            if (this.activeHubMode === 'matchdays') {
                if (resultsPanel) resultsPanel.style.display = 'none';
                const rows = document.querySelectorAll('.tp-mdhub-card');
                let visible = 0;
                rows.forEach(row => {
                    const hay = row.getAttribute('data-search-match') || '';
                    const show = !query || hay.includes(query);
                    row.style.display = show ? 'flex' : 'none';
                    if (show) visible++;
                });
                if (noResultsMsg) noResultsMsg.style.display = visible === 0 ? 'block' : 'none';
                return;
            }

            // Modo Temporadas / Movimientos
            if (this.activeHubMode === 'movements') {
                if (resultsPanel) resultsPanel.style.display = 'none';
                const rows = document.querySelectorAll('.tp-mov-row');
                let visible = 0;
                rows.forEach(row => {
                    const hay = row.getAttribute('data-search-mov') || '';
                    const show = !query || hay.includes(query);
                    row.style.display = show ? 'flex' : 'none';
                    if (show) visible++;
                });
                if (noResultsMsg) noResultsMsg.style.display = visible === 0 ? 'block' : 'none';
                return;
            }

            // Modo Equipos
            const allTeams = this.lastTeams || [];
            const cards = document.querySelectorAll('#teams-list-grid .team-card');
            let visibleCount = 0;
            const foundPlayers = [];

            if (query.length >= 2) {
                allTeams.forEach(t => {
                    (t.roster || []).forEach(p => {
                        const pn = String(p.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                        if (pn.includes(query)) {
                            foundPlayers.push({ player: p, team: t });
                        }
                    });
                });
            }

            if (resultsPanel) {
                if (foundPlayers.length > 0) {
                    resultsPanel.style.display = 'block';
                    resultsPanel.innerHTML = `
                        <div class="tp-panel-card" style="margin-bottom:0;background:#f0fdf4;border-color:#86efac;">
                            <div class="tp-panel-title" style="color:#047857;margin-bottom:8px;">
                                <span><i class="fas fa-user-check"></i> Jugadores encontrados (${foundPlayers.length})</span>
                            </div>
                            <div style="display:flex;flex-direction:column;gap:6px;">
                                ${foundPlayers.slice(0, 6).map(({ player, team }) => {
                                    const safeName = String(player.name || '').replace(/'/g, "\\'");
                                    return `
                                        <div onclick="window.TeamView.focusPlayer('${team.id}', '${safeName}')"
                                             style="display:flex;align-items:center;justify-content:space-between;background:#ffffff;padding:9px 11px;border-radius:12px;border:1px solid #dcfce7;cursor:pointer;">
                                            <div style="min-width:0;">
                                                <div style="font-size:0.84rem;font-weight:900;color:#0f172a;">${player.name}</div>
                                                <div style="font-size:0.68rem;font-weight:800;color:#059669;">${this.getShortTeamName(team.name)} • ${team.category}</div>
                                            </div>
                                            <span class="tp-pts-pill">${Math.round(parseFloat(player.pts) || 0)} pts</span>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    `;
                } else {
                    resultsPanel.style.display = 'none';
                    resultsPanel.innerHTML = '';
                }
            }

            cards.forEach(card => {
                const tid = card.getAttribute('data-team-id');
                const team = allTeams.find(t => t.id === tid);
                if (!team) return;

                const hay = [
                    team.name, team.category, team.division, team.group, team.captain,
                    ...(team.roster || []).map(p => p.name)
                ].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

                const show = !query || hay.includes(query);
                card.style.display = show ? 'block' : 'none';
                if (show) visibleCount++;
            });

            if (noResultsMsg) {
                noResultsMsg.style.display = (visibleCount === 0 && foundPlayers.length === 0) ? 'block' : 'none';
            }
        }

        // ==================================================
        // 💎 PREMIUM NEXT MATCHES SUMMARY MODAL (REVOLUCIÓN HD)
        // ==================================================

        getCleanShareUrl() {
            const loc = window.location;
            return `${loc.origin}${loc.pathname}`;
        }

        getSummaryWhatsAppText(teams, mode = null) {
            const list = (teams && teams.length > 0) ? teams : (this.lastTeams || window.ClubTeamsData || []);
            const engine = window.MatchdayPosterEngine;
            const collected = engine
                ? engine.collectEntries(list, mode || this._posterMode || 'upcoming')
                : { effectiveMode: 'upcoming', entries: [] };

            const ctx = this.getSelectedSeasonContext();
            const isResults = collected.effectiveMode === 'results';
            let text = isResults
                ? `🏆 *RESULTADOS DE LIGA — SOMOS PÁDEL BARCELONA*\n🎾 _${ctx.season.leagueName || 'Lliga GuinotPrunera'} ${ctx.yearNum}_\n\n`
                : `🔥 *CARTELERA OFICIAL — SOMOS PÁDEL BARCELONA*\n🎾 _${ctx.season.leagueName || 'Lliga GuinotPrunera'} ${ctx.yearNum}_\n\n`;

            collected.entries.forEach(({ team, match }) => {
                const shortT = this.getShortTeamName(team.name);
                const venue = this.getMatchVenue(match);
                const locIcon = match.isHome !== false ? '🏠 CASA' : '✈️ FUERA';
                if (isResults) {
                    const res = this.getMatchResult(match);
                    const badge = res.valid ? (res.isWin ? `✅ VICTORIA ${res.displayScore}` : `❌ DERROTA ${res.displayScore}`) : (match.score || 'Final');
                    text += `• *${shortT}* (J${match.j}): ${badge} vs ${match.opponent}\n`;
                } else {
                    text += `• *${shortT}* (J${match.j}) [${locIcon}]\n  🆚 ${match.opponent}\n  📅 ${match.date || 'Por definir'} ${match.time ? '• ' + match.time : ''}\n  📍 ${venue}\n\n`;
                }
            });

            text += `\n💪 ¡AÚPA SOMOS PÁDEL! 🎾🔥\n📲 ${this.getCleanShareUrl()}`;
            return text;
        }

        openNextMatchesSummaryModal() {
            const teams = (this.lastTeams && this.lastTeams.length > 0) ? this.lastTeams : (window.ClubTeamsData || []);
            if (window.PlayerView?.haptic) window.PlayerView.haptic(20);

            this._posterTab = 'poster'; // 'poster' | 'matches'
            this._posterFormat = this._posterFormat || 'whatsapp'; // 'whatsapp' | 'story'
            this._posterTheme = this._posterTheme || 'light'; // 'light' (Blanco Club por defecto) | 'neon' | 'gold'
            this._posterMode = this._posterMode || 'upcoming'; // 'upcoming' | 'results'
            this._posterMatchFilter = 'all'; // 'all' | 'home' | 'away'
            this._lastPosterResult = null;

            this._ensurePosterLightStyles();

            const existing = document.getElementById('next-matches-summary-overlay');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'next-matches-summary-overlay';
            overlay.className = 'tp-poster-sheet sp-poster-v2-light';
            document.body.appendChild(overlay);
            document.body.style.overflow = 'hidden';

            this._renderPosterModal(teams);
        }

        _ensurePosterLightStyles() {
            if (document.getElementById('sp-poster-light-pro-styles')) return;
            const style = document.createElement('style');
            style.id = 'sp-poster-light-pro-styles';
            style.textContent = `
                .tp-poster-sheet.sp-poster-v2-light {
                    background: #f8fafc !important;
                    color: #0f172a !important;
                    font-family: 'Inter', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif !important;
                }
                .sp-poster-v2-light .tp-poster-header {
                    background: #ffffff !important;
                    border-bottom: 1px solid #e2e8f0 !important;
                    padding: 12px 16px 12px !important;
                    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04) !important;
                }
                .sp-poster-v2-light .tp-icon-btn {
                    background: #f1f5f9 !important;
                    color: #0f172a !important;
                    border: 1px solid #e2e8f0 !important;
                    width: 38px !important;
                    height: 38px !important;
                    border-radius: 12px !important;
                }
                .sp-poster-v2-light .tp-icon-btn:hover {
                    background: #e2e8f0 !important;
                }
                .sp-poster-v2-light .tp-sheet-tabs {
                    background: #f1f5f9 !important;
                    padding: 4px !important;
                    border-radius: 14px !important;
                    border: 1px solid #e2e8f0 !important;
                    display: grid !important;
                    grid-template-columns: 1fr 1fr !important;
                    gap: 4px !important;
                }
                .sp-poster-v2-light .tp-sheet-tab {
                    background: transparent !important;
                    color: #475569 !important;
                    border: none !important;
                    border-radius: 10px !important;
                    padding: 9px 10px !important;
                    font-size: 0.82rem !important;
                    font-weight: 800 !important;
                    box-shadow: none !important;
                }
                .sp-poster-v2-light .tp-sheet-tab.active {
                    background: #ffffff !important;
                    color: #0f172a !important;
                    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08) !important;
                }
                .sp-poster-v2-light .tp-poster-body {
                    background: #f8fafc !important;
                    padding: 14px 14px 24px !important;
                }
                .sp-poster-v2-controls-card {
                    background: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-radius: 18px;
                    padding: 12px 14px;
                    margin-bottom: 14px;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
                }
                .sp-poster-v2-ctrl-group {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    flex-wrap: wrap;
                }
                .sp-poster-v2-ctrl-label {
                    font-size: 0.7rem;
                    font-weight: 850;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    color: #64748b;
                    min-width: 72px;
                }
                .sp-poster-v2-seg {
                    display: flex;
                    flex: 1;
                    gap: 4px;
                    background: #f1f5f9;
                    padding: 3px;
                    border-radius: 11px;
                }
                .sp-poster-v2-seg-btn {
                    flex: 1;
                    border: none;
                    background: transparent;
                    color: #475569;
                    font-size: 0.75rem;
                    font-weight: 800;
                    padding: 7px 8px;
                    border-radius: 8px;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                    transition: all 0.16s ease;
                    white-space: nowrap;
                }
                .sp-poster-v2-seg-btn.active {
                    background: #0f172a;
                    color: #ffffff;
                    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.15);
                }
                .sp-poster-v2-light .tp-poster-stage {
                    background: #ffffff !important;
                    border: 1px solid #e2e8f0 !important;
                    border-radius: 20px !important;
                    padding: 12px !important;
                    box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.1) !important;
                    text-align: center;
                }
                .sp-poster-v2-light .tp-poster-img {
                    border-radius: 14px !important;
                    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.12) !important;
                }
                .sp-poster-v2-light .tp-poster-match-card {
                    background: #ffffff !important;
                    border: 1px solid #e2e8f0 !important;
                    border-radius: 18px !important;
                    padding: 14px 16px !important;
                    margin-bottom: 10px !important;
                    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03) !important;
                    color: #0f172a !important;
                }
                .sp-poster-v2-match-action {
                    border: 1px solid #e2e8f0;
                    background: #f8fafc;
                    color: #0f172a;
                    border-radius: 10px;
                    padding: 7px 10px;
                    font-size: 0.74rem;
                    font-weight: 800;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 5px;
                }
                .sp-poster-v2-match-action.is-primary {
                    background: #0f172a;
                    color: #ccff00;
                    border-color: #0f172a;
                }
                .sp-poster-v2-match-action.is-wa {
                    background: #f0fdf4;
                    color: #15803d;
                    border-color: #bbf7d0;
                }
                .sp-poster-v2-light .tp-poster-footer {
                    background: #ffffff !important;
                    border-top: 1px solid #e2e8f0 !important;
                    padding: 12px 14px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
                    box-shadow: 0 -6px 20px rgba(15, 23, 42, 0.05) !important;
                }
                .sp-poster-v2-light .tp-poster-btn-wa {
                    background: #16a34a !important;
                    color: #ffffff !important;
                    border: none !important;
                    border-radius: 14px !important;
                    padding: 12px 16px !important;
                    font-size: 0.84rem !important;
                    font-weight: 900 !important;
                    box-shadow: 0 4px 14px rgba(22, 163, 74, 0.25) !important;
                }
                .sp-poster-v2-light .tp-poster-btn-dl {
                    background: #0f172a !important;
                    color: #ffffff !important;
                    border: none !important;
                    border-radius: 12px !important;
                    font-size: 0.76rem !important;
                    font-weight: 850 !important;
                }
                .sp-poster-v2-light .tp-poster-btn-copy {
                    background: #f1f5f9 !important;
                    color: #0f172a !important;
                    border: 1px solid #cbd5e1 !important;
                    border-radius: 12px !important;
                    font-size: 0.76rem !important;
                    font-weight: 850 !important;
                }
            `;
            document.head.appendChild(style);
        }

        _renderPosterModal(teams) {
            const overlay = document.getElementById('next-matches-summary-overlay');
            if (!overlay) return;

            const list = (teams && teams.length > 0) ? teams : (this.lastTeams || window.ClubTeamsData || []);
            const engine = window.MatchdayPosterEngine;
            const collected = engine
                ? engine.collectEntries(list, this._posterMode)
                : { effectiveMode: 'upcoming', entries: [] };

            const effectiveMode = collected.effectiveMode;
            const entries = collected.entries;

            const filteredEntries = entries.filter(e => {
                if (this._posterMatchFilter === 'home') return e.match.isHome !== false;
                if (this._posterMatchFilter === 'away') return e.match.isHome === false;
                return true;
            });

            overlay.innerHTML = `
                <div class="tp-poster-header">
                    <div class="tp-sheet-nav" style="margin-bottom:10px;">
                        <button type="button" class="tp-icon-btn" onclick="window.TeamView.closeNextMatchesSummaryModal()" aria-label="Cerrar">
                            <i class="fas fa-arrow-left"></i>
                        </button>
                        <div style="text-align:center;">
                            <div style="font-size:0.65rem;font-weight:900;color:#059669;letter-spacing:0.7px;text-transform:uppercase;">Liga Somos Pádel BCN</div>
                            <div style="font-size:1.08rem;font-weight:950;color:#0f172a;font-family:'Outfit',sans-serif;">${effectiveMode === 'upcoming' ? 'Próxima Jornada' : 'Últimos Resultados'}</div>
                        </div>
                        <button type="button" class="tp-icon-btn" onclick="window.TeamView.downloadSummaryImage('summary-dl-btn')" aria-label="Descargar PNG" title="Descargar imagen HD">
                            <i class="fas fa-download" style="color:#0f172a;"></i>
                        </button>
                    </div>

                    <div class="tp-sheet-tabs">
                        <button type="button" class="tp-sheet-tab ${this._posterTab === 'poster' ? 'active' : ''}" onclick="window.TeamView.switchSummaryTab('poster')">
                            <i class="fas fa-image"></i> Cartel HD
                        </button>
                        <button type="button" class="tp-sheet-tab ${this._posterTab === 'matches' ? 'active' : ''}" onclick="window.TeamView.switchSummaryTab('matches')">
                            <i class="fas fa-list-ul"></i> Partidos (${entries.length})
                        </button>
                    </div>
                </div>

                <div class="tp-poster-body">
                    ${this._posterTab === 'poster' ? `
                        <!-- Panel limpio de personalización (3 controles claros en 1 tarjeta blanca) -->
                        <div class="sp-poster-v2-controls-card">
                            <div class="sp-poster-v2-ctrl-group">
                                <span class="sp-poster-v2-ctrl-label">Contenido</span>
                                <div class="sp-poster-v2-seg">
                                    <button type="button" class="sp-poster-v2-seg-btn ${effectiveMode === 'upcoming' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('mode','upcoming')">
                                        📅 Próxima Jornada
                                    </button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${effectiveMode === 'results' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('mode','results')">
                                        🏅 Resultados
                                    </button>
                                </div>
                            </div>

                            <div class="sp-poster-v2-ctrl-group">
                                <span class="sp-poster-v2-ctrl-label">Diseño</span>
                                <div class="sp-poster-v2-seg">
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterTheme === 'light' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('theme','light')">
                                        ☀️ Blanco Club
                                    </button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterTheme === 'neon' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('theme','neon')">
                                        ⚡ Oscuro
                                    </button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterTheme === 'gold' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('theme','gold')">
                                        🏆 Oro
                                    </button>
                                </div>
                            </div>

                            <div class="sp-poster-v2-ctrl-group">
                                <span class="sp-poster-v2-ctrl-label">Formato</span>
                                <div class="sp-poster-v2-seg">
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterFormat === 'whatsapp' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('format','whatsapp')">
                                        <i class="fab fa-whatsapp"></i> WhatsApp (4:5)
                                    </button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterFormat === 'story' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('format','story')">
                                        <i class="fab fa-instagram"></i> Stories (9:16)
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Previsualización REAL de la imagen HD -->
                        <div class="tp-poster-stage" id="tp-poster-stage">
                            <div style="padding:36px 20px;text-align:center;color:#64748b;font-size:0.82rem;font-weight:750;">
                                <i class="fas fa-circle-notch fa-spin" style="font-size:1.5rem;color:#0f172a;margin-bottom:10px;display:block;"></i>
                                Generando cartel en Alta Definición...
                            </div>
                        </div>

                        <div id="tp-poster-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:0.78rem;font-weight:800;text-align:center;"></div>
                    ` : `
                        <!-- Pestaña Partidos Interactivos (Light Mode Pro) -->
                        <div class="sp-poster-v2-controls-card" style="padding:10px 12px;">
                            <div class="sp-poster-v2-ctrl-group">
                                <span class="sp-poster-v2-ctrl-label">Ver</span>
                                <div class="sp-poster-v2-seg">
                                    <button type="button" class="sp-poster-v2-seg-btn ${effectiveMode === 'upcoming' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('mode','upcoming')">Próxima</button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${effectiveMode === 'results' ? 'active' : ''}" onclick="window.TeamView.setPosterOption('mode','results')">Resultados</button>
                                </div>
                            </div>
                            <div class="sp-poster-v2-ctrl-group">
                                <span class="sp-poster-v2-ctrl-label">Filtro</span>
                                <div class="sp-poster-v2-seg">
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterMatchFilter === 'all' ? 'active' : ''}" onclick="window.TeamView.filterSummaryMatches('all')">Todos (${entries.length})</button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterMatchFilter === 'home' ? 'active' : ''}" onclick="window.TeamView.filterSummaryMatches('home')">🏠 Casa</button>
                                    <button type="button" class="sp-poster-v2-seg-btn ${this._posterMatchFilter === 'away' ? 'active' : ''}" onclick="window.TeamView.filterSummaryMatches('away')">✈️ Fuera</button>
                                </div>
                            </div>
                        </div>

                        ${filteredEntries.map(({ team, match, type }) => {
                            const isHome = match.isHome !== false;
                            const venue = this.getMatchVenue(match);
                            const safeVenue = venue.replace(/'/g, "\\'");
                            const res = type === 'results' ? this.getMatchResult(match) : { valid: false };
                            return `
                                <div class="tp-poster-match-card">
                                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                                        <span style="font-size:0.78rem;font-weight:900;color:#0f172a;background:#f1f5f9;padding:3px 9px;border-radius:7px;">${this.getShortTeamName(team.name)} · J${match.j}</span>
                                        ${res.valid
                                            ? `<span style="font-size:0.72rem;font-weight:900;padding:4px 10px;border-radius:8px;background:${res.isWin ? '#dcfce7' : '#fee2e2'};color:${res.isWin ? '#166534' : '#b91c1c'};">${res.isWin ? 'VICTORIA' : 'DERROTA'} ${res.displayScore}</span>`
                                            : `<span style="font-size:0.72rem;font-weight:850;padding:4px 10px;border-radius:8px;background:${isHome ? '#ecfdf5' : '#eff6ff'};color:${isHome ? '#047857' : '#1d4ed8'};">${isHome ? '🏠 Casa' : '✈️ Fuera'}</span>`
                                        }
                                    </div>
                                    <div style="font-size:1.02rem;font-weight:950;color:#0f172a;margin-bottom:6px;font-family:'Outfit',sans-serif;">vs ${match.opponent}</div>
                                    <div style="font-size:0.78rem;color:#475569;font-weight:600;margin-bottom:12px;line-height:1.45;">
                                        <div><i class="far fa-calendar-alt" style="color:#059669;width:16px;"></i> ${match.date || 'Por definir'} ${match.time ? '· ' + match.time : ''}</div>
                                        <div style="margin-top:2px;"><i class="fas fa-map-marker-alt" style="color:#0284c7;width:16px;"></i> ${venue}</div>
                                    </div>
                                    <div style="display:flex;gap:6px;">
                                        <button type="button" class="sp-poster-v2-match-action is-primary" style="flex:1;" onclick="window.TeamView.closeNextMatchesSummaryModal(); window.TeamController.openPlayerRsvpModal('${team.id}', '${match.j}')">
                                            <i class="fas fa-check-circle"></i> Convocatoria
                                        </button>
                                        <button type="button" class="sp-poster-v2-match-action" onclick="window.TeamView.openMapsForVenue('${safeVenue}')">
                                            <i class="fas fa-directions"></i> Mapa
                                        </button>
                                        <button type="button" class="sp-poster-v2-match-action" onclick="window.TeamView.jumpToTeamFromModal('${team.id}')">
                                            <i class="fas fa-shield-alt"></i> Ficha
                                        </button>
                                        <button type="button" class="sp-poster-v2-match-action is-wa" onclick="window.TeamView.shareSingleMatchWhatsApp('${team.id}', '${match.j}')" aria-label="Compartir por WhatsApp">
                                            <i class="fab fa-whatsapp"></i>
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    `}
                </div>

                <div class="tp-poster-footer">
                    <button type="button" id="summary-wa-img-btn" class="tp-poster-btn-wa" onclick="window.TeamView.shareSummaryWhatsAppImage('summary-wa-img-btn')">
                        <i class="fab fa-whatsapp" style="font-size:1.15rem;"></i>
                        <span>Compartir en WhatsApp (Imagen HD)</span>
                    </button>
                    <div class="tp-poster-sub-actions">
                        <button type="button" id="summary-dl-btn" class="tp-poster-btn-dl" onclick="window.TeamView.downloadSummaryImage('summary-dl-btn')">
                            <i class="fas fa-download"></i> <span>Descargar PNG</span>
                        </button>
                        <button type="button" id="summary-copy-txt-btn" class="tp-poster-btn-copy" onclick="window.TeamView.copySummaryToClipboard()">
                            <i class="far fa-copy"></i> <span>Copiar Texto</span>
                        </button>
                    </div>
                </div>
            `;

            if (this._posterTab === 'poster') {
                this._generatePosterPreview(list);
            }
        }

        async _generatePosterPreview(teams) {
            const stage = document.getElementById('tp-poster-stage');
            if (!stage || !window.MatchdayPosterEngine) return;

            try {
                const res = await window.MatchdayPosterEngine.renderPoster(teams, {
                    format: this._posterFormat,
                    theme: this._posterTheme,
                    mode: this._posterMode
                });
                this._lastPosterResult = res;

                stage.innerHTML = `
                    <img src="${res.dataUrl}" alt="Cartelera Oficial SomosPádel" class="tp-poster-img">
                    <div style="margin-top:8px;font-size:0.68rem;color:#94a3b8;font-weight:750;">
                        Resolución real: ${res.width}×${res.height}px PNG HD • ${res.count} equipos
                    </div>
                `;
            } catch (err) {
                console.error('Error generando cartel HD:', err);
                stage.innerHTML = `<div style="padding:30px;color:#f87171;font-weight:800;text-align:center;">No se pudo renderizar el cartel. Inténtalo de nuevo.</div>`;
            }
        }

        setPosterOption(key, value) {
            if (key === 'format') this._posterFormat = value;
            if (key === 'theme') this._posterTheme = value;
            if (key === 'mode') this._posterMode = value;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(12);
            this._renderPosterModal(this.lastTeams);
        }

        switchSummaryTab(tabName) {
            this._posterTab = tabName;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(12);
            this._renderPosterModal(this.lastTeams);
        }

        filterSummaryMatches(filterType) {
            this._posterMatchFilter = filterType;
            this._renderPosterModal(this.lastTeams);
        }

        jumpToTeamFromModal(teamId) {
            this.closeNextMatchesSummaryModal();
            this.openTeamSheet(teamId, 'resumen');
        }

        shareSingleMatchWhatsApp(teamId, jNum) {
            const teams = (this.lastTeams && this.lastTeams.length > 0) ? this.lastTeams : (window.ClubTeamsData || []);
            const team = teams.find(t => t.id === teamId);
            if (!team) return;
            const match = (team.schedule || []).find(m => String(m.j) === String(jNum));
            if (!match) return;
            const venue = this.getMatchVenue(match);
            const locTxt = match.isHome !== false ? '🏠 CASA' : '✈️ FUERA';
            const text = `🎾 *${team.name}* • Jornada ${match.j} (${locTxt})\n🆚 ${match.opponent}\n📅 ${match.date || 'Por definir'} • ${match.time || 'TBD'}\n📍 ${venue}\n\n💪 ¡Aúpa Somos Pádel!\n📲 ${this.getCleanShareUrl()}`;
            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }

        closeNextMatchesSummaryModal() {
            const overlay = document.getElementById('next-matches-summary-overlay');
            if (overlay) {
                overlay.remove();
            }
            document.body.style.overflow = '';
            if (window.PlayerView?.haptic) window.PlayerView.haptic(10);
        }

        async _ensurePosterReady() {
            if (this._lastPosterResult && this._lastPosterResult.dataUrl) {
                return this._lastPosterResult;
            }
            const teams = (this.lastTeams && this.lastTeams.length > 0) ? this.lastTeams : (window.ClubTeamsData || []);
            const res = await window.MatchdayPosterEngine.renderPoster(teams, {
                format: this._posterFormat || 'whatsapp',
                theme: this._posterTheme || 'neon',
                mode: this._posterMode || 'upcoming'
            });
            this._lastPosterResult = res;
            return res;
        }

        _showPosterFeedback(msg) {
            const fb = document.getElementById('tp-poster-feedback');
            if (!fb) return;
            fb.textContent = msg;
            fb.style.display = 'block';
            setTimeout(() => { fb.style.display = 'none'; }, 4500);
        }

        async shareSummaryWhatsAppImage(btnId) {
            const btn = document.getElementById(btnId);
            const origHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> <span>PREPARANDO IMAGEN HD...</span>`;
            }

            try {
                const teams = (this.lastTeams && this.lastTeams.length > 0) ? this.lastTeams : (window.ClubTeamsData || []);
                const poster = await this._ensurePosterReady();
                const text = this.getSummaryWhatsAppText(teams, poster.effectiveMode);
                const outcome = await window.MatchdayPosterEngine.shareImageWithWhatsApp(
                    poster.blob,
                    poster.dataUrl,
                    poster.filename,
                    text
                );

                if (outcome.method === 'native_share_file') {
                    this._showPosterFeedback('✅ Imagen HD lista para enviar en WhatsApp.');
                } else if (outcome.method === 'fallback_download_whatsapp') {
                    this._showPosterFeedback(outcome.copiedImg
                        ? '✅ Imagen HD descargada y copiada. Pégala (Ctrl+V) o adjúntala en WhatsApp.'
                        : '✅ Imagen HD descargada. Adjúntala en el chat de WhatsApp que se ha abierto.');
                }
            } catch (err) {
                console.error('Error compartiendo imagen WhatsApp:', err);
                this._showPosterFeedback('⚠️ No se pudo compartir automáticamente. Pulsa "Descargar PNG HD".');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            }
        }

        async downloadSummaryImage(btnId) {
            const btn = document.getElementById(btnId);
            const origHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> <span>GENERANDO...</span>`;
            }

            try {
                const poster = await this._ensurePosterReady();
                window.MatchdayPosterEngine.triggerDownload(poster.blob, poster.dataUrl, poster.filename);
                this._showPosterFeedback(`✅ Cartel guardado en alta definición (${poster.width}×${poster.height}px).`);

                if (btn) {
                    btn.innerHTML = `<i class="fas fa-check"></i> <span>¡GUARDADA!</span>`;
                    setTimeout(() => {
                        btn.disabled = false;
                        btn.innerHTML = origHtml;
                    }, 2200);
                }
            } catch (err) {
                console.error('Error descargando cartel HD:', err);
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = origHtml;
                }
            }
        }

        async copySummaryToClipboard() {
            const btn = document.getElementById('summary-copy-txt-btn');
            const teams = (this.lastTeams && this.lastTeams.length > 0) ? this.lastTeams : (window.ClubTeamsData || []);
            const text = this.getSummaryWhatsAppText(teams, this._posterMode);

            try {
                await navigator.clipboard.writeText(text);
                this._showPosterFeedback('✅ Texto de la jornada copiado al portapapeles.');
                if (btn) {
                    const orig = btn.innerHTML;
                    btn.innerHTML = `<i class="fas fa-check"></i> <span>¡COPIADO!</span>`;
                    setTimeout(() => { btn.innerHTML = orig; }, 2200);
                }
            } catch (err) {
                console.error('Error copiando texto:', err);
            }
        }

        async copySummaryImageToClipboard(btnId) {
            return this.shareSummaryWhatsAppImage(btnId);
        }


                // ==========================================
        // 💎 PREMIUM TEAM SHARE MODAL ("WOW" SYSTEM)
        // ==========================================

        openShareModal(teamId, initialTab = 'class') {
            const team = this.lastTeams.find(t => t.id === teamId);
            if (!team) {
                alert("No se encontraron los datos del equipo.");
                return;
            }

            // Inicializar filtro de jornadas para el cromo de calendario
            this.shareScheduleFilter = 'smart';

            // Haptic
            if (window.navigator.vibrate) window.navigator.vibrate(25);

            // Create overlay
            const overlay = document.createElement('div');
            overlay.id = 'team-share-overlay';
            overlay.className = 'animate-fade-in';
            overlay.style.cssText = `
                position: fixed; inset: 0; background: rgba(8, 8, 12, 0.85); z-index: 120000;
                display: flex; align-items: center; justify-content: center;
                font-family: 'Outfit', sans-serif; backdrop-filter: blur(25px);
                -webkit-backdrop-filter: blur(25px); opacity: 0; transition: opacity 0.35s cubic-bezier(0.4, 0, 0.2, 1);
                padding: 15px; box-sizing: border-box; overflow-y: auto;
            `;

            overlay.innerHTML = `
                <style>
                    #team-share-container {
                        background: rgba(13, 13, 17, 0.95); 
                        border: 1.5px solid rgba(204, 255, 0, 0.25); 
                        border-radius: 32px; 
                        width: 100%; 
                        max-width: 920px; 
                        display: flex;
                        flex-direction: column;
                        gap: 20px; 
                        padding: 28px; 
                        box-sizing: border-box; 
                        position: relative; 
                        box-shadow: 0 35px 80px rgba(0,0,0,0.8); 
                        transform: scale(0.9); 
                        transition: transform 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                        max-height: 92vh;
                        overflow-y: auto;
                        backdrop-filter: blur(15px);
                        -webkit-backdrop-filter: blur(15px);
                    }
                    
                    #share-inner-grid {
                        display: grid; 
                        grid-template-columns: 1.2fr 1fr; 
                        gap: 30px; 
                        align-items: center;
                    }

                    #preview-column {
                        display: flex; 
                        flex-direction: column; 
                        align-items: center; 
                        justify-content: center; 
                        background: #060608; 
                        border: 1.5px dashed rgba(255,255,255,0.08); 
                        border-radius: 24px; 
                        padding: 24px; 
                        position: relative; 
                        overflow: hidden; 
                        min-height: 520px; 
                        box-shadow: inset 0 4px 20px rgba(0,0,0,0.6);
                    }

                    @media (max-width: 992px) {
                        #team-share-container {
                            padding: 20px !important;
                            border-radius: 24px !important;
                            max-height: 95vh !important;
                            gap: 15px !important;
                        }
                        #share-inner-grid {
                            grid-template-columns: 1fr !important;
                            gap: 18px !important;
                        }
                        #preview-column {
                            min-height: auto !important;
                            padding: 15px 10px !important;
                            order: 2; /* Cromo abajo para mejor lectura y selector arriba */
                        }
                        #controls-column {
                            order: 1; /* Selector y botones arriba */
                        }
                        #modal-helper-text {
                            font-size: 0.6rem !important;
                            padding: 6px 12px !important;
                            position: relative !important;
                            bottom: auto !important;
                            margin-top: 10px !important;
                        }
                    }
                </style>

                <div id="team-share-container">
                    <!-- Glow effect -->
                    <div style="position: absolute; top: -50px; right: -50px; width: 150px; height: 150px; background: #CCFF00; filter: blur(80px); opacity: 0.12; pointer-events: none;"></div>
                    
                    <!-- Close button -->
                    <button onclick="window.TeamView.closeShareModal()" style="position: absolute; top: 20px; right: 20px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; font-size: 1.1rem; width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; z-index: 10;" onmouseover="this.style.background='rgba(239, 68, 68, 0.2)'; this.style.color='white';" onmouseout="this.style.background='rgba(255,255,255,0.06)'; this.style.color='#cbd5e1';">
                        <i class="fas fa-times"></i>
                    </button>

                    <!-- Header -->
                    <div style="text-align: left; padding-right: 50px;">
                        <span style="font-size: 0.7rem; color: #CCFF00; font-weight: 900; letter-spacing: 2px; text-transform: uppercase;">PRO SOCIAL GENERATOR</span>
                        <h2 style="color: white; font-weight: 950; font-size: 1.5rem; margin: 4px 0 0; text-transform: uppercase; letter-spacing: -0.5px;">
                            COMPARTE TU EQUIPO <span style="color: #38b000;">EN WHATSAPP</span>
                        </h2>
                    </div>

                    <!-- Inner grid layout for preview + controls -->
                    <div id="share-inner-grid">
                        
                        <!-- COLUMN 1: LIVE INTERACTIVE PREVIEW -->
                        <div id="preview-column">
                            
                            <!-- Container Sizer que define el espacio real ocupado por el cromo escalado -->
                            <div id="preview-container-sizer" style="position: relative; overflow: visible; display: flex; align-items: center; justify-content: center; transition: all 0.25s ease;">
                                
                                <!-- Scale Wrapper inside Sizer -->
                                <div id="preview-scale-wrapper" style="position: absolute; transform-origin: top left; width: 1080px; height: 1920px; display: flex; align-items: center; justify-content: center; border-radius: 20px; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.6); background: #07070a;">
                                    <!-- HTML content will be rendered here -->
                                    <div id="preview-card-content" style="width: 100%; height: 100%;"></div>
                                </div>
                                
                            </div>
                            
                            <!-- Floating helper -->
                            <div id="modal-helper-text" style="position: absolute; bottom: 12px; background: rgba(0,0,0,0.85); border: 1px solid rgba(255,255,255,0.1); padding: 8px 16px; border-radius: 30px; font-size: 0.65rem; color: rgba(255,255,255,0.85); font-weight: 800; pointer-events: none; display: flex; align-items: center; gap: 6px; z-index: 10;">
                                <i class="fas fa-info-circle" style="color: #CCFF00;"></i> PREVISUALIZACIÓN DE ALTA RESOLUCIÓN (9:16)
                            </div>
                        </div>

                        <!-- COLUMN 2: TAB SELECTOR & ACTIONS -->
                        <div style="display: flex; flex-direction: column; gap: 18px;" id="controls-column">
                            
                            <!-- Mini Selector Tab -->
                            <div style="display: flex; flex-direction: column; gap: 6px;">
                                <span style="font-size: 0.65rem; color: #64748b; font-weight: 900; letter-spacing: 1px; text-transform: uppercase;">1. SELECCIONA EL DISEÑO DE CROMO</span>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); padding: 5px; border-radius: 16px;">
                                    <button id="modal-tab-class" onclick="window.TeamView.renderSharePreview('${teamId}', 'class')" style="padding: 12px 6px; border-radius: 12px; border: none; font-weight: 900; font-size: 0.65rem; cursor: pointer; transition: all 0.25s; text-transform: uppercase;">
                                        🏆 TABLA
                                    </button>
                                    <button id="modal-tab-sched" onclick="window.TeamView.renderSharePreview('${teamId}', 'sched')" style="padding: 12px 6px; border-radius: 12px; border: none; font-weight: 900; font-size: 0.65rem; cursor: pointer; transition: all 0.25s; text-transform: uppercase;">
                                        📅 PARTIDOS
                                    </button>
                                    <button id="modal-tab-rost" onclick="window.TeamView.renderSharePreview('${teamId}', 'rost')" style="padding: 12px 6px; border-radius: 12px; border: none; font-weight: 900; font-size: 0.65rem; cursor: pointer; transition: all 0.25s; text-transform: uppercase;">
                                        👥 SQUAD
                                    </button>
                                    <button id="modal-tab-stats" onclick="window.TeamView.renderSharePreview('${teamId}', 'stats')" style="padding: 12px 6px; border-radius: 12px; border: none; font-weight: 900; font-size: 0.65rem; cursor: pointer; transition: all 0.25s; text-transform: uppercase;">
                                        📊 STATS
                                    </button>
                                </div>
                            </div>

                            <!-- Selector de Rango de Jornadas (Solo para Partidos) -->
                            <div id="modal-sched-range-container" style="display: none; flex-direction: column; gap: 6px; margin-top: 5px;">
                                <span style="font-size: 0.65rem; color: #64748b; font-weight: 900; letter-spacing: 1px; text-transform: uppercase;">JORNADAS A MOSTRAR</span>
                                <div id="modal-sched-range-buttons" style="display: flex; flex-wrap: wrap; gap: 6px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); padding: 8px; border-radius: 16px; justify-content: center;">
                                    <!-- Botones generados dinámicamente -->
                                </div>
                            </div>

                            <!-- Capture Hint for mobile -->
                            <div style="background: rgba(204,255,0,0.04); border: 1px solid rgba(204,255,0,0.12); border-radius: 16px; padding: 12px 15px; display: flex; align-items: center; gap: 10px; font-size: 0.75rem; color: #cbd5e1; font-weight: 700; line-height: 1.35;">
                                <i class="fas fa-lightbulb" style="color: #CCFF00; font-size: 1.1rem; flex-shrink: 0;"></i>
                                <span><strong>Tip Premium:</strong> Puedes copiar el cromo al portapapeles y pegarlo directamente en tu chat de WhatsApp. ¡Visual y sin esfuerzo!</span>
                            </div>

                            <!-- Actions Group -->
                            <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 5px;">
                                <span style="font-size: 0.65rem; color: #64748b; font-weight: 900; letter-spacing: 1px; text-transform: uppercase;">2. ACCIONES DE COMPARTIR</span>
                                
                                <!-- WhatsApp share -->
                                <button onclick="window.open(window.TeamView.getWhatsAppShareText('${teamId}', window.TeamView.activeShareTab), '_blank')" style="background: #25D366; color: white; border: none; padding: 18px; border-radius: 16px; font-weight: 950; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; box-shadow: 0 10px 25px rgba(37,211,102,0.25); text-transform: uppercase; transition: all 0.2s ease;" onmouseover="this.style.transform='translateY(-2px)';" onmouseout="this.style.transform='none';">
                                    <i class="fab fa-whatsapp" style="font-size: 1.25rem;"></i> ENVIAR A WHATSAPP
                                </button>
                                
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                                    <!-- Copy to clipboard -->
                                    <button id="modal-copy-btn" onclick="window.TeamView.copyShareImageToClipboard('${teamId}', window.TeamView.activeShareTab, 'modal-copy-btn')" style="background: #0f172a; color: white; border: 1.5px solid rgba(255,255,255,0.15); padding: 16px; border-radius: 16px; font-weight: 900; font-size: 0.75rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; transition: all 0.2s;" onmouseover="this.style.borderColor='#CCFF00'; this.style.background='rgba(255,255,255,0.02)';" onmouseout="this.style.borderColor='rgba(255,255,255,0.15)'; this.style.background='#0f172a';">
                                        <i class="far fa-clipboard" style="font-size: 1.2rem; color: #CCFF00;"></i>
                                        <span>COPIAR IMAGEN</span>
                                    </button>
                                    
                                    <!-- Download image -->
                                    <button id="modal-dl-btn" onclick="window.TeamView.downloadShareImage('${teamId}', window.TeamView.activeShareTab, 'modal-dl-btn')" style="background: #CCFF00; color: #000000; border: none; padding: 16px; border-radius: 16px; font-weight: 950; font-size: 0.75rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 6px 15px rgba(204,255,0,0.2); transition: all 0.2s;" onmouseover="this.style.transform='translateY(-2px)';" onmouseout="this.style.transform='none';">
                                        <i class="fas fa-download" style="font-size: 1.1rem;"></i>
                                        <span>DESCARGAR FOTO</span>
                                    </button>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);
            
            // Adjust CSS responsively to scale the card
            this.adjustPreviewScale();
            window.addEventListener('resize', this.adjustPreviewScale);

            // Trigger animations
            setTimeout(() => {
                overlay.style.opacity = '1';
                const container = document.getElementById('team-share-container');
                if (container) container.style.transform = 'scale(1)';
            }, 50);

            // Render first preview
            this.renderSharePreview(teamId, initialTab);
        }

        closeShareModal() {
            const overlay = document.getElementById('team-share-overlay');
            if (overlay) {
                window.removeEventListener('resize', this.adjustPreviewScale);
                overlay.style.opacity = '0';
                const container = document.getElementById('team-share-container');
                if (container) container.style.transform = 'scale(0.9)';
                setTimeout(() => overlay.remove(), 350);
            }
        }

        adjustPreviewScale() {
            const previewColumn = document.getElementById('preview-column');
            const scaleWrapper = document.getElementById('preview-scale-wrapper');
            const sizer = document.getElementById('preview-container-sizer');
            if (!previewColumn || !scaleWrapper) return;

            const padding = 24;
            const containerWidth = previewColumn.clientWidth - padding;
            
            // Calculamos un alto máximo adaptativo para que el cromo quepa en pantalla de forma nítida
            const isMobile = window.innerWidth <= 992;
            const maxAvailableHeight = isMobile ? Math.min(window.innerHeight * 0.42, 380) : Math.min(window.innerHeight * 0.62, 600);
            
            const cardWidth = 1080;
            const cardHeight = 1920;

            const scaleX = containerWidth / cardWidth;
            const scaleY = maxAvailableHeight / cardHeight;
            let scale = Math.min(scaleX, scaleY);

            // Limitación de escalas máximas para asegurar una visualización pulida
            const maxScale = isMobile ? 0.22 : 0.32;
            const finalScale = Math.min(scale, maxScale);

            // Aplicamos la escala al cromo usando transform-origin: top left
            scaleWrapper.style.transform = `scale(${finalScale})`;
            
            // Establecemos el tamaño del sizer para que el contenedor reserve el espacio exacto
            if (sizer) {
                sizer.style.width = `${cardWidth * finalScale}px`;
                sizer.style.height = `${cardHeight * finalScale}px`;
            }
        }

        renderSharePreview(teamId, tabName) {
            this.activeShareTab = tabName;
            const team = this.lastTeams.find(t => t.id === teamId);
            if (!team) return;

            // Highlight active button inside the selector
            const tabs = ['class', 'sched', 'rost', 'stats'];
            tabs.forEach(tab => {
                const btn = document.getElementById(`modal-tab-${tab}`);
                if (btn) {
                    if (tab === tabName) {
                        btn.style.background = '#CCFF00';
                        btn.style.color = '#000';
                    } else {
                        btn.style.background = 'transparent';
                        btn.style.color = '#94a3b8';
                    }
                }
            });

            // Dynamic schedule range selector rendering
            const rangeContainer = document.getElementById('modal-sched-range-container');
            if (rangeContainer) {
                if (tabName === 'sched') {
                    rangeContainer.style.display = 'flex';
                    const buttonsArea = document.getElementById('modal-sched-range-buttons');
                    if (buttonsArea) {
                        const schedule = team.schedule || [];
                        const totalMatches = schedule.length;
                        const blockSize = 5;
                        const currentFilter = this.shareScheduleFilter || 'smart';
                        let buttonsHTML = `
                            <button onclick="window.TeamView.changeScheduleFilter('${teamId}', 'smart')" style="padding: 8px 12px; border-radius: 10px; border: 1px solid ${currentFilter === 'smart' ? '#CCFF00' : 'rgba(255,255,255,0.1)'}; font-weight: 900; font-size: 0.65rem; cursor: pointer; transition: all 0.2s; text-transform: uppercase; background: ${currentFilter === 'smart' ? '#CCFF00' : 'transparent'}; color: ${currentFilter === 'smart' ? '#000' : '#cbd5e1'}; flex-shrink: 0; min-width: 90px;">
                                🔥 ACTUALIDAD
                            </button>
                        `;
                        
                        for (let i = 0; i < totalMatches; i += blockSize) {
                            const start = i + 1;
                            const end = Math.min(i + blockSize, totalMatches);
                            const filterVal = `${start}-${end}`;
                            const isActive = currentFilter === filterVal;
                            buttonsHTML += `
                                <button onclick="window.TeamView.changeScheduleFilter('${teamId}', '${filterVal}')" style="padding: 8px 12px; border-radius: 10px; border: 1px solid ${isActive ? '#CCFF00' : 'rgba(255,255,255,0.1)'}; font-weight: 900; font-size: 0.65rem; cursor: pointer; transition: all 0.2s; text-transform: uppercase; background: ${isActive ? '#CCFF00' : 'transparent'}; color: ${isActive ? '#000' : '#cbd5e1'}; flex-shrink: 0; min-width: 60px;">
                                    ${start}-${end}
                                </button>
                            `;
                        }
                        buttonsArea.innerHTML = buttonsHTML;
                    }
                } else {
                    rangeContainer.style.display = 'none';
                }
            }

            // Render share template
            const cardContent = document.getElementById('preview-card-content');
            if (cardContent) {
                cardContent.innerHTML = this.getShareTemplateHTML(team, tabName, false);
            }
        }

        changeScheduleFilter(teamId, filterVal) {
            this.shareScheduleFilter = filterVal;
            this.renderSharePreview(teamId, 'sched');
        }

        getShareTemplateHTML(team, tabName, isForCapture = false) {
            const defaultLogo = 'img/official_ball_logo.png';
            let logoSrc = team.logo || defaultLogo;
            if (!logoSrc || logoSrc.includes('logo_somospadel') || logoSrc.includes('logo.png') || !logoSrc.startsWith('http')) {
                logoSrc = defaultLogo;
            }
            const isExternal = logoSrc.startsWith('http');
            const logoAttr = isExternal ? 'crossorigin="anonymous"' : '';

            const dateStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
            const standings = team.groupStandings || [];
            const schedule = team.schedule || [];
            const roster = team.roster || [];
            
            // Captain sanitization
            const cleanCap = window.getTeamCaptain ? window.getTeamCaptain(team) : (team.captain || 'Capitán por definir');
            const cleanCapLower = cleanCap.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            let maxPts = 0;
            if (roster.length > 0) {
                maxPts = Math.max(...roster.map(p => parseInt(p.pts) || 0));
            }

            // Advanced stats calculations
            let winRate = 0;
            let winCount = team.stats ? team.stats.pg : 0;
            let pjCount = team.stats ? team.stats.pj : 0;
            let streak = [];
            
            if (schedule.length > 0) {
                const sortedMatches = [...schedule].sort((a, b) => parseInt(a.j) - parseInt(b.j));
                const completedMatches = sortedMatches.filter(m => m.status === 'completed' && m.score);
                
                let matchesWon = 0;
                completedMatches.forEach(m => {
                    const res = this.getMatchResult(m);
                    if (!res.valid) return;
                    if (res.isWin) matchesWon++;
                    streak.push(res.isWin ? 'W' : 'L');
                });
                
                const totalPlayed = completedMatches.length;
                if (totalPlayed > 0) {
                    winRate = Math.round((matchesWon / totalPlayed) * 100);
                }
                if (streak.length > 5) streak = streak.slice(-5);
            }

            const sf = team.stats ? team.stats.sf : 0;
            const sc = team.stats ? team.stats.sc : 0;
            const setDiff = sf - sc;

            const scaleStyle = isForCapture ? '' : 'width: 100%; height: 100%;';

            // Return corresponding premium template HTML (White/Light Violet UI Match Theme)
            if (tabName === 'class') {
                return `
                    <div class="insta-story-card" style="${scaleStyle} width: 1080px; height: 1920px; background: linear-gradient(135deg, #ffffff 0%, #f6f8fd 60%, #eaeefc 100%); font-family: 'Outfit', sans-serif; position: relative; color: #0f172a; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 70px 70px; box-sizing: border-box;">
                        <!-- Glowing Circles for Visual Polish -->
                        <div style="position: absolute; top: -100px; left: -100px; width: 650px; height: 650px; background: rgba(56,176,0,0.06); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; bottom: -100px; right: -100px; width: 650px; height: 650px; background: rgba(139,92,246,0.06); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; inset: 0; background-image: repeating-linear-gradient(45deg, rgba(15,23,42,0.005) 0, rgba(15,23,42,0.005) 1px, transparent 0, transparent 50%); background-size: 25px 25px; opacity: 0.3;"></div>

                        <!-- Header -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <img src="${logoSrc}" ${logoAttr} style="width: 140px; height: 140px; object-fit: contain; margin-bottom: 25px; filter: drop-shadow(0 8px 20px rgba(15,23,42,0.08));">
                            <div style="font-size: 1.3rem; font-weight: 900; color: #38b000; letter-spacing: 6px; text-transform: uppercase;">LLIGA GUINOTPRUNERA</div>
                            <h1 style="font-size: 3.5rem; font-weight: 950; margin: 10px 0; color: #0f172a; text-transform: uppercase; letter-spacing: -1.5px; line-height: 1.05;">
                                CLASIFICACIÓN<br><span style="color: #38b000;">GRUPO ${team.group.split(' ').pop().toUpperCase()}</span>
                            </h1>
                        </div>

                        <!-- Main stand card -->
                        <div style="width: 100%; background: #ffffff; border: 1.5px solid #edf2f7; border-radius: 35px; padding: 25px 30px; box-sizing: border-box; z-index: 10; box-shadow: 0 20px 45px rgba(15,23,42,0.04);">
                            <table style="width: 100%; border-collapse: separate; border-spacing: 0 12px;">
                                <thead>
                                    <tr style="color: #64748b; font-size: 1.05rem; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; text-align: center;">
                                        <th style="padding: 10px; text-align: left;">POS & EQUIPO</th>
                                        <th style="padding: 10px;">PTS</th>
                                        <th style="padding: 10px;">PJ</th>
                                        <th style="padding: 10px;">PG</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${standings.slice(0, 8).map((s, idx) => {
                                        const isSp = s.isCurrent;
                                        const rowBg = isSp ? 'linear-gradient(90deg, rgba(56,176,0,0.08) 0%, rgba(56,176,0,0.02) 100%)' : '#ffffff';
                                        const rowBorder = isSp ? '2px solid #38b000' : '1px solid #edf2f7';
                                        return `
                                            <tr style="background: ${rowBg}; border-radius: 14px;">
                                                <td style="padding: 12px 20px; font-weight: 900; font-size: 1.5rem; border-top-left-radius: 14px; border-bottom-left-radius: 14px; border: ${rowBorder}; border-right: none; display: flex; align-items: center; gap: 15px; color: ${isSp ? '#38b000' : '#0f172a'};">
                                                    <span style="font-size: 1.8rem; font-weight: 950; color: ${idx === 0 ? '#eab308' : (idx === 1 ? '#94a3b8' : (idx === 2 ? '#CD7F32' : 'rgba(15,23,42,0.2)'))};">#${s.pos}</span>
                                                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 440px; ${isSp ? 'text-decoration: underline; text-underline-offset: 6px; font-weight: 950;' : ''}">
                                                        ${s.team.toUpperCase()} ${isSp ? '👑' : ''}
                                                    </span>
                                                </td>
                                                <td style="padding: 12px 10px; font-size: 1.7rem; font-weight: 950; text-align: center; color: ${isSp ? '#38b000' : '#0f172a'}; border-top: ${rowBorder}; border-bottom: ${rowBorder};">${s.pts}</td>
                                                <td style="padding: 12px 10px; font-size: 1.5rem; font-weight: 800; text-align: center; color: #64748b; border-top: ${rowBorder}; border-bottom: ${rowBorder};">${s.pj}</td>
                                                <td style="padding: 12px 20px; font-size: 1.5rem; font-weight: 900; text-align: center; color: #38b000; border-top-right-radius: 14px; border-bottom-right-radius: 14px; border: ${rowBorder}; border-left: none;">${s.pg}</td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>

                        <!-- Footer -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <div style="font-size: 1.7rem; font-weight: 900; letter-spacing: 5px; color: #0f172a;">SOMOS PÁDEL BCN</div>
                            <div style="font-size: 1.1rem; color: #64748b; margin-top: 10px; text-transform: uppercase; letter-spacing: 2px;">APP OFICIAL • ${dateStr}</div>
                            <div style="margin-top: 30px; display: inline-flex; align-items: center; gap: 15px; background: #38b000; color: white; padding: 14px 35px; border-radius: 50px; font-weight: 900; font-size: 1.25rem; box-shadow: 0 8px 20px rgba(56,176,0,0.15);">
                                <i class="fab fa-instagram" style="font-size: 1.5rem;"></i> @somospadelbarcelona_
                            </div>
                        </div>
                    </div>
                `;
            }

            if (tabName === 'sched') {
                const sortedSchedule = [...schedule].sort((a, b) => parseInt(a.j) - parseInt(b.j));
                
                // Aplicar filtro de rango de jornadas (máximo 5 partidos)
                let filteredMatches = [];
                const filter = this.shareScheduleFilter || 'smart';
                if (filter === 'smart') {
                    let targetIndex = sortedSchedule.findIndex(m => m.status !== 'completed');
                    if (targetIndex === -1) {
                        targetIndex = sortedSchedule.length - 1;
                    }
                    let start = Math.max(0, targetIndex - 2);
                    let end = Math.min(sortedSchedule.length, start + 5);
                    if (end - start < 5 && start > 0) {
                        start = Math.max(0, end - 5);
                    }
                    filteredMatches = sortedSchedule.slice(start, end);
                } else {
                    const range = filter.split('-');
                    if (range.length === 2) {
                        const startIdx = parseInt(range[0]) - 1;
                        const endIdx = parseInt(range[1]);
                        filteredMatches = sortedSchedule.slice(startIdx, endIdx);
                    } else {
                        filteredMatches = sortedSchedule.slice(0, 5);
                    }
                }

                const totalMatches = filteredMatches.length;
                
                // Si hay más de 5 partidos, compactamos dinámicamente los estilos para evitar desbordar el cromo
                const isCompact = totalMatches > 5;
                const gap = isCompact ? '12px' : '24px';
                const cardPadding = isCompact ? '12px 22px' : '22px 30px';
                const cardGap = isCompact ? '2px' : '6px';
                const jnSize = isCompact ? '0.85rem' : '1.05rem';
                const opSize = isCompact ? '1.25rem' : '1.7rem';
                const infoSize = isCompact ? '0.9rem' : '1.15rem';
                const resSize = isCompact ? '1.15rem' : '1.6rem';
                const resPadding = isCompact ? '8px 16px' : '12px 24px';
                const resMinWidth = isCompact ? '120px' : '170px';
                const listMargin = isCompact ? '15px 0' : '30px 0';

                return `
                    <div class="insta-story-card" style="${scaleStyle} width: 1080px; height: 1920px; background: linear-gradient(135deg, #ffffff 0%, #f4f6fc 60%, #eaeefc 100%); font-family: 'Outfit', sans-serif; position: relative; color: #0f172a; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 110px 70px; box-sizing: border-box;">
                        <!-- Glows -->
                        <div style="position: absolute; top: -100px; left: -100px; width: 650px; height: 650px; background: rgba(56,176,0,0.05); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; bottom: -100px; right: -100px; width: 650px; height: 650px; background: rgba(139,92,246,0.06); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; inset: 0; background-image: repeating-linear-gradient(45deg, rgba(15,23,42,0.005) 0, rgba(15,23,42,0.005) 1px, transparent 0, transparent 50%); background-size: 25px 25px; opacity: 0.3;"></div>

                        <!-- Header -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <img src="${logoSrc}" ${logoAttr} style="width: 140px; height: 140px; object-fit: contain; margin-bottom: 25px; filter: drop-shadow(0 8px 20px rgba(15,23,42,0.08));">
                            <div style="font-size: 1.3rem; font-weight: 900; color: #38b000; letter-spacing: 6px; text-transform: uppercase;">CALENDARIO & RESULTADOS ${filter === 'smart' ? '• ACTUALIDAD' : `• J${filter}`}</div>
                            <h1 style="font-size: 3.2rem; font-weight: 950; margin: 10px 0; color: #0f172a; text-transform: uppercase; letter-spacing: -1px; line-height: 1.05; max-width: 900px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline-block;">
                                ${team.name.toUpperCase()}
                            </h1>
                        </div>

                        <!-- Main Matches List -->
                        <div style="width: 100%; display: flex; flex-direction: column; gap: ${gap}; z-index: 10; margin: ${listMargin};">
                            ${filteredMatches.map(m => {
                                const res = this.getMatchResult(m);
                                const isCompleted = res.valid;
                                const isWin = isCompleted && res.isWin;
                                const isLive = m.status === 'live' || m.status === 'playing';

                                const cardBg = isLive ? 'rgba(56,176,0,0.06)' : '#ffffff';
                                const cardBorder = isLive ? '2px solid #38b000' : '1.5px solid #edf2f7';
                                const labelBg = isLive ? '#38b000' : (!isCompleted ? '#f1f5f9' : (isWin ? 'rgba(56,176,0,0.1)' : 'rgba(239,68,68,0.08)'));
                                const labelColor = isLive ? 'white' : (!isCompleted ? '#64748b' : (isWin ? '#38b000' : '#ef4444'));
                                const statusText = isLive ? 'EN JUEGO' : (isCompleted ? m.score : 'PENDIENTE');

                                return `
                                    <div style="background: ${cardBg}; border: ${cardBorder}; border-radius: 26px; padding: ${cardPadding}; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 10px 30px rgba(15,23,42,0.03);">
                                        <div style="display: flex; flex-direction: column; gap: ${cardGap}; min-width: 0; flex: 1;">
                                            <span style="font-size: ${jnSize}; color: #38b000; font-weight: 900; letter-spacing: 2px; text-transform: uppercase;">JORNADA ${m.j}</span>
                                            <span style="font-size: ${opSize}; font-weight: 900; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-right: 15px;">
                                                vs ${m.opponent.toUpperCase()}
                                            </span>
                                            <div style="display: flex; align-items: center; gap: 10px; font-size: ${infoSize}; color: #64748b; font-weight: 700;">
                                                <i class="far fa-calendar-alt" style="color: #38b000;"></i>
                                                <span>${m.date} • ${m.venue.toUpperCase()}</span>
                                            </div>
                                        </div>
                                        <div style="font-size: ${resSize}; font-weight: 950; background: ${labelBg}; color: ${labelColor}; padding: ${resPadding}; border-radius: 18px; border: 1px solid #edf2f7; min-width: ${resMinWidth}; text-align: center; letter-spacing: 0.5px; flex-shrink: 0;">
                                            ${statusText}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>

                        <!-- Footer -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <div style="font-size: 1.7rem; font-weight: 900; letter-spacing: 5px; color: #0f172a;">SOMOS PÁDEL BCN</div>
                            <div style="font-size: 1.1rem; color: #64748b; margin-top: 10px; text-transform: uppercase; letter-spacing: 2px;">APP OFICIAL • LIGA DE PÁDEL</div>
                            <div style="margin-top: 30px; display: inline-flex; align-items: center; gap: 15px; background: #38b000; color: white; padding: 14px 35px; border-radius: 50px; font-weight: 900; font-size: 1.25rem; box-shadow: 0 8px 20px rgba(56,176,0,0.15);">
                                <i class="fab fa-instagram" style="font-size: 1.5rem;"></i> @somospadelbarcelona_
                            </div>
                        </div>
                    </div>
                `;
            }

            if (tabName === 'rost') {
                return `
                    <div class="insta-story-card" style="${scaleStyle} width: 1080px; height: 1920px; background: linear-gradient(135deg, #ffffff 0%, #f4f6fc 60%, #eaeefc 100%); font-family: 'Outfit', sans-serif; position: relative; color: #0f172a; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 110px 70px; box-sizing: border-box;">
                        <!-- Glows -->
                        <div style="position: absolute; top: -100px; left: -100px; width: 650px; height: 650px; background: rgba(56,176,0,0.05); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; bottom: -100px; right: -100px; width: 650px; height: 650px; background: rgba(139,92,246,0.06); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; inset: 0; background-image: repeating-linear-gradient(45deg, rgba(15,23,42,0.005) 0, rgba(15,23,42,0.005) 1px, transparent 0, transparent 50%); background-size: 25px 25px; opacity: 0.3;"></div>

                        <!-- Header -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <img src="${logoSrc}" ${logoAttr} style="width: 140px; height: 140px; object-fit: contain; margin-bottom: 25px; filter: drop-shadow(0 8px 20px rgba(15,23,42,0.08));">
                            <div style="font-size: 1.3rem; font-weight: 900; color: #38b000; letter-spacing: 6px; text-transform: uppercase;">PLANTILLA OFICIAL • ROSTER</div>
                            <h1 style="font-size: 3.2rem; font-weight: 950; margin: 10px 0; color: #0f172a; text-transform: uppercase; letter-spacing: -1px; line-height: 1.05; max-width: 900px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline-block;">
                                ${team.name.toUpperCase()}
                            </h1>
                        </div>

                        <!-- Roster Renders -->
                        <div style="width: 100%; display: flex; flex-direction: column; gap: 20px; z-index: 10; margin: 30px 0; max-height: 900px; overflow: hidden;">
                            ${roster.map((player, idx) => {
                                const pNameLower = (player.name || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                                const isCap = pNameLower.includes(cleanCapLower) && cleanCapLower.length > 3;
                                const isMVP = (parseInt(player.pts) === maxPts) && maxPts > 0;
                                const initial = player.name ? player.name.charAt(0).toUpperCase() : '?';
                                const bgColors = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#6366f1'];
                                const avatarBg = bgColors[player.name.length % bgColors.length];

                                return `
                                    <div style="background: #ffffff; border: 1.5px solid #edf2f7; border-radius: 25px; padding: 18px 25px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 10px 25px rgba(15,23,42,0.03);">
                                        <div style="display: flex; align-items: center; gap: 20px; min-width: 0; flex: 1;">
                                            <!-- Avatar -->
                                            <div style="width: 70px; height: 70px; border-radius: 50%; background: ${avatarBg}; color: white; display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 900; box-shadow: 0 5px 12px rgba(0,0,0,0.1); position: relative; flex-shrink: 0;">
                                                ${initial}
                                                ${isCap ? `
                                                    <div style="position: absolute; bottom: -2px; right: -2px; background: #0f172a; border: 1.5px solid #fff; color: #fff; font-size: 0.8rem; font-weight: 950; width: 25px; height: 25px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 4px rgba(0,0,0,0.15);" title="Capitán">C</div>
                                                ` : ''}
                                            </div>
                                            <div style="display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1;">
                                                <span style="font-size: 1.65rem; font-weight: 900; color: #0f172a; letter-spacing: -0.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${player.name.toUpperCase()}</span>
                                                <div style="display: flex; gap: 8px;">
                                                    ${isCap ? `<span style="background: #f1f5f9; border: 1px solid #cbd5e1; color: #0f172a; font-size: 0.8rem; font-weight: 900; padding: 2px 10px; border-radius: 6px; letter-spacing: 0.5px;">CAPITÁN</span>` : ''}
                                                    ${isMVP ? `<span style="background: linear-gradient(135deg, #eab308 0%, #f59e0b 100%); color: white; font-size: 0.8rem; font-weight: 900; padding: 2px 10px; border-radius: 6px; box-shadow: 0 2px 6px rgba(234,179,8,0.15); display: inline-flex; align-items: center; gap: 3px;"><i class="fas fa-crown"></i> MVP</span>` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <div style="background: rgba(56, 176, 0, 0.08); border: 1px solid rgba(56, 176, 0, 0.2); color: #38b000; font-size: 1.45rem; font-weight: 950; padding: 10px 22px; border-radius: 16px; letter-spacing: 0.5px; flex-shrink: 0; margin-left: 10px;">
                                            ${player.pts} <span style="font-size: 1rem; color: #64748b;">PTS</span>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>

                        <!-- Footer -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <div style="font-size: 1.7rem; font-weight: 900; letter-spacing: 5px; color: #0f172a;">SOMOS PÁDEL BCN</div>
                            <div style="font-size: 1.1rem; color: #64748b; margin-top: 10px; text-transform: uppercase; letter-spacing: 2px;">APP OFICIAL • ROSTER COMPLETO</div>
                            <div style="margin-top: 30px; display: inline-flex; align-items: center; gap: 15px; background: #38b000; color: white; padding: 14px 35px; border-radius: 50px; font-weight: 900; font-size: 1.25rem; box-shadow: 0 8px 20px rgba(56,176,0,0.15);">
                                <i class="fab fa-instagram" style="font-size: 1.5rem;"></i> @somospadelbarcelona_
                            </div>
                        </div>
                    </div>
                `;
            }

            if (tabName === 'stats') {
                return `
                    <div class="insta-story-card" style="${scaleStyle} width: 1080px; height: 1920px; background: linear-gradient(135deg, #ffffff 0%, #f4f6fc 60%, #eaeefc 100%); font-family: 'Outfit', sans-serif; position: relative; color: #0f172a; overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 110px 70px; box-sizing: border-box;">
                        <!-- Glows -->
                        <div style="position: absolute; top: -100px; left: -100px; width: 650px; height: 650px; background: rgba(56,176,0,0.05); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; bottom: -100px; right: -100px; width: 650px; height: 650px; background: rgba(139,92,246,0.06); filter: blur(150px); border-radius: 50%;"></div>
                        <div style="position: absolute; inset: 0; background-image: repeating-linear-gradient(45deg, rgba(15,23,42,0.005) 0, rgba(15,23,42,0.005) 1px, transparent 0, transparent 50%); background-size: 25px 25px; opacity: 0.3;"></div>

                        <!-- Header -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <img src="${logoSrc}" ${logoAttr} style="width: 140px; height: 140px; object-fit: contain; margin-bottom: 25px; filter: drop-shadow(0 8px 20px rgba(15,23,42,0.08));">
                            <div style="font-size: 1.3rem; font-weight: 900; color: #38b000; letter-spacing: 6px; text-transform: uppercase;">ESTADÍSTICAS & RENDIMIENTO</div>
                            <h1 style="font-size: 3.2rem; font-weight: 950; margin: 10px 0; color: #0f172a; text-transform: uppercase; letter-spacing: -1px; line-height: 1.05; max-width: 900px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: inline-block;">
                                ${team.name.toUpperCase()}
                            </h1>
                        </div>

                        <!-- Main KPIs Content -->
                        <div style="width: 100%; display: flex; flex-direction: column; gap: 35px; z-index: 10; margin: 30px 0;">
                            
                            <!-- Win Rate big visual -->
                            <div style="background: #ffffff; border: 1.5px solid #edf2f7; border-radius: 35px; padding: 45px; text-align: center; box-shadow: 0 15px 40px rgba(15,23,42,0.04);">
                                <div style="font-size: 1.3rem; color: #64748b; font-weight: 800; letter-spacing: 3px; text-transform: uppercase; margin-bottom: 15px;">PORCENTAJE DE VICTORIAS</div>
                                <div style="font-size: 7rem; font-weight: 950; color: #38b000; line-height: 1; margin-bottom: 25px;">${winRate}%</div>
                                
                                <!-- Progress bar -->
                                <div style="width: 100%; background: #f1f5f9; height: 20px; border-radius: 10px; overflow: hidden; border: 1px solid #edf2f7; padding: 2px; box-sizing: border-box;">
                                    <div style="width: ${winRate}%; background: linear-gradient(90deg, #38b000 0%, #70e000 100%); height: 100%; border-radius: 8px;"></div>
                                </div>
                            </div>

                            <!-- Dual columns Sub-KPIs -->
                            <div style="display: flex; gap: 24px;">
                                <!-- PJ / PG -->
                                <div style="flex: 1; background: #ffffff; border: 1.5px solid #edf2f7; border-radius: 28px; padding: 25px; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 12px 35px rgba(15,23,42,0.03);">
                                    <span style="font-size: 1rem; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px;">PARTIDOS J/G</span>
                                    <span style="font-size: 3.2rem; font-weight: 950; color: #0f172a;">${pjCount}<span style="font-size: 2rem; color: #38b000; font-weight: 900;"> / ${winCount}</span></span>
                                </div>
                                
                                <!-- Sets Diff -->
                                <div style="flex: 1; background: #ffffff; border: 1.5px solid #edf2f7; border-radius: 28px; padding: 25px; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 12px 35px rgba(15,23,42,0.03);">
                                    <span style="font-size: 1rem; color: #64748b; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px;">DIF. SETS</span>
                                    <span style="font-size: 3.2rem; font-weight: 950; color: ${setDiff >= 0 ? '#38b000' : '#ef4444'};">${setDiff > 0 ? '+' + setDiff : setDiff}</span>
                                </div>
                            </div>

                            <!-- Streak Row -->
                            <div style="background: #ffffff; border: 1.5px solid #edf2f7; border-radius: 28px; padding: 25px 35px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 12px 35px rgba(15,23,42,0.03);">
                                <span style="font-size: 1.25rem; font-weight: 900; color: #0f172a; letter-spacing: 1px; text-transform: uppercase;">FORMA (ÚLT. 5)</span>
                                <div style="display: flex; gap: 12px;">
                                    ${streak.length > 0 ? streak.map(res => `
                                        <div style="width: 46px; height: 46px; border-radius: 50%; background: ${res === 'W' ? '#38b000' : '#ef4444'}; color: white; font-size: 1.35rem; font-weight: 950; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px ${res === 'W' ? 'rgba(56,176,0,0.15)' : 'rgba(239,68,68,0.15)'};">
                                            ${res === 'W' ? 'V' : 'D'}
                                        </div>
                                    `).join('') : '<span style="font-size: 1.2rem; color: #94a3b8; font-weight: 800;">SIN REGISTROS</span>'}
                                </div>
                            </div>
                        </div>

                        <!-- Footer -->
                        <div style="text-align: center; z-index: 10; width: 100%;">
                            <div style="font-size: 1.7rem; font-weight: 900; letter-spacing: 5px; color: #0f172a;">SOMOS PÁDEL BCN</div>
                            <div style="font-size: 1.1rem; color: #64748b; margin-top: 10px; text-transform: uppercase; letter-spacing: 2px;">APP OFICIAL • EVOLUCIÓN PREMIUM</div>
                            <div style="margin-top: 30px; display: inline-flex; align-items: center; gap: 15px; background: #38b000; color: white; padding: 14px 35px; border-radius: 50px; font-weight: 900; font-size: 1.25rem; box-shadow: 0 8px 20px rgba(56,176,0,0.15);">
                                <i class="fab fa-instagram" style="font-size: 1.5rem;"></i> @somospadelbarcelona_
                            </div>
                        </div>
                    </div>
                `;
            }

            return `<div>Diseño no encontrado</div>`;
        }

        getWhatsAppShareText(teamId, tabName) {
            const team = this.lastTeams.find(t => t.id === teamId);
            if (!team) return '';

            // Obtenemos la URL dinámica de la propia aplicación de forma limpia
            const appUrl = this.getCleanShareUrl();

            const standings = team.groupStandings || [];
            const schedule = team.schedule || [];
            const roster = team.roster || [];
            const winCount = team.stats ? team.stats.pg : 0;
            const pjCount = team.stats ? team.stats.pj : 0;
            const sf = team.stats ? team.stats.sf : 0;
            const sc = team.stats ? team.stats.sc : 0;
            const setDiff = sf - sc;

            let text = '';

            if (tabName === 'class') {
                text = `🏆 *CLASIFICACIÓN OFICIAL - ${team.name.toUpperCase()}* 🏆\n\n`;
                text += `¡Estamos compitiendo a tope en la Lliga Guinotprunera! 🎾🔥\n\n`;
                text += `Así está la tabla en el *Grupo ${team.group.split(' ').pop().toUpperCase()}*:\n`;
                
                standings.slice(0, 4).forEach(s => {
                    const icon = s.isCurrent ? '👑' : (s.pos === '1' ? '🥇' : '🔹');
                    text += `${icon} *#${s.pos}* ${s.team} - *${s.pts} pts* (PJ:${s.pj} G:${s.pg})\n`;
                });
                
                text += `\n📲 Haz click aquí para ver todos nuestros partidos, plantillas y estadísticas en tiempo real: *${appUrl}#teams* 🚀🎾`;
            } else if (tabName === 'sched') {
                const filter = this.shareScheduleFilter || 'smart';
                const filterLabel = filter === 'smart' ? 'ACTUALIDAD' : `JORNADAS ${filter}`;
                text = `📅 *PARTIDOS Y RESULTADOS (${filterLabel}) - ${team.name.toUpperCase()}* 📅\n\n`;
                text += `¡El ritmo de la lliga no se detiene! Así van nuestras jornadas:\n\n`;
                
                const sortedSchedule = [...schedule].sort((a, b) => parseInt(a.j) - parseInt(b.j));
                
                // Aplicar el mismo filtro para el texto de WhatsApp
                let filteredMatches = [];
                if (filter === 'smart') {
                    let targetIndex = sortedSchedule.findIndex(m => m.status !== 'completed');
                    if (targetIndex === -1) {
                        targetIndex = sortedSchedule.length - 1;
                    }
                    let start = Math.max(0, targetIndex - 2);
                    let end = Math.min(sortedSchedule.length, start + 5);
                    if (end - start < 5 && start > 0) {
                        start = Math.max(0, end - 5);
                    }
                    filteredMatches = sortedSchedule.slice(start, end);
                } else {
                    const range = filter.split('-');
                    if (range.length === 2) {
                        const startIdx = parseInt(range[0]) - 1;
                        const endIdx = parseInt(range[1]);
                        filteredMatches = sortedSchedule.slice(startIdx, endIdx);
                    } else {
                        filteredMatches = sortedSchedule.slice(0, 5);
                    }
                }
                
                filteredMatches.forEach(m => {
                    const isCompleted = m.status === 'completed' && m.score;
                    const resStr = isCompleted ? `👉 *${m.score}*` : '⏳ _Pendiente_';
                    text += `🔸 *J${m.j}:* vs ${m.opponent}\n    ${m.date} | ${resStr}\n`;
                });
                
                text += `\n📲 Haz click aquí para ver el calendario completo en tiempo real: *${appUrl}#teams* 🎾🔥`;
            } else if (tabName === 'rost') {
                text = `👥 *PLANTILLA OFICIAL (SQUAD) - ${team.name.toUpperCase()}* 👥\n\n`;
                text += `¡Presentamos al equipo de guerreros que defiende los colores del club! 🎾💪\n\n`;
                
                roster.forEach(p => {
                    text += `👤 *${p.name.toUpperCase()}* - ${p.pts} pts\n`;
                });
                
                text += `\n📲 Haz click aquí para ver el roster oficial y clasificaciones en tiempo real: *${appUrl}#teams* 🔥📈`;
            } else if (tabName === 'stats') {
                let winRate = 0;
                let streakStr = 'Sin datos';
                if (schedule.length > 0) {
                    const completed = schedule.filter(m => m.status === 'completed' && m.score);
                    let matchesWon = 0;
                    let streak = [];
                    completed.forEach(m => {
                        const res = this.getMatchResult(m);
                        if (res.valid && res.isWin) matchesWon++;
                        if (res.valid) streak.push(res.isWin ? 'V' : 'D');
                    });
                    if (completed.length > 0) winRate = Math.round((matchesWon / completed.length) * 100);
                    if (streak.length > 0) streakStr = streak.slice(-5).join(' - ');
                }

                text = `📊 *INFORME DE RENDIMIENTO - ${team.name.toUpperCase()}* 📊\n\n`;
                text += `¡Analizamos las estadísticas oficiales del equipo! Ligas Guinotprunera 📈🎾\n\n`;
                text += `📈 *Efectividad (Win Rate):* ${winRate}%\n`;
                text += `🎾 *Partidos Jugados / Ganados:* ${pjCount} / ${winCount}\n`;
                text += `🏆 *Diferencia de sets:* ${setDiff >= 0 ? '+' : ''}${setDiff}\n`;
                text += `🔥 *Última racha (Forma):* [ ${streakStr} ]\n\n`;
                text += `📲 Haz click aquí para ver las métricas de rendimiento en tiempo real: *${appUrl}#teams* 🚀💪`;
            }

            return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
        }

        async downloadShareImage(teamId, tabName, btnId) {
            const btn = document.getElementById(btnId);
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> GENERANDO...`;
            }

            if (window.loadExternalScript) {
                try {
                    await window.loadExternalScript('https://html2canvas.hertzen.com/dist/html2canvas.min.js', 'html2canvas');
                } catch (err) {
                    console.error("❌ Error loading html2canvas:", err);
                    alert("Error: No se pudo iniciar el generador de imágenes. Reintente.");
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = `<i class="fas fa-exclamation-triangle"></i> REINTENTAR`;
                    }
                    return;
                }
            }

            const team = this.lastTeams.find(t => t.id === teamId);
            if (!team) return;

            try {
                // Render fully in a hidden container to scale 1080x1920
                const container = document.createElement('div');
                container.style.cssText = "position: fixed; top: -9999px; left: -9999px; width: 1080px; height: 1920px; overflow: hidden; z-index: -9999;";
                container.innerHTML = this.getShareTemplateHTML(team, tabName, true);
                document.body.appendChild(container);

                // Delay to allow rendering
                await new Promise(resolve => setTimeout(resolve, 400));

                const canvas = await html2canvas(container, {
                    scale: 3.5, // Extreme high resolution (ultra crisp)
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#ffffff', // Clean white background match
                    logging: false
                });

                document.body.removeChild(container);

                const dataUrl = canvas.toDataURL('image/png', 1.0);
                
                // Triggers direct download
                const link = document.createElement('a');
                link.download = `SomosPadel_${team.name.replace(/\s+/g, '_')}_${tabName}_${new Date().toISOString().slice(0,10)}.png`;
                link.href = dataUrl;
                link.click();

                if (btn) {
                    btn.innerHTML = `<i class="fas fa-check"></i> FOTO GUARDADA`;
                    btn.style.background = '#38b000';
                    btn.style.color = '#fff';
                    setTimeout(() => {
                        btn.disabled = false;
                        btn.style.background = '#CCFF00';
                        btn.style.color = '#000000';
                        btn.innerHTML = `<i class="fas fa-download"></i> DESCARGAR FOTO`;
                    }, 2500);
                }
            } catch (err) {
                console.error("Error downloading share image:", err);
                alert("Error al generar la imagen. Por favor, reintenta.");
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = `<i class="fas fa-exclamation-triangle"></i> REINTENTAR`;
                }
            }
        }

        async copyShareImageToClipboard(teamId, tabName, btnId) {
            const btn = document.getElementById(btnId);
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> PREPARANDO...`;
            }

            if (window.loadExternalScript) {
                try {
                    await window.loadExternalScript('https://html2canvas.hertzen.com/dist/html2canvas.min.js', 'html2canvas');
                } catch (err) {
                    console.error("❌ Error loading html2canvas:", err);
                    alert("Error: No se pudo iniciar el generador de imágenes. Reintente.");
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = `<i class="fas fa-exclamation-triangle"></i> REINTENTAR`;
                    }
                    return;
                }
            }

            const team = this.lastTeams.find(t => t.id === teamId);
            if (!team) return;

            try {
                // Render fully in a hidden container to scale 1080x1920
                const container = document.createElement('div');
                container.style.cssText = "position: fixed; top: -9999px; left: -9999px; width: 1080px; height: 1920px; overflow: hidden; z-index: -9999;";
                container.innerHTML = this.getShareTemplateHTML(team, tabName, true);
                document.body.appendChild(container);

                // Delay to allow rendering
                await new Promise(resolve => setTimeout(resolve, 400));

                const canvas = await html2canvas(container, {
                    scale: 2.5, // Optimized crisp resolution for copying
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: '#ffffff', // Clean white background match
                    logging: false
                });

                document.body.removeChild(container);

                canvas.toBlob(async (blob) => {
                    if (!blob) {
                        throw new Error("No se pudo crear el blob de la imagen.");
                    }
                    try {
                        const item = new ClipboardItem({ "image/png": blob });
                        await navigator.clipboard.write([item]);
                        
                        if (btn) {
                            btn.innerHTML = `<i class="fas fa-check"></i> ¡IMAGEN COPIADA!`;
                            btn.style.borderColor = '#38b000';
                            btn.style.color = '#CCFF00';
                            setTimeout(() => {
                                btn.disabled = false;
                                btn.style.borderColor = 'rgba(255,255,255,0.15)';
                                btn.style.color = 'white';
                                btn.innerHTML = `<i class="far fa-clipboard"></i> COPIAR IMAGEN`;
                            }, 2500);
                        }
                    } catch (clipErr) {
                        console.warn("Restricciones del Portapapeles del navegador, activando fallback de descarga:", clipErr);
                        // Safe download fallback if browser prevents direct copying
                        this.downloadShareImage(teamId, tabName, btnId);
                    }
                }, 'image/png');

            } catch (err) {
                console.error("Error copying share image:", err);
                alert("Restricción del navegador. Se procederá a la descarga del cromo.");
                this.downloadShareImage(teamId, tabName, btnId);
            }
        }

        // =========================================================================
        // 🛡️ MÓDULO EXCLUSIVO: 3. MI EQUIPO (VISTA ULTRA-PERSONALIZADA Y PROFUNDA)
        // =========================================================================

        renderMyTeam(teams) {
            if (teams && teams.length > 0) {
                this.lastTeams = teams;
            } else if (!this.lastTeams || this.lastTeams.length === 0) {
                this.lastTeams = window.ClubTeamsData || [];
            }
            const allTeams = this.lastTeams;
            this.container = document.getElementById('content-area');
            if (!this.container) return;

            // 1. Identificar usuario activo
            const currentUser = window.Store?.getState('currentUser') || (() => {
                try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch(e) { return {}; }
            })();
            const rawName = (currentUser.name || currentUser.displayName || currentUser.fullName || '').trim();
            const cleanName = rawName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

            const ctx = this.getSelectedSeasonContext();
            const seasonTeamsKey = `myTeams_somospadel_s${ctx.seasonId}`;

            // 2. Equipos guardados explícitamente en el dispositivo (aislados por temporada con fallback legado válido)
            let savedTeamIds = [];
            try {
                const rawSaved = localStorage.getItem(seasonTeamsKey) || localStorage.getItem('myTeams_somospadel');
                if (rawSaved) {
                    const parsed = JSON.parse(rawSaved);
                    if (Array.isArray(parsed)) savedTeamIds = parsed;
                }
            } catch(e) {}
            const favTeamId = this.getFavoriteTeamId(ctx.seasonId);
            if (favTeamId && !savedTeamIds.includes(favTeamId)) {
                savedTeamIds.push(favTeamId);
            }
            const validIds = new Set(allTeams.map(t => t.id));
            savedTeamIds = savedTeamIds.filter(id => validIds.has(id));

            // 3. Buscar coincidencias en rosters o capitanías de los equipos del club
            let userTeams = [];
            allTeams.forEach(team => {
                let isMember = false;
                let rosterMatch = null;

                if (savedTeamIds.includes(team.id)) {
                    isMember = true;
                }

                if (cleanName && team.roster && Array.isArray(team.roster)) {
                    for (const player of team.roster) {
                        const rosterMatchFound = this._namesMatch(rawName, typeof player === 'string' ? player : (player.name || ''));
                        if (rosterMatchFound) {
                            isMember = true;
                            rosterMatch = player;
                            break;
                        }
                    }
                }

                if (cleanName) {
                    const cap = (team.captain || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                    const sub = (team.subcaptain || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                    if ((cap && (cap.includes(cleanName) || cleanName.includes(cap))) ||
                        (sub && (sub.includes(cleanName) || cleanName.includes(sub)))) {
                        isMember = true;
                    }
                }

                if (isMember && !userTeams.some(t => t.id === team.id)) {
                    userTeams.push({
                        ...team,
                        _userRosterData: rosterMatch
                    });
                }
            });

            // Si hay más de 2 equipos detectados, limitamos a un máximo de 2 equipos (requisito de usuario)
            if (userTeams.length > 2) {
                userTeams = userTeams.slice(0, 2);
            }

            // CASO 0: No detectado en ningún equipo aún -> Selector amigable de vinculación
            if (userTeams.length === 0) {
                this.renderMyTeamOnboarding(allTeams, rawName);
                return;
            }

            // CASO 1 o 2: Mostrar única y exclusivamente su(s) equipo(s)
            if (this.activeMyTeamIndex >= userTeams.length) {
                this.activeMyTeamIndex = 0;
            }
            const activeTeam = userTeams[this.activeMyTeamIndex];

            this.renderMyTeamDetail(userTeams, activeTeam, rawName);
        }

        renderMyTeamSeasonMiniBar() {
            const svc = window.TeamSeasonService;
            const seasonsList = svc ? svc.getSeasonsSync() : [];
            if (!seasonsList || seasonsList.length <= 1) return '';
            const ctx = this.getSelectedSeasonContext();
            return `
                <div class="mt-season-mini-bar">
                    <span class="mt-sm-lbl"><i class="fas fa-calendar-alt"></i> Temporada</span>
                    <div class="mt-sm-pills">
                        ${seasonsList.map(s => {
                            const sid = String(s.id);
                            const isAct = sid === String(ctx.seasonId);
                            const sTheme = svc ? svc.getSeasonTheme(s) : { statusPill: '' };
                            return `
                                <button type="button"
                                        class="mt-sm-pill ${isAct ? 'active' : ''}"
                                        onclick="window.TeamController && window.TeamController.switchSeason('${sid}')">
                                    <span>${this._escHtml(s.shortLabel || sid)}</span>
                                    <span class="mt-sm-tag">${this._escHtml(sTheme.statusPill)}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        renderMyTeamOnboarding(allTeams, rawName) {
            const ctx = this.getSelectedSeasonContext();
            this.container.innerHTML = `
                <div class="mt-hub animate-fade-in">
                    ${this.renderMyTeamSeasonMiniBar()}
                    <div class="mt-onboard-card">
                        <div style="width:72px;height:72px;margin:0 auto 14px;background:linear-gradient(135deg,#f7fee7,#ecfccb);border:2.5px solid #84cc16;border-radius:22px;display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(132,204,22,0.18);">
                            <i class="fas fa-shield-alt" style="font-size:1.9rem;color:#4d7c0f;"></i>
                        </div>
                        <div class="mt-badge-soft lime" style="display:inline-flex;align-items:center;gap:5px;margin-bottom:10px;">
                            <i class="fas fa-star"></i> MI EQUIPO OFICIAL • ${this._escHtml(ctx.yearNum)}
                        </div>
                        <h2 style="color:#0f172a;font-weight:950;font-size:1.6rem;margin:0 0 8px;letter-spacing:-0.4px;">
                            ¡Hola, ${rawName || 'Jugador/a'}! 👋
                        </h2>
                        <p style="color:#475569;font-size:0.86rem;line-height:1.55;max-width:480px;margin:0 auto 20px;font-weight:600;">
                            Vincula tu equipo de liga para acceder en 1 toque a tus <strong>puntos SummaPadel</strong>, tu <strong>convocatoria</strong>, la <strong>clasificación</strong> y tus <strong>tarjetas HD</strong> para compartir.
                        </p>

                        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:18px;padding:16px;text-align:left;margin-bottom:18px;">
                            <label style="display:block;font-size:0.7rem;font-weight:900;color:#0f172a;text-transform:uppercase;margin-bottom:6px;letter-spacing:0.4px;">
                                1. Tu Equipo Principal *
                            </label>
                            <select id="select-my-team-1" class="mt-onboard-select" style="margin-bottom:14px;">
                                ${allTeams.map(t => `<option value="${t.id}">${t.name} (${t.category}${t.division ? ' • ' + t.division : ''})</option>`).join('')}
                            </select>

                            <label style="display:block;font-size:0.7rem;font-weight:900;color:#475569;text-transform:uppercase;margin-bottom:6px;letter-spacing:0.4px;">
                                2. Segundo Equipo (Opcional — ej. Mixta)
                            </label>
                            <select id="select-my-team-2" class="mt-onboard-select">
                                <option value="none">-- Solo juego en 1 equipo --</option>
                                ${allTeams.map(t => `<option value="${t.id}">${t.name} (${t.category}${t.division ? ' • ' + t.division : ''})</option>`).join('')}
                            </select>
                        </div>

                        <button type="button"
                                onclick="window.TeamView.saveAndSetMyTeams(document.getElementById('select-my-team-1').value, document.getElementById('select-my-team-2').value)"
                                style="width:100%;max-width:380px;background:#ccff00;color:#0f172a;border:1.5px solid #84cc16;padding:15px 22px;border-radius:15px;font-family:inherit;font-weight:950;font-size:0.9rem;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:9px;box-shadow:0 8px 20px rgba(132,204,22,0.28);">
                            <i class="fas fa-check-circle"></i> VINCULAR Y ENTRAR A MI EQUIPO
                        </button>
                    </div>
                </div>
            `;
        }

        renderMyTeamDetail(userTeams, activeTeam, rawName) {
            const cleanUserName = (rawName || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            const currentUser = window.Store?.getState('currentUser') || (() => {
                try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch(e) { return {}; }
            })();
            const userPhoto = currentUser.photoURL || currentUser.photo || currentUser.avatar || '';

            const m = this.computeTeamMetrics(activeTeam);
            const seasonYear = window.TeamSeasonService ? window.TeamSeasonService.getSelectedSeasonId() : '2026';

            // Roster ordenado por puntos
            const roster = Array.isArray(activeTeam.roster) ? activeTeam.roster : [];
            const sortedRoster = [...roster].sort((a, b) => (Number(b.pts || 0)) - (Number(a.pts || 0)));
            const totalRosterPts = sortedRoster.reduce((acc, p) => acc + (typeof p === 'string' ? 0 : Number(p.pts || 0)), 0);
            const leaderRosterPts = sortedRoster.length > 0 ? (typeof sortedRoster[0] === 'string' ? 0 : Number(sortedRoster[0].pts || 0)) : 0;

            let userRosterIndex = -1;
            let userRosterData = null;
            if (cleanUserName) {
                userRosterIndex = sortedRoster.findIndex(p => {
                    const pName = (typeof p === 'string' ? p : (p.name || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                    return pName && (pName === cleanUserName || pName.includes(cleanUserName) || cleanUserName.includes(pName));
                });
                if (userRosterIndex !== -1) {
                    userRosterData = sortedRoster[userRosterIndex];
                }
            }

            const userPts = userRosterData ? Number(userRosterData.pts || 0) : 0;
            const hasUserPts = userRosterData !== null;
            const userRankNum = userRosterIndex !== -1 ? (userRosterIndex + 1) : null;
            const userRankText = userRankNum ? `#${userRankNum} del equipo` : 'Plantilla Oficial';
            const userSharePct = (hasUserPts && totalRosterPts > 0) ? Math.round((userPts / totalRosterPts) * 100) : 0;
            const ptsToMvp = hasUserPts ? Math.max(0, leaderRosterPts - userPts) : 0;
            const isMvp = userRankNum === 1 && userPts > 0;

            const capClean = (activeTeam.captain || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            const subClean = (activeTeam.subcaptain || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            const isUserCap = Boolean(cleanUserName && capClean && (capClean.includes(cleanUserName) || cleanUserName.includes(capClean)));
            const isUserSub = Boolean(cleanUserName && subClean && (subClean.includes(cleanUserName) || cleanUserName.includes(subClean)));

            // Próximo partido
            const nextMatch = m.pendingMatch || (activeTeam.schedule || []).find(mt => mt.status !== 'completed' && mt.opponent && !String(mt.opponent).toUpperCase().includes('BYE')) || activeTeam.nextMatch || null;
            const isHome = nextMatch ? (nextMatch.isHome !== false) : true;
            const nextVenue = nextMatch ? this.getMatchVenue(nextMatch) : 'Sede por confirmar';
            const address = nextMatch && (nextMatch.venue || nextMatch.location)
                ? (window.TeamConvocatoriaService?.getClubAddress(nextVenue) || nextVenue)
                : nextVenue;

            // Estado RSVP
            const jNum = nextMatch ? (nextMatch.j || 1) : 1;
            const convoKey = `somospadel_convo_${activeTeam.id}_j${jNum}`;
            let convoData = {};
            try { convoData = JSON.parse(localStorage.getItem(convoKey) || '{}'); } catch(e) {}
            const responsesMap = convoData?.responses || {};
            const playerResponse = responsesMap[rawName] || null;
            const userStatus = playerResponse?.status || null;
            const confirmedNames = Object.keys(responsesMap).filter(k => responsesMap[k]?.status === 'available');
            const confirmedCount = confirmedNames.length;
            const targetCount = 6;

            // Color temático de categoría
            const catLower = (activeTeam.category || '').toLowerCase();
            const catTheme = catLower.includes('fem') ? '#ec4899' : (catLower.includes('mix') ? '#10b981' : '#0284c7');
            const zoneLabel = m.zone === 'top' ? '🏆 Zona Ascenso' : (m.zone === 'low' ? '🔥 Zona Lucha' : '⚡ Zona Media');

            const standings = (Array.isArray(activeTeam.groupStandings) && activeTeam.groupStandings.length > 0)
                ? activeTeam.groupStandings
                : [{ pos: activeTeam.ranking || 1, team: activeTeam.name, pj: m.totalPlayed, pg: m.totalWins, pp: m.totalLosses, pts: activeTeam.points || 0, isCurrent: true }];

            const schedule = Array.isArray(activeTeam.schedule) ? [...activeTeam.schedule].sort((a, b) => (parseInt(a.j, 10) || 0) - (parseInt(b.j, 10) || 0)) : [];
            const filteredSchedule = schedule.filter(item => {
                if (this.myTeamCalFilter === 'completed') return item.status === 'completed';
                if (this.myTeamCalFilter === 'pending') return item.status !== 'completed';
                return true;
            });

            const rosterQ = (this.myTeamRosterQuery || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
            const filteredRoster = sortedRoster.filter(p => {
                if (!rosterQ) return true;
                const pName = (typeof p === 'string' ? p : (p.name || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                return pName.includes(rosterQ);
            });

            // Contenido de la sub-pestaña activa
            let tabBodyHtml = '';
            if (this.myTeamSubTab === 'hoy') {
                tabBodyHtml = `
                    <!-- 📅 PRÓXIMA JORNADA + RSVP -->
                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="fas fa-bolt" style="color:#f97316;"></i> Próxima Jornada</h3>
                                <div class="mt-card-sub">Confirma tu asistencia y organiza al equipo</div>
                            </div>
                            ${nextMatch ? `<span class="mt-badge-soft ${isHome ? 'emerald' : 'sky'}">${isHome ? '🏠 En Casa' : '✈️ Fuera'}</span>` : '<span class="mt-badge-soft amber">Temporada completa</span>'}
                        </div>

                        ${nextMatch ? `
                            <div class="mt-match-banner">
                                <div class="mt-match-top">
                                    <span class="mt-match-j-pill">JORNADA ${jNum}</span>
                                    <a href="https://maps.google.com/?q=${encodeURIComponent(address)}" target="_blank" rel="noopener" class="mt-maps-link">
                                        <i class="fas fa-map-marker-alt"></i> Cómo llegar
                                    </a>
                                </div>
                                <div style="font-size:0.62rem;font-weight:850;color:rgba(255,255,255,0.82);text-transform:uppercase;letter-spacing:0.6px;margin-bottom:2px;">Rival Oficial</div>
                                <div class="mt-match-opp">vs ${nextMatch.opponent || 'Por definir'}</div>
                                <div class="mt-match-chips">
                                    <span class="mt-match-chip"><i class="far fa-calendar-alt" style="color:#ccff00;"></i> ${nextMatch.date || 'Fecha pendiente'}</span>
                                    <span class="mt-match-chip"><i class="far fa-clock" style="color:#bae6fd;"></i> ${nextMatch.time || 'Hora pendiente'}</span>
                                    <span class="mt-match-chip"><i class="fas fa-building" style="color:#fde68a;"></i> ${nextVenue}</span>
                                </div>
                            </div>

                            <!-- RSVP 1-TOQUE -->
                            <div class="mt-rsvp-box">
                                <div class="mt-rsvp-head">
                                    <div>
                                        <div class="mt-rsvp-title">¿Juegas esta jornada?</div>
                                        <div class="mt-rsvp-sub">Tu capitán ve tu estado al instante</div>
                                    </div>
                                    ${userStatus ? `
                                        <span class="mt-badge-soft ${userStatus === 'available' ? 'emerald' : 'amber'}" style="${userStatus === 'unavailable' ? 'background:#fee2e2;color:#b91c1c;border-color:#fca5a5;' : ''}">
                                            <i class="fas ${userStatus === 'available' ? 'fa-check-circle' : 'fa-times-circle'}"></i>
                                            ${userStatus === 'available' ? 'Confirmado' : 'No disponible'}
                                        </span>
                                    ` : ''}
                                </div>
                                <div class="mt-rsvp-btns">
                                    <button type="button" onclick="window.TeamView.quickRsvpMyTeam('${activeTeam.id}', '${jNum}', 'available')"
                                            class="mt-rsvp-btn yes ${userStatus === 'available' ? 'selected' : ''}">
                                        <i class="fas fa-check"></i> VOY A JUGAR
                                    </button>
                                    <button type="button" onclick="window.TeamView.quickRsvpMyTeam('${activeTeam.id}', '${jNum}', 'unavailable')"
                                            class="mt-rsvp-btn no ${userStatus === 'unavailable' ? 'selected' : ''}">
                                        <i class="fas fa-times"></i> NO PUEDO
                                    </button>
                                </div>
                            </div>

                            <!-- PROGRESO CONVOCATORIA -->
                            <div class="mt-progress-wrap">
                                <div class="mt-progress-top">
                                    <span>Convocatoria del equipo</span>
                                    <span style="color:${confirmedCount >= targetCount ? '#059669' : '#0284c7'};">${confirmedCount} / ${targetCount} confirmados</span>
                                </div>
                                <div class="mt-progress-track">
                                    <div class="mt-progress-fill" style="width:${Math.min(100, Math.round((confirmedCount / targetCount) * 100))}%;"></div>
                                </div>
                                ${confirmedNames.length > 0 ? `
                                    <div class="mt-confirmed-chips">
                                        ${confirmedNames.map(n => `<span class="mt-confirmed-chip"><i class="fas fa-check"></i> ${n.split(' ')[0]}</span>`).join('')}
                                    </div>
                                ` : ''}
                            </div>

                            <div class="mt-action-grid">
                                <button type="button" onclick="window.TeamView.shareMyTeamConvocatoria('${activeTeam.id}', '${jNum}')" class="mt-btn-wa">
                                    <i class="fab fa-whatsapp" style="font-size:1rem;"></i> WhatsApp Equipo
                                </button>
                                <button type="button" onclick="window.TeamView.openShareCardModal('match', '${activeTeam.id}')" class="mt-btn-poster">
                                    <i class="fas fa-image"></i> Cartel HD Partido
                                </button>
                            </div>
                        ` : `
                            <div style="text-align:center;padding:22px 12px;background:#f8fafc;border-radius:16px;border:1px dashed #cbd5e1;">
                                <i class="fas fa-flag-checkered" style="font-size:1.8rem;color:#94a3b8;margin-bottom:8px;"></i>
                                <div style="font-weight:900;color:#0f172a;font-size:0.9rem;">No hay jornadas pendientes</div>
                                <div style="font-size:0.75rem;color:#64748b;margin-top:3px;">Revisa la clasificación, tu plantilla o comparte tu ficha de temporada.</div>
                            </div>
                        `}
                    </div>

                    <!-- ⚡ PULSO DEL EQUIPO -->
                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="fas fa-fire-alt" style="color:#ef4444;"></i> Pulso del Equipo</h3>
                                <div class="mt-card-sub">Rendimiento real en ${m.totalPlayed} jornadas disputadas</div>
                            </div>
                            <button type="button" onclick="window.TeamView.setMyTeamSubTab('datos')" style="background:none;border:none;color:#0284c7;font-family:inherit;font-size:0.74rem;font-weight:900;cursor:pointer;">
                                Ver todo →
                            </button>
                        </div>

                        <div class="mt-pulse-grid">
                            <div class="mt-pulse-box">
                                <div class="mt-pulse-lbl">🏠 En Casa</div>
                                <div class="mt-pulse-val">${m.homeWinRate}% <span style="font-size:0.7rem;color:#64748b;font-weight:800;">(${m.homeWins}/${m.homePlayed})</span></div>
                                <div class="mt-pulse-bar"><div class="mt-pulse-fill" style="width:${m.homeWinRate}%;background:#10b981;"></div></div>
                            </div>
                            <div class="mt-pulse-box">
                                <div class="mt-pulse-lbl">✈️ Fuera</div>
                                <div class="mt-pulse-val">${m.awayWinRate}% <span style="font-size:0.7rem;color:#64748b;font-weight:800;">(${m.awayWins}/${m.awayPlayed})</span></div>
                                <div class="mt-pulse-bar"><div class="mt-pulse-fill" style="width:${m.awayWinRate}%;background:#0284c7;"></div></div>
                            </div>
                        </div>

                        <div style="margin-top:12px;padding:11px 13px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                            <div style="font-size:0.76rem;font-weight:800;color:#334155;">
                                ${m.rank === 1
                                    ? `👑 <strong>¡Líderes de grupo!</strong> +${Math.abs(m.diffToLeader)} pts sobre el 2º`
                                    : `🎯 <strong>Objetivo Líder:</strong> a ${Math.abs(m.diffToLeader)} pts del 1º (${m.leaderPts} pts)`}
                            </div>
                            <span class="mt-badge-soft sky">${m.remainingMatches} jornadas rest.</span>
                        </div>
                    </div>
                `;
            } else if (this.myTeamSubTab === 'clasif') {
                tabBodyHtml = `
                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="fas fa-trophy" style="color:#f59e0b;"></i> Clasificación del Grupo</h3>
                                <div class="mt-card-sub">${activeTeam.group || 'Liga Oficial SummaPadel'}</div>
                            </div>
                            <button type="button" onclick="window.TeamView.shareMyTeamStandings('${activeTeam.id}')"
                                    style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;padding:6px 11px;border-radius:10px;font-family:inherit;font-size:0.7rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
                                <i class="fab fa-whatsapp"></i> Compartir
                            </button>
                        </div>

                        <div class="mt-table-wrap">
                            <table class="mt-table">
                                <thead>
                                    <tr>
                                        <th style="width:34px;">#</th>
                                        <th>Equipo</th>
                                        <th style="text-align:center;">PJ</th>
                                        <th style="text-align:center;">PG</th>
                                        <th style="text-align:center;">PP</th>
                                        <th style="text-align:right;">PTS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${standings.map((row, idx) => {
                                        const pos = row.pos || (idx + 1);
                                        const isMyTeamRow = row.isCurrent || (row.team && (row.team.toLowerCase().includes(activeTeam.name.toLowerCase()) || activeTeam.name.toLowerCase().includes(row.team.toLowerCase())));
                                        return `
                                            <tr class="${isMyTeamRow ? 'is-my-team' : ''}">
                                                <td><span class="mt-pos-badge ${pos <= 2 ? 'top' : ''}">${pos}</span></td>
                                                <td>
                                                    ${row.team}
                                                    ${isMyTeamRow ? '<span style="background:#ccff00;color:#0f172a;font-size:0.56rem;padding:2px 6px;border-radius:6px;margin-left:5px;font-weight:950;">TÚ</span>' : ''}
                                                </td>
                                                <td style="text-align:center;">${row.pj !== undefined ? row.pj : '-'}</td>
                                                <td style="text-align:center;color:#059669;">${row.pg !== undefined ? row.pg : '-'}</td>
                                                <td style="text-align:center;color:#dc2626;">${row.pp !== undefined ? row.pp : '-'}</td>
                                                <td style="font-size:0.86rem;">${row.pts !== undefined ? row.pts : '-'}</td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            } else if (this.myTeamSubTab === 'plantilla') {
                const top3 = sortedRoster.slice(0, 3);
                const podiumOrder = top3.length >= 3 ? [
                    { p: top3[1], rank: 2, medal: '🥈', cls: 'p2' },
                    { p: top3[0], rank: 1, medal: '🥇', cls: 'p1' },
                    { p: top3[2], rank: 3, medal: '🥉', cls: 'p3' }
                ] : top3.map((p, i) => ({ p, rank: i + 1, medal: i === 0 ? '🥇' : (i === 1 ? '🥈' : '🥉'), cls: i === 0 ? 'p1' : 'p2' }));

                tabBodyHtml = `
                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="fas fa-users" style="color:#0284c7;"></i> Plantilla Oficial (${sortedRoster.length})</h3>
                                <div class="mt-card-sub">Ranking interno por puntos SummaPadel</div>
                            </div>
                            <button type="button" onclick="window.TeamView.openShareCardModal('team', '${activeTeam.id}')"
                                    style="background:#ecfccb;color:#1a2e05;border:1.5px solid #a3e635;padding:6px 11px;border-radius:10px;font-family:inherit;font-size:0.7rem;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;gap:5px;">
                                <i class="fas fa-share-alt"></i> Story Equipo
                            </button>
                        </div>

                        ${podiumOrder.length > 0 ? `
                            <div class="mt-podium">
                                ${podiumOrder.map(item => {
                                    const nm = typeof item.p === 'string' ? item.p : (item.p.name || 'Jugador');
                                    const pts = typeof item.p === 'string' ? 0 : Number(item.p.pts || 0);
                                    return `
                                        <div class="mt-podium-card ${item.cls}">
                                            <div class="mt-podium-medal">${item.medal}</div>
                                            <div class="mt-podium-name">${nm}</div>
                                            <div class="mt-podium-pts">${pts} <span style="font-size:0.6rem;opacity:0.75;">PTS</span></div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}

                        <div style="position:relative;margin-bottom:12px;">
                            <i class="fas fa-search" style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#94a3b8;font-size:0.8rem;"></i>
                            <input type="text" value="${this.myTeamRosterQuery || ''}"
                                   oninput="window.TeamView.setMyTeamRosterQuery(this.value)"
                                   placeholder="Buscar compañero..."
                                   style="width:100%;padding:10px 12px 10px 34px;border-radius:12px;border:1.5px solid #e2e8f0;background:#f8fafc;color:#0f172a;font-family:inherit;font-size:0.8rem;font-weight:700;outline:none;">
                        </div>

                        <div>
                            ${filteredRoster.map(player => {
                                const pName = typeof player === 'string' ? player : (player.name || 'Jugador');
                                const pts = typeof player === 'string' ? 0 : Number(player.pts || 0);
                                const realIdx = sortedRoster.indexOf(player);
                                const pct = leaderRosterPts > 0 ? Math.max(4, Math.round((pts / leaderRosterPts) * 100)) : 0;
                                const pClean = pName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                                const isMe = Boolean(cleanUserName && (pClean === cleanUserName || pClean.includes(cleanUserName) || cleanUserName.includes(pClean)));
                                const isCap = Boolean(capClean && pClean && (capClean.includes(pClean) || pClean.includes(capClean)));
                                const isSub = Boolean(subClean && pClean && (subClean.includes(pClean) || pClean.includes(subClean)));

                                return `
                                    <div class="mt-roster-row ${isMe ? 'is-me' : ''}">
                                        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                                            <div class="mt-roster-rank ${realIdx < 3 ? 'top' : ''}">#${realIdx + 1}</div>
                                            <div style="min-width:0;flex:1;">
                                                <div style="font-size:0.84rem;font-weight:900;color:#0f172a;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                                    <span>${pName}</span>
                                                    ${isMe ? '<span style="background:#0f172a;color:#ccff00;font-size:0.56rem;padding:2px 6px;border-radius:6px;font-weight:950;">TÚ</span>' : ''}
                                                    ${isCap ? '<span style="font-size:0.62rem;color:#d97706;font-weight:850;"><i class="fas fa-crown"></i> Cap</span>' : ''}
                                                    ${isSub ? '<span style="font-size:0.62rem;color:#0284c7;font-weight:850;"><i class="fas fa-star"></i> Sub</span>' : ''}
                                                </div>
                                                <div class="mt-roster-bar-track">
                                                    <div class="mt-roster-bar-fill" style="width:${pct}%;"></div>
                                                </div>
                                            </div>
                                        </div>
                                        <div style="text-align:right;flex-shrink:0;">
                                            <span style="font-size:0.95rem;font-weight:950;color:#0f172a;">${pts}</span>
                                            <span style="font-size:0.62rem;font-weight:800;color:#64748b;"> PTS</span>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            } else if (this.myTeamSubTab === 'calendario') {
                tabBodyHtml = `
                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="far fa-calendar-alt" style="color:#6366f1;"></i> Calendario (${schedule.length} Jornadas)</h3>
                                <div class="mt-card-sub">Resultados y próximos desplazamientos</div>
                            </div>
                        </div>

                        <div class="mt-cal-filters">
                            <button type="button" class="mt-cal-pill ${this.myTeamCalFilter === 'all' ? 'active' : ''}" onclick="window.TeamView.setMyTeamCalFilter('all')">Todas (${schedule.length})</button>
                            <button type="button" class="mt-cal-pill ${this.myTeamCalFilter === 'pending' ? 'active' : ''}" onclick="window.TeamView.setMyTeamCalFilter('pending')">Pendientes</button>
                            <button type="button" class="mt-cal-pill ${this.myTeamCalFilter === 'completed' ? 'active' : ''}" onclick="window.TeamView.setMyTeamCalFilter('completed')">Jugadas</button>
                        </div>

                        <div>
                            ${filteredSchedule.map(mt => {
                                const isCompleted = mt.status === 'completed';
                                const hasResult = isCompleted && mt.score && mt.score !== 'Pendiente';
                                const res = this.getMatchResult(mt);
                                const venueTxt = this.getMatchVenue(mt);
                                return `
                                    <div class="mt-cal-row">
                                        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
                                            <div class="mt-cal-j">J${mt.j}</div>
                                            <div style="min-width:0;">
                                                <div style="font-size:0.82rem;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                                                    ${mt.isHome !== false ? '🏠' : '✈️'} vs ${mt.opponent}
                                                </div>
                                                <div style="font-size:0.68rem;color:#64748b;font-weight:700;">
                                                    ${mt.date || 'TBD'} • ${mt.time || ''} • ${venueTxt}
                                                </div>
                                            </div>
                                        </div>
                                        <div style="flex-shrink:0;">
                                            ${hasResult ? `
                                                <span class="mt-cal-score ${res.isWin ? 'win' : 'loss'}">${mt.score} ${res.isWin ? 'V' : 'D'}</span>
                                            ` : `
                                                <span class="mt-cal-score pending">${mt.score || 'Pendiente'}</span>
                                            `}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            } else {
                // Tab 'datos'
                tabBodyHtml = `
                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="fas fa-chart-bar" style="color:#0284c7;"></i> Desglose de Resultados</h3>
                                <div class="mt-card-sub">Contundencia de victorias y derrotas</div>
                            </div>
                            <span class="mt-badge-soft lime">${m.avgPts} pts/jornada</span>
                        </div>

                        <div class="mt-breakdown-grid">
                            <div class="mt-bd-box">
                                <div class="mt-bd-val" style="color:#059669;">${m.breakdown.w30}</div>
                                <div class="mt-bd-lbl">3-0 (Pleno)</div>
                            </div>
                            <div class="mt-bd-box">
                                <div class="mt-bd-val" style="color:#10b981;">${m.breakdown.w21}</div>
                                <div class="mt-bd-lbl">2-1 (Vic.)</div>
                            </div>
                            <div class="mt-bd-box">
                                <div class="mt-bd-val" style="color:#f59e0b;">${m.breakdown.l12}</div>
                                <div class="mt-bd-lbl">1-2 (Ajust.)</div>
                            </div>
                            <div class="mt-bd-box">
                                <div class="mt-bd-val" style="color:#dc2626;">${m.breakdown.l03}</div>
                                <div class="mt-bd-lbl">0-3 (Der.)</div>
                            </div>
                        </div>

                        <div class="mt-pulse-grid">
                            <div class="mt-pulse-box">
                                <div class="mt-pulse-lbl">🏠 Balance Casa</div>
                                <div class="mt-pulse-val">${m.homeWinRate}%</div>
                                <div style="font-size:0.68rem;color:#64748b;font-weight:700;">${m.homeWins} victorias de ${m.homePlayed}</div>
                            </div>
                            <div class="mt-pulse-box">
                                <div class="mt-pulse-lbl">✈️ Balance Fuera</div>
                                <div class="mt-pulse-val">${m.awayWinRate}%</div>
                                <div style="font-size:0.68rem;color:#64748b;font-weight:700;">${m.awayWins} victorias de ${m.awayPlayed}</div>
                            </div>
                        </div>
                    </div>

                    <div class="mt-card">
                        <div class="mt-card-head">
                            <div>
                                <h3 class="mt-card-title"><i class="fas fa-toolbox" style="color:#f59e0b;"></i> Herramientas Pro del Equipo</h3>
                                <div class="mt-card-sub">Accede a pizarra, estadísticas y tarjetas HD</div>
                            </div>
                        </div>
                        <div class="mt-tools-grid">
                            <button type="button" class="mt-tool-btn" onclick="window.TeamController?.showTeamDetail('${activeTeam.id}', 'tactica')">
                                <span class="mt-tool-icon" style="background:#ecfdf5;color:#059669;"><i class="fas fa-clipboard-list"></i></span>
                                Pizarra Táctica
                            </button>
                            <button type="button" class="mt-tool-btn" onclick="window.TeamController?.showTeamDetail('${activeTeam.id}', 'liderazgo')">
                                <span class="mt-tool-icon" style="background:#fef3c7;color:#d97706;"><i class="fas fa-chart-line"></i></span>
                                Estadísticas Pro
                            </button>
                            <button type="button" class="mt-tool-btn" onclick="window.TeamView.openShareCardModal('player', '${activeTeam.id}')">
                                <span class="mt-tool-icon" style="background:#e0f2fe;color:#0284c7;"><i class="fas fa-id-card"></i></span>
                                Mi Story HD
                            </button>
                            <button type="button" class="mt-tool-btn" onclick="window.TeamView.openNextMatchesSummaryModal()">
                                <span class="mt-tool-icon" style="background:#f3e8ff;color:#7c3aed;"><i class="fas fa-photo-video"></i></span>
                                Cartelera Club
                            </button>
                            <button type="button" class="mt-tool-btn" style="grid-column:span 2;flex-direction:row;padding:12px;" onclick="window.TeamPdfReportService && window.TeamPdfReportService.openTeamReport('${activeTeam.id}')">
                                <span class="mt-tool-icon" style="background:#fef2f2;color:#dc2626;"><i class="fas fa-file-pdf"></i></span>
                                <span>Imprimir / Exportar Informe PDF Completo (A4)</span>
                            </button>
                        </div>
                    </div>
                `;
            }

            this.container.innerHTML = `
                <div class="mt-hub animate-fade-in">

                    ${this.renderMyTeamSeasonMiniBar()}

                    <!-- 🛡️ BARRA SUPERIOR: SELECTOR DE EQUIPOS + CONFIGURAR -->
                    <div class="mt-topbar">
                        ${userTeams.length > 1 ? `
                            <div class="mt-team-switcher">
                                ${userTeams.map((t, idx) => {
                                    const isActive = idx === this.activeMyTeamIndex;
                                    return `
                                        <button type="button" onclick="window.TeamView.switchMyTeamActive(${idx})"
                                                class="mt-team-pill ${isActive ? 'active' : ''}">
                                            <span class="mt-pill-dot"></span>
                                            <span style="overflow:hidden;text-overflow:ellipsis;">${this.getShortTeamName(t.name)} (${t.category})</span>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        ` : `
                            <div class="mt-single-badge">
                                <span style="width:7px;height:7px;border-radius:50%;background:#10b981;"></span>
                                Tu Equipo Oficial
                            </div>
                        `}

                        <button type="button" onclick="window.TeamView.openChangeMyTeamsModal()" class="mt-config-btn">
                            <i class="fas fa-sliders-h"></i> Mis Equipos
                        </button>
                    </div>

                    <!-- 🏆 HERO CARD BROADCAST PRO DEL EQUIPO -->
                    <div class="mt-hero">
                        <div class="mt-hero-accent" style="background:linear-gradient(90deg, ${catTheme}, #ccff00, #38bdf8);"></div>
                        <div class="mt-hero-glow"></div>

                        <div class="mt-hero-top">
                            <div style="min-width:0;flex:1;">
                                <div class="mt-hero-badges">
                                    <span class="mt-cat-pill">${activeTeam.category} • ${activeTeam.division || 'Oficial'}</span>
                                    <span class="mt-zone-pill ${m.zone}">${zoneLabel}</span>
                                </div>
                                <h1 class="mt-hero-name">${activeTeam.name}</h1>
                                <div class="mt-hero-meta">
                                    <span><i class="fas fa-layer-group" style="color:#ccff00;"></i> <strong>${activeTeam.group || 'SummaPadel'}</strong></span>
                                    <span>•</span>
                                    <span><i class="fas fa-crown" style="color:#fde047;"></i> Cap: <strong>${activeTeam.captain || 'Por definir'}</strong></span>
                                </div>
                            </div>
                            <div class="mt-hero-logo-col">
                                <img src="${activeTeam.logo || 'img/logo_somospadel.png'}"
                                     alt="${activeTeam.name}"
                                     class="mt-hero-logo"
                                     onerror="this.onerror=null;this.src='img/official_ball_logo.png';">
                                <button type="button" onclick="window.TeamView.openShareCardModal('team', '${activeTeam.id}')" class="mt-hero-share-btn">
                                    <i class="fas fa-share-alt"></i> Story HD
                                </button>
                            </div>
                        </div>

                        <div class="mt-kpi-grid">
                            <div class="mt-kpi-box">
                                <div class="mt-kpi-lbl">Posición</div>
                                <div class="mt-kpi-val lime">${m.rank ? `${m.rank}º` : '-'}</div>
                                <div class="mt-kpi-sub">de ${m.totalGroupTeams}</div>
                            </div>
                            <div class="mt-kpi-box">
                                <div class="mt-kpi-lbl">Puntos</div>
                                <div class="mt-kpi-val">${activeTeam.points || 0}</div>
                                <div class="mt-kpi-sub">${m.avgPts}/jorn.</div>
                            </div>
                            <div class="mt-kpi-box">
                                <div class="mt-kpi-lbl">Victorias</div>
                                <div class="mt-kpi-val sky">${m.totalWins}<span style="font-size:0.72rem;color:#94a3b8;">/${m.totalPlayed}</span></div>
                                <div class="mt-kpi-sub">${m.winRate}% win</div>
                            </div>
                            <div class="mt-kpi-box">
                                <div class="mt-kpi-lbl">Dif. Sets</div>
                                <div class="mt-kpi-val violet">${(activeTeam.stats?.df >= 0 ? '+' : '') + (activeTeam.stats?.df || 0)}</div>
                                <div class="mt-kpi-sub">balance</div>
                            </div>
                        </div>

                        <div class="mt-hero-streak-bar">
                            <span>Últimos partidos</span>
                            <div class="mt-streak-pills">
                                ${m.streak.length > 0
                                    ? m.streak.map(r => `<span class="mt-streak-dot ${r === 'W' ? 'w' : 'l'}">${r === 'W' ? 'V' : 'D'}</span>`).join('')
                                    : '<span class="mt-streak-dot empty">-</span>'}
                            </div>
                        </div>
                    </div>

                    <!-- 🪪 PASAPORTE DEL JUGADOR (ALTO CONTRASTE + GANCHO COMPETITIVO) -->
                    <div class="mt-passport">
                        <div class="mt-passport-stripe" style="background:${catTheme};"></div>
                        <div class="mt-passport-top">
                            <div class="mt-passport-user">
                                <div class="mt-avatar">
                                    ${userPhoto
                                        ? `<img src="${userPhoto}" alt="${rawName || 'Jugador'}" onerror="this.remove();">`
                                        : (rawName || 'J').charAt(0).toUpperCase()}
                                </div>
                                <div style="min-width:0;flex:1;">
                                    <div class="mt-passport-kicker">
                                        <span>Tu Perfil en el Equipo</span>
                                        ${isUserCap ? '<span style="color:#d97706;">• 👑 Capitán</span>' : (isUserSub ? '<span style="color:#0284c7;">• ⭐ Subcapitán</span>' : '')}
                                    </div>
                                    <div class="mt-passport-name">${rawName || 'Jugador SomosPádel'}</div>
                                    <div class="mt-passport-sub">${userRankText} • Plantilla Oficial ${seasonYear}</div>
                                </div>
                            </div>
                            <div class="mt-pts-pill">
                                <div class="mt-pts-pill-lbl">SummaPadel</div>
                                <div class="mt-pts-pill-val">${hasUserPts ? userPts : '--'} <span>PTS</span></div>
                            </div>
                        </div>

                        <div class="mt-passport-footer">
                            ${isMvp ? `
                                <span class="mt-challenge-chip mvp"><i class="fas fa-crown"></i> ¡Eres el #1 MVP del equipo! (${userSharePct}% pts)</span>
                            ` : (hasUserPts ? `
                                <span class="mt-challenge-chip"><i class="fas fa-fire"></i> A ${ptsToMvp} pts del #1 del equipo • ${userSharePct}% aporte</span>
                            ` : `
                                <span class="mt-challenge-chip"><i class="fas fa-shield-alt"></i> Miembro oficial del club</span>
                            `)}
                            <button type="button" onclick="window.TeamView.openShareCardModal('player', '${activeTeam.id}')" class="mt-passport-share-btn">
                                <i class="fas fa-share-nodes"></i> Compartir Mi Ficha
                            </button>
                        </div>
                    </div>

                    <!-- 🧭 SUB-PESTAÑAS RÁPIDAS STICKY -->
                    <div class="mt-subtabs" role="tablist">
                        <button type="button" class="mt-subtab-btn ${this.myTeamSubTab === 'hoy' ? 'active' : ''}" onclick="window.TeamView.setMyTeamSubTab('hoy')">
                            <i class="fas fa-bolt"></i> Hoy
                        </button>
                        <button type="button" class="mt-subtab-btn ${this.myTeamSubTab === 'clasif' ? 'active' : ''}" onclick="window.TeamView.setMyTeamSubTab('clasif')">
                            <i class="fas fa-trophy"></i> Clasif.
                        </button>
                        <button type="button" class="mt-subtab-btn ${this.myTeamSubTab === 'plantilla' ? 'active' : ''}" onclick="window.TeamView.setMyTeamSubTab('plantilla')">
                            <i class="fas fa-users"></i> Plantilla
                        </button>
                        <button type="button" class="mt-subtab-btn ${this.myTeamSubTab === 'calendario' ? 'active' : ''}" onclick="window.TeamView.setMyTeamSubTab('calendario')">
                            <i class="far fa-calendar-alt"></i> Jornadas
                        </button>
                        <button type="button" class="mt-subtab-btn ${this.myTeamSubTab === 'datos' ? 'active' : ''}" onclick="window.TeamView.setMyTeamSubTab('datos')">
                            <i class="fas fa-chart-pie"></i> Datos Pro
                        </button>
                    </div>

                    <!-- CONTENIDO DE LA SUB-PESTAÑA -->
                    ${tabBodyHtml}

                </div>
            `;
        }

        setMyTeamSubTab(tab) {
            this.myTeamSubTab = tab;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(15);
            this.renderMyTeam(this.lastTeams);
        }

        setMyTeamCalFilter(filter) {
            this.myTeamCalFilter = filter;
            this.renderMyTeam(this.lastTeams);
        }

        setMyTeamRosterQuery(val) {
            this.myTeamRosterQuery = val || '';
            this.renderMyTeam(this.lastTeams);
            const inp = this.container?.querySelector('.mt-card input[type="text"]');
            if (inp) {
                inp.focus();
                inp.setSelectionRange(inp.value.length, inp.value.length);
            }
        }

        shareMyTeamStandings(teamId) {
            const team = (this.lastTeams || []).find(t => t.id === teamId);
            if (!team) return;
            const standings = Array.isArray(team.groupStandings) ? team.groupStandings : [];
            const lines = standings.slice(0, 10).map((r, i) => {
                const pos = r.pos || (i + 1);
                const isMine = r.team && r.team.toLowerCase().includes(team.name.toLowerCase());
                return `${pos}º ${isMine ? '🔥 *' + r.team + '*' : r.team} — *${r.pts ?? '-'} pts* (${r.pg ?? 0}V/${r.pp ?? 0}D)`;
            }).join('\n');
            const text = `🏆 *CLASIFICACIÓN OFICIAL • SOMOS PÁDEL BCN*\n` +
                         `🛡️ *${team.name}* (${team.group || team.category})\n\n` +
                         (lines || `Posición actual: ${team.ranking || '-'}º • ${team.points || 0} pts`) +
                         `\n\n📲 Sigue toda la liga en SomosPádel App`;
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        }

        switchMyTeamActive(index) {
            this.activeMyTeamIndex = index;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(20);
            this.renderMyTeam(this.lastTeams);
        }

        saveAndSetMyTeams(primaryId, secondaryId) {
            const ctx = this.getSelectedSeasonContext();
            const selected = [primaryId];
            if (secondaryId && secondaryId !== 'none' && secondaryId !== primaryId) {
                selected.push(secondaryId);
            }
            localStorage.setItem(`myTeams_somospadel_s${ctx.seasonId}`, JSON.stringify(selected));
            localStorage.setItem('myTeams_somospadel', JSON.stringify(selected));
            if (primaryId) {
                localStorage.setItem(`favTeam_somospadel_s${ctx.seasonId}`, primaryId);
                localStorage.setItem('favTeam_somospadel', primaryId);
            }
            this.activeMyTeamIndex = 0;
            if (window.PlayerView?.haptic) window.PlayerView.haptic(25);
            if (window.PremiumModal && typeof window.PremiumModal.toast === 'function') {
                window.PremiumModal.toast('✅ Equipo vinculado correctamente', 'success');
            }
            this.renderMyTeam(this.lastTeams);
        }

        openChangeMyTeamsModal() {
            const allTeams = this.lastTeams && this.lastTeams.length > 0 ? this.lastTeams : (window.ClubTeamsData || []);
            const ctx = this.getSelectedSeasonContext();

            let savedTeamIds = [];
            try {
                const raw = localStorage.getItem(`myTeams_somospadel_s${ctx.seasonId}`) || localStorage.getItem('myTeams_somospadel');
                if (raw) savedTeamIds = JSON.parse(raw);
            } catch(e) {}
            const currentFav = savedTeamIds[0] || this.getFavoriteTeamId(ctx.seasonId) || (allTeams[0] ? allTeams[0].id : '');
            const currentSec = savedTeamIds[1] || 'none';

            const modalHtml = `
                <div style="text-align: left; padding: 6px;">
                    <p style="font-size: 0.85rem; color: #475569; margin-bottom: 16px; line-height: 1.5;">
                        Selecciona tu equipo principal y, si compites en una segunda categoría (ej. Mixta), selecciona también tu segundo equipo:
                    </p>
                    <label style="display: block; font-size: 0.72rem; font-weight: 800; color: #0f172a; margin-bottom: 6px; text-transform: uppercase;">
                        1. Equipo Principal
                    </label>
                    <select id="modal-edit-team-1" style="width: 100%; padding: 10px; border-radius: 12px; border: 1.5px solid #cbd5e1; font-weight: 700; margin-bottom: 14px; font-size: 0.82rem;">
                        ${allTeams.map(t => `<option value="${t.id}" ${t.id === currentFav ? 'selected' : ''}>${t.name} (${t.category})</option>`).join('')}
                    </select>

                    <label style="display: block; font-size: 0.72rem; font-weight: 800; color: #0f172a; margin-bottom: 6px; text-transform: uppercase;">
                        2. Segundo Equipo (Opcional)
                    </label>
                    <select id="modal-edit-team-2" style="width: 100%; padding: 10px; border-radius: 12px; border: 1.5px solid #cbd5e1; font-weight: 700; margin-bottom: 18px; font-size: 0.82rem;">
                        <option value="none" ${currentSec === 'none' ? 'selected' : ''}>-- Solo 1 equipo --</option>
                        ${allTeams.map(t => `<option value="${t.id}" ${t.id === currentSec ? 'selected' : ''}>${t.name} (${t.category})</option>`).join('')}
                    </select>
                </div>
            `;

            window.PremiumModal.confirm({
                title: '⚙️ CONFIGURAR MI EQUIPO',
                message: modalHtml,
                confirmText: 'GUARDAR CAMBIOS',
                cancelText: 'CANCELAR',
                onConfirm: () => {
                    const t1 = document.getElementById('modal-edit-team-1')?.value;
                    const t2 = document.getElementById('modal-edit-team-2')?.value;
                    if (t1) {
                        this.saveAndSetMyTeams(t1, t2);
                    }
                }
            });
        }

        async quickRsvpMyTeam(teamId, jNum, status) {
            const currentUser = window.Store?.getState('currentUser') || (() => {
                try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch(e) { return {}; }
            })();
            const playerName = (currentUser.name || currentUser.displayName || currentUser.fullName || 'Jugador').trim();

            if (window.PlayerView?.haptic) window.PlayerView.haptic(30);

            try {
                if (window.TeamConvocatoriaService && typeof window.TeamConvocatoriaService.submitPlayerResponse === 'function') {
                    await window.TeamConvocatoriaService.submitPlayerResponse(teamId, jNum, playerName, status, '');
                } else {
                    const key = `somospadel_convo_${teamId}_j${jNum}`;
                    let data = {};
                    try { data = JSON.parse(localStorage.getItem(key) || '{}'); } catch(e){}
                    data.responses = data.responses || {};
                    data.responses[playerName] = { status: status, updatedAt: new Date().toISOString() };
                    localStorage.setItem(key, JSON.stringify(data));
                }

                if (window.PremiumModal && typeof window.PremiumModal.toast === 'function') {
                    const msg = status === 'available' ? '✅ ¡Confirmado! Asistirás a la jornada' : '❌ Has indicado que no puedes jugar';
                    window.PremiumModal.toast(msg, status === 'available' ? 'success' : 'info');
                }

                this.renderMyTeam(this.lastTeams);
            } catch (err) {
                console.error("Error al registrar disponibilidad:", err);
                alert("Error al guardar: " + err.message);
            }
        }

        shareMyTeamConvocatoria(teamId, jNum) {
            const team = (this.lastTeams || []).find(t => t.id === teamId);
            if (!team) return;

            const match = (team.schedule || []).find(m => String(m.j) === String(jNum)) || {};
            const key = `somospadel_convo_${teamId}_j${jNum}`;
            let convoData = {};
            try { convoData = JSON.parse(localStorage.getItem(key) || '{}'); } catch(e){}
            const responses = convoData.responses || {};
            const confirmed = Object.keys(responses).filter(k => responses[k]?.status === 'available');

            const text = `🎾 *SOMOS PÁDEL BARCELONA • CONVOCATORIA OFICIAL* 🎾\n\n` +
                         `🛡️ *${team.name}*\n` +
                         `📅 *Jornada ${jNum}:* vs ${match.opponent || 'Rival'}\n` +
                         `🗓️ *Fecha:* ${match.date || 'Por definir'} - ${match.time || 'Hora'}\n` +
                         `📍 *Sede:* ${match.venue || 'Club'}\n\n` +
                         `👥 *Jugadores Confirmados (${confirmed.length}/6):*\n` +
                         (confirmed.length > 0 ? confirmed.map(n => `✅ ${n}`).join('\n') : '⏳ Esperando confirmaciones...') +
                         `\n\n📲 *Confirma tu asistencia en la app oficial de SomosPadel*`;

            const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        }

        // ==================================================
        // 🎨 MOTOR DE TARJETAS HD COMPARTIBLES (STORIES / WHATSAPP)
        // ==================================================

        openShareCardModal(mode = 'team', teamId = null) {
            const allTeams = (this.lastTeams && this.lastTeams.length > 0) ? this.lastTeams : (window.ClubTeamsData || []);
            const team = allTeams.find(t => t.id === teamId) || allTeams[0];
            if (!team) return;

            this._shareCardState = { mode, teamId: team.id, dataUrl: null, blob: null, filename: `SomosPadel_${mode}.png`, shareText: '' };

            const existing = document.getElementById('mt-share-overlay');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'mt-share-overlay';
            overlay.className = 'mt-share-overlay';
            overlay.onclick = (e) => { if (e.target === overlay) this.closeShareCardModal(); };

            const modeTitles = {
                player: '🪪 Mi Ficha Oficial HD',
                team: '🛡️ Story Oficial del Equipo',
                match: '⚡ Cartel Próximo Partido HD'
            };

            overlay.innerHTML = `
                <div class="mt-share-modal animate-fade-in">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                        <div>
                            <div style="font-size:0.98rem;font-weight:950;color:#0f172a;">${modeTitles[mode] || 'Compartir Tarjeta HD'}</div>
                            <div style="font-size:0.7rem;color:#64748b;font-weight:700;">Formato 4:5 HD listo para WhatsApp e Instagram</div>
                        </div>
                        <button type="button" onclick="window.TeamView.closeShareCardModal()"
                                style="width:32px;height:32px;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;cursor:pointer;font-size:0.9rem;">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <div style="display:flex;gap:6px;margin-bottom:12px;">
                        <button type="button" onclick="window.TeamView.openShareCardModal('player', '${team.id}')"
                                class="mt-cal-pill ${mode === 'player' ? 'active' : ''}" style="flex:1;">Mi Ficha</button>
                        <button type="button" onclick="window.TeamView.openShareCardModal('team', '${team.id}')"
                                class="mt-cal-pill ${mode === 'team' ? 'active' : ''}" style="flex:1;">Equipo</button>
                        <button type="button" onclick="window.TeamView.openShareCardModal('match', '${team.id}')"
                                class="mt-cal-pill ${mode === 'match' ? 'active' : ''}" style="flex:1;">Partido</button>
                    </div>

                    <img id="mt-share-preview-img" class="mt-share-preview" alt="Vista previa HD">

                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <button type="button" onclick="window.TeamView.shareCurrentCardNative()" class="mt-btn-wa">
                            <i class="fas fa-share-nodes"></i> Compartir
                        </button>
                        <button type="button" onclick="window.TeamView.downloadCurrentShareCard()" class="mt-btn-poster">
                            <i class="fas fa-download"></i> Guardar HD
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            this._buildShareCardCanvas(mode, team);
        }

        closeShareCardModal() {
            const el = document.getElementById('mt-share-overlay');
            if (el) el.remove();
        }

        async _buildShareCardCanvas(mode, team) {
            const W = 1080;
            const H = 1350;
            const canvas = document.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            const ctx = canvas.getContext('2d');

            const m = this.computeTeamMetrics(team);
            const currentUser = window.Store?.getState('currentUser') || (() => {
                try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch(e) { return {}; }
            })();
            const rawName = (currentUser.name || currentUser.displayName || currentUser.fullName || 'Jugador SomosPádel').trim();
            const cleanUserName = rawName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

            const roster = Array.isArray(team.roster) ? team.roster : [];
            const sortedRoster = [...roster].sort((a, b) => Number(b.pts || 0) - Number(a.pts || 0));
            const userIdx = sortedRoster.findIndex(p => {
                const pn = (typeof p === 'string' ? p : (p.name || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
                return pn && cleanUserName && (pn === cleanUserName || pn.includes(cleanUserName) || cleanUserName.includes(pn));
            });
            const userPts = userIdx !== -1 ? Number(sortedRoster[userIdx].pts || 0) : 0;
            const userRank = userIdx !== -1 ? `#${userIdx + 1}` : 'OFICIAL';

            const catLower = (team.category || '').toLowerCase();
            const accent = catLower.includes('fem') ? '#ec4899' : (catLower.includes('mix') ? '#10b981' : '#38bdf8');
            const lime = '#ccff00';

            const roundRect = (x, y, w, h, r) => {
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.arcTo(x + w, y, x + w, y + h, r);
                ctx.arcTo(x + w, y + h, x, y + h, r);
                ctx.arcTo(x, y + h, x, y, r);
                ctx.arcTo(x, y, x + w, y, r);
                ctx.closePath();
            };

            // Fondo Obsidian Broadcast Pro
            const bgGrad = ctx.createLinearGradient(0, 0, W, H);
            bgGrad.addColorStop(0, '#070d1f');
            bgGrad.addColorStop(0.55, '#0f172a');
            bgGrad.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, W, H);

            // Halos de luz sutiles
            const glow1 = ctx.createRadialGradient(W * 0.85, H * 0.14, 10, W * 0.85, H * 0.14, 420);
            glow1.addColorStop(0, 'rgba(204, 255, 0, 0.24)');
            glow1.addColorStop(1, 'rgba(204, 255, 0, 0)');
            ctx.fillStyle = glow1;
            ctx.fillRect(0, 0, W, H);

            const glow2 = ctx.createRadialGradient(W * 0.12, H * 0.85, 10, W * 0.12, H * 0.85, 420);
            glow2.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
            glow2.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = glow2;
            ctx.fillRect(0, 0, W, H);

            // Barra superior de acento
            const barGrad = ctx.createLinearGradient(0, 0, W, 0);
            barGrad.addColorStop(0, accent);
            barGrad.addColorStop(0.5, lime);
            barGrad.addColorStop(1, '#38bdf8');
            ctx.fillStyle = barGrad;
            ctx.fillRect(0, 0, W, 14);

            // Cabecera de marca
            ctx.fillStyle = lime;
            ctx.font = '900 30px Outfit, Arial, sans-serif';
            ctx.fillText('SOMOSPÁDEL BARCELONA', 72, 95);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 24px Outfit, Arial, sans-serif';
            const seasonId = window.TeamSeasonService ? window.TeamSeasonService.getSelectedSeasonId() : '2026';
            ctx.fillText(`LLIGA OFICIAL • TEMPORADA ${seasonId}`, 72, 134);

            // Badge categoría derecha
            roundRect(W - 340, 62, 268, 56, 28);
            ctx.fillStyle = 'rgba(204,255,0,0.14)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(204,255,0,0.45)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = lime;
            ctx.font = '900 22px Outfit, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText((team.category || 'OFICIAL').toUpperCase(), W - 206, 98);
            ctx.textAlign = 'left';

            if (mode === 'player') {
                // TARJETA PERSONAL DEL JUGADOR
                ctx.fillStyle = accent;
                ctx.font = '900 26px Outfit, Arial, sans-serif';
                ctx.fillText('PASAPORTE OFICIAL DE JUGADOR', 72, 240);

                ctx.fillStyle = '#ffffff';
                ctx.font = '900 72px Outfit, Arial, sans-serif';
                ctx.fillText(rawName.slice(0, 22), 72, 326);

                ctx.fillStyle = '#cbd5e1';
                ctx.font = '800 34px Outfit, Arial, sans-serif';
                ctx.fillText(`${team.name} • ${team.group || team.division || ''}`, 72, 382);

                // Tarjeta grande de Puntos SummaPadel
                roundRect(72, 440, W - 144, 290, 36);
                ctx.fillStyle = 'rgba(255,255,255,0.06)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(204,255,0,0.45)';
                ctx.lineWidth = 3;
                ctx.stroke();

                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 26px Outfit, Arial, sans-serif';
                ctx.fillText('PUNTOS OFICIALES SUMMAPADEL', 120, 510);

                ctx.fillStyle = lime;
                ctx.font = '900 138px Outfit, Arial, sans-serif';
                ctx.fillText(`${userPts}`, 120, 665);

                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 44px Outfit, Arial, sans-serif';
                ctx.fillText('PTS', 360, 665);

                // Ranking interno derecha
                roundRect(W - 390, 500, 270, 170, 26);
                ctx.fillStyle = '#0f172a';
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.14)';
                ctx.stroke();
                ctx.textAlign = 'center';
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 22px Outfit, Arial, sans-serif';
                ctx.fillText('RANKING EQUIPO', W - 255, 555);
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 72px Outfit, Arial, sans-serif';
                ctx.fillText(userRank, W - 255, 635);
                ctx.textAlign = 'left';

                // 3 KPIs del equipo abajo
                const stats = [
                    { lbl: 'POSICIÓN LIGA', val: `${m.rank || '-'}º`, col: lime },
                    { lbl: 'PUNTOS EQUIPO', val: `${team.points || 0}`, col: '#ffffff' },
                    { lbl: '% VICTORIAS', val: `${m.winRate}%`, col: '#38bdf8' }
                ];
                stats.forEach((st, i) => {
                    const bx = 72 + i * 320;
                    roundRect(bx, 780, 296, 210, 28);
                    ctx.fillStyle = 'rgba(255,255,255,0.05)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                    ctx.stroke();
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#94a3b8';
                    ctx.font = '800 22px Outfit, Arial, sans-serif';
                    ctx.fillText(st.lbl, bx + 148, 845);
                    ctx.fillStyle = st.col;
                    ctx.font = '900 74px Outfit, Arial, sans-serif';
                    ctx.fillText(st.val, bx + 148, 940);
                });
                ctx.textAlign = 'left';

                this._shareCardState.filename = `SomosPadel_Ficha_${rawName.replace(/\s+/g, '_')}.png`;
                this._shareCardState.shareText = `🎾 Mi ficha oficial en *${team.name}* (SomosPádel BCN): ${userPts} pts SummaPadel (${userRank} del equipo). ¡Vamos equipo! 🔥`;
            } else if (mode === 'match') {
                // CARTEL PRÓXIMO PARTIDO
                const nm = m.pendingMatch || (team.schedule || [])[0] || {};
                const venue = this.getMatchVenue(nm);
                const homeTxt = nm.isHome !== false ? '🏠 JUGAMOS EN CASA' : '✈️ PARTIDO FUERA';

                roundRect(72, 210, 320, 56, 28);
                ctx.fillStyle = lime;
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 26px Outfit, Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`JORNADA ${nm.j || 1}`, 232, 247);

                ctx.textAlign = 'left';
                ctx.fillStyle = '#38bdf8';
                ctx.font = '900 28px Outfit, Arial, sans-serif';
                ctx.fillText(homeTxt, 420, 248);

                // VS Box
                roundRect(72, 320, W - 144, 420, 38);
                ctx.fillStyle = 'rgba(255,255,255,0.06)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.14)';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.textAlign = 'center';
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 56px Outfit, Arial, sans-serif';
                ctx.fillText(team.name.slice(0, 26), W / 2, 435);

                ctx.fillStyle = lime;
                ctx.font = '900 48px Outfit, Arial, sans-serif';
                ctx.fillText('VS', W / 2, 535);

                ctx.fillStyle = '#e2e8f0';
                ctx.font = '900 52px Outfit, Arial, sans-serif';
                ctx.fillText((nm.opponent || 'RIVAL POR DEFINIR').slice(0, 26), W / 2, 645);

                // Fecha / Hora / Sede
                roundRect(72, 790, W - 144, 240, 32);
                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(204,255,0,0.35)';
                ctx.stroke();

                ctx.textAlign = 'left';
                ctx.fillStyle = lime;
                ctx.font = '900 36px Outfit, Arial, sans-serif';
                ctx.fillText(`📅  ${nm.date || 'Fecha pendiente'}   •   ⏰ ${nm.time || 'Hora'}`, 120, 880);
                ctx.fillStyle = '#f1f5f9';
                ctx.font = '800 32px Outfit, Arial, sans-serif';
                ctx.fillText(`📍  ${venue.slice(0, 38)}`, 120, 960);

                this._shareCardState.filename = `SomosPadel_J${nm.j || 1}_${this.getShortTeamName(team.name).replace(/\s+/g, '_')}.png`;
                this._shareCardState.shareText = `⚡ *JORNADA ${nm.j || 1}*\n🎾 ${team.name} vs ${nm.opponent || 'Rival'}\n📅 ${nm.date || ''} • ${nm.time || ''}\n📍 ${venue}\n🔥 ¡A por la victoria!`;
            } else {
                // STORY OFICIAL DEL EQUIPO
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 66px Outfit, Arial, sans-serif';
                ctx.fillText(team.name.slice(0, 22), 72, 260);
                ctx.fillStyle = '#94a3b8';
                ctx.font = '800 30px Outfit, Arial, sans-serif';
                ctx.fillText(`${team.group || team.division || ''}  •  Cap: ${team.captain || 'Oficial'}`, 72, 315);

                const kpis = [
                    { lbl: 'POSICIÓN', val: `${m.rank || '-'}º`, col: lime },
                    { lbl: 'PUNTOS', val: `${team.points || 0}`, col: '#ffffff' },
                    { lbl: 'VICTORIAS', val: `${m.totalWins}/${m.totalPlayed}`, col: '#38bdf8' },
                    { lbl: '% WIN', val: `${m.winRate}%`, col: '#34d399' }
                ];
                kpis.forEach((k, i) => {
                    const bx = 72 + i * 240;
                    roundRect(bx, 380, 220, 195, 26);
                    ctx.fillStyle = 'rgba(255,255,255,0.06)';
                    ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
                    ctx.stroke();
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#94a3b8';
                    ctx.font = '800 20px Outfit, Arial, sans-serif';
                    ctx.fillText(k.lbl, bx + 110, 440);
                    ctx.fillStyle = k.col;
                    ctx.font = '900 58px Outfit, Arial, sans-serif';
                    ctx.fillText(k.val, bx + 110, 525);
                });
                ctx.textAlign = 'left';

                // Top 3 jugadores del equipo
                roundRect(72, 625, W - 144, 410, 34);
                ctx.fillStyle = 'rgba(255,255,255,0.05)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.12)';
                ctx.stroke();

                ctx.fillStyle = lime;
                ctx.font = '900 26px Outfit, Arial, sans-serif';
                ctx.fillText('🏆 TOP PUNTUADORES DEL EQUIPO', 115, 690);

                sortedRoster.slice(0, 3).forEach((p, idx) => {
                    const nm = typeof p === 'string' ? p : (p.name || 'Jugador');
                    const pts = typeof p === 'string' ? 0 : Number(p.pts || 0);
                    const ry = 765 + idx * 88;
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 34px Outfit, Arial, sans-serif';
                    ctx.fillText(`${idx === 0 ? '🥇' : (idx === 1 ? '🥈' : '🥉')}  ${nm.slice(0, 24)}`, 115, ry);
                    ctx.textAlign = 'right';
                    ctx.fillStyle = lime;
                    ctx.fillText(`${pts} PTS`, W - 115, ry);
                    ctx.textAlign = 'left';
                });

                this._shareCardState.filename = `SomosPadel_${this.getShortTeamName(team.name).replace(/\s+/g, '_')}_HD.png`;
                this._shareCardState.shareText = `🛡️ *${team.name}* — ${m.rank || '-'}º en liga con *${team.points || 0} pts* (${m.totalWins}V-${m.totalLosses}D, ${m.winRate}% victorias). ¡Vamos SomosPádel BCN! 🎾🔥`;
            }

            // Footer oficial
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(72, H - 150, W - 144, 2);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 28px Outfit, Arial, sans-serif';
            ctx.fillText('SOMOSPÁDEL BCN • APP OFICIAL', 72, H - 85);
            ctx.textAlign = 'right';
            ctx.fillStyle = lime;
            ctx.font = '800 26px Outfit, Arial, sans-serif';
            ctx.fillText('#SomosPádelBCN', W - 72, H - 85);
            ctx.textAlign = 'left';

            const dataUrl = canvas.toDataURL('image/png');
            this._shareCardState.dataUrl = dataUrl;
            const imgEl = document.getElementById('mt-share-preview-img');
            if (imgEl) imgEl.src = dataUrl;

            canvas.toBlob((blob) => {
                if (this._shareCardState) this._shareCardState.blob = blob;
            }, 'image/png');
        }

        async shareCurrentCardNative() {
            const st = this._shareCardState;
            if (!st) return;
            if (window.MatchdayPosterEngine && typeof window.MatchdayPosterEngine.shareImageWithWhatsApp === 'function' && st.blob) {
                await window.MatchdayPosterEngine.shareImageWithWhatsApp(st.blob, st.dataUrl, st.filename, st.shareText);
                return;
            }
            try {
                if (st.blob && typeof File !== 'undefined' && navigator.share) {
                    const file = new File([st.blob], st.filename, { type: 'image/png' });
                    if (navigator.canShare && navigator.canShare({ files: [file] })) {
                        await navigator.share({ files: [file], title: 'SomosPádel BCN', text: st.shareText });
                        return;
                    }
                }
            } catch (err) {
                if (err && err.name === 'AbortError') return;
            }
            this.downloadCurrentShareCard();
            window.open(`https://wa.me/?text=${encodeURIComponent(st.shareText)}`, '_blank');
        }

        downloadCurrentShareCard() {
            const st = this._shareCardState;
            if (!st || !st.dataUrl) return;
            const a = document.createElement('a');
            a.href = st.dataUrl;
            a.download = st.filename || 'SomosPadel_HD.png';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            if (window.PremiumModal && typeof window.PremiumModal.toast === 'function') {
                window.PremiumModal.toast('✅ Imagen HD guardada en tu dispositivo', 'success');
            }
        }
    }

    window.TeamView = new TeamView();
})();
