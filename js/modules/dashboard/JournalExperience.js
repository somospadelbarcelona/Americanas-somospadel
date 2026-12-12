/**
 * JournalExperience.js — SomosPádel Journal 2.0 ("PADEL PULSE MAGAZINE")
 * Revoluciona el Journal convirtiéndolo en una revista deportiva viva e interactiva:
 * - Breaking News Ticker en la parte alta de la Home (visibilidad inmediata)
 * - Gamificación de Lector: Racha diaria, XP, Nivel de Lector y progreso diario
 * - Encuesta / Debate del Día interactivo con resultados en vivo
 * - Reto Táctico Express del Coach con feedback instantáneo
 * - Carrusel Magazine inmersivo + Hero cinematográfico
 * - Audio-Crónica (Web Speech API es-ES), ajuste de fuente y "Sigue Leyendo" en el lector
 */
(function () {
    'use strict';

    const STORAGE_KEYS = {
        PROFILE: 'sp_journal_reader_profile_v2',
        POLL_VOTES: 'sp_journal_poll_votes_v2',
        QUIZ_ANSWERS: 'sp_journal_quiz_answers_v2'
    };

    const READER_LEVELS = [
        { minXp: 0,   name: 'Rookie',          icon: '🥉', color: '#94a3b8' },
        { minXp: 50,  name: 'Aficionado',      icon: '🥈', color: '#38bdf8' },
        { minXp: 150, name: 'Analista',        icon: '🥇', color: '#facc15' },
        { minXp: 300, name: 'Táctico Pro',     icon: '💎', color: '#a855f7' },
        { minXp: 600, name: 'Leyenda Journal', icon: '👑', color: '#CCFF00' }
    ];

    const DAILY_POLLS = [
        {
            id: 'poll_punto_oro_golpe',
            tag: 'DEBATE TÁCTICO',
            question: 'Con 40-40 y Punto de Oro en Pista 1, ¿qué prefieres jugar?',
            options: [
                { label: '🎯 Bandeja segura al centro', seed: 44 },
                { label: '🐍 Víbora agresiva a la reja', seed: 31 },
                { label: '🎈 Globo alto y a defender', seed: 25 }
            ]
        },
        {
            id: 'poll_formato_favorito',
            tag: 'COMUNIDAD BCN',
            question: '¿Qué formato de SomosPádel te engancha más?',
            options: [
                { label: '🌪️ Twister Individual (rotación total)', seed: 48 },
                { label: '👥 Pareja Fija (tándem cerrado)', seed: 33 },
                { label: '🇨🇭 Sistema Suizo (6 rondas express)', seed: 29 }
            ]
        },
        {
            id: 'poll_tipo_pala',
            tag: 'MATERIAL PRO',
            question: 'Para ganar americanas de 2 horas, ¿qué pala manda?',
            options: [
                { label: '⚖️ Lágrima polivalente (equilibrio)', seed: 52 },
                { label: '🎯 Redonda de control (cero errores)', seed: 34 },
                { label: '💥 Diamante de potencia (definición)', seed: 24 }
            ]
        },
        {
            id: 'poll_mejor_golpe',
            tag: 'ESTILO DE JUEGO',
            question: '¿Qué golpe marca más la diferencia en nivel intermedio-alto?',
            options: [
                { label: '🎈 El Globo profundo (robar la red)', seed: 56 },
                { label: '⚡ La Volea cortada al pie', seed: 38 },
                { label: '🧱 La Bajada de pared segura', seed: 21 }
            ]
        },
        {
            id: 'poll_horario_top',
            tag: 'VIDA DE CLUB',
            question: '¿Cuál es tu franja favorita para jugar una Americana?',
            options: [
                { label: '🌅 Mañana de fin de semana', seed: 49 },
                { label: '🌇 Tarde-noche entre semana', seed: 41 },
                { label: '☀️ Mediodía express', seed: 18 }
            ]
        },
        {
            id: 'poll_lado_pista',
            tag: 'POSICIÓN',
            question: 'Si pudieras elegir lado para siempre, ¿dónde rindes más?',
            options: [
                { label: '🛡️ Drive (construir y controlar)', seed: 46 },
                { label: '🔥 Revés (definir y mandar)', seed: 43 },
                { label: '🔄 Comodín (donde haga falta)', seed: 27 }
            ]
        },
        {
            id: 'poll_error_mas_caro',
            tag: 'MENTALIDAD',
            question: '¿Qué te saca más rápido de un partido igualado?',
            options: [
                { label: '😬 Fallar restos fáciles', seed: 51 },
                { label: '🌬️ Perder la red por un globo corto', seed: 39 },
                { label: '🤐 Falta de comunicación con la pareja', seed: 26 }
            ]
        }
    ];

    const DAILY_QUIZZES = [
        {
            id: 'quiz_centro_angulos',
            topic: 'TÁCTICA DE RED',
            question: 'Los rivales están cerrando muy bien las paralelas. ¿Dónde conviene jugar tu próxima volea?',
            options: [
                'Al centro entre ambos jugadores para reducir ángulos y generar duda',
                'Pegada a la reja con máxima fuerza aunque arriesgues cristal',
                'Corta a la red intentando una dejada desde atrás'
            ],
            correctIndex: 0,
            coachTip: 'Jugar al centro elimina ángulos de respuesta, obliga a los rivales a dudar quién entra y te regala bolas cómodas para el siguiente golpe.'
        },
        {
            id: 'quiz_globo_defensa',
            topic: 'DEFENSA INTELIGENTE',
            question: 'Estás defendiendo muy forzado desde el cristal de fondo con los rivales pegados a la red. ¿Mejor decisión?',
            options: [
                'Pegar un pelotazo plano al cuerpo del rival',
                'Tirar un globo alto y profundo al rincón del revés o al centro',
                'Intentar una chiquita rápida sin mirar'
            ],
            correctIndex: 1,
            coachTip: 'Cuando estás forzado, el globo alto te compra tiempo para recuperar posición y obliga a los rivales a retroceder perdiendo la iniciativa.'
        },
        {
            id: 'quiz_split_step',
            topic: 'FUNDAMENTOS PRO',
            question: '¿En qué instante exacto debes hacer el split-step (pequeño salto de activación) en la red?',
            options: [
                'Justo cuando la bola ya ha cruzado la red hacia tu lado',
                'Justo antes de que el rival impacte la pelota',
                'Solo cuando ves que el rival va a tirar un globo'
            ],
            correctIndex: 1,
            coachTip: 'El split-step se ejecuta una fracción de segundo antes del impacto rival: te permite salir explosivo en cualquier dirección en cuanto ves la trayectoria.'
        },
        {
            id: 'quiz_sistema_suizo',
            topic: 'MODOS SOMOSPÁDEL',
            question: 'En una Americana Sistema Suizo, si ganas tu ronda 6-4, ¿cuántos puntos sumas en la tabla general?',
            options: [
                'Solo 2 puntos por la diferencia de juegos',
                '6 puntos individuales (tus juegos ganados) y tus rivales suman 4',
                '3 puntos fijos por victoria sin importar el marcador'
            ],
            correctIndex: 1,
            coachTip: 'En el Sistema Suizo cada juego cuenta oro: sumas todos los juegos ganados y tras cada ronda se reagrupan las pistas según el acumulado.'
        },
        {
            id: 'quiz_bandeja_objetivo',
            topic: 'ATAQUE CONTROLADO',
            question: '¿Cuál es el objetivo principal de la bandeja en pádel?',
            options: [
                'Sacar la bola por 3 metros de la pista en cada oportunidad',
                'Mantener la posición en la red con una bola profunda y baja tras el cristal',
                'Hacer un ganador plano a toda velocidad'
            ],
            correctIndex: 1,
            coachTip: 'La bandeja es un golpe de control para NO perder la red. Prioriza profundidad, efecto cortado y recuperación inmediata hacia adelante.'
        },
        {
            id: 'quiz_hidratacion',
            topic: 'FÍSICO & SALUD',
            question: 'En una americana de 2 horas con 6 rondas intensas, ¿cuándo debes hidratarte?',
            options: [
                'Solo al terminar la americana para no sentir pesadez',
                'Pequeños sorbos de agua/isotónica en cada cambio de pista antes de tener sed',
                'Medio litro de golpe en la ronda 3'
            ],
            correctIndex: 1,
            coachTip: 'Cuando sientes sed ya has perdido rendimiento y reflejos. Pequeños sorbos constantes entre rondas mantienen intacta tu precisión en el último set.'
        }
    ];

    class JournalExperience {
        constructor() {
            this.activeInteractiveTab = 'poll'; // 'poll' | 'quiz'
            this.tickerIndex = 0;
            this.tickerTimer = null;
            this.isSpeaking = false;
            this.currentFontScale = 1;
        }

        // ─── UTILIDADES DE FECHA Y DÍA ────────────────────────────────────────
        getTodayKey() {
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }

        getYesterdayKey() {
            const d = new Date();
            d.setDate(d.getDate() - 1);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }

        getDayOfYear() {
            const now = new Date();
            const start = new Date(now.getFullYear(), 0, 0);
            return Math.floor((now - start) / (1000 * 60 * 60 * 24));
        }

        // ─── PERFIL DE LECTOR & GAMIFICACIÓN ─────────────────────────────────
        getReaderProfile() {
            const today = this.getTodayKey();
            let profile = {
                xp: 0,
                streak: 0,
                lastActiveDate: null,
                readIds: [],
                todayDate: today,
                todayReads: []
            };
            try {
                const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    profile = { ...profile, ...parsed };
                }
            } catch (_) {}

            // Resetear contador diario si cambió el día
            if (profile.todayDate !== today) {
                profile.todayDate = today;
                profile.todayReads = [];
            }

            // Verificar si la racha sigue viva
            if (profile.lastActiveDate && profile.lastActiveDate !== today && profile.lastActiveDate !== this.getYesterdayKey()) {
                profile.streak = 0;
            }

            const level = this.getLevelForXp(profile.xp);
            const nextLevel = READER_LEVELS.find(l => l.minXp > profile.xp) || null;
            return { ...profile, level, nextLevel };
        }

        saveReaderProfile(profile) {
            try {
                const toSave = {
                    xp: profile.xp || 0,
                    streak: profile.streak || 0,
                    lastActiveDate: profile.lastActiveDate || null,
                    readIds: Array.isArray(profile.readIds) ? profile.readIds.slice(-120) : [],
                    todayDate: profile.todayDate || this.getTodayKey(),
                    todayReads: Array.isArray(profile.todayReads) ? profile.todayReads.slice(-20) : []
                };
                localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(toSave));
            } catch (_) {}
        }

        getLevelForXp(xp) {
            let current = READER_LEVELS[0];
            for (const lvl of READER_LEVELS) {
                if (xp >= lvl.minXp) current = lvl;
            }
            return current;
        }

        awardXP(amount, reason = '') {
            const profile = this.getReaderProfile();
            const today = this.getTodayKey();
            const yesterday = this.getYesterdayKey();

            if (profile.lastActiveDate !== today) {
                profile.streak = (profile.lastActiveDate === yesterday) ? (profile.streak + 1) : 1;
                profile.lastActiveDate = today;
            }

            const oldLevel = profile.level.name;
            profile.xp = (profile.xp || 0) + amount;
            this.saveReaderProfile(profile);

            const newLevel = this.getLevelForXp(profile.xp);
            this.refreshProfileBadges();

            if (newLevel.name !== oldLevel && window.DashboardView?.showJournalToast) {
                window.DashboardView.showJournalToast(`🎉 ¡Subiste a ${newLevel.icon} ${newLevel.name} en el Journal!`, 'fas fa-crown');
            } else if (reason && window.DashboardView?.showJournalToast) {
                window.DashboardView.showJournalToast(`+${amount} XP Journal · ${reason}`, 'fas fa-bolt');
            }

            return this.getReaderProfile();
        }

        recordArticleRead(postId) {
            if (!postId) return { isNewRead: false };
            const profile = this.getReaderProfile();
            const alreadyRead = profile.readIds.includes(postId);
            const alreadyToday = profile.todayReads.includes(postId);

            if (!alreadyRead) profile.readIds.push(postId);
            if (!alreadyToday) profile.todayReads.push(postId);

            this.saveReaderProfile(profile);

            if (!alreadyToday) {
                const updated = this.awardXP(25, `Crónica leída (${profile.todayReads.length}/3 hoy)`);
                this.markCardAsRead(postId);
                return { isNewRead: true, profile: updated };
            }
            return { isNewRead: false, profile };
        }

        isArticleRead(postId) {
            const profile = this.getReaderProfile();
            return profile.readIds.includes(postId);
        }

        markCardAsRead(postId) {
            document.querySelectorAll(`[data-journal-card-id="${postId}"]`).forEach(el => {
                el.classList.add('sp-j2-is-read');
            });
        }

        refreshProfileBadges() {
            const profile = this.getReaderProfile();
            const streakEl = document.getElementById('sp-j2-streak-val');
            const xpEl = document.getElementById('sp-j2-xp-val');
            const goalEl = document.getElementById('sp-j2-daily-goal');
            const levelEl = document.getElementById('sp-j2-level-pill');

            if (streakEl) streakEl.textContent = `${profile.streak || 0}d`;
            if (xpEl) xpEl.textContent = `${profile.xp || 0} XP`;
            if (goalEl) goalEl.textContent = `${Math.min(profile.todayReads.length, 3)}/3 hoy`;
            if (levelEl) levelEl.innerHTML = `${profile.level.icon} ${profile.level.name}`;

            const tickerStreak = document.getElementById('sp-j2-ticker-streak');
            if (tickerStreak) {
                const pendingQuiz = !this.hasAnsweredTodayQuiz();
                tickerStreak.innerHTML = pendingQuiz
                    ? `<i class="fas fa-bullseye"></i> Reto +25 XP`
                    : `🔥 ${profile.streak || 1}d · ${profile.xp} XP`;
            }
        }

        // ─── LECTORES ESTIMADOS DETERMINISTAS (VIDA SOCIAL) ───────────────────
        getArticleReadersCount(post) {
            if (post && typeof post.viewsCount === 'number' && post.viewsCount > 5) {
                return post.viewsCount;
            }
            const seed = String(post?.id || post?.title || 'sp').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
            const hourBoost = new Date().getHours() * 2;
            return 28 + (seed % 54) + Math.floor(hourBoost / 3);
        }

        // ─── ENCUESTA DIARIA INTERACTIVA ──────────────────────────────────────
        getTodayPoll() {
            return DAILY_POLLS[this.getDayOfYear() % DAILY_POLLS.length];
        }

        getPollVotesMap() {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEYS.POLL_VOTES) || '{}');
            } catch (_) {
                return {};
            }
        }

        hasVotedTodayPoll() {
            const poll = this.getTodayPoll();
            const votes = this.getPollVotesMap();
            return typeof votes[poll.id] === 'number';
        }

        votePoll(pollId, optionIndex) {
            try { window.PlayerView?.haptic?.(25); } catch (_) {}
            const votes = this.getPollVotesMap();
            const isFirstVote = typeof votes[pollId] !== 'number';
            votes[pollId] = optionIndex;
            try {
                localStorage.setItem(STORAGE_KEYS.POLL_VOTES, JSON.stringify(votes));
            } catch (_) {}

            if (isFirstVote) {
                this.awardXP(15, 'Voto en Debate del Club');
            }

            if (window.HomeAnalytics) {
                window.HomeAnalytics.track('journal_poll_vote', { pollId, optionIndex });
            }

            // Sincronización opcional y silenciosa con Firestore si existe
            try {
                const db = window.db || (window.firebase && firebase.firestore());
                if (db && firebase?.firestore?.FieldValue) {
                    db.collection('journal_polls').doc(pollId).set({
                        [`opt_${optionIndex}`]: firebase.firestore.FieldValue.increment(1),
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    }, { merge: true }).catch(() => {});
                }
            } catch (_) {}

            this.renderInteractiveModule();
        }

        sharePollToWhatsApp() {
            const poll = this.getTodayPoll();
            const votes = this.getPollVotesMap();
            const chosen = typeof votes[poll.id] === 'number' ? poll.options[votes[poll.id]]?.label : null;
            const text = chosen
                ? `🎾 *DEBATE EN SOMOSPÁDEL JOURNAL*\n\n❓ ${poll.question}\n\n👉 Yo he votado: *${chosen}*\n\n¿Tú qué dices? Vota en la app de SomosPádel Barcelona:\nhttps://somospadelbarcelona.com/#journal`
                : `🎾 *DEBATE EN SOMOSPÁDEL JOURNAL*\n\n❓ ${poll.question}\n\nVota ahora en SomosPádel Barcelona:\nhttps://somospadelbarcelona.com/#journal`;
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
        }

        // ─── RETO TÁCTICO DIARIO DEL COACH ───────────────────────────────────
        getTodayQuiz() {
            return DAILY_QUIZZES[this.getDayOfYear() % DAILY_QUIZZES.length];
        }

        getQuizAnswersMap() {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEYS.QUIZ_ANSWERS) || '{}');
            } catch (_) {
                return {};
            }
        }

        hasAnsweredTodayQuiz() {
            const quiz = this.getTodayQuiz();
            const answers = this.getQuizAnswersMap();
            return typeof answers[quiz.id] === 'number';
        }

        answerQuiz(quizId, optionIndex) {
            try { window.PlayerView?.haptic?.(25); } catch (_) {}
            const quiz = this.getTodayQuiz();
            const answers = this.getQuizAnswersMap();
            if (typeof answers[quizId] === 'number') return; // ya respondido

            answers[quizId] = optionIndex;
            try {
                localStorage.setItem(STORAGE_KEYS.QUIZ_ANSWERS, JSON.stringify(answers));
            } catch (_) {}

            const isCorrect = optionIndex === quiz.correctIndex;
            this.awardXP(isCorrect ? 25 : 5, isCorrect ? '¡Reto Táctico acertado!' : 'Reto completado');

            if (window.HomeAnalytics) {
                window.HomeAnalytics.track('journal_quiz_answer', { quizId, isCorrect });
            }

            this.renderInteractiveModule();
        }

        switchInteractiveTab(tab) {
            this.activeInteractiveTab = tab;
            this.renderInteractiveModule();
        }

        renderInteractiveModule() {
            const container = document.getElementById('sp-j2-interactive-root');
            if (!container) return;

            const poll = this.getTodayPoll();
            const quiz = this.getTodayQuiz();
            const voted = this.hasVotedTodayPoll();
            const answered = this.hasAnsweredTodayQuiz();

            const pollVotes = this.getPollVotesMap();
            const userVote = pollVotes[poll.id];
            const quizAnswers = this.getQuizAnswersMap();
            const userQuizAns = quizAnswers[quiz.id];

            let bodyHtml = '';

            if (this.activeInteractiveTab === 'poll') {
                const totalVotes = poll.options.reduce((sum, o, idx) => sum + o.seed + (userVote === idx ? 1 : 0), 0);
                bodyHtml = `
                    <div class="sp-j2-inter-kicker">
                        <span>🗳️ ${poll.tag}</span>
                        <span>${totalVotes} votos hoy</span>
                    </div>
                    <h4 class="sp-j2-inter-question">${poll.question}</h4>
                    <div class="sp-j2-poll-options">
                        ${poll.options.map((opt, idx) => {
                            const count = opt.seed + (userVote === idx ? 1 : 0);
                            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                            const isSelected = userVote === idx;
                            return `
                                <button type="button"
                                        onclick="window.JournalExperience.votePoll('${poll.id}', ${idx})"
                                        class="sp-j2-poll-opt ${voted ? 'is-revealed' : ''} ${isSelected ? 'is-selected' : ''}">
                                    ${voted ? `<span class="sp-j2-poll-bar" style="width: ${pct}%;"></span>` : ''}
                                    <span class="sp-j2-poll-opt-text">${opt.label}</span>
                                    ${voted ? `<span class="sp-j2-poll-pct">${pct}%</span>` : `<span class="sp-j2-poll-arrow"><i class="fas fa-chevron-right"></i></span>`}
                                </button>
                            `;
                        }).join('')}
                    </div>
                    ${voted ? `
                        <div class="sp-j2-inter-footer">
                            <span style="color: #CCFF00; font-weight: 800;"><i class="fas fa-check-circle"></i> ¡Voto registrado!</span>
                            <button type="button" onclick="window.JournalExperience.sharePollToWhatsApp()" class="sp-j2-wa-pill">
                                <i class="fab fa-whatsapp"></i> Picar a mi grupo
                            </button>
                        </div>
                    ` : `
                        <div class="sp-j2-inter-hint">Toca una opción para ver qué opina el club (+15 XP)</div>
                    `}
                `;
            } else {
                const isCorrect = userQuizAns === quiz.correctIndex;
                bodyHtml = `
                    <div class="sp-j2-inter-kicker">
                        <span>🎯 ${quiz.topic}</span>
                        <span>COACH ALEX COSCOLÍN</span>
                    </div>
                    <h4 class="sp-j2-inter-question">${quiz.question}</h4>
                    <div class="sp-j2-quiz-options">
                        ${quiz.options.map((opt, idx) => {
                            let stateCls = '';
                            if (answered) {
                                if (idx === quiz.correctIndex) stateCls = 'is-correct';
                                else if (idx === userQuizAns) stateCls = 'is-wrong';
                                else stateCls = 'is-dim';
                            }
                            return `
                                <button type="button"
                                        onclick="window.JournalExperience.answerQuiz('${quiz.id}', ${idx})"
                                        ${answered ? 'disabled' : ''}
                                        class="sp-j2-quiz-opt ${stateCls}">
                                    <span class="sp-j2-quiz-letter">${['A', 'B', 'C'][idx]}</span>
                                    <span class="sp-j2-quiz-text">${opt}</span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                    ${answered ? `
                        <div class="sp-j2-coach-feedback ${isCorrect ? 'ok' : 'retry'}">
                            <div class="sp-j2-coach-fb-title">
                                ${isCorrect ? '🔥 ¡Lectura de pista brutal! (+25 XP)' : '💡 Buena intención (+5 XP) — Clave del Coach:'}
                            </div>
                            <p class="sp-j2-coach-fb-text">${quiz.coachTip}</p>
                        </div>
                    ` : `
                        <div class="sp-j2-inter-hint">Demuestra tu IQ táctico en pista (+25 XP)</div>
                    `}
                `;
            }

            container.innerHTML = `
                <div class="sp-j2-interactive-card">
                    <div class="sp-j2-inter-tabs">
                        <button type="button"
                                onclick="window.JournalExperience.switchInteractiveTab('poll')"
                                class="sp-j2-inter-tab ${this.activeInteractiveTab === 'poll' ? 'active' : ''}">
                            <span>🗳️ Encuesta del Día</span>
                            ${!voted ? '<span class="sp-j2-dot-ping"></span>' : ''}
                        </button>
                        <button type="button"
                                onclick="window.JournalExperience.switchInteractiveTab('quiz')"
                                class="sp-j2-inter-tab ${this.activeInteractiveTab === 'quiz' ? 'active' : ''}">
                            <span>🎯 Reto del Coach</span>
                            ${!answered ? '<span class="sp-j2-dot-ping"></span>' : ''}
                        </button>
                    </div>
                    <div class="sp-j2-inter-body">
                        ${bodyHtml}
                    </div>
                </div>
            `;
        }

        // ─── BREAKING NEWS TICKER EN LA PARTE ALTA DE LA HOME ─────────────────
        mountTopTicker() {
            const root = document.getElementById('sp-journal-top-ticker-root');
            if (!root) return;

            let posts = [];
            if (window.DashboardView?.cachedBlogPosts?.length) {
                posts = window.DashboardView.cachedBlogPosts;
            } else if (window.NewsCatalog?.getFullCatalog) {
                posts = window.NewsCatalog.getFullCatalog();
            }
            if (!posts || posts.length === 0) return;

            const topPosts = posts.slice(0, 5);
            const profile = this.getReaderProfile();
            const pendingQuiz = !this.hasAnsweredTodayQuiz();

            const renderSlide = (idx) => {
                const post = topPosts[idx % topPosts.length];
                const cleanCat = (post.category || 'JOURNAL').replace(/^[^\p{L}\p{N}]+/u, '').trim();
                const safeId = (post.id || '').replace(/'/g, "\\'");
                const headlineEl = document.getElementById('sp-j2-ticker-headline');
                const catEl = document.getElementById('sp-j2-ticker-cat');
                if (headlineEl && catEl) {
                    headlineEl.style.opacity = '0';
                    setTimeout(() => {
                        catEl.textContent = cleanCat;
                        headlineEl.textContent = post.title;
                        headlineEl.dataset.postId = post.id;
                        headlineEl.style.opacity = '1';
                    }, 160);
                }
            };

            const first = topPosts[0];
            const firstCat = (first.category || 'JOURNAL').replace(/^[^\p{L}\p{N}]+/u, '').trim();

            root.innerHTML = `
                <div class="sp-j2-top-ticker" role="region" aria-label="Última hora SomosPádel Journal">
                    <div class="sp-j2-ticker-toprow">
                        <span class="sp-j2-ticker-badge">
                            <span class="sp-j2-live-dot"></span>
                            JOURNAL LIVE
                        </span>
                        <span id="sp-j2-ticker-cat" class="sp-j2-ticker-cat">${firstCat}</span>
                        <button type="button"
                                id="sp-j2-ticker-streak"
                                onclick="window.JournalExperience.scrollToJournal('quiz')"
                                class="sp-j2-ticker-xp-pill">
                            ${pendingQuiz ? '<i class="fas fa-bullseye"></i> Reto +25 XP' : `🔥 ${profile.streak || 1}d · ${profile.xp} XP`}
                        </button>
                    </div>
                    <div class="sp-j2-ticker-main">
                        <div class="sp-j2-ticker-copy"
                             onclick="const id = document.getElementById('sp-j2-ticker-headline')?.dataset?.postId; window.HomeAnalytics?.track('journal_ticker_open', { id }); if (id && window.DashboardView) window.DashboardView.openBlogPost(id); else window.JournalExperience.scrollToJournal();">
                            <div id="sp-j2-ticker-headline" data-post-id="${first.id}" class="sp-j2-ticker-headline">
                                ${first.title}
                            </div>
                        </div>
                        <button type="button"
                                onclick="window.HomeAnalytics?.track('journal_ticker_cta'); window.JournalExperience.scrollToJournal()"
                                class="sp-j2-ticker-go-btn"
                                title="Ir al SomosPádel Journal">
                            <span>Ver</span>
                            <i class="fas fa-arrow-right"></i>
                        </button>
                    </div>
                </div>
            `;

            if (this.tickerTimer) clearInterval(this.tickerTimer);
            this.tickerIndex = 0;
            this.tickerTimer = setInterval(() => {
                if (!document.getElementById('sp-j2-ticker-headline')) {
                    clearInterval(this.tickerTimer);
                    return;
                }
                this.tickerIndex = (this.tickerIndex + 1) % topPosts.length;
                renderSlide(this.tickerIndex);
            }, 5500);
        }

        // ─── NAVEGACIÓN DIRECTA Y SCROLL SUAVE AL JOURNAL ─────────────────────
        scrollToJournal(focusTab = null) {
            try { window.PlayerView?.haptic?.(20); } catch (_) {}

            const doScroll = () => {
                const blogRoot = document.getElementById('blog-news-widget-root');
                if (!blogRoot) return;

                // Asegurar que está montado aunque estuviera below-the-fold
                if (!blogRoot.dataset.lazyLoaded && window.DashboardView?.renderBlogWidget) {
                    blogRoot.dataset.lazyLoaded = '1';
                    blogRoot.innerHTML = window.DashboardView.renderBlogWidget();
                }

                if (focusTab === 'quiz' || focusTab === 'poll') {
                    this.activeInteractiveTab = focusTab;
                    setTimeout(() => this.renderInteractiveModule(), 120);
                }

                blogRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
                blogRoot.classList.remove('sp-j2-highlight-pulse');
                void blogRoot.offsetWidth;
                blogRoot.classList.add('sp-j2-highlight-pulse');
                setTimeout(() => blogRoot.classList.remove('sp-j2-highlight-pulse'), 1600);
            };

            if (window.Router && window.Router.currentRoute && !['dashboard', 'journal', 'blog'].includes(window.Router.currentRoute)) {
                window.Router.navigate('dashboard');
                setTimeout(doScroll, 320);
            } else {
                doScroll();
            }
        }

        // ─── SHELL DEL MAGAZINE 2.0 ───────────────────────────────────────────
        renderMagazineShell() {
            const profile = this.getReaderProfile();
            const todayFormatted = new Intl.DateTimeFormat('es-ES', {
                weekday: 'short',
                day: 'numeric',
                month: 'short'
            }).format(new Date()).toUpperCase();

            return `
                <section class="blog-widget-main-container sp-j2-magazine" aria-label="SomosPádel Journal — Magazine Interactivo">
                    <!-- Cabecera Sports Magazine -->
                    <header class="sp-j2-header">
                        <div class="sp-j2-header-top">
                            <span class="sp-j2-live-pill">
                                <span class="sp-j2-live-dot"></span>
                                LIVE · ${todayFormatted}
                            </span>
                            <div class="sp-j2-reader-stats">
                                <span id="sp-j2-level-pill" class="sp-j2-stat-chip level">${profile.level.icon} ${profile.level.name}</span>
                                <span class="sp-j2-stat-chip streak" title="Racha diaria de lectura">🔥 <strong id="sp-j2-streak-val">${profile.streak || 0}d</strong></span>
                                <span id="sp-j2-xp-val" class="sp-j2-stat-chip xp">${profile.xp || 0} XP</span>
                            </div>
                        </div>

                        <div class="sp-j2-brand-row">
                            <div>
                                <h2 class="sp-j2-title">SOMOSPÁDEL <span>JOURNAL</span></h2>
                                <p class="sp-j2-subtitle">Crónicas, táctica pro, debates del club y retos diarios</p>
                            </div>
                            <div class="sp-j2-goal-badge" title="Meta diaria de lectura">
                                <span id="sp-j2-daily-goal">${Math.min(profile.todayReads.length, 3)}/3 hoy</span>
                            </div>
                        </div>

                        <!-- Filtros tipo Pills -->
                        <nav class="blog-categories-filter sp-j2-pills" aria-label="Secciones del Journal">
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('ALL')" class="blog-filter-btn sp-j2-pill active">🔥 Portada</button>
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('NOVEDADES')" class="blog-filter-btn sp-j2-pill">🚀 Novedades</button>
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('TORNEOS')" class="blog-filter-btn sp-j2-pill">🏆 Torneos</button>
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('CONSEJOS')" class="blog-filter-btn sp-j2-pill">🧠 Táctica</button>
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('SALUD')" class="blog-filter-btn sp-j2-pill">💪 Salud</button>
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('RANKING')" class="blog-filter-btn sp-j2-pill">📈 Ranking</button>
                            <button type="button" onclick="window.DashboardView.filterBlogCategory('FAVORITOS')" class="blog-filter-btn sp-j2-pill">⭐ Guardados</button>
                        </nav>
                    </header>

                    <!-- Feed dinámico (Portada Hero + Carrusel Swipeable) -->
                    <div id="dynamic-blog-posts-container" class="sp-j2-feed-body">
                        <div class="sp-j2-loading">
                            <i class="fas fa-circle-notch fa-spin"></i>
                            Cargando edición de hoy…
                        </div>
                    </div>

                    <!-- Módulo Interactivo Diario (Encuesta + Reto Táctico) -->
                    <div id="sp-j2-interactive-root" class="sp-j2-interactive-wrap"></div>
                </section>
            `;
        }

        // ─── RENDER DE ARTÍCULOS EN FORMATO MAGAZINE ──────────────────────────
        renderMagazinePosts(posts, categoryFilter, dashboardView) {
            const container = document.getElementById('dynamic-blog-posts-container');
            if (!container) return;

            // Renderizar módulo interactivo (encuesta + reto)
            setTimeout(() => this.renderInteractiveModule(), 0);

            // Actualizar ticker superior si existe
            setTimeout(() => this.mountTopTicker(), 0);

            let filtered = posts || [];
            if (categoryFilter === 'FAVORITOS') {
                const savedIds = dashboardView.getSavedBlogPosts();
                filtered = filtered.filter(post => savedIds.includes(post.id));
            } else if (categoryFilter !== 'ALL') {
                filtered = filtered.filter(post => {
                    const postCat = (post.category || '').toUpperCase();
                    return postCat.includes(categoryFilter) ||
                           postCat.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').includes(categoryFilter);
                });
            }

            if (filtered.length === 0) {
                const isFav = categoryFilter === 'FAVORITOS';
                container.innerHTML = `
                    <div class="sp-j2-empty blog-animate-fade-in">
                        <div class="sp-j2-empty-icon">${isFav ? '⭐' : '📰'}</div>
                        <h4>${isFav ? 'Aún no tienes crónicas guardadas' : 'Sin crónicas en esta sección'}</h4>
                        <p>${isFav ? 'Toca el icono de marcador en cualquier artículo para crear tu biblioteca táctica.' : 'La redacción de SomosPádel está preparando nuevos análisis.'}</p>
                    </div>
                `;
                return;
            }

            const visiblePosts = filtered.slice(0, 10);
            const postFallbacksMap = window.NewsCatalog && typeof window.NewsCatalog.assignFallbackPhotos === 'function'
                ? window.NewsCatalog.assignFallbackPhotos(visiblePosts)
                : {};
            const postImagesMap = window.NewsCatalog
                ? window.NewsCatalog.assignUniquePhotos(visiblePosts, { preferFreshDaily: true, maxFreshAiSlots: 10 })
                : (() => {
                    const pool = [
                        'img/blog/padel_volley_net.jpg',
                        'img/blog/padel_sunset_smash.jpg',
                        'img/blog/padel_carbon_macro.jpg',
                        'img/blog/padel_doubles_team.jpg',
                        'img/blog/padel_training_clinic.jpg',
                        'img/blog/padel_warmup_health.jpg',
                        'img/blog/padel_hydration_bench.jpg',
                        'img/blog/padel_night_tournament.jpg',
                        'img/blog_action_smash.png',
                        'img/pista_padel_azul.png'
                    ];
                    const assigned = {};
                    visiblePosts.forEach((p, i) => { assigned[p.id] = p.imageUrl || pool[i % pool.length]; });
                    return assigned;
                })();

            dashboardView.currentImagesMap = { ...(dashboardView.currentImagesMap || {}), ...postImagesMap };
            dashboardView.currentFallbacksMap = { ...(dashboardView.currentFallbacksMap || {}), ...postFallbacksMap };

            const featured = visiblePosts[0];
            const deckPosts = visiblePosts.slice(1);
            const isFeaturedSaved = dashboardView.isPostSaved(featured.id);
            const isFeaturedRead = this.isArticleRead(featured.id);
            const featuredCat = (featured.category || 'ACTUALIDAD').replace(/^[^\p{L}\p{N}]+/u, '').trim() || 'ACTUALIDAD';
            const safeFeaturedTitle = (featured.title || '').replace(/'/g, "\\'");
            const featuredReaders = this.getArticleReadersCount(featured);
            const featuredFallback = postFallbacksMap[featured.id] || featured.fallbackImageUrl || 'img/blog/padel_night_tournament.jpg';
            const isFeaturedToday = Boolean(featured.isFreshDaily || String(featured.date || '').toLowerCase().startsWith('hoy'));

            // 1. PORTADA HERO CINEMATOGRÁFICA
            const heroHtml = `
                <article data-journal-card-id="${featured.id}"
                         onclick="window.HomeAnalytics?.track('journal_article_open', { id: '${featured.id}', slot: 'hero_v2' }); window.DashboardView.openBlogPost('${featured.id}')"
                         class="sp-j2-hero ${isFeaturedRead ? 'sp-j2-is-read' : ''} blog-animate-fade-in">
                    <img src="${postImagesMap[featured.id]}"
                         alt="${safeFeaturedTitle}"
                         loading="lazy"
                         decoding="async"
                         class="sp-j2-hero-img"
                         onerror="this.onerror=null; this.src='${featuredFallback}';">
                    <div class="sp-j2-hero-scrim"></div>

                    <div class="sp-j2-hero-top">
                        <span class="sp-j2-hero-cat">
                            <span>${featured.emoji || '⚡'}</span>
                            <span>${featuredCat}</span>
                            ${isFeaturedToday ? '<span style="margin-left:5px;padding:1px 6px;border-radius:999px;background:#0f172a;color:#CCFF00;font-size:0.56rem;font-weight:900;">HOY</span>' : ''}
                        </span>
                        <div class="sp-j2-hero-actions" onclick="event.stopPropagation()">
                            <button type="button"
                                    onclick="window.DashboardView.shareToWhatsApp('${featured.id}', '${safeFeaturedTitle}', event, '${postImagesMap[featured.id]}')"
                                    class="sp-j2-glass-btn wa"
                                    title="Compartir por WhatsApp">
                                <i class="fab fa-whatsapp"></i>
                            </button>
                            <button type="button"
                                    onclick="window.DashboardView.toggleSaveBlogPost('${featured.id}', event)"
                                    class="sp-j2-glass-btn journal-bookmark-btn"
                                    data-post-id="${featured.id}"
                                    style="color: ${isFeaturedSaved ? '#CCFF00' : '#ffffff'};"
                                    title="${isFeaturedSaved ? 'Guardado' : 'Guardar'}">
                                <i class="${isFeaturedSaved ? 'fas' : 'far'} fa-bookmark"></i>
                            </button>
                        </div>
                    </div>

                    <div class="sp-j2-hero-content">
                        <div class="sp-j2-hero-meta">
                            <span class="sp-j2-readers-pill"><i class="fas fa-fire" style="color:#fb923c;"></i> ${featuredReaders} lectores</span>
                            <span><i class="far fa-clock"></i> ${featured.readTime || '3 min'}</span>
                            <span class="sp-j2-read-check"><i class="fas fa-check-circle"></i> Leído</span>
                        </div>
                        <h3 class="sp-j2-hero-title">${featured.title}</h3>
                        <p class="sp-j2-hero-snippet">${featured.snippet || ''}</p>
                        <div class="sp-j2-hero-cta-row">
                            <span class="sp-j2-cta-primary">
                                LEER PORTADA <i class="fas fa-arrow-right"></i>
                            </span>
                            <span class="sp-j2-xp-tag">+25 XP</span>
                        </div>
                    </div>
                </article>
            `;

            // 2. CARRUSEL HORIZONTAL SWIPEABLE DE CRÓNICAS
            const deckHtml = deckPosts.length > 0 ? `
                <div class="sp-j2-deck-header">
                    <span class="sp-j2-deck-title">MÁS EN ESTA EDICIÓN</span>
                    <span class="sp-j2-deck-hint">Desliza <i class="fas fa-arrow-right"></i></span>
                </div>
                <div class="sp-j2-deck-track">
                    ${deckPosts.map((post, idx) => {
                        const isSaved = dashboardView.isPostSaved(post.id);
                        const isRead = this.isArticleRead(post.id);
                        const catName = (post.category || 'CLUB').replace(/^[^\p{L}\p{N}]+/u, '').trim();
                        const safeTitle = (post.title || '').replace(/'/g, "\\'");
                        const readers = this.getArticleReadersCount(post);
                        const cardFallback = postFallbacksMap[post.id] || post.fallbackImageUrl || 'img/blog/padel_volley_net.jpg';
                        const isCardToday = Boolean(post.isFreshDaily || String(post.date || '').toLowerCase().startsWith('hoy'));
                        return `
                            <article data-journal-card-id="${post.id}"
                                     onclick="window.HomeAnalytics?.track('journal_article_open', { id: '${post.id}', slot: 'deck_v2' }); window.DashboardView.openBlogPost('${post.id}')"
                                     class="sp-j2-card ${isRead ? 'sp-j2-is-read' : ''} blog-animate-fade-in"
                                     style="animation-delay: ${(idx + 1) * 0.04}s;">
                                <div class="sp-j2-card-media">
                                    <img src="${postImagesMap[post.id]}"
                                         alt="${safeTitle}"
                                         loading="lazy"
                                         decoding="async"
                                         onerror="this.onerror=null; this.src='${cardFallback}';">
                                    <div class="sp-j2-card-scrim"></div>
                                    <span class="sp-j2-card-cat">${post.emoji || '🎾'} ${catName}${isCardToday ? ' · 🆕' : ''}</span>
                                    <div class="sp-j2-card-mini-actions" onclick="event.stopPropagation()">
                                        <button type="button"
                                                onclick="window.DashboardView.shareToWhatsApp('${post.id}', '${safeTitle}', event, '${postImagesMap[post.id]}')"
                                                class="sp-j2-glass-btn sm wa"
                                                title="WhatsApp">
                                            <i class="fab fa-whatsapp"></i>
                                        </button>
                                        <button type="button"
                                                onclick="window.DashboardView.toggleSaveBlogPost('${post.id}', event)"
                                                class="sp-j2-glass-btn sm journal-bookmark-btn"
                                                data-post-id="${post.id}"
                                                style="color: ${isSaved ? '#CCFF00' : '#ffffff'};"
                                                title="Guardar">
                                            <i class="${isSaved ? 'fas' : 'far'} fa-bookmark"></i>
                                        </button>
                                    </div>
                                </div>
                                <div class="sp-j2-card-body">
                                    <h4 class="sp-j2-card-title">${post.title}</h4>
                                    <div class="sp-j2-card-footer">
                                        <span><i class="far fa-eye"></i> ${readers} · ${post.readTime || '3 min'}</span>
                                        <span class="sp-j2-card-status">${isRead ? '✓ Leído' : '+25 XP'}</span>
                                    </div>
                                </div>
                            </article>
                        `;
                    }).join('')}
                </div>
            ` : '';

            // 3. BOTÓN DE HEMEROTECA COMPLETA
            const archiveBtn = `
                <button type="button"
                        onclick="window.HomeAnalytics?.track('journal_archive_open'); window.DashboardView.openBlogHistory()"
                        id="blog-history-open-btn"
                        class="sp-j2-archive-btn">
                    <i class="fas fa-layer-group"></i>
                    <span>Explorar todas las crónicas (${Math.max(posts.length, 35)}+ artículos)</span>
                    <i class="fas fa-chevron-right" style="font-size: 0.65rem; opacity: 0.7;"></i>
                </button>
            `;

            container.innerHTML = heroHtml + deckHtml + archiveBtn;
        }

        // ─── AUDIO-CRÓNICA (WEB SPEECH API es-ES) ─────────────────────────────
        stopAudio() {
            try {
                if (window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                }
            } catch (_) {}
            this.isSpeaking = false;
            const btn = document.getElementById('sp-j2-audio-btn');
            if (btn) {
                btn.classList.remove('is-playing');
                btn.innerHTML = `<i class="fas fa-headphones"></i> <span>Escuchar</span>`;
            }
        }

        toggleAudioRead(title, htmlContent) {
            if (!('speechSynthesis' in window)) {
                window.DashboardView?.showJournalToast?.('Tu navegador no soporta audio-lectura', 'fas fa-volume-mute');
                return;
            }
            if (this.isSpeaking) {
                this.stopAudio();
                return;
            }

            const temp = document.createElement('div');
            temp.innerHTML = htmlContent || '';
            const plainText = `${title || ''}. ${(temp.textContent || temp.innerText || '').replace(/\s+/g, ' ').trim()}`;
            if (!plainText) return;

            try {
                window.speechSynthesis.cancel();
                const utter = new SpeechSynthesisUtterance(plainText);
                utter.lang = 'es-ES';
                utter.rate = 1.03;

                const voices = window.speechSynthesis.getVoices() || [];
                const esVoice = voices.find(v => /es-ES/i.test(v.lang)) || voices.find(v => /^es/i.test(v.lang));
                if (esVoice) utter.voice = esVoice;

                utter.onend = () => this.stopAudio();
                utter.onerror = () => this.stopAudio();

                this.isSpeaking = true;
                const btn = document.getElementById('sp-j2-audio-btn');
                if (btn) {
                    btn.classList.add('is-playing');
                    btn.innerHTML = `<i class="fas fa-stop-circle"></i> <span>Parar</span>`;
                }

                window.speechSynthesis.speak(utter);
                if (window.HomeAnalytics) {
                    window.HomeAnalytics.track('journal_audio_listen', { title });
                }
            } catch (e) {
                console.warn('[JournalExperience] Audio TTS error:', e);
                this.stopAudio();
            }
        }

        // ─── POTENCIACIÓN DEL LECTOR MODAL (AUDIO, FUENTE, XP, SIGUIENTES) ───
        enhanceReaderModal(modal, post, formattedContent) {
            if (!modal || !post) return;
            this.stopAudio();
            this.currentFontScale = 1;

            // 1. Inyectar barra de Audio-Crónica + tamaño de fuente justo encima del cuerpo editorial
            const bodyEl = modal.querySelector('.sp-editorial-body');
            if (bodyEl && !modal.querySelector('#sp-j2-reader-toolbar')) {
                const toolbar = document.createElement('div');
                toolbar.id = 'sp-j2-reader-toolbar';
                toolbar.className = 'sp-j2-reader-toolbar';
                toolbar.innerHTML = `
                    <button type="button" id="sp-j2-audio-btn" class="sp-j2-audio-btn">
                        <i class="fas fa-headphones"></i> <span>Escuchar</span>
                    </button>
                    <div class="sp-j2-font-controls" aria-label="Tamaño de texto">
                        <button type="button" id="sp-j2-font-dec" title="Reducir texto">A-</button>
                        <button type="button" id="sp-j2-font-inc" title="Aumentar texto">A+</button>
                    </div>
                `;
                bodyEl.parentNode.insertBefore(toolbar, bodyEl);

                const audioBtn = toolbar.querySelector('#sp-j2-audio-btn');
                audioBtn?.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.toggleAudioRead(post.title, formattedContent);
                });

                const applyFont = () => {
                    bodyEl.style.setProperty('font-size', `${(0.98 * this.currentFontScale).toFixed(2)}rem`, 'important');
                };
                toolbar.querySelector('#sp-j2-font-dec')?.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.currentFontScale = Math.max(0.85, +(this.currentFontScale - 0.1).toFixed(2));
                    applyFont();
                });
                toolbar.querySelector('#sp-j2-font-inc')?.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.currentFontScale = Math.min(1.3, +(this.currentFontScale + 0.1).toFixed(2));
                    applyFont();
                });
            }

            // 2. Detener audio al cerrar el modal
            const closeBtn = modal.querySelector('#blog-modal-close-btn');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => this.stopAudio());
            }
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.stopAudio();
            });

            // 3. Registrar lectura + XP al llegar al 75% de scroll (o tras 6s si el artículo es corto)
            let readRecorded = false;
            const triggerReadReward = () => {
                if (readRecorded) return;
                readRecorded = true;
                this.recordArticleRead(post.id);
            };

            const contentArea = modal.querySelector('#blog-post-content-area');
            if (contentArea) {
                contentArea.addEventListener('scroll', () => {
                    const maxScroll = contentArea.scrollHeight - contentArea.clientHeight;
                    if (maxScroll <= 40 || (contentArea.scrollTop / maxScroll) >= 0.72) {
                        triggerReadReward();
                    }
                }, { passive: true });
            }
            setTimeout(() => {
                if (document.body.contains(modal)) triggerReadReward();
            }, 6500);

            // 4. Bloque "SIGUE LEYENDO" al final del artículo para crear bucle adictivo
            const allPosts = window.DashboardView?.cachedBlogPosts || window.NewsCatalog?.getFullCatalog?.() || [];
            const related = allPosts
                .filter(p => p.id !== post.id)
                .sort((a, b) => {
                    const aUnread = this.isArticleRead(a.id) ? 1 : 0;
                    const bUnread = this.isArticleRead(b.id) ? 1 : 0;
                    return aUnread - bUnread;
                })
                .slice(0, 2);

            if (related.length > 0 && bodyEl?.parentNode) {
                const nextWrap = document.createElement('div');
                nextWrap.className = 'sp-j2-next-reads';
                nextWrap.innerHTML = `
                    <div class="sp-j2-next-title">
                        <span>⚡ SIGUE LEYENDO EN EL JOURNAL</span>
                        <span style="color:#65a30d;">+25 XP c/u</span>
                    </div>
                    <div class="sp-j2-next-grid">
                        ${related.map(rel => {
                            const relImg = window.DashboardView?.currentImagesMap?.[rel.id] || rel.imageUrl || 'img/pista_padel_azul.png';
                            const relCat = (rel.category || 'JOURNAL').replace(/^[^\p{L}\p{N}]+/u, '').trim();
                            return `
                                <button type="button"
                                        class="sp-j2-next-card"
                                        onclick="window.JournalExperience.stopAudio(); const m=document.getElementById('blog-post-modal'); if(m) m.remove(); window.DashboardView.openBlogPost('${rel.id}');">
                                    <img src="${relImg}" alt="" onerror="this.onerror=null; this.src='img/pista_padel_azul.png';">
                                    <div class="sp-j2-next-card-info">
                                        <span class="sp-j2-next-cat">${relCat}</span>
                                        <span class="sp-j2-next-headline">${rel.title}</span>
                                    </div>
                                </button>
                            `;
                        }).join('')}
                    </div>
                `;
                bodyEl.parentNode.appendChild(nextWrap);
            }
        }
    }

    window.JournalExperience = new JournalExperience();
    window.scrollToJournal = (tab) => window.JournalExperience.scrollToJournal(tab);
})();
