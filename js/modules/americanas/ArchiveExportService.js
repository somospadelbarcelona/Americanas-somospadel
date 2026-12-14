/**
 * ArchiveExportService.js
 * Servicio profesional de exportación a Excel (.xlsx multi-hoja) y PDF vectorial editorial (A4)
 * para el historial de Entrenos y Americanas Finalizadas (global filtrado y acta individual).
 * SomosPadel BCN
 */
(function () {
    'use strict';

    class ArchiveExportService {
        constructor() {
            this._scriptPromises = new Map();
            this._logoPromise = null;
        }

        // =========================================================================
        // CARGADORES DINÁMICOS DE LIBRERÍAS CDN
        // =========================================================================

        _loadScript(url, checkFn, timeoutMs = 12000) {
            if (typeof checkFn === 'function' && checkFn()) {
                return Promise.resolve(true);
            }
            if (this._scriptPromises.has(url)) {
                return this._scriptPromises.get(url);
            }
            if (typeof document === 'undefined' || !document.head) {
                return Promise.reject(new Error('DOM no disponible para cargar librería externa'));
            }

            const p = new Promise((resolve, reject) => {
                let settled = false;
                const timer = setTimeout(() => {
                    if (!settled) {
                        settled = true;
                        this._scriptPromises.delete(url);
                        reject(new Error(`Timeout cargando ${url}`));
                    }
                }, timeoutMs);

                const script = document.createElement('script');
                script.src = url;
                script.async = true;
                script.onload = () => {
                    if (settled) return;
                    clearTimeout(timer);
                    settled = true;
                    if (!checkFn || checkFn()) resolve(true);
                    else {
                        this._scriptPromises.delete(url);
                        reject(new Error(`Librería cargada sin símbolo esperado: ${url}`));
                    }
                };
                script.onerror = () => {
                    if (settled) return;
                    clearTimeout(timer);
                    settled = true;
                    this._scriptPromises.delete(url);
                    reject(new Error(`Error de red cargando ${url}`));
                };
                document.head.appendChild(script);
            });

            this._scriptPromises.set(url, p);
            return p;
        }

        async ensureXLSX() {
            if (typeof window !== 'undefined' && window.XLSX && window.XLSX.utils) {
                return window.XLSX;
            }
            await this._loadScript(
                'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
                () => typeof window !== 'undefined' && Boolean(window.XLSX && window.XLSX.utils)
            );
            return window.XLSX;
        }

        async ensureJSPDF() {
            const hasCore = () => typeof window !== 'undefined' && Boolean(window.jspdf && window.jspdf.jsPDF);
            if (!hasCore()) {
                await this._loadScript(
                    'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
                    hasCore
                );
            }
            const jsPDFCtor = window.jspdf.jsPDF;
            const hasAutoTable = () => Boolean(jsPDFCtor && jsPDFCtor.API && typeof jsPDFCtor.API.autoTable === 'function');
            if (!hasAutoTable()) {
                await this._loadScript(
                    'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js',
                    hasAutoTable
                );
            }
            return window.jspdf;
        }

        async _loadLogoDataUrl() {
            if (this._logoPromise) return this._logoPromise;
            if (typeof document === 'undefined' || typeof Image === 'undefined') {
                return null;
            }
            this._logoPromise = new Promise((resolve) => {
                try {
                    const img = new Image();
                    img.crossOrigin = 'anonymous';
                    const timer = setTimeout(() => resolve(null), 2500);
                    img.onload = () => {
                        clearTimeout(timer);
                        try {
                            const canvas = document.createElement('canvas');
                            canvas.width = img.naturalWidth || 128;
                            canvas.height = img.naturalHeight || 128;
                            const ctx = canvas.getContext('2d');
                            if (!ctx) return resolve(null);
                            ctx.drawImage(img, 0, 0);
                            resolve(canvas.toDataURL('image/png'));
                        } catch (_) {
                            resolve(null);
                        }
                    };
                    img.onerror = () => {
                        clearTimeout(timer);
                        resolve(null);
                    };
                    img.src = 'img/logo_somospadel.png';
                } catch (_) {
                    resolve(null);
                }
            });
            return this._logoPromise;
        }

        // =========================================================================
        // DESCRIPCIÓN DE FILTROS, STATS Y HELPERS DE FORMATO
        // =========================================================================

        _normStr(str) {
            return String(str || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .trim();
        }

        _normalizeSede(raw) {
            if (typeof window !== 'undefined' && typeof window.normalizeSedeName === 'function') {
                return window.normalizeSedeName(raw);
            }
            const cleaned = String(raw || '')
                .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ')
                .replace(/[\uFE00-\uFE0F\u200D\u2600-\u27BF]/g, ' ')
                .replace(/\s+/g, ' ')
                .replace(/^[\s\-·•,|]+|[\s\-·•,|]+$/g, '')
                .trim();
            if (!cleaned) return 'SomosPadel BCN';
            const norm = this._normStr(cleaned).replace(/[^a-z0-9]+/g, ' ').trim();
            if (!norm) return 'SomosPadel BCN';
            if (norm.includes('new play') || norm.includes('play padel pro') || norm.includes('newpadel') || norm.includes('new padel')) return 'New Play Pádel Pro';
            if (norm.includes('delfos')) return 'Delfos Cornellà';
            if ((norm.includes('cem') && norm.includes('hospitalet')) || (norm.includes('cem') && norm.includes('tennis') && !norm.includes('estruch'))) return 'CEM Tennis Hospitalet';
            if (norm.includes('estruch')) return 'CEM Estruch El Prat';
            if ((norm.includes('club tennis') || norm.startsWith('ct ') || norm.includes(' ct ')) && norm.includes('prat')) return 'CT Pádel El Prat';
            if (norm.includes('prat') || norm === 'bcn padel' || norm === 'bcn padel prat') return 'Barcelona Pádel el Prat';
            if (norm.includes('aurial')) return 'Aurial Cornellà';
            if (norm.includes('pell') || norm.includes('parc esportiu llobregat')) return 'PELL Cornellà Pádel';
            if (norm.includes('mercader')) return 'Can Mercader Cornellà';
            if (norm.includes('indoor') && norm.includes('hospitalet')) return 'Pádel Indoor Hospitalet';
            if (norm.includes('bellvitge') || norm.includes('sergio manzano')) return 'Complex Bellvitge';
            if (norm.includes('padelarium')) return 'Padelarium Gavà';
            if (norm.includes('bela')) return 'Bela Pádel';
            if (norm.includes('xaloc')) return 'Xaloc';
            if (norm.includes('go go padel') || norm.includes('gogopadel')) return 'Go go Padel';
            return cleaned;
        }

        _getSedeKey(raw) {
            return this._normStr(this._normalizeSede(raw)).replace(/[^a-z0-9]+/g, ' ').trim();
        }

        _pdfSafeText(str) {
            return String(str ?? '')
                // Eliminar pares subrogados (emojis Unicode fuera de BMP)
                .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ')
                // Eliminar variation selectors, ZWJ y símbolos misceláneos/dingbats no soportados por Helvetica WinAnsi
                .replace(/[\uFE00-\uFE0F\u200D]/g, '')
                .replace(/[\u2600-\u27BF]/g, ' ')
                .replace(/\u2B50/g, ' ')
                .replace(/[•]/g, '·')
                .replace(/[“”]/g, '"')
                .replace(/[‘’]/g, "'")
                .replace(/[–—]/g, '-')
                .replace(/\s+/g, ' ')
                .trim();
        }

        _sanitizeSheetName(name) {
            return String(name || 'Hoja')
                .replace(/[:\\/?*\[\]]/g, ' ')
                .trim()
                .slice(0, 31) || 'Hoja';
        }

        _slugify(str) {
            return this._normStr(str)
                .replace(/[^a-z0-9]+/g, '_')
                .replace(/^_+|_+$/g, '')
                .slice(0, 48);
        }

        _escHtml(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        _formatCategoryLabel(cat) {
            const c = String(cat || '').toLowerCase();
            if (c === 'male' || c === 'masculina') return 'MASCULINO';
            if (c === 'female' || c === 'femenina') return 'FEMENINO';
            if (c === 'mixed' || c === 'mixta' || c === 'mixto') return 'MIXTA';
            if (c === 'open') return 'OPEN';
            return c ? c.toUpperCase() : 'OPEN';
        }

        describeActiveFilters(filters = {}, type = 'entreno') {
            const f = filters || {};
            const isAmericana = type === 'americana';
            const monthLabels = {
                '01': 'ENE', '02': 'FEB', '03': 'MAR', '04': 'ABR',
                '05': 'MAY', '06': 'JUN', '07': 'JUL', '08': 'AGO',
                '09': 'SEP', '10': 'OCT', '11': 'NOV', '12': 'DIC'
            };

            const pills = [];
            const slugParts = [];

            if (f.month && f.month !== 'all') {
                const [y, m] = String(f.month).split('-');
                const mText = (y && m) ? `${monthLabels[m] || m} '${y.slice(2)}` : f.month;
                pills.push(`Mes: ${mText}`);
                slugParts.push(`${monthLabels[m] || m}${y ? y.slice(2) : ''}`);
            }

            if (f.category && f.category !== 'all') {
                const catText = this._formatCategoryLabel(f.category);
                pills.push(`Cat: ${catText}`);
                slugParts.push(catText);
            }

            if (f.format && f.format !== 'all') {
                const fmtMap = { twister: 'TWISTER', swiss: 'SUIZO', fixed: 'PAREJA FIJA' };
                const fmtText = fmtMap[f.format] || String(f.format).toUpperCase();
                pills.push(`Modo: ${fmtText}`);
                slugParts.push(fmtText);
            }

            if (f.sede && f.sede !== 'all') {
                pills.push(`Sede: ${this._pdfSafeText(f.sede)}`);
                slugParts.push(this._slugify(f.sede).slice(0, 18));
            }

            if (f.onlyMine) {
                pills.push(isAmericana ? 'Solo Mis Americanas' : 'Solo Mis Entrenos');
                slugParts.push(isAmericana ? 'MisAmericanas' : 'MisEntrenos');
            }

            if (f.onlyWithResults) {
                pills.push('Solo con resultados/acta');
                slugParts.push('ConActa');
            }

            if (f.searchQuery && String(f.searchQuery).trim() !== '') {
                const cleanQ = this._pdfSafeText(String(f.searchQuery).trim());
                pills.push(`Búsqueda: "${cleanQ}"`);
                slugParts.push(this._slugify(cleanQ).slice(0, 18));
            }

            const isFiltered = pills.length > 0;
            if (!isFiltered) {
                pills.push('Historial Completo (sin filtros)');
            }

            const sortMap = {
                date_desc: 'Más recientes primero',
                date_asc: 'Más antiguos primero',
                matches_desc: 'Más partidos primero',
                players_desc: 'Más jugadores primero'
            };

            const fileSlug = isFiltered
                ? slugParts.filter(Boolean).join('_').slice(0, 60) || 'Filtrado'
                : 'Completo';

            return {
                pills,
                summaryText: pills.join(' · '),
                sortLabel: sortMap[f.sortBy] || sortMap.date_desc,
                fileSlug,
                isFiltered
            };
        }

        computeAggregateStats(summaries = []) {
            const list = Array.isArray(summaries) ? summaries : [];
            const playersAgg = new Map();
            const formatAgg = new Map();
            const sedeAgg = new Map();
            const uniquePlayersSet = new Set();
            const levelsPool = [];

            let withResultsCount = 0;
            let totalMatches = 0;
            let totalGames = 0;
            let totalAttendances = 0;
            let occSum = 0;

            const ensurePlayer = (uid, name) => {
                const norm = this._normStr(name);
                const key = uid || norm;
                if (!key) return null;
                if (!playersAgg.has(key)) {
                    playersAgg.set(key, {
                        uid: uid || null,
                        name: name || 'Jugador',
                        sessions: 0,
                        played: 0,
                        won: 0,
                        lost: 0,
                        draw: 0,
                        points: 0,
                        gamesLost: 0,
                        diff: 0,
                        gold: 0,
                        silver: 0,
                        bronze: 0
                    });
                }
                const entry = playersAgg.get(key);
                if (!entry.uid && uid) entry.uid = uid;
                if ((!entry.name || entry.name === 'Jugador') && name) entry.name = name;
                return entry;
            };

            list.forEach(s => {
                if ((s.scoredMatchesCount || 0) > 0) withResultsCount++;
                totalMatches += (s.scoredMatchesCount || 0);
                totalGames += (s.totalGames || 0);
                totalAttendances += (s.playerCount || 0);
                occSum += (s.occupancyPct || 0);

                if (s.avgLevel && !isNaN(parseFloat(s.avgLevel))) {
                    levelsPool.push(parseFloat(s.avgLevel));
                }

                const fmtLabel = s.formatLabel || 'TWISTER';
                const fItem = formatAgg.get(fmtLabel) || { label: fmtLabel, sessions: 0, matches: 0, players: 0 };
                fItem.sessions++;
                fItem.matches += (s.scoredMatchesCount || 0);
                fItem.players += (s.playerCount || 0);
                formatAgg.set(fmtLabel, fItem);

                const sedeLabel = this._normalizeSede(s.sede || 'SomosPadel BCN');
                const sedeKey = s.sedeKey || this._getSedeKey(sedeLabel);
                const sItem = sedeAgg.get(sedeKey) || { label: sedeLabel, sessions: 0, matches: 0, players: 0 };
                sItem.sessions++;
                sItem.matches += (s.scoredMatchesCount || 0);
                sItem.players += (s.playerCount || 0);
                sedeAgg.set(sedeKey, sItem);

                const seenInSession = new Set();

                (s.ranking || []).forEach((r, idx) => {
                    const p = ensurePlayer(r.uid, r.name);
                    if (!p) return;
                    const pk = p.uid || this._normStr(p.name);
                    if (!seenInSession.has(pk)) {
                        p.sessions++;
                        seenInSession.add(pk);
                    }
                    p.played += (r.played || 0);
                    p.won += (r.won || 0);
                    p.lost += (r.lost || 0);
                    p.draw += (r.draw || 0);
                    p.points += (r.points || 0);
                    p.gamesLost += (r.gamesLost || 0);
                    p.diff = p.points - p.gamesLost;
                    if (idx === 0) p.gold++;
                    else if (idx === 1) p.silver++;
                    else if (idx === 2) p.bronze++;
                });

                (s.playersList || []).forEach(rp => {
                    const k = rp.uid || rp.id || this._normStr(rp.name);
                    if (k) uniquePlayersSet.add(k);
                    const p = ensurePlayer(rp.uid || rp.id, rp.name);
                    if (!p) return;
                    const pk = p.uid || this._normStr(p.name);
                    if (!seenInSession.has(pk)) {
                        p.sessions++;
                        seenInSession.add(pk);
                    }
                });
            });

            const totalSessions = list.length;
            const avgOccupancy = totalSessions > 0 ? Math.round(occSum / totalSessions) : 0;
            const avgLevelGlobal = levelsPool.length > 0
                ? (levelsPool.reduce((a, b) => a + b, 0) / levelsPool.length).toFixed(2)
                : null;

            const leaderboard = Array.from(playersAgg.values())
                .map(p => ({
                    ...p,
                    winRate: p.played > 0 ? Math.round((p.won / p.played) * 100) : 0
                }))
                .sort((a, b) => (b.won - a.won) || (b.sessions - a.sessions) || (b.points - a.points) || (b.diff - a.diff));

            const toBreakdown = (map) => Array.from(map.values())
                .sort((a, b) => b.sessions - a.sessions)
                .map(item => ({
                    ...item,
                    pct: totalSessions > 0 ? Math.round((item.sessions / totalSessions) * 100) : 0
                }));

            return {
                totalSessions,
                withResultsCount,
                totalMatches,
                totalGames,
                totalAttendances,
                uniquePlayersCount: uniquePlayersSet.size,
                avgOccupancy,
                avgLevelGlobal,
                leaderboard,
                formatBreakdown: toBreakdown(formatAgg),
                sedeBreakdown: toBreakdown(sedeAgg)
            };
        }

        _getPalette(type) {
            if (type === 'americana') {
                return {
                    type: 'americana',
                    sectionTitle: 'AMERICANAS FINALIZADAS',
                    sectionWord: 'Americanas',
                    dark: [15, 23, 42],
                    accent: [101, 163, 13],      // #65a30d legible sobre blanco
                    accentBright: [204, 255, 0], // #CCFF00
                    accentSoft: [247, 254, 231], // #f7fee7
                    accentHex: '#65a30d',
                    accentBrightHex: '#CCFF00',
                    accentSoftHex: '#f7fee7'
                };
            }
            return {
                type: 'entreno',
                sectionTitle: 'ENTRENOS FINALIZADOS',
                sectionWord: 'Entrenos',
                dark: [15, 23, 42],
                accent: [225, 29, 72],       // #e11d48
                accentBright: [255, 0, 127], // #ff007f
                accentSoft: [255, 241, 242], // #fff1f2
                accentHex: '#e11d48',
                accentBrightHex: '#ff007f',
                accentSoftHex: '#fff1f2'
            };
        }

        _getGeneratedByLabel(currentUser) {
            if (!currentUser) return 'Jugador / Invitado';
            const name = currentUser.name || currentUser.displayName || currentUser.email || 'Usuario';
            const role = (currentUser.role || '').toLowerCase();
            if (['admin', 'super_admin', 'superadmin'].includes(role)) return `${name} (Admin)`;
            if (role === 'captain' || role === 'capitan') return `${name} (Capitan)`;
            return name;
        }

        _formatNowLabel() {
            const d = new Date();
            const pad = (n) => String(n).padStart(2, '0');
            return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }

        // =========================================================================
        // GENERADORES DE EXCEL MULTI-HOJA (.XLSX)
        // =========================================================================

        buildFilteredWorkbookData(summaries = [], filters = {}, type = 'entreno', currentUser = null) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const list = Array.isArray(summaries) ? summaries : [];
            const filterInfo = this.describeActiveFilters(filters, t);
            const agg = this.computeAggregateStats(list);
            const dateTag = new Date().toISOString().slice(0, 10);
            const sectionLabel = t === 'americana' ? 'Americanas' : 'Entrenos';

            // Hoja 1: Resumen y Filtros
            const summaryRows = [
                ['SOMOSPADEL BCN · INFORME BASE DE DATOS', ''],
                ['Sección', sectionLabel],
                ['Fecha de exportación', this._formatNowLabel()],
                ['Generado por', this._getGeneratedByLabel(currentUser)],
                ['Filtros aplicados', filterInfo.summaryText],
                ['Ordenación', filterInfo.sortLabel],
                ['', ''],
                ['RESUMEN GLOBAL DEL FILTRO', 'VALOR'],
                ['Sesiones mostradas', agg.totalSessions],
                ['Sesiones con acta / partidos', agg.withResultsCount],
                ['Partidos disputados', agg.totalMatches],
                ['Juegos totales acumulados', agg.totalGames],
                ['Jugadores únicos', agg.uniquePlayersCount],
                ['Asistencias totales', agg.totalAttendances],
                ['Ocupación media (%)', agg.avgOccupancy],
                ['Nivel medio global', agg.avgLevelGlobal || 'Sin datos'],
                ['', ''],
                ['DESGLOSE POR FORMATO', 'SESIONES', 'PARTIDOS', '%'],
                ...agg.formatBreakdown.map(r => [r.label, r.sessions, r.matches, `${r.pct}%`]),
                ['', ''],
                ['DESGLOSE POR SEDE', 'SESIONES', 'PARTIDOS', '%'],
                ...agg.sedeBreakdown.map(r => [r.label, r.sessions, r.matches, `${r.pct}%`])
            ];

            // Hoja 2: Sesiones
            const sessionsHeader = [
                'Fecha', 'Hora', 'Sesión', 'Sede', 'Formato', 'Categoría', 'Estado',
                'Inscritos', 'Max Plazas', '% Ocupación', 'Nivel Medio',
                'Rondas', 'Partidos', 'Juegos',
                '1º Campeón', '2º Subcampeón', '3º Tercero',
                'Participé', 'Mi Posición'
            ];
            const sessionsRows = [
                sessionsHeader,
                ...list.map(s => [
                    s.normDate || '',
                    s.timeLabel || '',
                    s.displayName || '',
                    s.sede || '',
                    s.formatLabel || '',
                    this._formatCategoryLabel(s.catType),
                    s.isCancelled ? 'ANULADO' : 'FINALIZADO',
                    s.playerCount || 0,
                    s.maxPlayers || 0,
                    s.occupancyPct || 0,
                    s.avgLevel || '',
                    s.roundsCount || 0,
                    s.scoredMatchesCount || 0,
                    s.totalGames || 0,
                    s.podium?.[0] ? `${s.podium[0].name} (${s.podium[0].won}V · ${s.podium[0].points} pts)` : '',
                    s.podium?.[1] ? `${s.podium[1].name} (${s.podium[1].won}V · ${s.podium[1].points} pts)` : '',
                    s.podium?.[2] ? `${s.podium[2].name} (${s.podium[2].won}V · ${s.podium[2].points} pts)` : '',
                    s.myResult?.participated ? 'SI' : 'NO',
                    s.myResult?.rank ? `#${s.myResult.rank} (${s.myResult.won}V)` : ''
                ])
            ];

            // Hoja 3: Top Jugadores
            const topHeader = [
                '#', 'Jugador', 'Sesiones', 'PJ', 'Victorias', 'Derrotas', '% Win',
                'Juegos Favor', 'Juegos Contra', 'Diferencia', '1º Oros', '2º Platas', '3º Bronces'
            ];
            const topRows = [
                topHeader,
                ...agg.leaderboard.map((p, idx) => [
                    idx + 1,
                    p.name,
                    p.sessions,
                    p.played,
                    p.won,
                    p.lost,
                    `${p.winRate}%`,
                    p.points,
                    p.gamesLost,
                    p.diff,
                    p.gold,
                    p.silver,
                    p.bronze
                ])
            ];

            // Hoja 4: Partidos Detalle
            const matchesHeader = [
                'Fecha', 'Sesión', 'Sede', 'Ronda', 'Pista',
                'Pareja A', 'Juegos A', 'Juegos B', 'Pareja B', 'Ganador', 'Estado'
            ];
            const matchesRows = [matchesHeader];
            list.forEach(s => {
                const ordered = [...(s.matches || [])].sort(
                    (a, b) => (parseInt(a.round || 1) - parseInt(b.round || 1)) || (parseInt(a.court || 1) - parseInt(b.court || 1))
                );
                ordered.forEach(m => {
                    const sA = parseInt(m.score_a || 0);
                    const sB = parseInt(m.score_b || 0);
                    const aNames = Array.isArray(m.team_a_names) ? m.team_a_names.join(' / ') : (m.team_a_names || '');
                    const bNames = Array.isArray(m.team_b_names) ? m.team_b_names.join(' / ') : (m.team_b_names || '');
                    const winner = sA > sB ? aNames : (sB > sA ? bNames : ((sA + sB) > 0 ? 'Empate' : '—'));
                    matchesRows.push([
                        s.normDate || '',
                        s.displayName || '',
                        s.sede || '',
                        parseInt(m.round || 1),
                        parseInt(m.court || 1),
                        aNames,
                        sA,
                        sB,
                        bNames,
                        winner,
                        m.status || ''
                    ]);
                });
            });

            return {
                filename: `SomosPadel_${sectionLabel}_${filterInfo.fileSlug}_${dateTag}.xlsx`,
                sheets: [
                    { name: this._sanitizeSheetName('Resumen y Filtros'), rows: summaryRows, colWidths: [32, 42, 14, 10] },
                    { name: this._sanitizeSheetName('Sesiones'), rows: sessionsRows, colWidths: [12, 12, 34, 24, 14, 13, 12, 10, 11, 12, 11, 8, 9, 9, 28, 28, 28, 10, 14] },
                    { name: this._sanitizeSheetName('Top Jugadores'), rows: topRows, colWidths: [6, 28, 10, 8, 10, 10, 10, 13, 13, 12, 9, 10, 10] },
                    { name: this._sanitizeSheetName('Partidos Detalle'), rows: matchesRows, colWidths: [12, 30, 22, 8, 8, 28, 10, 10, 28, 28, 12] }
                ]
            };
        }

        buildSessionWorkbookData(summary, type = 'entreno', currentUser = null) {
            const s = summary || {};
            const t = type === 'americana' ? 'americana' : 'entreno';
            const cleanTitle = this._slugify(s.displayName || s.id || 'Sesion').slice(0, 36) || 'Sesion';
            const dateStr = (s.normDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');

            const fichaRows = [
                ['SOMOSPADEL BCN · ACTA OFICIAL DE SESIÓN', ''],
                ['Tipo', t === 'americana' ? 'Americana' : 'Entreno'],
                ['Sesión', s.displayName || ''],
                ['Fecha', s.normDate || ''],
                ['Hora', s.timeLabel || ''],
                ['Sede / Club', s.sede || ''],
                ['Formato', s.formatLabel || ''],
                ['Categoría', this._formatCategoryLabel(s.catType)],
                ['Estado', s.isCancelled ? 'ANULADO' : 'FINALIZADO'],
                ['Ocupación', `${s.playerCount || 0} / ${s.maxPlayers || 0} (${s.occupancyPct || 0}%)`],
                ['Nivel medio', s.avgLevel || 'Sin datos'],
                ['Rondas', s.roundsCount || 0],
                ['Partidos con marcador', s.scoredMatchesCount || 0],
                ['Juegos totales', s.totalGames || 0],
                ['Exportado por', this._getGeneratedByLabel(currentUser)],
                ['Fecha exportación', this._formatNowLabel()],
                ['', ''],
                ['PODIO OFICIAL', 'RESULTADO'],
                ['1º Campeón', s.podium?.[0] ? `${s.podium[0].name} (${s.podium[0].won}V · ${s.podium[0].points} pts · Diff ${s.podium[0].diff >= 0 ? '+' : ''}${s.podium[0].diff})` : '—'],
                ['2º Subcampeón', s.podium?.[1] ? `${s.podium[1].name} (${s.podium[1].won}V · ${s.podium[1].points} pts · Diff ${s.podium[1].diff >= 0 ? '+' : ''}${s.podium[1].diff})` : '—'],
                ['3º Tercero', s.podium?.[2] ? `${s.podium[2].name} (${s.podium[2].won}V · ${s.podium[2].points} pts · Diff ${s.podium[2].diff >= 0 ? '+' : ''}${s.podium[2].diff})` : '—']
            ];

            const classRows = [
                ['Posición', 'Jugador', 'PJ', 'V', 'E', 'D', 'JF', 'JC', 'Diff', 'Pts', '% Win'],
                ...(s.ranking || []).map((r, idx) => {
                    const played = r.played || 0;
                    const won = r.won || 0;
                    const wr = played > 0 ? Math.round((won / played) * 100) : 0;
                    return [
                        idx + 1,
                        r.name || 'Jugador',
                        played,
                        won,
                        r.draw || 0,
                        r.lost || 0,
                        r.points || 0,
                        r.gamesLost || 0,
                        r.diff || 0,
                        r.points || 0,
                        `${wr}%`
                    ];
                })
            ];

            const orderedMatches = [...(s.matches || [])].sort(
                (a, b) => (parseInt(a.round || 1) - parseInt(b.round || 1)) || (parseInt(a.court || 1) - parseInt(b.court || 1))
            );
            const matchRows = [
                ['Ronda', 'Pista', 'Pareja A', 'Juegos A', 'Juegos B', 'Pareja B', 'Ganador', 'Estado'],
                ...orderedMatches.map(m => {
                    const sA = parseInt(m.score_a || 0);
                    const sB = parseInt(m.score_b || 0);
                    const aNames = Array.isArray(m.team_a_names) ? m.team_a_names.join(' / ') : (m.team_a_names || '');
                    const bNames = Array.isArray(m.team_b_names) ? m.team_b_names.join(' / ') : (m.team_b_names || '');
                    const winner = sA > sB ? aNames : (sB > sA ? bNames : ((sA + sB) > 0 ? 'Empate' : '—'));
                    return [parseInt(m.round || 1), parseInt(m.court || 1), aNames, sA, sB, bNames, winner, m.status || ''];
                })
            ];

            const rosterRows = [
                ['#', 'Jugador', 'Nivel', 'UID'],
                ...(s.playersList || []).map((p, idx) => [idx + 1, p.name || 'Jugador', p.level || '', p.uid || p.id || ''])
            ];

            return {
                filename: `SomosPadel_Acta_${cleanTitle}_${dateStr}.xlsx`,
                sheets: [
                    { name: this._sanitizeSheetName('Ficha Sesion'), rows: fichaRows, colWidths: [26, 48] },
                    { name: this._sanitizeSheetName('Clasificacion'), rows: classRows, colWidths: [10, 28, 7, 7, 7, 7, 8, 8, 8, 8, 9] },
                    { name: this._sanitizeSheetName('Partidos'), rows: matchRows, colWidths: [8, 8, 30, 10, 10, 30, 30, 12] },
                    { name: this._sanitizeSheetName('Asistentes'), rows: rosterRows, colWidths: [6, 30, 10, 28] }
                ]
            };
        }

        _writeWorkbook(workbookData, XLSX) {
            const wb = XLSX.utils.book_new();
            workbookData.sheets.forEach(sh => {
                const ws = XLSX.utils.aoa_to_sheet(sh.rows);
                if (Array.isArray(sh.colWidths)) {
                    ws['!cols'] = sh.colWidths.map(wch => ({ wch }));
                }
                XLSX.utils.book_append_sheet(wb, ws, this._sanitizeSheetName(sh.name));
            });
            XLSX.writeFile(wb, workbookData.filename);
            return workbookData.filename;
        }

        async exportFilteredExcel(summaries = [], filters = {}, type = 'entreno', currentUser = null) {
            try { window.NotificationService?.showToast?.('Generando archivo Excel (.xlsx)...', 'info'); } catch (_) {}
            try {
                const XLSX = await this.ensureXLSX();
                const wbData = this.buildFilteredWorkbookData(summaries, filters, type, currentUser);
                const filename = this._writeWorkbook(wbData, XLSX);
                try { window.NotificationService?.showToast?.(`Excel descargado: ${filename}`, 'success'); } catch (_) {}
                return { ok: true, filename, mode: 'xlsx' };
            } catch (err) {
                console.warn('⚠️ [ArchiveExportService] Fallo generando XLSX, usando fallback CSV:', err);
                if (window.FinishedArchiveView && typeof window.FinishedArchiveView.exportFilteredCSV === 'function') {
                    window.FinishedArchiveView.exportFilteredCSV(type);
                    try { window.NotificationService?.showToast?.('Excel no disponible sin red: descargado en formato CSV', 'warning'); } catch (_) {}
                    return { ok: true, mode: 'csv-fallback' };
                }
                throw err;
            }
        }

        async exportSessionExcel(summary, type = 'entreno', currentUser = null) {
            try { window.NotificationService?.showToast?.('Generando Acta Excel (.xlsx)...', 'info'); } catch (_) {}
            try {
                const XLSX = await this.ensureXLSX();
                const wbData = this.buildSessionWorkbookData(summary, type, currentUser);
                const filename = this._writeWorkbook(wbData, XLSX);
                try { window.NotificationService?.showToast?.(`Acta Excel descargada: ${filename}`, 'success'); } catch (_) {}
                return { ok: true, filename, mode: 'xlsx' };
            } catch (err) {
                console.warn('⚠️ [ArchiveExportService] Fallo generando Acta XLSX, usando fallback CSV:', err);
                if (window.FinishedArchiveView && typeof window.FinishedArchiveView.exportSessionCSV === 'function') {
                    window.FinishedArchiveView.exportSessionCSV(summary?.id, type);
                    try { window.NotificationService?.showToast?.('Excel no disponible sin red: descargado en formato CSV', 'warning'); } catch (_) {}
                    return { ok: true, mode: 'csv-fallback' };
                }
                throw err;
            }
        }

        // =========================================================================
        // GENERADORES DE PDF VECTORIAL ESPECTACULAR (A4)
        // =========================================================================

        _drawPdfHeader(doc, { palette, logoDataUrl, title, subtitle, metaRightLines }) {
            const pageW = doc.internal.pageSize.getWidth();
            const headerH = 36;

            // Fondo Obsidian
            doc.setFillColor(...palette.dark);
            doc.rect(0, 0, pageW, headerH, 'F');

            // Banda decorativa superior sutil y franja de acento inferior
            doc.setFillColor(...palette.accentBright);
            doc.rect(0, headerH - 2.2, pageW, 2.2, 'F');

            // Logo o insignia SomosPadel
            const leftX = 12;
            if (logoDataUrl) {
                try {
                    doc.setFillColor(255, 255, 255);
                    doc.roundedRect(leftX, 6.5, 21, 21, 4, 4, 'F');
                    doc.addImage(logoDataUrl, 'PNG', leftX + 1.2, 7.7, 18.6, 18.6);
                } catch (_) {
                    doc.setFillColor(...palette.accentBright);
                    doc.circle(leftX + 10.5, 17, 9.5, 'F');
                }
            } else {
                doc.setFillColor(...palette.accentBright);
                doc.roundedRect(leftX, 6.5, 21, 21, 5, 5, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(11);
                doc.setTextColor(15, 23, 42);
                doc.text('SP', leftX + 10.5, 19, { align: 'center' });
            }

            // Textos principales izquierda
            const titleX = leftX + 25;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(...palette.accentBright);
            doc.text(this._pdfSafeText(subtitle), titleX, 12.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(15.5);
            doc.setTextColor(255, 255, 255);
            const safeTitle = this._pdfSafeText(title);
            const titleLines = doc.splitTextToSize(safeTitle, 102);
            doc.text(titleLines.slice(0, 2), titleX, 20);

            // Bloque derecho de metadatos
            const rightX = pageW - 12;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.8);
            let metaY = 12.5;
            (metaRightLines || []).forEach((line, idx) => {
                doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
                doc.setTextColor(idx === 0 ? 255 : 203, idx === 0 ? 255 : 213, idx === 0 ? 255 : 225);
                doc.text(this._pdfSafeText(line), rightX, metaY, { align: 'right' });
                metaY += 5;
            });

            return headerH + 6;
        }

        _drawFilterStrip(doc, y, palette, filterInfo, sessionsCount) {
            const pageW = doc.internal.pageSize.getWidth();
            const boxW = pageW - 24;
            const text = `FILTRO ACTIVO (${sessionsCount} sesiones): ${filterInfo.summaryText} | Orden: ${filterInfo.sortLabel}`;
            const safe = this._pdfSafeText(text);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.6);
            const lines = doc.splitTextToSize(safe, boxW - 8);
            const boxH = Math.max(9, lines.length * 4 + 5);

            doc.setFillColor(...palette.accentSoft);
            doc.setDrawColor(...palette.accent);
            doc.setLineWidth(0.35);
            doc.roundedRect(12, y, boxW, boxH, 2.5, 2.5, 'FD');

            doc.setTextColor(15, 23, 42);
            doc.text(lines, 16, y + 5.2);
            return y + boxH + 5;
        }

        _drawKpiRow(doc, y, palette, cards) {
            const pageW = doc.internal.pageSize.getWidth();
            const gap = 4;
            const totalW = pageW - 24;
            const cardW = (totalW - gap * 3) / 4;
            const cardH = 21;

            cards.slice(0, 4).forEach((c, idx) => {
                const x = 12 + idx * (cardW + gap);
                doc.setFillColor(248, 250, 252);
                doc.setDrawColor(203, 213, 225);
                doc.setLineWidth(0.3);
                doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

                // Franja superior de color
                doc.setFillColor(...(idx === 0 ? palette.accent : palette.dark));
                doc.rect(x + 2, y, cardW - 4, 1.5, 'F');

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.6);
                doc.setTextColor(100, 116, 139);
                doc.text(this._pdfSafeText(c.label), x + 3.5, y + 6);

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(13.5);
                doc.setTextColor(15, 23, 42);
                doc.text(this._pdfSafeText(c.value), x + 3.5, y + 13.5);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(6.4);
                doc.setTextColor(71, 85, 105);
                doc.text(this._pdfSafeText(c.sub).slice(0, 26), x + 3.5, y + 18.2);
            });

            return y + cardH + 6;
        }

        _drawPodiumCards(doc, y, title, podiumItems, mode = 'global') {
            if (!podiumItems || podiumItems.length === 0) return y;
            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            if (y > pageH - 46) {
                doc.addPage();
                y = 16;
            }

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(this._pdfSafeText(title), 12, y);
            y += 3.5;

            const gap = 4;
            const totalW = pageW - 24;
            const cardW = (totalW - gap * 2) / 3;
            const cardH = 24;

            const styles = [
                { badge: '1º', tag: 'CAMPEÓN', fill: [254, 252, 232], border: [245, 158, 11], circle: [245, 158, 11], text: [15, 23, 42] },
                { badge: '2º', tag: 'SUBCAMPEÓN', fill: [248, 250, 252], border: [148, 163, 184], circle: [100, 116, 139], text: [255, 255, 255] },
                { badge: '3º', tag: 'TERCERO', fill: [255, 247, 237], border: [234, 88, 12], circle: [194, 65, 12], text: [255, 255, 255] }
            ];

            for (let i = 0; i < 3; i++) {
                const item = podiumItems[i];
                const st = styles[i];
                const x = 12 + i * (cardW + gap);

                doc.setFillColor(...st.fill);
                doc.setDrawColor(...st.border);
                doc.setLineWidth(0.45);
                doc.roundedRect(x, y, cardW, cardH, 3, 3, 'FD');

                // Círculo medalla vectorial
                doc.setFillColor(...st.circle);
                doc.circle(x + 7.5, y + 8.5, 4.3, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(7.5);
                doc.setTextColor(...st.text);
                doc.text(st.badge, x + 7.5, y + 9.8, { align: 'center' });

                // Tag puesto
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.5);
                doc.setTextColor(100, 116, 139);
                doc.text(st.tag, x + 14, y + 7.5);

                // Nombre jugador
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9.2);
                doc.setTextColor(15, 23, 42);
                const pName = this._pdfSafeText(item ? item.name : 'Por definir');
                doc.text(doc.splitTextToSize(pName, cardW - 7)[0], x + 3.5, y + 16);

                // Estadística
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.2);
                doc.setTextColor(51, 65, 85);
                let statText = 'Sin datos';
                if (item) {
                    if (mode === 'global') {
                        statText = `${item.won}V · ${item.sessions} ses · ${item.winRate}% Win`;
                    } else {
                        const diffStr = `${item.diff >= 0 ? '+' : ''}${item.diff}`;
                        statText = `${item.won}V · ${item.points} pts (Diff ${diffStr})`;
                    }
                }
                doc.text(this._pdfSafeText(statText), x + 3.5, y + 21);
            }

            return y + cardH + 7;
        }

        _drawSectionTitle(doc, y, palette, title) {
            const pageH = doc.internal.pageSize.getHeight();
            if (y > pageH - 28) {
                doc.addPage();
                y = 16;
            }
            doc.setFillColor(...palette.accent);
            doc.rect(12, y - 3.2, 2.4, 4.6, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10);
            doc.setTextColor(15, 23, 42);
            doc.text(this._pdfSafeText(title), 16.5, y);
            return y + 3;
        }

        _drawBreakdownCharts(doc, y, palette, formatBreakdown, sedeBreakdown) {
            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            const maxRows = Math.max(formatBreakdown.length, sedeBreakdown.length, 1);
            const neededH = 18 + Math.min(maxRows, 6) * 8.5;

            if (y + neededH > pageH - 18) {
                doc.addPage();
                y = 18;
            }

            y = this._drawSectionTitle(doc, y, palette, 'DISTRIBUCIÓN POR FORMATO Y POR SEDE');
            y += 2;

            const halfW = (pageW - 24 - 8) / 2;

            const drawPanel = (x, startY, heading, items) => {
                const rows = items.slice(0, 6);
                const panelH = 12 + Math.max(rows.length, 1) * 8.2;
                doc.setFillColor(248, 250, 252);
                doc.setDrawColor(226, 232, 240);
                doc.setLineWidth(0.3);
                doc.roundedRect(x, startY, halfW, panelH, 2.5, 2.5, 'FD');

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(7.6);
                doc.setTextColor(15, 23, 42);
                doc.text(this._pdfSafeText(heading), x + 4, startY + 6.5);

                let ry = startY + 12;
                rows.forEach(item => {
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(6.8);
                    doc.setTextColor(30, 41, 59);
                    const lbl = this._pdfSafeText(item.label).slice(0, 22);
                    doc.text(lbl, x + 4, ry);

                    doc.setFont('helvetica', 'normal');
                    doc.setTextColor(100, 116, 139);
                    doc.text(`${item.sessions} ses (${item.pct}%)`, x + halfW - 4, ry, { align: 'right' });

                    const barY = ry + 1.4;
                    const barW = halfW - 8;
                    doc.setFillColor(226, 232, 240);
                    doc.roundedRect(x + 4, barY, barW, 2.4, 1, 1, 'F');
                    const fillW = Math.max(2, (barW * Math.min(100, item.pct)) / 100);
                    doc.setFillColor(...palette.accent);
                    doc.roundedRect(x + 4, barY, fillW, 2.4, 1, 1, 'F');

                    ry += 8.2;
                });

                return startY + panelH;
            };

            const endLeft = drawPanel(12, y, 'POR FORMATO', formatBreakdown);
            const endRight = drawPanel(12 + halfW + 8, y, 'POR SEDE / CLUB', sedeBreakdown);
            return Math.max(endLeft, endRight) + 6;
        }

        _applyFooters(doc) {
            const totalPages = doc.getNumberOfPages();
            const pageW = doc.internal.pageSize.getWidth();
            const pageH = doc.internal.pageSize.getHeight();
            for (let i = 1; i <= totalPages; i++) {
                doc.setPage(i);
                doc.setDrawColor(226, 232, 240);
                doc.setLineWidth(0.3);
                doc.line(12, pageH - 11, pageW - 12, pageH - 11);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.2);
                doc.setTextColor(100, 116, 139);
                doc.text('SomosPadel BCN · Centro de Datos Oficial', 12, pageH - 6.5);
                doc.text(`Página ${i} de ${totalPages}`, pageW - 12, pageH - 6.5, { align: 'right' });
            }
        }

        async exportFilteredPDF(summaries = [], filters = {}, type = 'entreno', currentUser = null) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const list = Array.isArray(summaries) ? summaries : [];
            const filterInfo = this.describeActiveFilters(filters, t);
            const agg = this.computeAggregateStats(list);
            const palette = this._getPalette(t);
            const dateTag = new Date().toISOString().slice(0, 10);
            const filename = `SomosPadel_${palette.sectionWord}_${filterInfo.fileSlug}_${dateTag}.pdf`;

            try { window.NotificationService?.showToast?.('Generando PDF editorial...', 'info'); } catch (_) {}

            try {
                const jspdfLib = await this.ensureJSPDF();
                const logoDataUrl = await this._loadLogoDataUrl();
                const { jsPDF } = jspdfLib;
                const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

                let y = this._drawPdfHeader(doc, {
                    palette,
                    logoDataUrl,
                    title: `INFORME OFICIAL · ${palette.sectionTitle}`,
                    subtitle: 'SOMOSPADEL BCN · BASE DE DATOS & RESULTADOS',
                    metaRightLines: [
                        `Emitido: ${this._formatNowLabel()}`,
                        `Por: ${this._getGeneratedByLabel(currentUser)}`,
                        `Registros: ${list.length}`
                    ]
                });

                y = this._drawFilterStrip(doc, y, palette, filterInfo, list.length);

                y = this._drawKpiRow(doc, y, palette, [
                    { label: 'SESIONES', value: String(agg.totalSessions), sub: `${agg.withResultsCount} con acta` },
                    { label: 'PARTIDOS', value: String(agg.totalMatches), sub: `${agg.totalGames} juegos` },
                    { label: 'JUGADORES', value: String(agg.uniquePlayersCount), sub: `${agg.totalAttendances} asistencias` },
                    { label: 'OCUPACIÓN', value: `${agg.avgOccupancy}%`, sub: agg.avgLevelGlobal ? `Nivel medio ${agg.avgLevelGlobal}` : 'Nivel s/d' }
                ]);

                const podiumTop3 = agg.leaderboard.filter(p => p.played > 0 || p.won > 0).slice(0, 3);
                if (podiumTop3.length > 0) {
                    y = this._drawPodiumCards(doc, y, 'PODIO HISTÓRICO DEL FILTRO ACTUAL', podiumTop3, 'global');
                }

                // Tabla 1: Registro de Sesiones Filtradas
                y = this._drawSectionTitle(doc, y, palette, `REGISTRO DE SESIONES (${list.length})`);
                doc.autoTable({
                    startY: y,
                    margin: { left: 12, right: 12, bottom: 16 },
                    head: [['Fecha / Hora', 'Sesión y Sede', 'Modo / Cat.', 'Plazas', 'Part.', 'Podio (1º / 2º / 3º)']],
                    body: list.map(s => {
                        const podiumStr = (s.podium || []).length > 0
                            ? s.podium.map((p, idx) => `${idx + 1}º ${p.name} (${p.won}V)`).join('\n')
                            : (s.isCancelled ? 'Anulada' : 'Sin marcador');
                        return [
                            this._pdfSafeText(`${s.normDate}\n${s.timeLabel}`),
                            this._pdfSafeText(`${s.displayName}\n${s.sede}`),
                            this._pdfSafeText(`${s.formatLabel}\n${this._formatCategoryLabel(s.catType)}`),
                            `${s.playerCount}/${s.maxPlayers}`,
                            String(s.scoredMatchesCount || 0),
                            this._pdfSafeText(podiumStr)
                        ];
                    }),
                    styles: { font: 'helvetica', fontSize: 7.4, cellPadding: 2.2, textColor: [15, 23, 42], valign: 'middle' },
                    headStyles: { fillColor: palette.dark, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.4 },
                    alternateRowStyles: { fillColor: [248, 250, 252] },
                    columnStyles: {
                        0: { cellWidth: 23 },
                        1: { cellWidth: 48 },
                        2: { cellWidth: 25 },
                        3: { cellWidth: 16, halign: 'center' },
                        4: { cellWidth: 13, halign: 'center' },
                        5: { cellWidth: 'auto' }
                    }
                });

                y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 8;

                // Tabla 2: Top Histórico de Jugadores
                if (agg.leaderboard.length > 0) {
                    const top25 = agg.leaderboard.slice(0, 25);
                    const myUid = currentUser ? (currentUser.uid || currentUser.id || '') : '';
                    const myNameNorm = currentUser ? this._normStr(currentUser.name || currentUser.displayName || '') : '';

                    y = this._drawSectionTitle(doc, y, palette, `TOP HISTÓRICO DE JUGADORES (TOP ${top25.length})`);
                    doc.autoTable({
                        startY: y,
                        margin: { left: 12, right: 12, bottom: 16 },
                        head: [['#', 'Jugador', 'Ses.', 'PJ', 'V', 'D', '%W', 'JF', 'JC', 'Diff', 'Podios']],
                        body: top25.map((p, idx) => {
                            const pod = [
                                p.gold ? `1º:${p.gold}` : '',
                                p.silver ? `2º:${p.silver}` : '',
                                p.bronze ? `3º:${p.bronze}` : ''
                            ].filter(Boolean).join(' ') || '-';
                            return [
                                String(idx + 1),
                                this._pdfSafeText(p.name),
                                String(p.sessions),
                                String(p.played),
                                String(p.won),
                                String(p.lost),
                                `${p.winRate}%`,
                                String(p.points),
                                String(p.gamesLost),
                                `${p.diff >= 0 ? '+' : ''}${p.diff}`,
                                pod
                            ];
                        }),
                        styles: { font: 'helvetica', fontSize: 7.2, cellPadding: 2, textColor: [15, 23, 42] },
                        headStyles: { fillColor: palette.dark, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.2 },
                        alternateRowStyles: { fillColor: [248, 250, 252] },
                        didParseCell: (data) => {
                            if (data.section !== 'body') return;
                            const rowPlayer = top25[data.row.index];
                            if (!rowPlayer) return;
                            const isMe = (myUid && rowPlayer.uid === myUid) || (myNameNorm && this._normStr(rowPlayer.name) === myNameNorm);
                            if (isMe) {
                                data.cell.styles.fillColor = [254, 249, 195];
                                data.cell.styles.fontStyle = 'bold';
                            } else if (data.row.index === 0) {
                                data.cell.styles.fillColor = [254, 252, 232];
                            } else if (data.row.index === 1) {
                                data.cell.styles.fillColor = [241, 245, 249];
                            } else if (data.row.index === 2) {
                                data.cell.styles.fillColor = [255, 247, 237];
                            }
                        }
                    });
                    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 8;
                }

                // Gráficos vectoriales Formato & Sede
                if (agg.formatBreakdown.length > 0 || agg.sedeBreakdown.length > 0) {
                    this._drawBreakdownCharts(doc, y, palette, agg.formatBreakdown, agg.sedeBreakdown);
                }

                this._applyFooters(doc);
                doc.save(filename);
                try { window.NotificationService?.showToast?.(`PDF descargado: ${filename}`, 'success'); } catch (_) {}
                return { ok: true, filename, mode: 'jspdf' };
            } catch (err) {
                console.warn('⚠️ [ArchiveExportService] Fallo generando PDF con jsPDF, abriendo vista imprimible A4:', err);
                const html = this.buildFilteredPrintHtml(list, filters, t, currentUser);
                this._openPrintableFallback(`Informe ${palette.sectionTitle}`, html);
                return { ok: true, filename, mode: 'print-fallback' };
            }
        }

        async exportSessionPDF(summary, type = 'entreno', currentUser = null) {
            const s = summary || {};
            const t = type === 'americana' ? 'americana' : 'entreno';
            const palette = this._getPalette(t);
            const cleanTitle = this._slugify(s.displayName || s.id || 'Sesion').slice(0, 36) || 'Sesion';
            const dateStr = (s.normDate || new Date().toISOString().slice(0, 10)).replace(/[^0-9-]/g, '');
            const filename = `SomosPadel_Acta_${cleanTitle}_${dateStr}.pdf`;

            try { window.NotificationService?.showToast?.('Generando Acta PDF...', 'info'); } catch (_) {}

            try {
                const jspdfLib = await this.ensureJSPDF();
                const logoDataUrl = await this._loadLogoDataUrl();
                const { jsPDF } = jspdfLib;
                const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

                let y = this._drawPdfHeader(doc, {
                    palette,
                    logoDataUrl,
                    title: s.displayName || 'ACTA DE SESIÓN',
                    subtitle: `ACTA OFICIAL · ${t === 'americana' ? 'AMERICANA' : 'ENTRENO'} SOMOSPADEL BCN`,
                    metaRightLines: [
                        `${s.normDate || ''} · ${s.timeLabel || ''}`,
                        s.sede || '',
                        `Por: ${this._getGeneratedByLabel(currentUser)}`
                    ]
                });

                // Cinta de detalles de la sesión
                const infoText = `Modo: ${s.formatLabel || ''} | Categoría: ${this._formatCategoryLabel(s.catType)} | Estado: ${s.isCancelled ? 'ANULADO' : 'FINALIZADO'} | Nivel medio: ${s.avgLevel || 'S/D'}`;
                y = this._drawFilterStrip(doc, y, palette, { summaryText: infoText, sortLabel: 'Acta completa' }, s.scoredMatchesCount || 0);

                // 4 Mini KPIs
                y = this._drawKpiRow(doc, y, palette, [
                    { label: 'JUGADORES', value: `${s.playerCount || 0}/${s.maxPlayers || 0}`, sub: `${s.occupancyPct || 0}% ocupación` },
                    { label: 'PARTIDOS', value: String(s.scoredMatchesCount || 0), sub: `${s.matchesCount || 0} programados` },
                    { label: 'RONDAS', value: String(s.roundsCount || 0), sub: `${s.maxCourts || 4} pistas` },
                    { label: 'JUEGOS', value: String(s.totalGames || 0), sub: 'Marcador acumulado' }
                ]);

                // Podio de la sesión
                if ((s.podium || []).length > 0) {
                    y = this._drawPodiumCards(doc, y, 'PODIO OFICIAL DE LA SESIÓN', s.podium, 'session');
                }

                // Tabla 1: Clasificación Oficial
                if ((s.ranking || []).length > 0) {
                    y = this._drawSectionTitle(doc, y, palette, 'CLASIFICACIÓN OFICIAL');
                    doc.autoTable({
                        startY: y,
                        margin: { left: 12, right: 12, bottom: 16 },
                        head: [['#', 'Jugador', 'PJ', 'V', 'E', 'D', 'JF', 'JC', 'Diff', 'Pts', '%W']],
                        body: s.ranking.map((r, idx) => {
                            const played = r.played || 0;
                            const won = r.won || 0;
                            const wr = played > 0 ? Math.round((won / played) * 100) : 0;
                            return [
                                String(idx + 1),
                                this._pdfSafeText(r.name),
                                String(played),
                                String(won),
                                String(r.draw || 0),
                                String(r.lost || 0),
                                String(r.points || 0),
                                String(r.gamesLost || 0),
                                `${(r.diff || 0) >= 0 ? '+' : ''}${r.diff || 0}`,
                                String(r.points || 0),
                                `${wr}%`
                            ];
                        }),
                        styles: { font: 'helvetica', fontSize: 7.4, cellPadding: 2.1, textColor: [15, 23, 42] },
                        headStyles: { fillColor: palette.dark, textColor: [255, 255, 255], fontStyle: 'bold' },
                        alternateRowStyles: { fillColor: [248, 250, 252] },
                        didParseCell: (data) => {
                            if (data.section !== 'body') return;
                            if (data.row.index === 0) data.cell.styles.fillColor = [254, 252, 232];
                            else if (data.row.index === 1) data.cell.styles.fillColor = [241, 245, 249];
                            else if (data.row.index === 2) data.cell.styles.fillColor = [255, 247, 237];
                        }
                    });
                    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 8;
                }

                // Tabla 2: Acta de Partidos por Ronda
                const orderedMatches = [...(s.matches || [])].sort(
                    (a, b) => (parseInt(a.round || 1) - parseInt(b.round || 1)) || (parseInt(a.court || 1) - parseInt(b.court || 1))
                );
                if (orderedMatches.length > 0) {
                    y = this._drawSectionTitle(doc, y, palette, `ACTA DE PARTIDOS (${orderedMatches.length})`);
                    doc.autoTable({
                        startY: y,
                        margin: { left: 12, right: 12, bottom: 16 },
                        head: [['Rda', 'Pista', 'Pareja A', 'Marcador', 'Pareja B', 'Ganador']],
                        body: orderedMatches.map(m => {
                            const sA = parseInt(m.score_a || 0);
                            const sB = parseInt(m.score_b || 0);
                            const aNames = Array.isArray(m.team_a_names) ? m.team_a_names.join(' / ') : (m.team_a_names || 'Pareja A');
                            const bNames = Array.isArray(m.team_b_names) ? m.team_b_names.join(' / ') : (m.team_b_names || 'Pareja B');
                            const winner = sA > sB ? aNames : (sB > sA ? bNames : ((sA + sB) > 0 ? 'Empate' : '-'));
                            return [
                                `R${m.round || 1}`,
                                `P${m.court || 1}`,
                                this._pdfSafeText(aNames),
                                `${sA} - ${sB}`,
                                this._pdfSafeText(bNames),
                                this._pdfSafeText(winner)
                            ];
                        }),
                        styles: { font: 'helvetica', fontSize: 7.2, cellPadding: 2, textColor: [15, 23, 42], valign: 'middle' },
                        headStyles: { fillColor: palette.dark, textColor: [255, 255, 255], fontStyle: 'bold' },
                        alternateRowStyles: { fillColor: [248, 250, 252] },
                        columnStyles: {
                            0: { cellWidth: 11, halign: 'center' },
                            1: { cellWidth: 12, halign: 'center' },
                            3: { cellWidth: 18, halign: 'center', fontStyle: 'bold', fillColor: [15, 23, 42], textColor: [255, 255, 255] }
                        }
                    });
                    y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + 8;
                }

                // Asistentes y notas
                if ((s.playersList || []).length > 0) {
                    y = this._drawSectionTitle(doc, y, palette, `ASISTENTES (${s.playersList.length})`);
                    const rosterText = s.playersList
                        .map((p, idx) => `${idx + 1}. ${p.name}${p.level ? ` (${p.level})` : ''}`)
                        .join('  ·  ');
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.6);
                    doc.setTextColor(51, 65, 85);
                    const lines = doc.splitTextToSize(this._pdfSafeText(rosterText), doc.internal.pageSize.getWidth() - 24);
                    doc.text(lines, 12, y + 2);
                }

                this._applyFooters(doc);
                doc.save(filename);
                try { window.NotificationService?.showToast?.(`Acta PDF descargada: ${filename}`, 'success'); } catch (_) {}
                return { ok: true, filename, mode: 'jspdf' };
            } catch (err) {
                console.warn('⚠️ [ArchiveExportService] Fallo generando Acta PDF con jsPDF, abriendo vista imprimible A4:', err);
                const html = this.buildSessionPrintHtml(s, t, currentUser);
                this._openPrintableFallback(`Acta ${s.displayName || 'Sesión'}`, html);
                return { ok: true, filename, mode: 'print-fallback' };
            }
        }

        // =========================================================================
        // FALLBACK IMPRIMIBLE A4 HTML (OFFLINE / SIN CDN)
        // =========================================================================

        buildFilteredPrintHtml(summaries = [], filters = {}, type = 'entreno', currentUser = null) {
            const t = type === 'americana' ? 'americana' : 'entreno';
            const palette = this._getPalette(t);
            const filterInfo = this.describeActiveFilters(filters, t);
            const agg = this.computeAggregateStats(summaries);

            return `
                <div style="font-family:'Outfit',Arial,sans-serif; color:#0f172a; max-width:900px; margin:0 auto;">
                    <div style="background:#0f172a; color:#fff; padding:18px 20px; border-radius:14px; border-bottom:4px solid ${palette.accentBrightHex}; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <div style="font-size:11px; font-weight:800; color:${palette.accentBrightHex};">SOMOSPADEL BCN · BASE DE DATOS</div>
                            <h1 style="margin:4px 0 0; font-size:22px;">INFORME OFICIAL · ${this._escHtml(palette.sectionTitle)}</h1>
                        </div>
                        <div style="text-align:right; font-size:12px; color:#cbd5e1;">
                            <div><strong>${this._escHtml(this._formatNowLabel())}</strong></div>
                            <div>${this._escHtml(this._getGeneratedByLabel(currentUser))}</div>
                        </div>
                    </div>
                    <div style="background:${palette.accentSoftHex}; border:1px solid ${palette.accentHex}; padding:10px 14px; border-radius:10px; font-size:12px; font-weight:700; margin-bottom:14px;">
                        FILTRO ACTIVO (${agg.totalSessions} sesiones): ${this._escHtml(filterInfo.summaryText)}
                    </div>
                    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:18px;">
                        <thead>
                            <tr style="background:#0f172a; color:#fff;">
                                <th style="padding:8px; text-align:left;">Fecha</th>
                                <th style="padding:8px; text-align:left;">Sesión</th>
                                <th style="padding:8px; text-align:left;">Sede</th>
                                <th style="padding:8px; text-align:center;">Partidos</th>
                                <th style="padding:8px; text-align:left;">Podio</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${summaries.map(s => `
                                <tr style="border-bottom:1px solid #e2e8f0;">
                                    <td style="padding:7px 8px;">${this._escHtml(s.normDate)} ${this._escHtml(s.timeLabel)}</td>
                                    <td style="padding:7px 8px; font-weight:700;">${this._escHtml(s.displayName)}</td>
                                    <td style="padding:7px 8px;">${this._escHtml(s.sede)}</td>
                                    <td style="padding:7px 8px; text-align:center;">${s.scoredMatchesCount}</td>
                                    <td style="padding:7px 8px;">${(s.podium || []).map((p, idx) => `${idx + 1}º ${this._escHtml(p.name)} (${p.won}V)`).join(' · ') || '—'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        buildSessionPrintHtml(summary, type = 'entreno', currentUser = null) {
            const s = summary || {};
            const palette = this._getPalette(type === 'americana' ? 'americana' : 'entreno');
            return `
                <div style="font-family:'Outfit',Arial,sans-serif; color:#0f172a; max-width:900px; margin:0 auto;">
                    <div style="background:#0f172a; color:#fff; padding:18px 20px; border-radius:14px; border-bottom:4px solid ${palette.accentBrightHex}; margin-bottom:14px;">
                        <div style="font-size:11px; font-weight:800; color:${palette.accentBrightHex};">ACTA OFICIAL · SOMOSPADEL BCN</div>
                        <h1 style="margin:4px 0; font-size:22px;">${this._escHtml(s.displayName || 'Sesión')}</h1>
                        <div style="font-size:12px; color:#cbd5e1;">${this._escHtml(s.normDate)} · ${this._escHtml(s.timeLabel)} · ${this._escHtml(s.sede)} · ${this._escHtml(this._getGeneratedByLabel(currentUser))}</div>
                    </div>
                    <h2 style="font-size:14px; margin:12px 0 6px;">Clasificación Oficial</h2>
                    <table style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:16px;">
                        <thead><tr style="background:#0f172a; color:#fff;"><th style="padding:6px;">#</th><th style="padding:6px; text-align:left;">Jugador</th><th style="padding:6px;">PJ</th><th style="padding:6px;">V</th><th style="padding:6px;">Pts</th><th style="padding:6px;">Diff</th></tr></thead>
                        <tbody>
                            ${(s.ranking || []).map((r, i) => `<tr style="border-bottom:1px solid #e2e8f0;"><td style="padding:6px; text-align:center;">${i + 1}</td><td style="padding:6px; font-weight:700;">${this._escHtml(r.name)}</td><td style="padding:6px; text-align:center;">${r.played || 0}</td><td style="padding:6px; text-align:center;">${r.won || 0}</td><td style="padding:6px; text-align:center;">${r.points || 0}</td><td style="padding:6px; text-align:center;">${r.diff || 0}</td></tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        _openPrintableFallback(title, bodyHtml) {
            if (typeof window === 'undefined' || typeof window.open !== 'function') return;
            const win = window.open('', '_blank');
            if (!win) return;
            win.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${this._escHtml(title)}</title><style>@page{size:A4;margin:12mm;}body{margin:0;padding:12px;background:#fff;}</style></head><body>${bodyHtml}<script>window.onload=function(){setTimeout(function(){window.print();},250);};<\/script></body></html>`);
            win.document.close();
        }
    }

    window.ArchiveExportService = new ArchiveExportService();
})();
