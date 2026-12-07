/**
 * SomosPadel BCN — Pelotita Interactiva y Centro de Mando Principal del Jugador
 * Conectado en tiempo real con Firestore / EventsController / DashboardView / Store / Router
 */
(function () {
    class PadelMascotBot {
        constructor() {
            this.isOpen = false;
            this.activeTab = 'hub'; // 'hub' | 'chat'
            this.radarFilter = 'all'; // 'all' | 'americana' | 'entreno' | 'hot' | 'solo'
            this.favClub = this.loadFavClub(); // 'all' | 'prat' | 'hospitalet' | 'delfos'
            this.bubbleDismissed = false;
            this.bubbleTimer = null;
            this.badgeTimer = null;
            this.bubbleHideTimeout = null;
            this.bubbleIdx = 0;
            this.tipIdx = Math.floor(Math.random() * 10);

            this.bubbleThemes = [
                'theme-electric',
                'theme-sunset',
                'theme-volt',
                'theme-royal',
                'theme-emerald',
                'theme-gold',
                'theme-sky'
            ];
            this.lastTheme = null;
            this.lastShownKey = null;

            this.funPhrases = [
                { tag: '👀 OJO', text: 'Si no me clicas, pierdes el punto de oro 😄', cta: '¡Voy! →' },
                { tag: '❄️ RELAX', text: 'Prometo no hacerte nevera... ¡tócame!', cta: 'Entrar →' },
                { tag: '😂 GLOBO', text: '¿Otro globo al cristal? Mejor pulsa aquí', cta: 'Ver →' },
                { tag: '🎾 BANDEJA', text: '¡Saca la bandeja! Tengo info fresca para ti', cta: '¡Dale! →' },
                { tag: '😜 COMPI', text: '¿Tu compi falla las fáciles? Busca otro aquí', cta: 'Buscar →' },
                { tag: '🏆 SALSEO', text: 'Shhh... tengo novedades de tu ranking', cta: 'Chafardear →' },
                { tag: '🐍 VÍBORA', text: 'Más rápida que una víbora al rincón ⚡', cta: '¡Zas! →' },
                { tag: '🔥 PLAN', text: '¿Hoy toca pista o sofá? ¡Tócame y decide!', cta: 'Ver plan →' },
                { tag: '🚀 HUB', text: '¡Todo SomosPadel a 1 solo toque aquí!', cta: 'Abrir →' },
                { tag: '🎯 PRO', text: 'No muerdo, ¡pero boto mejor que tus bolas viejas!', cta: 'Púlsame →' },
                { tag: '⚡ LIVE', text: 'Entrenos, americanas y tu nivel en 1 segundo', cta: 'Ver →' },
                { tag: '💡 TIP', text: 'Tengo un truco táctico para tu próximo partido', cta: 'Leer →' },
                { tag: '🍺 POST', text: 'Primero ganamos el set, luego cae la caña 😎', cta: '¡Vamos! →' },
                { tag: '💥 X3', text: 'Si me clicas hoy, la sacas por 3 seguro 🚀', cta: 'Probar →' },
                { tag: '🫣 SECRET', text: 'No se lo digas a tu rival, pero aquí hay plazas...', cta: 'Mirar →' },
                { tag: '🧊 FRÍO', text: '¿Te han metido un 6-0? Aquí se remonta todo 💪', cta: 'Remontar →' },
                { tag: '🧲 IMÁN', text: '¿Por qué miras el menú si lo bueno está en mí? 😉', cta: 'Clicar →' },
                { tag: '🎪 SHOW', text: '¡Alerta de puntazo! Púlsame y entra al mando', cta: 'Entrar →' },
                { tag: '🦊 ASTUTO', text: 'Chiquita a los pies y clic a la pelotita 🎾', cta: '¡Toma! →' },
                { tag: '👑 REY', text: 'La pista central te está llamando por tu nombre', cta: 'Ir →' },
                { tag: '🔋 100%', text: 'Bote nuevo, presión a tope y ganas de jugar', cta: '¡Dale! →' },
                { tag: '🎭 DRAMA', text: '¡Ojo! Que el cristal no perdona… pero yo sí 😄', cta: 'Ver →' },
                { tag: '🎲 SUERTE', text: 'Tócame y te digo dónde hay huecos hoy mismo', cta: 'Descubrir →' },
                { tag: '🚨 RADAR', text: 'Radar activado: hay partidos buscando crack', cta: 'Ver radar →' },
                { tag: '⚡ RAYO', text: '¿Calentamos en 5 minutos o entras ya?', cta: '¡Ya! →' },
                { tag: '🥳 FIESTA', text: 'Pádel, risas y jamón... ¿qué más quieres? 🍖', cta: '¡Apúntame! →' },
                { tag: '🧠 MENTE', text: 'El 80% del pádel es cabeza… ¡y el 20% clicarme!', cta: 'Abrir →' },
                { tag: '🕺 RITMO', text: 'Split-step, sonrisa y un toque aquí arriba ✨', cta: '¡Vamos! →' },
                { tag: '🎯 DIANA', text: 'Mejor puntería que un globo a la línea de fondo', cta: 'Ver →' },
                { tag: '🕶️ COOL', text: 'Los pros siempre pasan por la pelotita antes de jugar', cta: 'Entrar →' },
                { tag: '🤖 IA PRO', text: '¡Pregúntame el tiempo en pista, plazas o un tip!', cta: 'Preguntar →' },
                { tag: '🌤️ METEO', text: '¿Llueve o se juega hoy? Te lo digo en 1 segundo', cta: 'Mirar →' },
                { tag: '🎯 MATCH', text: 'Te busco el partido perfecto para tu nivel ELO', cta: 'Buscar →' }
            ];

            this.padelTips = [
                '🎯 **Regla del 70%:** En restos difíciles, busca un globo profundo al revés rival antes que arriesgar una paralela.',
                '🧱 **Defensa en cristal:** Acompaña la bola hacia atrás con pasos cortos; nunca la esperes clavado en la línea.',
                '⚡ **Bandeja inteligente:** No busques el winner con la bandeja; busca mantener la red y obligar a defender abajo.',
                '🤝 **Comunicación:** Canta siempre "tuya", "mía" y avisa si los rivales suben o se quedan en el fondo.',
                '🎾 **Punto de oro:** En 40-40, asegura el primer saque al cuerpo o a la T; un resto incómodo vale oro.',
                '🦶 **Split-step:** Haz un pequeño salto justo cuando el rival golpea para salir explosivo a cualquier lado.',
                '🌀 **Chiquita al centro:** Cuando te presionen en la red, una chiquita suave a los pies te devuelve la iniciativa.',
                '🧊 **Cabeza fría:** Si fallas 2 seguidas, juega 3 bolas seguidas cruzadas al medio para recuperar sensaciones.',
                '📍 **Posición en red:** Sube y baja siempre en bloque con tu pareja; nunca dejéis un pasillo abierto en diagonal.',
                '🔥 **Saque + 1:** Saca al 80% buscando profundidad al cristal lateral y sube decidido a volear el resto.'
            ];

            this.suggestions = [
                '🔥 Últimas plazas',
                '📆 Hoy y finde',
                '🎯 Para mi nivel',
                '🌤️ Tiempo en pistas',
                '📅 ¿Cuándo juego?',
                '🤝 Buscan pareja',
                '🏋️ Entrenos abiertos',
                '🎾 Americanas',
                '⚡ Partidos abiertos',
                '🏆 Mi nivel y racha',
                '📍 Sedes (Prat/Delfos/Hosp)',
                '👥 Liga y Equipos',
                '🛍️ Tienda club',
                '💶 Precios y pagos',
                '🔄 Bajas y suplentes',
                '⚖️ Reglas y ELO',
                '🔥 Calentamiento 5m',
                '💡 Tip pádel',
                '📞 Contacto club',
                '📲 Invitar amigo'
            ];

            this.init();
        }

        init() {
            if (document.getElementById('padel-bot-window')) return;
            this.createUI();
            this.addEventListeners();
            this.welcomeMessage();
            this.initInteractiveBubble();
            this.initDiscoveryPromoModal();
            this.updateBallBadge();
            this.badgeTimer = setInterval(() => this.updateBallBadge(), 18000);
        }

        initDiscoveryPromoModal() {
            const storageKey = 'sp_ai_promo_modal_seen_v1';
            try {
                const lastSeen = parseInt(localStorage.getItem(storageKey) || '0', 10);
                // No repetir durante 14 días si ya se mostró
                if (lastSeen && (Date.now() - lastSeen) < 14 * 86400000) return;
            } catch (_) {}

            let attempts = 0;
            const tryShow = () => {
                attempts += 1;
                if (this.isOpen) return;
                const user = this.getCurrentUser();
                const loginVisible = document.getElementById('login-screen') && getComputedStyle(document.getElementById('login-screen')).display !== 'none';
                if (!user || loginVisible) {
                    if (attempts < 8) setTimeout(tryShow, 3000);
                    return;
                }
                this.showDiscoveryPromo(false);
            };
            setTimeout(tryShow, 4200);
        }

        showDiscoveryPromo(force = false) {
            const storageKey = 'sp_ai_promo_modal_seen_v1';
            if (!force) {
                try {
                    const lastSeen = parseInt(localStorage.getItem(storageKey) || '0', 10);
                    if (lastSeen && (Date.now() - lastSeen) < 14 * 86400000) return;
                } catch (_) {}
            }
            if (document.getElementById('sp-ai-discovery-modal')) return;

            const user = this.getCurrentUser();
            const firstName = user?.name ? String(user.name).trim().split(/\s+/)[0] : '';
            const greeting = firstName ? `¡${this.escape(firstName)}, descubre tu nueva Pelotita IA!` : '¡Descubre tu nueva Pelotita IA!';

            const modalHtml = `
                <div id="sp-ai-discovery-backdrop" class="sp-ai-discovery-backdrop" role="presentation"></div>
                <div id="sp-ai-discovery-modal" class="sp-ai-discovery-modal" role="dialog" aria-modal="true" aria-label="Novedad Centro SomosPadel BCN">
                    <button type="button" class="sp-ai-disc-close" id="sp-ai-disc-close" aria-label="Cerrar">
                        <i class="fas fa-times"></i>
                    </button>
                    <div class="sp-ai-disc-hero">
                        <div class="sp-ai-disc-ball" aria-hidden="true">
                            <svg viewBox="0 0 64 64" width="54" height="54">
                                <circle cx="32" cy="32" r="29" fill="#dff91d" stroke="#84cc16" stroke-width="2.2"/>
                                <path d="M14 4 C20 18, 20 46, 14 60" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
                                <path d="M50 4 C44 18, 44 46, 50 60" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
                                <ellipse cx="23.5" cy="29" rx="3.4" ry="4.2" fill="#0f172a"/>
                                <circle cx="24.8" cy="27.2" r="1.35" fill="#ffffff"/>
                                <ellipse cx="40.5" cy="29" rx="3.4" ry="4.2" fill="#0f172a"/>
                                <circle cx="41.8" cy="27.2" r="1.35" fill="#ffffff"/>
                                <path d="M25.5 38.5 Q32 45 38.5 38.5" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
                            </svg>
                        </div>
                        <span class="sp-ai-disc-pill">✨ NOVEDAD SOMOSPADEL BCN</span>
                        <h3 class="sp-ai-disc-title">${greeting}</h3>
                        <p class="sp-ai-disc-sub">Tu Centro de Mando y Asistente IA ya está activo arriba a la derecha.</p>
                    </div>
                    <ul class="sp-ai-disc-list">
                        <li><span>🔥</span><div><strong>Radar en vivo 1-Clic:</strong> últimas plazas, sedes y quién busca pareja al instante.</div></li>
                        <li><span>🤖</span><div><strong>Asistente IA completo:</strong> partidos para tu nivel, tiempo en pistas, precios y reglas ELO.</div></li>
                        <li><span>💡</span><div><strong>Modo Pro en pista:</strong> calentamiento de 5 min, tips tácticos y contacto directo del club.</div></li>
                    </ul>
                    <div class="sp-ai-disc-actions">
                        <button type="button" class="sp-ai-disc-btn-primary" id="sp-ai-disc-try-ai">
                            <span>🤖 Probar Asistente IA</span>
                            <i class="fas fa-arrow-right"></i>
                        </button>
                        <button type="button" class="sp-ai-disc-btn-secondary" id="sp-ai-disc-open-hub">
                            <span>⚡ Abrir Mi Centro</span>
                        </button>
                        <button type="button" class="sp-ai-disc-skip" id="sp-ai-disc-skip">Ahora no, lo veré luego</button>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', modalHtml);

            const markSeenAndClose = () => {
                try { localStorage.setItem(storageKey, String(Date.now())); } catch (_) {}
                document.getElementById('sp-ai-discovery-modal')?.remove();
                document.getElementById('sp-ai-discovery-backdrop')?.remove();
            };

            document.getElementById('sp-ai-disc-close')?.addEventListener('click', markSeenAndClose);
            document.getElementById('sp-ai-disc-skip')?.addEventListener('click', markSeenAndClose);
            document.getElementById('sp-ai-discovery-backdrop')?.addEventListener('click', markSeenAndClose);
            document.getElementById('sp-ai-disc-try-ai')?.addEventListener('click', () => {
                markSeenAndClose();
                this.openInTab('chat');
            });
            document.getElementById('sp-ai-disc-open-hub')?.addEventListener('click', () => {
                markSeenAndClose();
                this.openInTab('hub');
            });
        }

        formatEventName(rawName, evt = null) {
            if (!rawName) return '';
            if (window.EventsController && typeof window.EventsController.formatEventName === 'function') {
                return window.EventsController.formatEventName(rawName, evt);
            }
            const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            return String(rawName).replace(/(^|[^\d.])(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])(?:\/(\d{2,4}))?(?![\d.])/g, (match, prefix, dStr, mStr, yStr) => {
                const mNum = parseInt(mStr, 10);
                const dNum = parseInt(dStr, 10);
                if ((mStr.length === 2 || dStr.length === 2 || Boolean(yStr)) && mNum >= 1 && mNum <= 12) {
                    return `${prefix}${dNum} ${months[mNum - 1]}`;
                }
                return match;
            });
        }

        escape(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        normalize(text) {
            return text ? text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : '';
        }

        getCurrentUser() {
            return (window.Store && typeof window.Store.getState === 'function' ? window.Store.getState('currentUser') : null)
                || window.EventsController?.state?.currentUser
                || window.currentUser
                || null;
        }

        getActiveAmericanas() {
            const list = window.DashboardView?._cachedAms
                || window.EventsController?.state?.americanas
                || [];
            return list.filter(ev => {
                const st = (ev.status || '').toLowerCase();
                return !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(st);
            }).map(ev => ({ ...ev, _kind: 'americana' }));
        }

        getActiveEntrenos() {
            const list = window.DashboardView?._cachedEnts
                || window.EventsController?.state?.entrenos
                || [];
            return list.filter(ev => {
                const st = (ev.status || '').toLowerCase();
                return !['finished', 'finalizado', 'cancelled', 'suspendido', 'anulado'].includes(st);
            }).map(ev => ({ ...ev, _kind: 'entreno' }));
        }

        getAllActiveEvents() {
            return [...this.getActiveEntrenos(), ...this.getActiveAmericanas()];
        }

        getEventStats(ev) {
            if (window.DashboardView && typeof window.DashboardView.getEventCapacityStats === 'function') {
                return window.DashboardView.getEventCapacityStats(ev);
            }
            const arr = (ev.players && ev.players.length > 0) ? ev.players : (ev.registeredPlayers || []);
            const maxP = parseInt(ev.max_players || ev.maxPlayers || ((ev.max_courts || ev.courts || 4) * 4), 10) || 16;
            const occ = Math.max(arr.length, parseInt(ev.occupied_players || 0, 10) || 0);
            const playersCount = Math.min(maxP, occ);
            return { playersCount, maxP, spotsLeft: Math.max(0, maxP - playersCount) };
        }

        isUserInEvent(ev) {
            if (window.DashboardView && typeof window.DashboardView.isUserRegisteredInEvent === 'function') {
                return Boolean(window.DashboardView.isUserRegisteredInEvent(ev));
            }
            const user = this.getCurrentUser();
            if (!user) return false;
            const uid = String(user.uid || user.id || '');
            const list = ev.players || ev.registeredPlayers || [];
            return list.some(p => {
                if (typeof p === 'string') return p === uid;
                return String(p.uid || p.id || p.user_id || '') === uid;
            });
        }

        getEventDateObj(ev) {
            if (!ev || !ev.date) return null;
            const iso = String(ev.date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (!iso) return null;
            const tMatch = String(ev.time || '10:00').match(/(\d{1,2}):(\d{2})/);
            const hh = tMatch ? parseInt(tMatch[1], 10) : 10;
            const mm = tMatch ? parseInt(tMatch[2], 10) : 0;
            return new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10), hh, mm, 0);
        }

        getCountdownLabel(ev) {
            const d = this.getEventDateObj(ev);
            if (!d) return ev.date || 'Próximamente';
            const diffMs = d.getTime() - Date.now();
            if (diffMs <= 0) return '🔴 ¡EN JUEGO!';
            const totalMins = Math.floor(diffMs / 60000);
            const days = Math.floor(totalMins / (60 * 24));
            const hrs = Math.floor((totalMins % (60 * 24)) / 60);
            const mins = totalMins % 60;
            if (days > 0) return `⏳ En ${days}d ${hrs}h`;
            if (hrs > 0) return `⏳ En ${hrs}h ${mins}m`;
            return `🔥 ¡En ${mins} min!`;
        }

        getShortDate(ev) {
            if (!ev || !ev.date) return '';
            const iso = String(ev.date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (!iso) return ev.date;
            const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            return `${parseInt(iso[3], 10)} ${months[parseInt(iso[2], 10) - 1] || ''}`;
        }

        getDateParts(ev) {
            if (!ev || !ev.date) return { day: '--', month: '' };
            const iso = String(ev.date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (!iso) return { day: String(ev.date).slice(0, 2), month: '' };
            const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
            return {
                day: String(parseInt(iso[3], 10)),
                month: months[parseInt(iso[2], 10) - 1] || ''
            };
        }

        getSoloPlayersCount(ev) {
            const list = ev?.players || ev?.registeredPlayers || [];
            if (!Array.isArray(list)) return 0;
            return list.filter(p => typeof p === 'object' && p && !p.partner_id && !p.partner_name && !p.pair_id).length;
        }

        setRadarFilter(filter) {
            this.radarFilter = filter || 'all';
            this.renderPlayerHub();
        }

        loadFavClub() {
            try {
                const saved = localStorage.getItem('sp_hub_fav_club');
                if (['all', 'prat', 'hospitalet', 'delfos'].includes(saved)) return saved;
            } catch (_) {}
            return 'all';
        }

        setFavClub(clubKey) {
            const valid = ['all', 'prat', 'hospitalet', 'delfos'].includes(clubKey) ? clubKey : 'all';
            // Si pulsa el club que ya estaba activo, vuelve a 'all'
            this.favClub = (this.favClub === valid && valid !== 'all') ? 'all' : valid;
            try {
                localStorage.setItem('sp_hub_fav_club', this.favClub);
            } catch (_) {}
            window.PlayerView?.haptic?.(12);
            this.renderPlayerHub();
        }

        matchesClub(ev, clubKey) {
            if (!clubKey || clubKey === 'all') return true;
            const hay = this.normalize(`${ev?.sede || ''} ${ev?.location || ''} ${ev?.name || ''}`);
            if (clubKey === 'prat') return hay.includes('prat');
            if (clubKey === 'hospitalet') return hay.includes('hospitalet') || hay.includes('play padel pro');
            if (clubKey === 'delfos') return hay.includes('delfos') || hay.includes('cornella');
            return true;
        }

        async quickJoinEvent(id, type = 'americana') {
            window.PlayerView?.haptic?.(16);
            this.closeWindow();
            if (window.EventsController && typeof window.EventsController.joinEvent === 'function') {
                try {
                    await window.EventsController.joinEvent(id, type);
                } catch (err) {
                    console.error('[PadelMascotBot] quickJoinEvent error:', err);
                }
                this.updateBallBadge();
                return;
            }
            this.openEvent(id, type);
        }

        renderWeeklySummary(allEvents, joinedEvents, rawLvl, streak) {
            const dayLabels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
            const now = new Date();
            const todayDow = (now.getDay() + 6) % 7; // 0 = Lunes ... 6 = Domingo
            const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayDow, 0, 0, 0, 0);
            const endOfWeek = new Date(startOfWeek.getTime() + 7 * 86400000);

            const dayCounts = [0, 0, 0, 0, 0, 0, 0];
            const dayOpenCounts = [0, 0, 0, 0, 0, 0, 0];

            joinedEvents.forEach(ev => {
                const d = this.getEventDateObj(ev);
                if (d && d >= startOfWeek && d < endOfWeek) {
                    const idx = (d.getDay() + 6) % 7;
                    dayCounts[idx] += 1;
                }
            });

            allEvents.forEach(ev => {
                const d = this.getEventDateObj(ev);
                if (d && d >= startOfWeek && d < endOfWeek && this.getEventStats(ev).spotsLeft > 0) {
                    const idx = (d.getDay() + 6) % 7;
                    dayOpenCounts[idx] += 1;
                }
            });

            const weekJoinedTotal = dayCounts.reduce((a, b) => a + b, 0);
            const eloDelta = Number(this.getCurrentUser()?.eloDelta || this.getCurrentUser()?.lastEloChange || 0);

            // Medalla dinámica según racha, subida de ELO o partidos esta semana
            let medalIcon = '🎯';
            let medalTitle = 'Reto Semanal';
            let medalSub = 'Apúntate a 1 partido para activar tu semana';
            let medalClass = 'is-starter';

            if (streak >= 3) {
                medalIcon = '🏅';
                medalTitle = `¡En Llamas! Racha x${streak}`;
                medalSub = 'Mantén el ritmo ganador esta semana';
                medalClass = 'is-fire';
            } else if (eloDelta > 0) {
                medalIcon = '📈';
                medalTitle = `Subida ELO +${eloDelta.toFixed(2)}`;
                medalSub = 'Tu nivel sigue creciendo en pista';
                medalClass = 'is-elo';
            } else if (weekJoinedTotal >= 2) {
                medalIcon = '⚡';
                medalTitle = `Semana Pro · ${weekJoinedTotal} citas`;
                medalSub = 'Ritmo de competición activado';
                medalClass = 'is-pro';
            } else if (weekJoinedTotal === 1 || joinedEvents.length > 0) {
                medalIcon = '🎾';
                medalTitle = 'En Marcha esta semana';
                medalSub = `${joinedEvents.length} evento${joinedEvents.length === 1 ? '' : 's'} confirmado${joinedEvents.length === 1 ? '' : 's'}`;
                medalClass = 'is-active';
            } else if (Number.isFinite(rawLvl) && rawLvl >= 4.0) {
                medalIcon = '👑';
                medalTitle = `Nivel Top · ELO ${rawLvl.toFixed(2)}`;
                medalSub = 'Elige sede y salta a pista';
                medalClass = 'is-pro';
            }

            const barsHtml = dayLabels.map((lbl, idx) => {
                const isToday = idx === todayDow;
                const hasJoined = dayCounts[idx] > 0;
                const hasOpen = dayOpenCounts[idx] > 0;
                const heightPct = hasJoined ? Math.min(100, 58 + dayCounts[idx] * 22) : (hasOpen ? 36 : 16);
                const stateClass = hasJoined ? 'is-joined' : (hasOpen ? 'is-open' : 'is-empty');
                return `
                    <div class="hub-week-day ${isToday ? 'is-today' : ''} ${stateClass}" title="${lbl}: ${hasJoined ? `${dayCounts[idx]} inscrito(s)` : (hasOpen ? `${dayOpenCounts[idx]} con plazas` : 'Sin eventos')}">
                        <div class="hub-week-bar-track">
                            <span class="hub-week-bar-fill" style="height:${heightPct}%"></span>
                        </div>
                        <span class="hub-week-lbl">${lbl}</span>
                    </div>
                `;
            }).join('');

            return `
                <div class="hub-week-card ${medalClass}">
                    <div class="hub-week-head">
                        <div class="hub-week-medal">
                            <span class="hub-week-medal-icon">${medalIcon}</span>
                            <div class="hub-week-medal-copy">
                                <div class="hub-week-title">${this.escape(medalTitle)}</div>
                                <div class="hub-week-sub">${this.escape(medalSub)}</div>
                            </div>
                        </div>
                        <span class="hub-week-pill">${weekJoinedTotal > 0 ? `${weekJoinedTotal} en pista` : 'Tu semana'}</span>
                    </div>
                    <div class="hub-week-chart">${barsHtml}</div>
                    <div class="hub-week-legend">
                        <span><i class="hub-leg-dot is-joined"></i> Tus partidos</span>
                        <span><i class="hub-leg-dot is-open"></i> Con plazas</span>
                    </div>
                </div>
            `;
        }

        getDynamicBubbleMessages() {
            const pool = [];
            const user = this.getCurrentUser();
            const firstName = user?.name ? user.name.split(' ')[0] : '';
            const all = this.getAllActiveEvents();
            const joined = all.filter(ev => this.isUserInEvent(ev))
                .sort((a, b) => (this.getEventDateObj(a)?.getTime() || 9e15) - (this.getEventDateObj(b)?.getTime() || 9e15));

            if (joined.length > 0) {
                const nextEv = joined[0];
                const title = this.formatEventName(nextEv.name || 'Tu partido', nextEv);
                pool.push({
                    tag: '⏰ TU CITA',
                    text: `${firstName ? `¡${firstName}! ` : ''}Juegas ${title} (${this.getCountdownLabel(nextEv)})`,
                    urgent: false
                });
            }

            const hotEvents = all
                .map(ev => ({ ev, stats: this.getEventStats(ev) }))
                .filter(x => x.stats.spotsLeft > 0 && x.stats.spotsLeft <= 3)
                .sort((a, b) => a.stats.spotsLeft - b.stats.spotsLeft);

            if (hotEvents.length > 0) {
                const top = hotEvents[0];
                const title = this.formatEventName(top.ev.name || 'Evento', top.ev);
                const pl = top.stats.spotsLeft === 1 ? '1 plaza' : `${top.stats.spotsLeft} plazas`;
                pool.push({
                    tag: '🔥 ÚLTIMAS',
                    text: `¡Solo queda${top.stats.spotsLeft === 1 ? '' : 'n'} ${pl} en ${title}!`,
                    urgent: true
                });
            }

            const openCount = all.filter(ev => this.getEventStats(ev).spotsLeft > 0).length;
            if (openCount > 0) {
                pool.push({
                    tag: '🎾 LIVE',
                    text: `Hay ${openCount} convocatoria${openCount === 1 ? '' : 's'} con plazas abiertas`,
                    urgent: false
                });
            }

            const lvl = user?.level ? parseFloat(user.level).toFixed(2) : null;
            const streak = Number(user?.streak || user?.winStreak || 0);
            if (streak >= 2) {
                pool.push({
                    tag: '🔥 RACHA',
                    text: `¡Llevas racha de ${streak}! Mira tu Centro de Mando`,
                    urgent: false
                });
            } else if (lvl) {
                pool.push({
                    tag: '📈 NIVEL',
                    text: `Tu nivel está en ${lvl} · ¿Vemos cómo subir hoy?`,
                    urgent: false
                });
            }

            // Intercalar mensajes reales con frases graciosas
            const merged = [];
            const maxLen = Math.max(pool.length, this.funPhrases.length);
            for (let i = 0; i < maxLen; i++) {
                if (pool[i]) merged.push(pool[i]);
                if (this.funPhrases[i]) merged.push({ ...this.funPhrases[i], urgent: false });
            }
            return merged.length ? merged : this.funPhrases;
        }

        updateBallBadge() {
            const badge = document.getElementById('padel-ball-badge');
            if (!badge) return;
            const all = this.getAllActiveEvents();
            const hotCount = all.filter(ev => {
                const s = this.getEventStats(ev);
                return s.spotsLeft > 0 && s.spotsLeft <= 3;
            }).length;
            const openCount = all.filter(ev => this.getEventStats(ev).spotsLeft > 0).length;
            const joinedCount = all.filter(ev => this.isUserInEvent(ev)).length;

            if (hotCount > 0) {
                badge.textContent = '🔥';
                badge.classList.remove('is-hidden');
            } else if (joinedCount > 0) {
                badge.textContent = String(joinedCount);
                badge.classList.remove('is-hidden');
            } else if (openCount > 0) {
                badge.textContent = String(Math.min(openCount, 9));
                badge.classList.remove('is-hidden');
            } else {
                badge.textContent = '⚡';
                badge.classList.remove('is-hidden');
            }
        }

        pickNextUniqueBubble(messages) {
            if (!Array.isArray(messages) || !messages.length) return null;
            const storageKey = 'sp_mascot_seen_bubbles_v2';
            let seen = [];
            try {
                seen = JSON.parse(localStorage.getItem(storageKey) || '[]');
                if (!Array.isArray(seen)) seen = [];
            } catch (_) {
                seen = [];
            }

            const msgKey = (m) => `${m.tag || ''}|${m.text || ''}`;
            let unseen = messages.filter(m => !seen.includes(msgKey(m)) && msgKey(m) !== this.lastShownKey);

            // Si ya se han visto todos, reiniciar ciclo evitando repetir el último mostrado
            if (!unseen.length) {
                seen = this.lastShownKey ? [this.lastShownKey] : [];
                unseen = messages.filter(m => msgKey(m) !== this.lastShownKey);
                if (!unseen.length) unseen = messages;
            }

            const chosen = unseen[Math.floor(Math.random() * unseen.length)];
            const chosenKey = msgKey(chosen);
            this.lastShownKey = chosenKey;
            seen.push(chosenKey);
            try {
                localStorage.setItem(storageKey, JSON.stringify(seen.slice(-80)));
            } catch (_) {}
            return chosen;
        }

        pickNextTheme(isUrgent = false) {
            if (isUrgent) return null;
            const candidates = this.bubbleThemes.filter(t => t !== this.lastTheme);
            const chosen = candidates[Math.floor(Math.random() * candidates.length)] || this.bubbleThemes[0];
            this.lastTheme = chosen;
            return chosen;
        }

        positionBubble() {
            const bubble = document.getElementById('padel-ball-bubble');
            const btn = document.getElementById('header-padel-hub-btn');
            if (!bubble || !btn) return;

            const rect = btn.getBoundingClientRect();
            if (!rect.width && !rect.height) return;

            const vw = window.innerWidth || document.documentElement.clientWidth || 390;
            const topPx = Math.round(rect.bottom + 10);
            const btnCenterFromRight = vw - (rect.left + rect.width / 2);
            const desiredRight = Math.max(8, Math.round(btnCenterFromRight - 52));

            bubble.style.top = `${topPx}px`;
            bubble.style.right = `${desiredRight}px`;
            bubble.style.left = 'auto';

            // Alinear la flechita exactamente con el centro de la pelotita
            const arrowRight = Math.max(16, Math.round(btnCenterFromRight - desiredRight - 6));
            bubble.style.setProperty('--pbb-arrow-right', `${arrowRight}px`);
        }

        initInteractiveBubble() {
            const bubble = document.getElementById('padel-ball-bubble');
            const textEl = document.getElementById('padel-ball-bubble-text');
            const tagEl = document.getElementById('padel-ball-bubble-tag');
            const ctaEl = bubble ? bubble.querySelector('.pbb-cta') : null;
            const btn = document.getElementById('header-padel-hub-btn');
            if (!bubble || !textEl) return;

            // Mover el bocadillo directamente a document.body para que NUNCA quede por debajo
            // de barras sticky o headers de otras secciones (Entrenos, Americanas, Equipos, etc.)
            if (bubble.parentElement !== document.body) {
                document.body.appendChild(bubble);
            }

            window.addEventListener('resize', () => {
                if (bubble.classList.contains('show')) this.positionBubble();
            });

            bubble.addEventListener('click', () => this.onBallClick());

            const showNextBubble = () => {
                if (this.isOpen || this.bubbleDismissed) return;
                const messages = this.getDynamicBubbleMessages();
                const item = this.pickNextUniqueBubble(messages);
                if (!item) return;

                if (tagEl) tagEl.textContent = item.tag || '🎾 EH!';
                textEl.textContent = item.text;
                if (ctaEl) ctaEl.textContent = item.cta || 'Ver →';

                // Rotar tema visual dinámico (fondo, borde, letra y tipografía)
                this.bubbleThemes.forEach(t => bubble.classList.remove(t));
                const isUrg = Boolean(item.urgent);
                bubble.classList.toggle('is-urgent', isUrg);
                const nextTheme = this.pickNextTheme(isUrg);
                if (nextTheme) bubble.classList.add(nextTheme);

                this.positionBubble();
                bubble.classList.add('show');

                if (btn) {
                    const animClass = isUrg ? 'is-excited' : 'is-wiggling';
                    btn.classList.remove('is-wiggling', 'is-excited');
                    void btn.offsetWidth;
                    btn.classList.add(animClass);
                    setTimeout(() => btn.classList.remove(animClass), 980);
                }

                clearTimeout(this.bubbleHideTimeout);
                this.bubbleHideTimeout = setTimeout(() => {
                    if (!this.isOpen) bubble.classList.remove('show');
                }, 6500);
            };

            setTimeout(showNextBubble, 2200);
            this.bubbleTimer = setInterval(showNextBubble, 15500);
        }

        dismissBubble() {
            this.bubbleDismissed = true;
            const bubble = document.getElementById('padel-ball-bubble');
            if (bubble) bubble.classList.remove('show');
        }

        onBallClick() {
            const bubble = document.getElementById('padel-ball-bubble');
            const btn = document.getElementById('header-padel-hub-btn');
            if (bubble) bubble.classList.remove('show');
            if (btn) {
                btn.classList.remove('is-boing');
                void btn.offsetWidth;
                btn.classList.add('is-boing');
                setTimeout(() => btn.classList.remove('is-boing'), 440);
            }
            window.PlayerView?.haptic?.(18);
            this.toggleWindow();
        }

        createUI() {
            const botHTML = `
                <div id="padel-bot-backdrop" class="padel-bot-backdrop"></div>

                <div id="padel-bot-window" role="dialog" aria-label="Centro de Mando y Asistente SomosPadel">
                    <div class="bot-header">
                        <div class="bot-avatar-ball" aria-hidden="true">
                            <svg viewBox="0 0 64 64" width="34" height="34">
                                <circle cx="32" cy="32" r="29" fill="#dff91d" stroke="#84cc16" stroke-width="2"/>
                                <path d="M14 4 C20 18, 20 46, 14 60" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
                                <path d="M50 4 C44 18, 44 46, 50 60" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
                                <ellipse cx="23.5" cy="29" rx="3.4" ry="4.2" fill="#0f172a"/>
                                <circle cx="24.8" cy="27.2" r="1.35" fill="#ffffff"/>
                                <ellipse cx="40.5" cy="29" rx="3.4" ry="4.2" fill="#0f172a"/>
                                <circle cx="41.8" cy="27.2" r="1.35" fill="#ffffff"/>
                                <path d="M25.5 38.5 Q32 45 38.5 38.5" fill="none" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
                            </svg>
                        </div>
                        <div class="bot-info">
                            <h3>Centro SomosPadel BCN</h3>
                            <span id="bot-header-subtitle"><div class="online-dot"></div> Tu motor de juego en vivo</span>
                        </div>
                        <div class="bot-header-actions">
                            <button type="button" id="bot-share-btn" class="bot-header-icon-btn" title="Compartir SomosPadel por WhatsApp" aria-label="Compartir por WhatsApp">
                                <i class="fab fa-whatsapp"></i>
                            </button>
                            <button type="button" id="bot-close-btn" class="bot-close-btn" aria-label="Cerrar centro">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    </div>

                    <div class="hub-tabs" role="tablist">
                        <button type="button" class="hub-tab-btn active" id="hub-tab-center" data-hub-tab="hub" role="tab" aria-selected="true">
                            <span>⚡</span> Mi Centro
                        </button>
                        <button type="button" class="hub-tab-btn" id="hub-tab-chat" data-hub-tab="chat" role="tab" aria-selected="false">
                            <span>🤖</span> Asistente IA
                            <span class="hub-tab-new-pill">PRO</span>
                        </button>
                    </div>

                    <!-- VISTA 1: CENTRO DE MANDO EN VIVO -->
                    <div id="padel-hub-panel" class="hub-panel"></div>

                    <!-- VISTA 2: ASISTENTE INTELIGENTE -->
                    <div id="padel-chat-panel" class="bot-chat-panel is-hidden">
                        <div class="bot-chat-toolbar">
                            <span class="bot-chat-toolbar-label"><i class="fas fa-sparkles"></i> Respuestas en vivo · Pulsa cualquier tema</span>
                            <button type="button" id="bot-clear-chat-btn" class="bot-clear-btn" title="Reiniciar conversación">
                                <i class="fas fa-rotate-right"></i> Limpiar
                            </button>
                        </div>
                        <div id="bot-messages" class="bot-messages"></div>
                        <div class="bot-suggestions" id="bot-suggestions" aria-label="Consultas rápidas del asistente"></div>
                        <div class="bot-input-area">
                            <input type="text" id="bot-input" placeholder="Plazas, tiempo, mi nivel, reglas, sedes...">
                            <button type="button" id="bot-send" class="bot-send-btn" aria-label="Enviar">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', botHTML);
            this.renderSuggestions();
            this.renderPlayerHub();
        }

        switchTab(tab) {
            this.activeTab = tab === 'chat' ? 'chat' : 'hub';
            const hubPanel = document.getElementById('padel-hub-panel');
            const chatPanel = document.getElementById('padel-chat-panel');
            const tabCenter = document.getElementById('hub-tab-center');
            const tabChat = document.getElementById('hub-tab-chat');

            if (hubPanel) hubPanel.classList.toggle('is-hidden', this.activeTab !== 'hub');
            if (chatPanel) chatPanel.classList.toggle('is-hidden', this.activeTab !== 'chat');
            if (tabCenter) {
                tabCenter.classList.toggle('active', this.activeTab === 'hub');
                tabCenter.setAttribute('aria-selected', String(this.activeTab === 'hub'));
            }
            if (tabChat) {
                tabChat.classList.toggle('active', this.activeTab === 'chat');
                tabChat.setAttribute('aria-selected', String(this.activeTab === 'chat'));
            }
            if (this.activeTab === 'hub') {
                this.renderPlayerHub();
            }
        }

        openEvent(id, type = 'americana') {
            this.closeWindow();
            if (window.EventsController && typeof window.EventsController.showInscritosModal === 'function') {
                window.EventsController.showInscritosModal(id, type);
                return;
            }
            const route = type === 'entreno' ? 'entrenos' : 'americanas';
            if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate(route);
            }
        }

        navigateTo(route) {
            this.closeWindow();
            if (route === 'dashboard' && typeof window.goToHome === 'function') {
                window.goToHome();
            } else if (route === 'equipos' && typeof window.openMyTeam === 'function') {
                window.openMyTeam();
            } else if (route === 'chat') {
                window.ChatView?.openInbox?.();
            } else if (route === 'notifications') {
                window.NotificationUi?.toggle?.();
            } else if (window.Router && typeof window.Router.navigate === 'function') {
                window.Router.navigate(route);
            }
        }

        nextTip() {
            this.tipIdx = (this.tipIdx + 1) % this.padelTips.length;
            const tipEl = document.getElementById('hub-tip-text-el');
            if (tipEl) {
                tipEl.innerHTML = this.escape(this.padelTips[this.tipIdx]).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            }
        }

        renderPlayerHub() {
            const container = document.getElementById('padel-hub-panel');
            if (!container) return;

            const user = this.getCurrentUser();
            const firstName = user?.name ? String(user.name).trim().split(/\s+/)[0] : '';
            const subEl = document.getElementById('bot-header-subtitle');
            if (subEl) {
                subEl.innerHTML = firstName
                    ? `<div class="online-dot"></div> Hola, ${this.escape(firstName)} · En vivo`
                    : `<div class="online-dot"></div> Tu motor de juego en vivo`;
            }

            const rawLvl = user?.level ? parseFloat(user.level) : null;
            const lvl = Number.isFinite(rawLvl) ? rawLvl.toFixed(2) : '--';
            const eloProgressPct = Number.isFinite(rawLvl)
                ? Math.min(100, Math.max(8, Math.round(((rawLvl % 0.25) / 0.25) * 100)))
                : 0;
            const streak = Number(user?.streak || user?.winStreak || 0);
            const all = this.getAllActiveEvents();
            const joined = all
                .filter(ev => this.isUserInEvent(ev))
                .sort((a, b) => (this.getEventDateObj(a)?.getTime() || 9e15) - (this.getEventDateObj(b)?.getTime() || 9e15));

            const allOpen = all
                .map(ev => ({
                    ev,
                    stats: this.getEventStats(ev),
                    isJoined: this.isUserInEvent(ev),
                    soloCount: this.getSoloPlayersCount(ev)
                }))
                .filter(x => x.stats.spotsLeft > 0)
                .sort((a, b) => {
                    const aHot = a.stats.spotsLeft <= 3 ? 0 : 1;
                    const bHot = b.stats.spotsLeft <= 3 ? 0 : 1;
                    if (aHot !== bHot) return aHot - bHot;
                    return (this.getEventDateObj(a.ev)?.getTime() || 9e15) - (this.getEventDateObj(b.ev)?.getTime() || 9e15);
                });

            const countAms = allOpen.filter(x => x.ev._kind === 'americana').length;
            const countEnts = allOpen.filter(x => x.ev._kind === 'entreno').length;
            const countHot = allOpen.filter(x => x.stats.spotsLeft <= 3).length;
            const countSolo = allOpen.filter(x => x.soloCount > 0).length;

            // Si el filtro activo ya no tiene resultados, volver a 'all'
            if (
                (this.radarFilter === 'americana' && countAms === 0) ||
                (this.radarFilter === 'entreno' && countEnts === 0) ||
                (this.radarFilter === 'hot' && countHot === 0) ||
                (this.radarFilter === 'solo' && countSolo === 0)
            ) {
                this.radarFilter = 'all';
            }

            let filteredOpen = allOpen;
            if (this.favClub !== 'all') {
                filteredOpen = filteredOpen.filter(x => this.matchesClub(x.ev, this.favClub));
            }
            if (this.radarFilter === 'americana') {
                filteredOpen = filteredOpen.filter(x => x.ev._kind === 'americana');
            } else if (this.radarFilter === 'entreno') {
                filteredOpen = filteredOpen.filter(x => x.ev._kind === 'entreno');
            } else if (this.radarFilter === 'hot') {
                filteredOpen = filteredOpen.filter(x => x.stats.spotsLeft <= 3);
            } else if (this.radarFilter === 'solo') {
                filteredOpen = filteredOpen.filter(x => x.soloCount > 0);
            }

            const radarEvents = filteredOpen.slice(0, 5);

            // Barra de Club / Sede Favorito (guardado en localStorage)
            const clubs = [
                { id: 'all', label: 'Todas' },
                { id: 'prat', label: 'El Prat' },
                { id: 'hospitalet', label: 'Hospitalet' },
                { id: 'delfos', label: 'Delfos' }
            ];
            const clubBarHtml = `
                <div class="hub-club-bar" role="group" aria-label="Sede favorita">
                    <span class="hub-club-label"><i class="fas fa-star"></i> Mi club:</span>
                    <div class="hub-club-pills">
                        ${clubs.map(c => {
                            const active = this.favClub === c.id;
                            return `<button type="button" class="hub-club-pill ${active ? 'active' : ''}" onclick="window.padelBot.setFavClub('${c.id}')">${active && c.id !== 'all' ? '★ ' : ''}${c.label}</button>`;
                        }).join('')}
                    </div>
                </div>
            `;

            // Bloque Próximo Evento Confirmado (Compacto y llamativo)
            let nextEventHtml = '';
            if (joined.length > 0) {
                const ev = joined[0];
                const stats = this.getEventStats(ev);
                const title = this.escape(this.formatEventName(ev.name || 'Evento confirmado', ev));
                const sede = this.escape(ev.sede || ev.location || 'SomosPadel BCN');
                const evType = ev._kind === 'entreno' ? 'entreno' : 'americana';
                const safeId = this.escape(ev.id || '');
                nextEventHtml = `
                    <div class="hub-next-card is-confirmed" onclick="window.padelBot.openEvent('${safeId}', '${evType}')">
                        <div class="hub-next-top">
                            <span class="hub-next-badge">${evType === 'entreno' ? '🎾 PRÓXIMO ENTRENO' : '🏆 PRÓXIMA AMERICANA'}</span>
                            <span class="hub-next-countdown">${this.escape(this.getCountdownLabel(ev))}</span>
                        </div>
                        <div class="hub-next-row">
                            <div class="hub-next-copy">
                                <div class="hub-next-title">${title}</div>
                                <div class="hub-next-meta">${this.escape(this.getShortDate(ev))} · ${this.escape(ev.time || '10:00')} · ${sede} · ${stats.playersCount}/${stats.maxP}</div>
                            </div>
                            <button type="button" class="hub-next-cta" onclick="event.stopPropagation(); window.padelBot.openEvent('${safeId}', '${evType}')">
                                <span>Entrar</span>
                                <i class="fas fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                `;
            } else {
                const openTotal = allOpen.length;
                const hotLead = allOpen.find(x => x.stats.spotsLeft <= 3);
                const bannerTitle = hotLead
                    ? `¡Últimas ${hotLead.stats.spotsLeft} plaza${hotLead.stats.spotsLeft === 1 ? '' : 's'} libres!`
                    : '¡Salta a pista esta semana!';
                const bannerMeta = hotLead
                    ? `${this.escape(this.formatEventName(hotLead.ev.name || 'Evento', hotLead.ev))} · Reserva en 1 clic`
                    : 'Entrenos y americanas listos en 1 clic';
                const bannerAction = hotLead
                    ? `window.padelBot.openEvent('${this.escape(hotLead.ev.id || '')}', '${hotLead.ev._kind === 'entreno' ? 'entreno' : 'americana'}')`
                    : `window.padelBot.navigateTo('entrenos')`;
                nextEventHtml = `
                    <div class="hub-next-card is-empty" onclick="${bannerAction}">
                        <div class="hub-next-top">
                            <span class="hub-next-badge">⚡ SIN PARTIDO AÚN</span>
                            <span class="hub-next-countdown">${openTotal > 0 ? `${openTotal} con plazas` : 'Cartelera activa'}</span>
                        </div>
                        <div class="hub-next-row">
                            <div class="hub-next-copy">
                                <div class="hub-next-title">${bannerTitle}</div>
                                <div class="hub-next-meta">${bannerMeta}</div>
                            </div>
                            <button type="button" class="hub-next-cta" onclick="event.stopPropagation(); ${bannerAction}">
                                <span>${hotLead ? 'Reservar' : 'Explorar'}</span>
                                <i class="fas fa-bolt"></i>
                            </button>
                        </div>
                    </div>
                `;
            }

            // Chips de filtro en vivo para el Radar
            const filterChips = [
                { id: 'all', label: `Todos`, count: allOpen.length, show: allOpen.length > 0 },
                { id: 'hot', label: `🔥 Últimas`, count: countHot, show: countHot > 0 },
                { id: 'americana', label: `🎾 Americanas`, count: countAms, show: countAms > 0 },
                { id: 'entreno', label: `🏋️ Entrenos`, count: countEnts, show: countEnts > 0 },
                { id: 'solo', label: `🤝 Sin pareja`, count: countSolo, show: countSolo > 0 }
            ].filter(f => f.show);

            const filtersHtml = filterChips.length > 1 ? `
                <div class="hub-radar-filters" role="group" aria-label="Filtrar eventos">
                    ${filterChips.map(f => `
                        <button type="button" class="hub-filter-pill ${this.radarFilter === f.id ? 'active' : ''}" onclick="window.padelBot.setRadarFilter('${f.id}')">
                            <span>${f.label}</span>
                            <span class="hub-filter-count">${f.count}</span>
                        </button>
                    `).join('')}
                </div>
            ` : '';

            // Bloque Radar de Plazas Abiertas con Date Chip + Barra + Parejas
            let radarHtml = '';
            if (radarEvents.length > 0) {
                radarHtml = radarEvents.map(({ ev, stats, isJoined, soloCount }) => {
                    const isHot = stats.spotsLeft <= 3;
                    const isEnt = ev._kind === 'entreno';
                    const title = this.escape(this.formatEventName(ev.name || (isEnt ? 'Entreno' : 'Americana'), ev));
                    const sede = this.escape(ev.sede || ev.location || 'SomosPadel');
                    const safeId = this.escape(ev.id || '');
                    const dateParts = this.getDateParts(ev);
                    const fillPct = stats.maxP > 0 ? Math.min(100, Math.max(8, Math.round((stats.playersCount / stats.maxP) * 100))) : 0;
                    const spotsText = stats.spotsLeft === 1 ? '🔥 ¡1 plaza!' : (isHot ? `🔥 ¡${stats.spotsLeft} plazas!` : `${stats.spotsLeft} libres`);
                    return `
                        <div class="hub-event-card ${isHot ? 'is-hot' : ''} ${isEnt ? 'is-entreno-card' : 'is-americana-card'}" onclick="window.padelBot.openEvent('${safeId}', '${isEnt ? 'entreno' : 'americana'}')">
                            <div class="hub-ev-datebox ${isEnt ? 'is-entreno' : ''} ${isHot ? 'is-hot' : ''}">
                                <span class="hub-ev-day">${this.escape(dateParts.day)}</span>
                                <span class="hub-ev-month">${this.escape(dateParts.month)}</span>
                                <span class="hub-ev-time">${this.escape(ev.time || '')}</span>
                            </div>
                            <div class="hub-ev-info">
                                <div class="hub-ev-tags">
                                    <span class="hub-ev-type ${isEnt ? 'is-entreno' : ''}">${isEnt ? 'Entreno' : 'Americana'}</span>
                                    <span class="hub-ev-spots ${isHot ? 'is-hot' : ''}">${!isHot ? '<span class="hub-spots-dot"></span>' : ''}${spotsText}</span>
                                    ${isJoined ? '<span class="hub-ev-joined-pill">✓ Inscrito</span>' : ''}
                                    ${soloCount > 0 ? `<span class="hub-ev-solo-pill">🤝 ${soloCount} sin pareja</span>` : ''}
                                </div>
                                <div class="hub-ev-name">${title}</div>
                                <div class="hub-ev-meta"><i class="fas fa-map-marker-alt"></i> ${sede}</div>
                                <div class="hub-ev-bar-row">
                                    <div class="hub-ev-progress"><span class="hub-ev-progress-fill ${isHot ? 'is-hot' : ''}" style="width:${fillPct}%"></span></div>
                                    <span class="hub-ev-count">${stats.playersCount}/${stats.maxP}</span>
                                </div>
                            </div>
                            <button type="button" class="hub-ev-btn ${isJoined ? 'is-joined-btn' : 'is-express-btn'}" onclick="event.stopPropagation(); ${isJoined ? `window.padelBot.openEvent('${safeId}', '${isEnt ? 'entreno' : 'americana'}')` : `window.padelBot.quickJoinEvent('${safeId}', '${isEnt ? 'entreno' : 'americana'}')`}" aria-label="${isJoined ? `Ver ${title}` : `Apuntarme a ${title}`}">
                                <span>${isJoined ? 'Ver' : '⚡ 1-Clic'}</span>
                                <i class="fas ${isJoined ? 'fa-arrow-right' : 'fa-bolt'}"></i>
                            </button>
                        </div>
                    `;
                }).join('');
            } else if (this.favClub !== 'all') {
                radarHtml = `
                    <div class="hub-event-card" onclick="window.padelBot.setFavClub('all')">
                        <div class="hub-ev-info">
                            <div class="hub-ev-name">Sin plazas abiertas en esta sede ahora</div>
                            <div class="hub-ev-meta">Pulsa aquí para ver las ${allOpen.length} convocatorias en todas las sedes</div>
                        </div>
                        <button type="button" class="hub-ev-btn"><span>Ver todas</span><i class="fas fa-arrow-right"></i></button>
                    </div>
                `;
            } else {
                radarHtml = `
                    <div class="hub-event-card" onclick="window.padelBot.navigateTo('americanas')">
                        <div class="hub-ev-info">
                            <div class="hub-ev-name">Todo completo ahora mismo 🔥</div>
                            <div class="hub-ev-meta">Entra a cartelera para apuntarte en lista de reserva</div>
                        </div>
                        <button type="button" class="hub-ev-btn"><span>Ver</span><i class="fas fa-arrow-right"></i></button>
                    </div>
                `;
            }

            const tipText = this.escape(this.padelTips[this.tipIdx]).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

            container.innerHTML = `
                <!-- 1. TU PULSO HOY -->
                <div class="hub-pulse-grid">
                    <div class="hub-kpi hub-kpi-elo" onclick="window.padelBot.navigateTo('ranking')" title="Ver mi ranking">
                        <div class="hub-kpi-icon">🏆</div>
                        <div class="hub-kpi-val">${this.escape(lvl)}</div>
                        <div class="hub-kpi-lbl">Nivel ELO</div>
                        ${Number.isFinite(rawLvl) ? `<div class="hub-kpi-mini-bar"><span style="width:${eloProgressPct}%"></span></div>` : ''}
                    </div>
                    <div class="hub-kpi hub-kpi-streak ${streak > 0 ? 'has-streak' : ''}" onclick="window.padelBot.navigateTo('ranking')" title="Ver mi racha">
                        <div class="hub-kpi-icon">🔥</div>
                        <div class="hub-kpi-val">${streak}</div>
                        <div class="hub-kpi-lbl">Racha</div>
                    </div>
                    <div class="hub-kpi hub-kpi-joined ${joined.length > 0 ? 'has-joined' : ''}" onclick="window.padelBot.navigateTo('entrenos')" title="Mis eventos activos">
                        <div class="hub-kpi-icon">📅</div>
                        <div class="hub-kpi-val">${joined.length}</div>
                        <div class="hub-kpi-lbl">Inscrito</div>
                    </div>
                </div>

                <!-- 2. TU PRÓXIMA CITA / CTA COMPACTO -->
                ${nextEventHtml}

                <!-- 3. RADAR EN VIVO DE PLAZAS -->
                <div class="hub-radar-section">
                    <div class="hub-section-head">
                        <span class="hub-section-title"><span class="hub-live-ping"></span> RADAR DE PLAZAS EN VIVO</span>
                        <button type="button" class="hub-section-link" onclick="window.padelBot.navigateTo('americanas')">Ver todo <i class="fas fa-chevron-right"></i></button>
                    </div>
                    ${clubBarHtml}
                    ${filtersHtml}
                    <div class="hub-radar-list">${radarHtml}</div>
                </div>

                <!-- 4. RESUMEN: TU SEMANA EN PISTA -->
                ${this.renderWeeklySummary(all, joined, rawLvl, streak)}

                <!-- 4. ACCESOS DIRECTOS -->
                <div class="bot-quick-nav" aria-label="Accesos rápidos de la app">
                    <div class="bqn-title"><i class="fas fa-bolt"></i> ACCESO DIRECTO A TODA LA APP</div>
                    <div class="bqn-grid">
                        <button type="button" class="bqn-item bqn-hub" onclick="window.padelBot.navigateTo('dashboard')"><i class="fas fa-home"></i><span>Inicio</span></button>
                        <button type="button" class="bqn-item bqn-americanas" onclick="window.padelBot.navigateTo('americanas')"><i class="fas fa-trophy"></i><span>Americanas</span></button>
                        <button type="button" class="bqn-item bqn-entrenos" onclick="window.padelBot.navigateTo('entrenos')"><i class="fas fa-dumbbell"></i><span>Entrenos</span></button>
                        <button type="button" class="bqn-item bqn-ranking" onclick="window.padelBot.navigateTo('ranking')"><i class="fas fa-medal"></i><span>Ranking</span></button>
                        <button type="button" class="bqn-item bqn-equipos" onclick="window.padelBot.navigateTo('equipos')"><i class="fas fa-users"></i><span>Equipos</span></button>
                        <button type="button" class="bqn-item bqn-matches" onclick="window.padelBot.navigateTo('open_matches')"><i class="fas fa-table-tennis"></i><span>Partidos</span></button>
                        <button type="button" class="bqn-item bqn-chat" onclick="window.padelBot.navigateTo('chat')"><i class="fas fa-comment-dots"></i><span>Mensajes</span></button>
                        <button type="button" class="bqn-item bqn-notifs" onclick="window.padelBot.navigateTo('notifications')"><i class="fas fa-bell"></i><span>Avisos</span></button>
                        <button type="button" class="bqn-item bqn-tienda" onclick="window.padelBot.navigateTo('tienda')"><i class="fas fa-store"></i><span>Tienda</span></button>
                    </div>
                </div>

                <!-- 5. TIP TÁCTICO DEL DÍA -->
                <div class="hub-tip-card">
                    <div class="hub-section-head" style="margin-bottom: 0;">
                        <span class="hub-section-title">💡 TIP TÁCTICO DEL DÍA</span>
                        <button type="button" class="hub-section-link" onclick="window.padelBot.nextTip()">Otro tip 🎲</button>
                    </div>
                    <div id="hub-tip-text-el" class="hub-tip-text">${tipText}</div>
                </div>
            `;
        }

        addEventListeners() {
            const closeBtn = document.getElementById('bot-close-btn');
            const shareBtn = document.getElementById('bot-share-btn');
            const clearBtn = document.getElementById('bot-clear-chat-btn');
            const backdrop = document.getElementById('padel-bot-backdrop');
            if (closeBtn) closeBtn.addEventListener('click', () => this.closeWindow());
            if (shareBtn) shareBtn.addEventListener('click', () => this.shareCentroWhatsApp());
            if (clearBtn) clearBtn.addEventListener('click', () => this.clearChat());
            if (backdrop) backdrop.addEventListener('click', () => this.closeWindow());

            document.querySelectorAll('[data-hub-tab]').forEach(btn => {
                btn.addEventListener('click', () => {
                    this.switchTab(btn.getAttribute('data-hub-tab'));
                });
            });

            const sendBtn = document.getElementById('bot-send');
            const input = document.getElementById('bot-input');
            const sugg = document.getElementById('bot-suggestions');

            if (sendBtn) sendBtn.addEventListener('click', () => this.handleUserInput());
            if (input) {
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') this.handleUserInput();
                });
            }
            if (sugg) {
                sugg.addEventListener('click', (e) => {
                    const tag = e.target.closest('.suggestion-tag');
                    if (tag) {
                        this.handleUserInput(tag.innerText);
                    }
                });
            }
        }

        clearChat() {
            const container = document.getElementById('bot-messages');
            if (container) container.innerHTML = '';
            this.welcomeMessage(true);
        }

        shareCentroWhatsApp() {
            const url = window.location.origin + window.location.pathname;
            const text = `🎾 ¡Ey! Prueba el Centro SomosPadel BCN y su Pelotita Asistente IA 🤖\nPuedes ver últimas plazas en vivo, el tiempo en pistas, buscar pareja y apuntarte en 1 clic:\n👉 ${url}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }

        openInTab(tab = 'hub', initialQuery = null) {
            const bubble = document.getElementById('padel-ball-bubble');
            if (bubble) bubble.classList.remove('show');
            window.PlayerView?.haptic?.(16);

            if (!this.isOpen) {
                this.isOpen = true;
                this.renderPlayerHub();
                this.updateBallBadge();
                document.getElementById('padel-bot-window')?.classList.add('open');
                document.getElementById('padel-bot-backdrop')?.classList.add('open');
                document.getElementById('header-padel-hub-btn')?.classList.add('active');
            }

            this.switchTab(tab === 'chat' ? 'chat' : 'hub');

            if (initialQuery && typeof initialQuery === 'string') {
                setTimeout(() => {
                    this.handleUserInput(initialQuery);
                }, 180);
            }
        }

        closeWindow() {
            this.isOpen = false;
            document.getElementById('padel-bot-window')?.classList.remove('open');
            document.getElementById('padel-bot-backdrop')?.classList.remove('open');
            document.getElementById('header-padel-hub-btn')?.classList.remove('active');
        }

        toggleWindow() {
            this.isOpen = !this.isOpen;
            if (this.isOpen) {
                this.renderPlayerHub();
                this.updateBallBadge();
            }
            document.getElementById('padel-bot-window')?.classList.toggle('open', this.isOpen);
            document.getElementById('padel-bot-backdrop')?.classList.toggle('open', this.isOpen);
            document.getElementById('header-padel-hub-btn')?.classList.toggle('active', this.isOpen);
        }

        welcomeMessage(immediate = false) {
            const show = () => {
                const user = this.getCurrentUser();
                const name = user?.name ? user.name.split(' ')[0] : '';
                const hi = name ? `¡Hola **${name}**! 👋` : '¡Hola! 👋';
                this.addMessage(
                    'bot',
                    `${hi} Soy tu **Pelotita SomosPadel**.\n\nPregúntame por **últimas plazas**, **planes de hoy y finde**, **eventos para tu nivel**, **tiempo en pistas**, **quién busca pareja**, **reglas/ELO**, **calentamiento** o **tips tácticos**. ¡Cada respuesta trae botones directos!`
                );
            };
            if (immediate) show();
            else setTimeout(show, 600);
        }

        addMessage(sender, text, isRawHtml = false) {
            const container = document.getElementById('bot-messages');
            if (!container) return;
            const msgDiv = document.createElement('div');
            msgDiv.className = `msg msg-${sender}`;
            if (isRawHtml) {
                msgDiv.innerHTML = text;
            } else {
                const safe = this.escape(text);
                msgDiv.innerHTML = safe
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\n/g, '<br>');
            }
            container.appendChild(msgDiv);
            container.scrollTop = container.scrollHeight;
        }

        renderSuggestions() {
            const container = document.getElementById('bot-suggestions');
            if (!container) return;
            container.innerHTML = this.suggestions
                .map(s => `<div class="suggestion-tag">${this.escape(s)}</div>`)
                .join('');
        }

        renderInlineEventCards(events, emptyText) {
            if (!events.length) return { text: emptyText, html: false };
            const cards = events.slice(0, 5).map(ev => {
                const { playersCount, maxP, spotsLeft } = this.getEventStats(ev);
                const isEnt = ev._kind === 'entreno';
                const isJoined = this.isUserInEvent(ev);
                const title = this.escape(this.formatEventName(ev.name || 'Evento', ev));
                const sede = this.escape(ev.sede || ev.location || 'SomosPadel');
                const estado = spotsLeft > 0 ? `🟢 ${spotsLeft} libres` : '🔴 Completo';
                const safeId = this.escape(ev.id || '');
                const evType = isEnt ? 'entreno' : 'americana';
                const actionBtn = (!isJoined && spotsLeft > 0)
                    ? `<div style="display:flex; gap:5px; flex-shrink:0;">
                           <button type="button" class="bot-inline-btn bot-inline-btn-express" onclick="window.padelBot.quickJoinEvent('${safeId}', '${evType}')">⚡ 1-Clic</button>
                           <button type="button" class="bot-inline-btn" onclick="window.padelBot.openEvent('${safeId}', '${evType}')">Ver</button>
                       </div>`
                    : `<button type="button" class="bot-inline-btn" onclick="window.padelBot.openEvent('${safeId}', '${evType}')">${isJoined ? '✓ Ver' : 'Abrir →'}</button>`;
                return `
                    <div class="bot-inline-card">
                        <div style="min-width:0;">
                            <div style="font-weight:900; font-size:0.78rem; color:#0f172a;">${title}</div>
                            <div style="font-size:0.68rem; color:#475569;">📅 ${this.escape(this.getShortDate(ev))} ${this.escape(ev.time || '')} · ${sede} · ${playersCount}/${maxP} (${estado})</div>
                        </div>
                        ${actionBtn}
                    </div>
                `;
            }).join('');
            return { text: cards, html: true };
        }

        async handleUserInput(textOverride = null) {
            try {
                if (this.activeTab !== 'chat') this.switchTab('chat');
                const input = document.getElementById('bot-input');
                const val = (textOverride || (input ? input.value : '') || '').trim();
                if (!val) return;
                if (input && !textOverride) input.value = '';
                this.addMessage('user', val);

                const result = await this.processAI(val);
                setTimeout(() => {
                    if (typeof result === 'string') {
                        this.addMessage('bot', result, false);
                    } else {
                        this.addMessage('bot', result.text, Boolean(result.html));
                    }
                }, 240);
            } catch (e) {
                console.error('[PadelMascotBot] Error:', e);
                this.addMessage('bot', 'Ups, me he comido un cristal 😵 Prueba a preguntarme de otra forma.');
            }
        }

        async processAI(query) {
            const q = this.normalize(query);
            const user = this.getCurrentUser();
            const ams = this.getActiveAmericanas();
            const ents = this.getActiveEntrenos();
            const all = [...ents, ...ams];

            if (q === 'hola' || q === 'buenos dias' || q === 'buenas tardes' || q === 'bon dia') {
                return '¡Hola crack! 👋 Pregúntame por **últimas plazas**, **hoy y finde**, **para mi nivel**, **tiempo en pistas**, **tus inscripciones**, **quién busca pareja**, **reglas/ELO**, **calentamiento** o un **tip de pádel**.';
            }

            if (q.includes('invitar') || q.includes('compartir') || q.includes('whatsapp') || q.includes('amigo')) {
                return {
                    text: `<div><strong>📲 ¡Trae a tu compi a SomosPadel BCN!</strong><br>Comparte la app y el Asistente IA por WhatsApp en un toque para que vea plazas libres y se apunte contigo.</div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Enviar invitación por WhatsApp</span>
                        <button type="button" class="bot-inline-btn bot-inline-btn-wa" onclick="window.padelBot.shareCentroWhatsApp()"><i class="fab fa-whatsapp"></i> Compartir →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('tiempo') || q.includes('clima') || q.includes('lluvia') || q.includes('viento') || q.includes('meteo') || q.includes('llueve')) {
                try {
                    if (window.WeatherService && typeof window.WeatherService.getDashboardWeather === 'function') {
                        const list = await window.WeatherService.getDashboardWeather();
                        if (Array.isArray(list) && list.length > 0) {
                            const cards = list.map(w => {
                                const estado = w.isPropitious ? '🟢 Ideal para jugar' : '⚠️ Ojo al clima';
                                const wind = w.wind !== undefined ? `${w.wind} km/h` : '--';
                                const rain = w.rainProb !== undefined ? `${w.rainProb}% lluvia` : '--';
                                return `
                                    <div class="bot-inline-card">
                                        <div style="min-width:0;">
                                            <div style="font-weight:900; font-size:0.78rem; color:#0f172a;">${this.escape(w.icon || '🌤️')} ${this.escape(w.name || 'Sede')} · ${this.escape(String(w.temp ?? '--'))}°C</div>
                                            <div style="font-size:0.68rem; color:#475569;">💨 ${this.escape(wind)} · 🌧️ ${this.escape(rain)} · ${estado}</div>
                                        </div>
                                    </div>
                                `;
                            }).join('');
                            return {
                                text: `<div><strong>🌤️ Estado actual en nuestras pistas:</strong></div>${cards}<div style="font-size:0.72rem; color:#475569; margin-top:6px;">💡 <em>Consejo:</em> Con viento lateral, reduce los globos altos y prioriza golpes tensos al centro.</div>`,
                                html: true
                            };
                        }
                    }
                } catch (err) {
                    console.warn('[PadelMascotBot] Weather error:', err);
                }
                return '🌤️ Ahora mismo no pude conectar con el radar meteorológico. Entra en cualquier evento para ver la previsión hora a hora de esa pista.';
            }

            if (q.includes('hoy') || q.includes('manana') || q.includes('finde') || q.includes('fin de semana') || q.includes('sabado') || q.includes('domingo')) {
                const now = new Date();
                const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
                const endWindow = new Date(startToday.getTime() + 4 * 86400000);
                const upcoming = all
                    .filter(ev => {
                        const d = this.getEventDateObj(ev);
                        if (!d) return false;
                        const dow = d.getDay(); // 0 Dom, 6 Sab
                        const isWeekend = dow === 0 || dow === 6;
                        return (d >= startToday && d <= endWindow) || (isWeekend && d >= startToday && (d.getTime() - startToday.getTime()) <= 7 * 86400000);
                    })
                    .sort((a, b) => (this.getEventDateObj(a)?.getTime() || 9e15) - (this.getEventDateObj(b)?.getTime() || 9e15));

                if (!upcoming.length) {
                    return '📆 No veo eventos programados para hoy o este fin de semana ahora mismo. Pulsa **🔥 Últimas plazas** para ver toda la cartelera próxima.';
                }
                const header = `<div><strong>📆 Planes para hoy y este finde (${upcoming.length}):</strong></div>`;
                const cards = this.renderInlineEventCards(upcoming, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('para mi nivel') || q.includes('recomend') || q.includes('mi categoria')) {
                const rawLvl = user?.level ? parseFloat(user.level) : null;
                const openEvs = all.filter(ev => this.getEventStats(ev).spotsLeft > 0);
                if (!openEvs.length) {
                    return '🎯 Ahora mismo no hay eventos con plazas libres para recomendarte. Revisa la cartelera en unos minutos.';
                }
                if (!Number.isFinite(rawLvl)) {
                    const header = `<div><strong>🎯 Eventos recomendados con plazas abiertas:</strong><br><span style="font-size:0.72rem; color:#475569;">Inicia sesión con tu perfil para afinar por tu nivel ELO exacto.</span></div>`;
                    const cards = this.renderInlineEventCards(openEvs, '');
                    return { text: header + cards.text, html: true };
                }
                const scored = openEvs.map(ev => {
                    const minL = parseFloat(ev.min_level ?? ev.level_min ?? ev.minLevel ?? 0);
                    const maxL = parseFloat(ev.max_level ?? ev.level_max ?? ev.maxLevel ?? 7);
                    const inRange = (!Number.isNaN(minL) && !Number.isNaN(maxL)) ? (rawLvl >= minL - 0.35 && rawLvl <= maxL + 0.35) : true;
                    const mid = (!Number.isNaN(minL) && !Number.isNaN(maxL) && maxL < 7) ? (minL + maxL) / 2 : rawLvl;
                    const dist = Math.abs(rawLvl - mid);
                    return { ev, inRange, dist };
                }).sort((a, b) => {
                    if (a.inRange !== b.inRange) return a.inRange ? -1 : 1;
                    return a.dist - b.dist;
                }).map(x => x.ev);

                const header = `<div><strong>🎯 Recomendados para tu nivel ELO ${rawLvl.toFixed(2)}:</strong></div>`;
                const cards = this.renderInlineEventCards(scored, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('partido abierto') || q.includes('partidos abiertos') || q.includes('open match') || q.includes('pachanga')) {
                return {
                    text: `<div><strong>⚡ Partidos Abiertos SomosPadel</strong><br>Únete a partidos de 4 jugadores de tu nivel o crea el tuyo propio en tu sede favorita.</div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Explorar o crear partido abierto</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.navigateTo('open_matches')">Ir a Partidos →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('equipo') || q.includes('liga') || q.includes('summa') || q.includes('temporada') || q.includes('capitan')) {
                return {
                    text: `<div><strong>👥 Equipos Oficiales · Liga SummaPadel 2027</strong><br>Consulta tu equipo, convocatorias o pre-inscríbete para defender los colores de SomosPadel BCN.</div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Mi Equipo y Convocatorias</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.navigateTo('equipos')">Mi Equipo →</button>
                    </div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Pre-inscripción Liga 2027</span>
                        <button type="button" class="bot-inline-btn bot-inline-btn-express" onclick="window.padelBot.closeWindow(); window.SeasonCampaignView && window.SeasonCampaignView.openModal('equipos')">Apuntarme →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('tienda') || q.includes('pala') || q.includes('ropa') || q.includes('camiseta') || q.includes('comprar') || q.includes('grip')) {
                return {
                    text: `<div><strong>🛍️ Tienda Oficial SomosPadel</strong><br>Equipaciones oficiales, palas, overgrips, bolas y material seleccionado para nuestros jugadores.</div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Ver catálogo del club</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.navigateTo('tienda')">Abrir Tienda →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('regla') || q.includes('puntuacion') || q.includes('punto de oro') || q.includes('twister') || q.includes('pozo') || q.includes('como funciona')) {
                return `⚖️ **Guía rápida SomosPadel:**\n\n• **Punto de Oro:** Con 40-40, la pareja al resto elige lado (drive o revés) y quien gana ese punto gana el juego.\n• **Americana / Twister:** Rotas de pista y rivales cada ronda; suma juegos a favor para subir de pista (formato Pozo/Rey de Pista).\n• **Nivel ELO:** Sube cuando ganas a parejas de igual o mayor nivel y se ajusta automáticamente al cerrar cada evento.`;
            }

            if (q.includes('precio') || q.includes('cuanto cuesta') || q.includes('pagar') || q.includes('pago') || q.includes('bizum') || q.includes('tarifa') || q.includes('euros')) {
                const priced = all.filter(ev => ev.price_members || ev.price_external || ev.price).slice(0, 4);
                let priceCards = '';
                if (priced.length > 0) {
                    priceCards = priced.map(ev => {
                        const isEnt = ev._kind === 'entreno';
                        const title = this.escape(this.formatEventName(ev.name || 'Evento', ev));
                        const pMem = ev.price_members ?? ev.price ?? null;
                        const pExt = ev.price_external ?? null;
                        const priceTxt = (pMem && pExt && String(pMem) !== String(pExt))
                            ? `Socios ${pMem}€ · Externos ${pExt}€`
                            : `${pMem || pExt}€`;
                        const safeId = this.escape(ev.id || '');
                        return `
                            <div class="bot-inline-card">
                                <div style="min-width:0;">
                                    <div style="font-weight:900; font-size:0.77rem; color:#0f172a;">${title}</div>
                                    <div style="font-size:0.68rem; color:#475569;">💶 ${this.escape(priceTxt)} · 📅 ${this.escape(this.getShortDate(ev))}</div>
                                </div>
                                <button type="button" class="bot-inline-btn" onclick="window.padelBot.openEvent('${safeId}', '${isEnt ? 'entreno' : 'americana'}')">Ver →</button>
                            </div>
                        `;
                    }).join('');
                }
                return {
                    text: `<div><strong>💶 Precios y pagos en SomosPadel BCN:</strong><br>• Cada americana o entreno indica su tarifa exacta (con descuento para socios/habituales) dentro de su ficha.<br>• El pago se realiza según las indicaciones de la convocatoria (club / Bizum / organización).</div>${priceCards}
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Ver cartelera completa de eventos</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.navigateTo('americanas')">Cartelera →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('cancelar') || q.includes('baja') || q.includes('anular') || q.includes('no puedo ir') || q.includes('devolucion') || q.includes('suplente')) {
                const waUrl = 'https://wa.me/34649219350?text=' + encodeURIComponent('Hola SomosPadel BCN! Necesito gestionar una baja o suplente en un evento.');
                return {
                    text: `<div><strong>🔄 Bajas, cancelaciones y SOS Suplentes:</strong><br>• Si no puedes asistir, avisa con la <strong>máxima antelación posible</strong> para poder cubrir tu plaza sin afectar a las pistas.<br>• Desde la ficha de tu evento puedes revisar tu inscripción o avisar directamente a la organización para activar un suplente.</div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Revisar mis inscripciones</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.handleUserInput('¿Cuándo juego?')">Mis eventos →</button>
                    </div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Avisar a Organización por WhatsApp</span>
                        <button type="button" class="bot-inline-btn bot-inline-btn-wa" onclick="window.open('${waUrl}', '_blank', 'noopener')"><i class="fab fa-whatsapp"></i> Avisar →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('contacto') || q.includes('telefono') || q.includes('organizacion') || q.includes('soporte') || q.includes('ayuda') || q.includes('duda') || q.includes('instagram')) {
                const waUrl = 'https://wa.me/34649219350?text=' + encodeURIComponent('Hola SomosPadel BCN! Tengo una consulta desde el Asistente IA de la app.');
                const igUrl = 'https://www.instagram.com/somospadelbarcelona_/?hl=es';
                return {
                    text: `<div><strong>📞 Contacto Oficial SomosPadel BCN:</strong><br>Estamos aquí para ayudarte con inscripciones, nivel, equipos o cualquier duda.</div>
                    <div class="bot-inline-card">
                        <div style="min-width:0;">
                            <div style="font-weight:900; font-size:0.77rem; color:#0f172a;">WhatsApp Organización</div>
                            <div style="font-size:0.68rem; color:#475569;">+34 649 21 93 50 · Respuesta rápida</div>
                        </div>
                        <button type="button" class="bot-inline-btn bot-inline-btn-wa" onclick="window.open('${waUrl}', '_blank', 'noopener')"><i class="fab fa-whatsapp"></i> Escribir →</button>
                    </div>
                    <div class="bot-inline-card">
                        <div style="min-width:0;">
                            <div style="font-weight:900; font-size:0.77rem; color:#0f172a;">Instagram SomosPadel BCN</div>
                            <div style="font-size:0.68rem; color:#475569;">@somospadelbarcelona_ · Fotos y novedades</div>
                        </div>
                        <button type="button" class="bot-inline-btn" onclick="window.open('${igUrl}', '_blank', 'noopener')">Abrir →</button>
                    </div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Chat interno de la app</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.navigateTo('chat')">Mensajes →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('calentamiento') || q.includes('calentar') || q.includes('estirar') || q.includes('lesion') || q.includes('rutina')) {
                return `🔥 **Calentamiento exprés (5 min antes de pista):**\n\n1️⃣ **1 min:** Rotaciones de tobillos, rodillas y cadera.\n2️⃣ **1 min:** Círculos de hombros + movilidad de muñecas con la pala.\n3️⃣ **1 min:** Desplazamientos laterales cortos + *split-step* en el sitio.\n4️⃣ **2 min en pista:** Peloteo cruzado suave de fondo → 10 voleas controladas → 4 bandejas al 60%.\n\n💪 ¡Listo para salir enchufado desde el primer juego!`;
            }

            if (q.includes('tip') || q.includes('consejo') || q.includes('truco') || q.includes('tactica')) {
                const tip = this.padelTips[Math.floor(Math.random() * this.padelTips.length)];
                return `💡 **Consejo de la Pelotita:**\n\n${tip}`;
            }

            if (q.includes('mensaje') || q.includes('chat')) {
                setTimeout(() => this.navigateTo('chat'), 450);
                return '💬 Abriendo tu bandeja de **Mensajes**...';
            }

            if (q.includes('notific') || q.includes('aviso')) {
                setTimeout(() => this.navigateTo('notifications'), 450);
                return '🔔 Abriendo tu centro de **Avisos**...';
            }

            if (q.includes('ultima') || q.includes('libre') || q.includes('hueco') || q.includes('plaza')) {
                const withSpots = all
                    .filter(ev => this.getEventStats(ev).spotsLeft > 0)
                    .sort((a, b) => this.getEventStats(a).spotsLeft - this.getEventStats(b).spotsLeft);
                if (!withSpots.length) {
                    return '🔥 ¡Ahora mismo está todo completo! Puedes entrar en cartelera para apuntarte en lista de reserva.';
                }
                const header = `<div><strong>🔥 Convocatorias con plazas libres (${withSpots.length}):</strong></div>`;
                const cards = this.renderInlineEventCards(withSpots, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('pareja') || q.includes('compi') || q.includes('companero') || q.includes('solo')) {
                const withSolos = all.filter(ev => {
                    const list = ev.players || ev.registeredPlayers || [];
                    return list.some(p => typeof p === 'object' && !p.partner_id && !p.partner_name && !p.pair_id);
                });
                if (!withSolos.length) {
                    return '🤝 Ahora mismo no veo jugadores sueltos buscando pareja en los eventos activos. Entra en cualquier evento desde **Mi Centro** para comprobarlo.';
                }
                const header = `<div><strong>🤝 Eventos con jugadores buscando pareja (${withSolos.length}):</strong></div>`;
                const cards = this.renderInlineEventCards(withSolos, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('inscrip') || q.includes('apuntado') || q.includes('mis partidos') || q.includes('cuando juego')) {
                const joined = all.filter(ev => this.isUserInEvent(ev));
                if (!joined.length) {
                    return '📅 Ahora mismo no apareces inscrito en ningún entreno o americana próxima.\n\nCambia a **⚡ Mi Centro** arriba para ver el Radar de Plazas en vivo y apuntarte en 1 clic.';
                }
                const header = `<div><strong>✅ Estás inscrito en ${joined.length} evento(s):</strong></div>`;
                const cards = this.renderInlineEventCards(joined, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('nivel') || q.includes('ranking') || q.includes('elo') || q.includes('racha')) {
                const lvl = user?.level ? parseFloat(user.level).toFixed(2) : '--';
                const streak = Number(user?.streak || user?.winStreak || 0);
                return {
                    text: `<div><strong>🏆 Tu ficha en vivo:</strong><br>• Nivel ELO: <strong>${this.escape(lvl)}</strong><br>• Racha actual: <strong>${streak > 0 ? `🔥 ${streak}` : 'Sin racha activa'}</strong></div>
                    <div class="bot-inline-card">
                        <span style="font-size:0.75rem; font-weight:800;">Ver clasificación completa</span>
                        <button type="button" class="bot-inline-btn" onclick="window.padelBot.navigateTo('ranking')">Ir al Ranking →</button>
                    </div>`,
                    html: true
                };
            }

            if (q.includes('delfos') || q.includes('cornella') || q.includes('prat') || q.includes('hospitalet') || q.includes('sede')) {
                let filtered = all;
                let sedeLabel = 'todas las sedes';
                if (q.includes('delfos') && !q.includes('prat') && !q.includes('hosp')) {
                    filtered = all.filter(e => this.normalize(`${e.sede || ''} ${e.location || ''} ${e.name || ''}`).match(/delfos|cornella/));
                    sedeLabel = 'Delfos / Cornellà';
                } else if (q.includes('cornella') && !q.includes('prat') && !q.includes('hosp')) {
                    filtered = all.filter(e => this.normalize(`${e.sede || ''} ${e.location || ''} ${e.name || ''}`).match(/delfos|cornella/));
                    sedeLabel = 'Delfos / Cornellà';
                } else if (q.includes('prat') && !q.includes('delfos') && !q.includes('hosp')) {
                    filtered = all.filter(e => this.normalize(`${e.sede || ''} ${e.location || ''} ${e.name || ''}`).includes('prat'));
                    sedeLabel = 'El Prat';
                } else if (q.includes('hospitalet') && !q.includes('prat') && !q.includes('delfos')) {
                    filtered = all.filter(e => this.normalize(`${e.sede || ''} ${e.location || ''} ${e.name || ''}`).match(/hospitalet|play padel pro/));
                    sedeLabel = 'Hospitalet';
                }
                const sedeQuickBtns = `
                    <div class="bot-sede-pills">
                        <button type="button" class="bot-sede-pill" onclick="window.padelBot.handleUserInput('Eventos en El Prat')">📍 El Prat</button>
                        <button type="button" class="bot-sede-pill" onclick="window.padelBot.handleUserInput('Eventos en Delfos')">📍 Delfos</button>
                        <button type="button" class="bot-sede-pill" onclick="window.padelBot.handleUserInput('Eventos en Hospitalet')">📍 Hospitalet</button>
                    </div>
                `;
                if (!filtered.length) {
                    return {
                        text: `<div>📍 No he encontrado convocatorias activas en <strong>${this.escape(sedeLabel)}</strong> ahora mismo. Prueba otra sede:</div>${sedeQuickBtns}`,
                        html: true
                    };
                }
                const header = `<div><strong>📍 Eventos en ${this.escape(sedeLabel)} (${filtered.length}):</strong></div>${sedeQuickBtns}`;
                const cards = this.renderInlineEventCards(filtered, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('entreno')) {
                if (!ents.length) {
                    return '🏋️ Ahora mismo no hay entrenos abiertos cargados. Pulsa **Entrenos** en Mi Centro para consultar el calendario.';
                }
                const header = `<div><strong>🏋️ Próximos Entrenos (${ents.length}):</strong></div>`;
                const cards = this.renderInlineEventCards(ents, '');
                return { text: header + cards.text, html: true };
            }

            if (q.includes('americana') || q.includes('torneo')) {
                if (!ams.length) {
                    return '🎾 No hay americanas abiertas cargadas ahora mismo. Revisa la cartelera en unos minutos.';
                }
                const header = `<div><strong>🎾 Próximas Americanas (${ams.length}):</strong></div>`;
                const cards = this.renderInlineEventCards(ams, '');
                return { text: header + cards.text, html: true };
            }

            return '🎾 Puedo ayudarte al instante con:\n• **Últimas plazas libres** y **Hoy / Finde**\n• **Recomendados para mi nivel**\n• **Tiempo en pistas** (meteo en vivo)\n• **¿Cuándo juego?** y **Quién busca pareja**\n• **Entrenos, Americanas, Partidos abiertos y Sedes**\n• **Equipos / Liga Summa 2027** y **Tienda**\n• **Reglas / ELO**, **Calentamiento 5m** y **Tip táctico**\n\n¡También tienes tu radar en vivo en la pestaña **⚡ Mi Centro**!';
        }
    }

    function bootMascot() {
        if (!window.padelBot) {
            window.padelBot = new PadelMascotBot();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootMascot);
    } else {
        bootMascot();
    }
})();
